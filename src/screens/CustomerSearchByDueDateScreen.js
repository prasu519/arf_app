import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";

// We will add this API function in the next step
import { searchCustomersByDueDate } from "../services/api";

const COLORS = {
  navy: "#07143D",
  gold: "#D9A928",
  goldLight: "#F4D77C",
  background: "#F4F6FA",
  white: "#FFFFFF",
  text: "#172033",
  muted: "#6B7280",
  green: "#16834A",
  red: "#C62828",
};

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function displayDate(date) {
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function CustomerSearchByDueDateScreen({
  onBack,
  onSelectCustomer,
}) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  const findCustomers = async () => {
    try {
      setLoading(true);
      setError("");
      setSearched(true);
      setCustomers([]);

      const result = await searchCustomersByDueDate(formatDate(selectedDate));

      setCustomers(Array.isArray(result) ? result : result.customers || []);
    } catch (err) {
      console.log("Due date search error:", err.response?.data || err.message);
      setError(
        err.response?.data?.message ||
          "Unable to fetch customers. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const renderCustomer = ({ item }) => (
    <TouchableOpacity
      style={styles.customerCard}
      activeOpacity={0.85}
      onPress={() => onSelectCustomer(item)}
    >
      <View style={styles.customerInfo}>
        <Text style={styles.customerName}>{item.name}</Text>

        <Text style={styles.customerDetail}>
          Document No: {item.documentNumber}
        </Text>

        <Text style={styles.customerDetail}>Vehicle: {item.vehicleNumber}</Text>

        <Text style={styles.customerDetail}>Contact: {item.contactNumber}</Text>
      </View>

      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>

        <View>
          <Text style={styles.headerTitle}>Customer Search by Due date</Text>
          <Text style={styles.headerSubtitle}>
            Find customers by EMI due date
          </Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.searchCard}>
          <Text style={styles.label}>SELECT DUE DATE</Text>

          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={styles.calendarIcon}>▦</Text>

            <Text style={styles.dateText}>{displayDate(selectedDate)}</Text>

            <Text style={styles.changeText}>Change</Text>
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={selectedDate}
              mode="date"
              display="default"
              onChange={(event, date) => {
                setShowDatePicker(false);

                if (date) {
                  setSelectedDate(date);
                }
              }}
            />
          )}

          <TouchableOpacity
            style={styles.findButton}
            onPress={findCustomers}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.findButtonText}>Find Customers</Text>
            )}
          </TouchableOpacity>
        </View>

        {searched && !loading && !error && (
          <Text style={styles.resultCount}>
            {customers.length} customer(s) found
          </Text>
        )}

        {!!error && <Text style={styles.errorText}>{error}</Text>}

        {!loading && searched && !error && customers.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>⌕</Text>
            <Text style={styles.emptyTitle}>No Customers Found</Text>
            <Text style={styles.emptyText}>
              No customers have a due date matching {displayDate(selectedDate)}.
            </Text>
          </View>
        )}

        <FlatList
          data={customers}
          renderItem={renderCustomer}
          keyExtractor={(item) => item._id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 18,
    paddingVertical: 18,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 3,
    borderBottomColor: COLORS.gold,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#FFFFFF20",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },

  backText: {
    color: COLORS.white,
    fontSize: 34,
    lineHeight: 38,
  },

  headerTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "900",
  },

  headerSubtitle: {
    color: COLORS.goldLight,
    fontSize: 11,
    marginTop: 4,
  },

  content: {
    flex: 1,
    padding: 18,
  },

  searchCard: {
    backgroundColor: COLORS.white,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E4E8F0",
    elevation: 3,
  },

  label: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.2,
    marginBottom: 12,
  },

  dateButton: {
    minHeight: 55,
    borderWidth: 1,
    borderColor: "#DCE2EC",
    borderRadius: 11,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
  },

  calendarIcon: {
    fontSize: 24,
    color: COLORS.navy,
    marginRight: 10,
  },

  dateText: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "700",
  },

  changeText: {
    color: "#9A7A2A",
    fontWeight: "800",
    fontSize: 12,
  },

  findButton: {
    backgroundColor: COLORS.navy,
    minHeight: 52,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 17,
  },

  findButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "900",
  },

  resultCount: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "900",
    marginTop: 22,
    marginBottom: 12,
  },

  customerCard: {
    backgroundColor: COLORS.white,
    borderRadius: 13,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E4E8F0",
    borderLeftWidth: 4,
    borderLeftColor: COLORS.gold,
    elevation: 2,
  },

  customerInfo: {
    flex: 1,
  },

  customerName: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 7,
  },

  customerDetail: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4,
  },

  arrow: {
    color: COLORS.navy,
    fontSize: 30,
    fontWeight: "700",
    marginLeft: 10,
  },

  listContent: {
    paddingBottom: 20,
  },

  emptyContainer: {
    alignItems: "center",
    padding: 30,
    marginTop: 25,
    backgroundColor: COLORS.white,
    borderRadius: 15,
  },

  emptyIcon: {
    fontSize: 42,
    color: COLORS.muted,
  },

  emptyTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "900",
    marginTop: 10,
  },

  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 7,
  },

  errorText: {
    color: COLORS.red,
    fontSize: 13,
    marginTop: 15,
  },
});
