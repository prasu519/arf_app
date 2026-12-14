import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";
import * as DocumentPicker from "expo-document-picker";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getCustomer,
  getCustomerDocumentUrl,
  deleteCustomer,
  updateCustomer,
} from "../services/api";

const COLORS = {
  navy: "#07143D",
  navy2: "#10265C",
  gold: "#D9A928",
  goldLight: "#F4D77C",
  background: "#F4F6FA",
  text: "#172033",
  muted: "#6B7280",
  border: "#DCE2EC",
  white: "#FFFFFF",
  blue: "#0755B8",
  red: "#C62828",
  green: "#18864B",
};

const DETAIL_FIELDS = [
  { key: "documentNumber", label: "Document Number", type: "integer" },
  { key: "name", label: "Customer Name", type: "text" },
  { key: "area", label: "Area", type: "text" },
  { key: "contactNumber", label: "Contact Number", type: "phone" },
  { key: "agreementDate", label: "Agreement Date", type: "date" },
  { key: "vehicleType", label: "Vehicle Type", type: "text" },
  { key: "vehicleNumber", label: "Vehicle Number", type: "vehicle" },
  { key: "tenure", label: "Tenure", type: "integer" },
  { key: "dueDate", label: "Due Date", type: "date" },
  { key: "emiAmount", label: "EMI Amount", type: "money" },
  { key: "emiStartDate", label: "EMI Start Date", type: "date" },
  {
    key: "currentMonthInstallment",
    label: "Current Month Installment",
    type: "decimal",
  },
  {
    key: "overdueInstallment",
    label: "Overdue Installment",
    type: "select",
  },
  {
    key: "openingOverdueAmount",
    label: "Opening Overdue Amount",
    type: "money",
  },
  {
    key: "currentMonthEmi",
    label: "Current Month EMI",
    type: "money",
  },
  {
    key: "totalPendingAmount",
    label: "Total Pending Amount",
    type: "money",
    calculated: true,
  },
  {
    key: "guarantorContactNumber",
    label: "Guarantor Contact Number",
    type: "phone",
  },
];

const OVERDUE_OPTIONS = Array.from({ length: 21 }, (_, index) => `${index}.0`);

