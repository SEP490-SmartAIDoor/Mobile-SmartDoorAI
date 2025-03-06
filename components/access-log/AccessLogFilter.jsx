import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Calendar } from "react-native-calendars";

const AccessLogFilter = ({
  visible,
  onClose,
  onApply,
  initialFilters = {
    timestamp: "",
    accessType: "ALL",
  },
}) => {
  const [filters, setFilters] = useState(initialFilters);
  const [showAccessTypeDropdown, setShowAccessTypeDropdown] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);

  // Format date to DD-MM-YYYY
  const formatDateToDDMMYYYY = (date) => {
    if (!date) return "";
    if (typeof date === "string") {
      if (date.includes("-")) {
        // Handle YYYY-MM-DD format from Calendar component
        const parts = date.split("-");
        if (parts.length === 3) {
          return `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
      }
      return date;
    }
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  // Apply filters and close modal
  const handleApply = () => {
    onApply({
      ...filters,
      timestamp: filters.timestamp ? new Date(filters.timestamp) : null,
    });
    onClose();
  };

  // Reset filters
  const handleReset = () => {
    setFilters({
      timestamp: "",
      accessType: "ALL",
    });
    setShowCalendar(false);
    setShowAccessTypeDropdown(false);
  };

  // Get current date YYYY-MM-DD for marking current date
  const getCurrentDate = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Create marking object for calendar
  const getMarkedDates = () => {
    const markedDates = {};

    // Mark today's date
    markedDates[getCurrentDate()] = {
      marked: true,
      dotColor: "#4CAF50",
    };

    // Mark selected date
    if (filters.timestamp) {
      let dateString = filters.timestamp;
      if (typeof filters.timestamp === "object") {
        // If it's a Date object, format it
        const date = filters.timestamp;
        dateString = `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      }

      markedDates[dateString] = {
        ...markedDates[dateString],
        selected: true,
        selectedColor: "#e63946",
      };
    }

    return markedDates;
  };

  // Render access type option
  const renderAccessTypeOption = (type, label, icon) => (
    <TouchableOpacity
      className="py-2.5 px-4 flex-row items-center border-b border-gray-800"
      onPress={() => {
        setFilters({ ...filters, accessType: type });
        setShowAccessTypeDropdown(false);
      }}
    >
      <View
        className={`w-8 h-8 rounded-full ${
          type === "ENTRY"
            ? "bg-green-900"
            : type === "EXIT"
            ? "bg-red-900"
            : "bg-gray-700"
        } bg-opacity-20 items-center justify-center mr-3`}
      >
        <Ionicons
          name={icon}
          size={16}
          color={
            type === "ENTRY" ? "#4CAF50" : type === "EXIT" ? "#e63946" : "#fff"
          }
        />
      </View>
      <Text
        className={`${
          filters.accessType === type
            ? "text-white font-medium"
            : "text-gray-300"
        }`}
      >
        {label}
      </Text>

      {filters.accessType === type && (
        <View className="ml-auto">
          <Ionicons name="checkmark" size={18} color="#e63946" />
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <Modal
      transparent={true}
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View className="flex-1 bg-black bg-opacity-80 justify-center items-center">
          <TouchableWithoutFeedback onPress={() => {}}>
            <View className="w-[90%] bg-[#121212] rounded-2xl">
              {/* Header */}
              <View className="flex-row justify-between items-center p-4 border-b border-gray-800">
                <View className="flex-row items-center">
                  <View className="h-5 w-1 bg-[#e63946] rounded-full mr-2" />
                  <Text className="text-white text-lg font-medium">
                    Bộ lọc dữ liệu
                  </Text>
                </View>
                <TouchableOpacity
                  className="h-8 w-8 bg-gray-800 rounded-full items-center justify-center"
                  onPress={onClose}
                >
                  <Ionicons name="close" size={18} color="#CDCDE0" />
                </TouchableOpacity>
              </View>

              <View className="p-4">
                {/* Date Picker */}
                <Text className="text-gray-400 text-xs mb-2">
                  CHỌN THỜI GIAN
                </Text>
                <TouchableOpacity
                  className="bg-[#1a1a1a] p-3 border border-gray-800 rounded-xl flex-row items-center mb-4"
                  onPress={() => setShowCalendar(!showCalendar)}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color="#e63946"
                    className="mr-2"
                  />
                  <Text className="text-white flex-1 ml-2">
                    {filters.timestamp
                      ? formatDateToDDMMYYYY(filters.timestamp)
                      : "Chọn ngày"}
                  </Text>
                  <Ionicons
                    name={showCalendar ? "chevron-up" : "chevron-down"}
                    size={18}
                    color="#CDCDE0"
                  />
                </TouchableOpacity>

                {showCalendar && (
                  <View className="bg-[#1a1a1a] rounded-xl p-2 mb-4 overflow-hidden">
                    <Calendar
                      onDayPress={(day) => {
                        setFilters({ ...filters, timestamp: day.dateString });
                        setShowCalendar(false);
                      }}
                      markedDates={getMarkedDates()}
                      theme={{
                        backgroundColor: "#1a1a1a",
                        calendarBackground: "#1a1a1a",
                        textSectionTitleColor: "#fff",
                        todayTextColor: "#4CAF50",
                        dayTextColor: "#fff",
                        textDisabledColor: "#666",
                        monthTextColor: "#fff",
                        indicatorColor: "#e63946",
                        textDayFontWeight: "300",
                        textMonthFontWeight: "bold",
                        textDayHeaderFontWeight: "500",
                        selectedDayBackgroundColor: "#e63946",
                        selectedDayTextColor: "#fff",
                        arrowColor: "#e63946",
                      }}
                    />
                  </View>
                )}

                {/* Access Type Filter */}
                <Text className="text-gray-400 text-xs mb-2">
                  LOẠI TRUY CẬP
                </Text>
                <View className="relative mb-4">
                  <TouchableOpacity
                    className="bg-[#1a1a1a] p-3 border border-gray-800 rounded-xl flex-row items-center"
                    onPress={() =>
                      setShowAccessTypeDropdown(!showAccessTypeDropdown)
                    }
                  >
                    <View
                      className={`w-8 h-8 rounded-full ${
                        filters.accessType === "ENTRY"
                          ? "bg-green-900"
                          : filters.accessType === "EXIT"
                          ? "bg-red-900"
                          : "bg-gray-700"
                      } bg-opacity-20 items-center justify-center mr-2`}
                    >
                      <Ionicons
                        name={
                          filters.accessType === "ENTRY"
                            ? "log-in-outline"
                            : filters.accessType === "EXIT"
                            ? "log-out-outline"
                            : "git-commit-outline"
                        }
                        size={16}
                        color={
                          filters.accessType === "ENTRY"
                            ? "#4CAF50"
                            : filters.accessType === "EXIT"
                            ? "#e63946"
                            : "#fff"
                        }
                      />
                    </View>
                    <Text className="text-white flex-1 ml-1">
                      {filters.accessType === "ALL"
                        ? "Tất cả loại truy cập"
                        : filters.accessType === "ENTRY"
                        ? "Chỉ truy cập vào"
                        : "Chỉ truy cập ra"}
                    </Text>
                    <Ionicons
                      name={
                        showAccessTypeDropdown ? "chevron-up" : "chevron-down"
                      }
                      size={18}
                      color="#CDCDE0"
                    />
                  </TouchableOpacity>

                  {showAccessTypeDropdown && (
                    <View className="absolute top-full left-0 right-0 mt-1 bg-[#1a1a1a] rounded-xl border border-gray-800 z-50 dùng overflow: visible">
                      {renderAccessTypeOption(
                        "ALL",
                        "Tất cả loại truy cập",
                        "git-commit-outline"
                      )}
                      {renderAccessTypeOption(
                        "ENTRY",
                        "Chỉ truy cập vào",
                        "log-in-outline"
                      )}
                      {renderAccessTypeOption(
                        "EXIT",
                        "Chỉ truy cập ra",
                        "log-out-outline"
                      )}
                    </View>
                  )}
                </View>
              </View>

              {/* Footer buttons */}
              <View className="flex-row justify-between px-4 py-4 mt-2 border-t border-gray-800">
                <TouchableOpacity
                  className="bg-[#1a1a1a] py-3 px-5 rounded-xl border border-gray-800 flex-row items-center"
                  onPress={handleReset}
                >
                  <Ionicons
                    name="refresh"
                    size={18}
                    color="white"
                    className="mr-2"
                  />
                  <Text className="text-white font-medium ml-1">Đặt lại</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  className="bg-[#e63946] py-3 px-5 rounded-xl flex-row items-center"
                  onPress={handleApply}
                >
                  <Ionicons
                    name="checkmark-circle"
                    size={18}
                    color="white"
                    className="mr-2"
                  />
                  <Text className="text-white font-medium ml-1">Áp dụng</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default AccessLogFilter;