// Convert MongoDB dates to YYYY-MM-DD
function toDateInput(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Convert YYYY-MM-DD to DD-MM-YYYY
function displayDate(value) {
  if (!value) return "-";

  const parts = String(value).slice(0, 10).split("-");

  if (parts.length !== 3) return String(value);

  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

// Prepare customer data for editing
function prepareValues(customer) {
  const values = {};

  DETAIL_FIELDS.forEach((field) => {
    const value = customer?.[field.key];

    if (field.type === "date") {
      values[field.key] = toDateInput(value);
    } else {
      values[field.key] =
        value === undefined || value === null ? "" : String(value);
    }
  });

  return values;
}

// Format values for display
function displayValue(value, field) {
  if (value === undefined || value === null || value === "") {
    return "-";
  }

  if (field.type === "date") {
    return displayDate(value);
  }

  if (field.type === "money") {
    return `₹ ${Number(value).toLocaleString("en-IN")}`;
  }

  if (field.key === "tenure") {
    return `${value} months`;
  }

  return String(value);
}

function BrandHeader() {
  return (
    <View style={styles.header}>
      <View style={styles.brandMark}>
        <Text style={styles.brandMarkText}>VRVF</Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text style={styles.brandTitle}>VANAJA REDDY VEHICLE FINANCE</Text>
        <Text style={styles.brandSubtitle}>CUSTOMER MANAGEMENT</Text>
      </View>
    </View>
  );
}

// Reusable editable field
function EditableField({ field, value, onChange, error }) {
  const [showPicker, setShowPicker] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const handleDateChange = (event, selectedDate) => {
    setShowPicker(false);

    if (event.type === "set" && selectedDate) {
      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, "0");
      const day = String(selectedDate.getDate()).padStart(2, "0");

      onChange(`${year}-${month}-${day}`);
    }
  };

  const getKeyboard = () => {
    if (field.type === "phone") return "phone-pad";
    if (field.type === "integer") return "number-pad";
    if (field.type === "money" || field.type === "decimal") {
      return "decimal-pad";
    }
    return "default";
  };

  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.detailLabel}>{field.label}</Text>

      {field.calculated ? (
        <View style={[styles.input, styles.calculatedInput]}>
          <Text style={styles.calculatedText}>
            ₹ {Number(value || 0).toLocaleString("en-IN")}
          </Text>
        </View>
      ) : field.type === "date" ? (
        <>
          <TouchableOpacity
            style={[styles.input, styles.dateInput, error && styles.inputError]}
            onPress={() => setShowPicker(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.inputText}>
              {value ? displayDate(value) : `Select ${field.label}`}
            </Text>
            <Text style={{ fontSize: 18 }}>📅</Text>
          </TouchableOpacity>

          {showPicker && (
            <DateTimePicker
              value={
                value
                  ? new Date(
                      Number(value.split("-")[0]),
                      Number(value.split("-")[1]) - 1,
                      Number(value.split("-")[2])
                    )
                  : new Date()
              }
              mode="date"
              display="default"
              onChange={handleDateChange}
            />
          )}
        </>
      ) : field.type === "select" ? (
        <>
          <TouchableOpacity
            style={[styles.input, styles.dateInput, error && styles.inputError]}
            onPress={() => setShowOptions(true)}
          >
            <Text style={styles.inputText}>
              {value || "Select overdue installment"}
            </Text>
            <Text style={styles.selectChevron}>▾</Text>
          </TouchableOpacity>

          <Modal
            visible={showOptions}
            transparent
            animationType="fade"
            onRequestClose={() => setShowOptions(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.optionsCard}>
                <Text style={styles.optionsTitle}>
                  Select Overdue Installment
                </Text>

                <ScrollView style={{ maxHeight: 350 }}>
                  {OVERDUE_OPTIONS.map((option) => (
                    <TouchableOpacity
                      key={option}
                      style={[
                        styles.optionItem,
                        value === option && styles.selectedOption,
                      ]}
                      onPress={() => {
                        onChange(option);
                        setShowOptions(false);
                      }}
                    >
                      <Text style={styles.optionText}>{option}</Text>
                      {value === option && (
                        <Text style={styles.optionCheck}>✓</Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <TouchableOpacity
                  style={styles.cancelOptionsButton}
                  onPress={() => setShowOptions(false)}
                >
                  <Text style={styles.cancelOptionsText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        </>
      ) : (
        <TextInput
          value={value}
          onChangeText={(text) => {
            if (field.type === "vehicle") {
              onChange(text.replace(/[^a-zA-Z0-9]/g, "").toUpperCase());
            } else if (
              field.type === "phone" ||
              field.type === "integer" ||
              field.type === "money" ||
              field.type === "decimal"
            ) {
              onChange(
                field.type === "decimal"
                  ? text.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1")
                  : text.replace(/[^0-9]/g, "")
              );
            } else {
              onChange(text);
            }
          }}
          keyboardType={getKeyboard()}
          autoCapitalize={field.type === "vehicle" ? "characters" : "words"}
          placeholder={`Enter ${field.label}`}
          placeholderTextColor="#9AA3B2"
          style={[styles.input, error && styles.inputError]}
        />
      )}

      {!!error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

export default function CustomerDetailsScreen({
  customerId,
  onBack,
  readOnly = false,
}) {
  const [customer, setCustomer] = useState(null);
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [selectedDocument, setSelectedDocument] = useState(null);

  const loadCustomer = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getCustomer(customerId);

      if (!data) {
        throw new Error("Customer details not found.");
      }

      setCustomer(data);
      setValues(prepareValues(data));
      setSelectedDocument(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load customer details."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomer();
  }, [customerId]);

  // Update a field and calculate pending amount
  const updateField = (key, value) => {
    setValues((previous) => {
      const next = { ...previous, [key]: value };

      if (key === "openingOverdueAmount" || key === "currentMonthEmi") {
        next.totalPendingAmount = String(
          Number(next.openingOverdueAmount || 0) +
            Number(next.currentMonthEmi || 0)
        );
      }

      return next;
    });

    setErrors((previous) => ({
      ...previous,
      [key]: "",
      totalPendingAmount: "",
    }));
  };

  // Validate before updating
  const validateForm = () => {
    const nextErrors = {};

    DETAIL_FIELDS.forEach((field) => {
      const value = String(values[field.key] ?? "").trim();

      if (!value) {
        nextErrors[field.key] = `${field.label} is required.`;
      }
    });

    ["contactNumber", "guarantorContactNumber"].forEach((key) => {
      if (!/^\d{10}$/.test(values[key] || "")) {
        nextErrors[key] = "Enter a valid 10-digit mobile number.";
      }
    });

    if (values.vehicleNumber && !/^[A-Z0-9]+$/.test(values.vehicleNumber)) {
      nextErrors.vehicleNumber = "Enter a valid vehicle number.";
    }

    ["agreementDate", "emiStartDate", "dueDate"].forEach((key) => {
      const value = values[key];

      if (value) {
        const [year, month, day] = value.split("-").map(Number);
        const date = new Date(year, month - 1, day);

        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
          date.getFullYear() !== year ||
          date.getMonth() !== month - 1 ||
          date.getDate() !== day
        ) {
          nextErrors[key] = "Enter a valid date.";
        }
      }
    });

    if (
      values.agreementDate &&
      values.emiStartDate &&
      values.emiStartDate <= values.agreementDate
    ) {
      nextErrors.emiStartDate = "EMI Start Date must be after Agreement Date.";
    }

    if (
      values.agreementDate &&
      values.dueDate &&
      values.dueDate <= values.agreementDate
    ) {
      nextErrors.dueDate = "Due Date must be after Agreement Date.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  // Save customer changes
  const handleSave = async () => {
    if (readOnly) return;
    if (saving) return;

    if (!validateForm()) {
      Alert.alert(
        "Invalid Information",
        "Please correct the highlighted fields."
      );
      return;
    }

    try {
      setSaving(true);

      const updated = await updateCustomer(
        {
          ...values,
          _id: customer._id,
        },
        selectedDocument
      );

      setCustomer({
        ...updated,
        payments: updated.payments ?? customer.payments,
      });

      setValues(prepareValues(updated));
      setSelectedDocument(null);
      setEditing(false);
      setErrors({});

      Alert.alert("Success", "Customer details updated successfully.");
    } catch (err) {
      Alert.alert(
        "Update Failed",
        err.response?.data?.message ||
          err.response?.data?.errors?.join("\n") ||
          err.message ||
          "Unable to update customer."
      );
    } finally {
      setSaving(false);
    }
  };

  // Cancel editing
  const handleCancelEdit = () => {
    Alert.alert("Discard Changes?", "All unsaved changes will be discarded.", [
      { text: "Continue Editing", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: () => {
          setValues(prepareValues(customer));
          setSelectedDocument(null);
          setErrors({});
          setEditing(false);
        },
      },
    ]);
  };

  // View existing PDF
  const openCustomerPDF = async () => {
    try {
      const signedUrl = await getCustomerDocumentUrl(customerId);
      await Linking.openURL(signedUrl);
    } catch (err) {
      Alert.alert(
        "Unable to Open PDF",
        err.response?.data?.message ||
          "Unable to open customer PDF. Please try again."
      );
    }
  };

  // Upload PDF / replace existing PDF
  const handlePickPDF = async () => {
    try {
      if (readOnly) return;
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.length) return;

      const file = result.assets[0];

      if (
        file.mimeType !== "application/pdf" &&
        !file.name?.toLowerCase().endsWith(".pdf")
      ) {
        Alert.alert("Invalid File", "Please select a PDF file only.");
        return;
      }

      if (file.size && file.size > 10 * 1024 * 1024) {
        Alert.alert("File Too Large", "PDF size must not exceed 10 MB.");
        return;
      }

      const document = {
        uri: file.uri,
        name: file.name,
        mimeType: "application/pdf",
        size: file.size,
      };

      // While editing, attach PDF to the pending customer update
      if (editing) {
        setSelectedDocument(document);
        Alert.alert(
          "PDF Selected",
          `${file.name} will be uploaded when you save the customer details.`
        );
        return;
      }

      // In viewing mode, upload immediately using existing saved values
      Alert.alert(
        customer.document?.filePath
          ? "Replace Existing PDF?"
          : "Upload Customer PDF?",
        "Do you want to upload this PDF document?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Upload",
            onPress: async () => {
              try {
                setSaving(true);

                const updated = await updateCustomer(
                  {
                    ...prepareValues(customer),
                    _id: customer._id,
                  },
                  document
                );

                setCustomer({
                  ...updated,
                  payments: updated.payments ?? customer.payments,
                });

                setValues(prepareValues(updated));

                Alert.alert("Success", "Customer PDF uploaded successfully.");
              } catch (err) {
                Alert.alert(
                  "Upload Failed",
                  err.response?.data?.message ||
                    err.message ||
                    "Unable to upload PDF."
                );
              } finally {
                setSaving(false);
              }
            },
          },
        ]
      );
    } catch (err) {
      Alert.alert(
        "Document Selection Error",
        err.message || "Unable to select PDF."
      );
    }
  };

  // Permanently delete customer
  const handleDeleteCustomer = () => {
    if (readOnly) return;
    Alert.alert(
      "Permanently Delete Customer?",
      `Are you sure you want to permanently delete ${customer?.name} (Document No: ${customer?.documentNumber})?\n\nThis action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Permanently",
          style: "destructive",
          onPress: async () => {
            try {
              setLoading(true);

              await deleteCustomer(customerId);

              Alert.alert(
                "Customer Deleted",
                "Customer details have been permanently deleted.",
                [{ text: "OK", onPress: onBack }]
              );
            } catch (err) {
              setLoading(false);

              Alert.alert(
                "Delete Failed",
                err.response?.data?.message || "Unable to delete customer."
              );
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
        <StatusBar backgroundColor={COLORS.navy} barStyle="light-content" />
        <BrandHeader />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.gold} />
          <Text style={styles.message}>Loading customer details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
        <StatusBar backgroundColor={COLORS.navy} barStyle="light-content" />
        <BrandHeader />
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.primaryButton} onPress={loadCustomer}>
            <Text style={styles.buttonText}>Retry</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onBack} style={{ marginTop: 15 }}>
            <Text style={{ color: COLORS.blue }}>Back to search</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <StatusBar
        backgroundColor={COLORS.navy}
        barStyle="light-content"
        translucent={false}
      />

      <BrandHeader />

      <View style={styles.titleBar}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Customer Details</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.contentArea}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* CUSTOMER BANNER */}
          <View style={styles.customerBanner}>
            <Text style={styles.customerName}>{customer.name}</Text>

            <Text style={styles.documentNumber}>
              Document No: {customer.documentNumber}
            </Text>

            <Text style={styles.vehicleNumber}>
              Vehicle: {customer.vehicleNumber}
            </Text>
          </View>

          {/* CUSTOMER INFORMATION */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Customer Information</Text>

              {!readOnly && !editing && (
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => {
                    if (!readOnly) setEditing(true);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.editButtonText}>✎ Edit</Text>
                </TouchableOpacity>
              )}
            </View>

            {DETAIL_FIELDS.map((field) =>
              editing ? (
                <EditableField
                  key={field.key}
                  field={field}
                  value={values[field.key]}
                  onChange={(value) => updateField(field.key, value)}
                  error={errors[field.key]}
                />
              ) : (
                <View key={field.key} style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{field.label}</Text>
                  <Text style={styles.detailValue}>
                    {displayValue(customer[field.key], field)}
                  </Text>
                </View>
              )
            )}

            {/* PDF DOCUMENT SECTION */}
            <View style={styles.pdfSection}>
              <Text style={styles.pdfSectionTitle}>Customer Document</Text>

              {customer?.document?.filePath ? (
                <View style={styles.existingFile}>
                  <Text style={styles.fileName}>
                    📄 {customer.document.fileName || "Customer PDF"}
                  </Text>

                  <TouchableOpacity
                    style={styles.viewPdfButton}
                    onPress={openCustomerPDF}
                    disabled={saving}
                  >
                    <Text style={styles.viewPdfText}>View PDF</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={styles.noDocumentText}>
                  No PDF document uploaded.
                </Text>
              )}

              {!readOnly && (
                <>
                  {selectedDocument && (
                    <Text style={styles.selectedFileText}>
                      Selected: {selectedDocument.name}
                    </Text>
                  )}

                  <TouchableOpacity
                    style={styles.uploadButton}
                    onPress={handlePickPDF}
                    disabled={saving}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.uploadButtonText}>
                      {customer?.document?.filePath
                        ? "⇧ Replace / Upload New PDF"
                        : "＋ Upload PDF Document"}
                    </Text>
                  </TouchableOpacity>

                  <Text style={styles.pdfHint}>
                    PDF only • Maximum file size 10 MB
                  </Text>
                </>
              )}
            </View>

            {/* EDIT ACTIONS */}
            {!readOnly && editing && (
              <View style={styles.editActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleCancelEdit}
                  disabled={saving}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.saveButton, saving && { opacity: 0.6 }]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.saveButtonText}>Save Changes</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* DELETE CUSTOMER */}
            {!readOnly && !editing && (
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={handleDeleteCustomer}
                activeOpacity={0.8}
              >
                <Text style={styles.deleteButtonText}>
                  🗑 Delete Customer Permanently
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.footer}>VRVF • Vanaja Reddy Vehicle Finance</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: COLORS.navy,
  },

  header: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 20,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.gold,
  },

  brandMark: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center",
  },

  brandMarkText: {
    color: COLORS.navy,
    fontSize: 19,
    fontWeight: "900",
    letterSpacing: -1,
  },

  brandTitle: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.6,
  },

  brandSubtitle: {
    color: COLORS.goldLight,
    fontSize: 9,
    letterSpacing: 2,
    marginTop: 4,
    fontWeight: "700",
  },

  titleBar: {
    backgroundColor: COLORS.navy2,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 13,
  },

  backButton: {
    paddingRight: 15,
  },

  backText: {
    color: COLORS.white,
    fontSize: 35,
    lineHeight: 38,
  },

  title: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: "800",
  },

  contentArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  content: {
    padding: 16,
    paddingBottom: 35,
  },

  customerBanner: {
    backgroundColor: COLORS.navy2,
    borderRadius: 15,
    padding: 19,
    marginBottom: 16,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.gold,
  },

  customerName: {
    color: COLORS.white,
    fontSize: 21,
    fontWeight: "900",
  },

  documentNumber: {
    color: COLORS.goldLight,
    fontSize: 14,
    fontWeight: "800",
    marginTop: 9,
  },

  vehicleNumber: {
    color: COLORS.white,
    fontSize: 13,
    marginTop: 5,
  },

  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    paddingHorizontal: 16,
    paddingTop: 17,
    paddingBottom: 18,
    borderWidth: 1,
    borderColor: "#E8ECF2",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  sectionTitle: {
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: "900",
  },

  editButton: {
    backgroundColor: "#FFF5D9",
    borderColor: COLORS.gold,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },

  editButtonText: {
    color: COLORS.navy,
    fontWeight: "800",
    fontSize: 14,
  },

  detailRow: {
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#EDF0F5",
  },

  detailLabel: {
    color: COLORS.muted,
    fontSize: 13,
    marginBottom: 6,
  },

  detailValue: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "700",
  },

  fieldWrap: {
    marginBottom: 15,
  },

  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    color: COLORS.text,
    backgroundColor: "#FCFDFE",
    fontSize: 15,
  },

  inputText: {
    color: COLORS.text,
    fontSize: 14,
  },

  dateInput: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  calculatedInput: {
    backgroundColor: "#EEF2F8",
    justifyContent: "center",
  },

  calculatedText: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "900",
  },

  inputError: {
    borderColor: COLORS.red,
    backgroundColor: "#FFF9F9",
  },

  errorText: {
    color: COLORS.red,
    fontSize: 11,
    marginTop: 5,
  },

  selectChevron: {
    color: COLORS.navy,
    fontSize: 22,
    fontWeight: "700",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 28,
  },

  optionsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 18,
  },

  optionsTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 12,
  },

  optionItem: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF1F5",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  selectedOption: {
    backgroundColor: "#FFF7DF",
  },

  optionText: {
    color: COLORS.text,
    fontSize: 15,
  },

  optionCheck: {
    color: "#967018",
    fontSize: 18,
    fontWeight: "900",
  },

  cancelOptionsButton: {
    alignSelf: "flex-end",
    padding: 12,
  },

  cancelOptionsText: {
    color: COLORS.navy,
    fontWeight: "800",
  },

  pdfSection: {
    marginTop: 20,
    padding: 14,
    backgroundColor: "#F7F9FC",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  pdfSectionTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 12,
  },

  existingFile: {
    backgroundColor: "#EAF4EC",
    borderRadius: 9,
    padding: 12,
    marginBottom: 12,
  },

  fileName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 10,
  },

  viewPdfButton: {
    backgroundColor: COLORS.navy,
    padding: 11,
    borderRadius: 8,
    alignItems: "center",
  },

  viewPdfText: {
    color: COLORS.white,
    fontWeight: "800",
  },

  noDocumentText: {
    color: COLORS.muted,
    fontSize: 13,
    marginBottom: 12,
  },

  selectedFileText: {
    color: COLORS.green,
    fontSize: 12,
    marginBottom: 10,
    fontWeight: "700",
  },

  uploadButton: {
    minHeight: 48,
    borderWidth: 1.5,
    borderColor: COLORS.navy,
    borderStyle: "dashed",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.white,
    paddingHorizontal: 8,
  },

  uploadButtonText: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "800",
  },

  pdfHint: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 8,
    textAlign: "center",
  },

  editActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },

  cancelButton: {
    flex: 1,
    backgroundColor: "#E9EDF4",
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: "center",
  },

  cancelButtonText: {
    color: COLORS.navy,
    fontWeight: "800",
    fontSize: 14,
  },

  saveButton: {
    flex: 1.5,
    backgroundColor: COLORS.navy,
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  saveButtonText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 14,
  },

  deleteButton: {
    backgroundColor: COLORS.red,
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 20,
  },

  deleteButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "800",
  },

  footer: {
    textAlign: "center",
    color: "#9AA3B2",
    fontSize: 11,
    marginTop: 20,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
    backgroundColor: COLORS.background,
  },

  message: {
    color: COLORS.muted,
    marginTop: 12,
  },

  error: {
    color: COLORS.red,
    textAlign: "center",
    fontSize: 14,
  },

  primaryButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingHorizontal: 25,
    paddingVertical: 12,
    marginTop: 18,
  },

  buttonText: {
    color: COLORS.white,
    fontWeight: "800",
  },
});
