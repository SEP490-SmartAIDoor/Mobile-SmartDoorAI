import React, { useEffect, useState, useCallback, useMemo } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  StyleSheet,
  ScrollView,
  StatusBar,
  Alert,
  FlatList,
  Image,
} from "react-native";
import { Calendar, LocaleConfig } from "react-native-calendars";
import {
  getEmployeeSchedules,
  getEmployeeScheduleById,
} from "../../lib/employee-schedule-api";
import { format, parseISO, isSameDay } from "date-fns";
import { viVN } from "date-fns/locale";
import { icons } from "../../constants";
import { useRouter } from "expo-router";

// Configure Vietnamese locale for Calendar
LocaleConfig.locales["vi"] = {
  monthNames: [
    "Tháng 1",
    "Tháng 2",
    "Tháng 3",
    "Tháng 4",
    "Tháng 5",
    "Tháng 6",
    "Tháng 7",
    "Tháng 8",
    "Tháng 9",
    "Tháng 10",
    "Tháng 11",
    "Tháng 12",
  ],
  monthNamesShort: [
    "Th.1",
    "Th.2",
    "Th.3",
    "Th.4",
    "Th.5",
    "Th.6",
    "Th.7",
    "Th.8",
    "Th.9",
    "Th.10",
    "Th.11",
    "Th.12",
  ],
  dayNames: [
    "Chủ nhật",
    "Thứ hai",
    "Thứ ba",
    "Thứ tư",
    "Thứ năm",
    "Thứ sáu",
    "Thứ bảy",
  ],
  dayNamesShort: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"],
};
LocaleConfig.locales["vi"].dayNamesShort = [
  "CN",
  "T2",
  "T3",
  "T4",
  "T5",
  "T6",
  "T7",
];

// Schedule types based on the enum
const SCHEDULE_TYPES = {
  REGULAR: "REGULAR",
  OVERTIME: "OVERTIME",
  TEMPORARY: "TEMPORARY",
};

// View modes for the schedule
const VIEW_MODES = {
  CALENDAR: "Lịch",
  AGENDA: "Chương trình",
  LIST: "Danh sách",
};

// Helper function to format time from TimeSpan
const formatTime = (timeString) => {
  if (!timeString) return "";
  // Handle .NET TimeSpan format "hh:mm:ss"
  const parts = timeString.split(":");
  if (parts.length >= 2) {
    return `${parts[0]}:${parts[1]}`;
  }
  return timeString;
};

// Helper function to safely parse ISO dates
const safeParseISO = (dateString) => {
  try {
    if (!dateString) return new Date();
    return parseISO(dateString);
  } catch (error) {
    console.error("Error parsing date:", dateString, error);
    return new Date();
  }
};

const formatVietnameseDate = (date) => {
  if (!date) return "Không xác định";
  const formattedDate = format(safeParseISO(date), "cccc, dd MMMM yyyy", {
    locale: viVN,
  });
  return formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);
};

const translateScheduleType = (type) => {
  const types = {
    [SCHEDULE_TYPES.REGULAR]: "Thường xuyên",
    [SCHEDULE_TYPES.OVERTIME]: "Làm thêm giờ",
    [SCHEDULE_TYPES.TEMPORARY]: "Tạm thời",
  };
  return types[type] || "Không xác định";
};

// Get schedule type color
const getScheduleTypeColor = (type) => {
  switch (type) {
    case SCHEDULE_TYPES.REGULAR:
      return "#4CAF50"; // Green
    case SCHEDULE_TYPES.TEMPORARY:
      return "#FF9800"; // Orange
    case SCHEDULE_TYPES.OVERTIME:
      return "#2196F3"; // Blue
    default:
      return "#757575"; // Gray
  }
};

export default function Schedule() {
  // Component state
  const [isMounted, setIsMounted] = useState(true);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(
    format(new Date(), "yyyy-MM-dd")
  );
  const router = useRouter();
  const [viewMode, setViewMode] = useState(VIEW_MODES.CALENDAR);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [error, setError] = useState(null);
  const [menuVisible, setMenuVisible] = useState(false);
  const [listFilter, setListFilter] = useState("all");
  const [viewTransitioning, setViewTransitioning] = useState(false);

  // Load schedules from API
  const loadSchedules = useCallback(async () => {
    if (!isMounted) return;

    let isActive = true;
    try {
      setError(null);
      setLoading(true);

      // Adjust date range based on requirements
      const startDate = new Date(
        new Date().getFullYear(),
        new Date().getMonth(),
        1
      );
      const endDate = new Date(
        new Date().getFullYear(),
        new Date().getMonth() + 1,
        0
      );

      const data = await getEmployeeSchedules(startDate, endDate);

      if (isActive && isMounted) {
        setSchedules(data || []);
      }
    } catch (err) {
      console.error("Failed to load schedules:", err);
      if (isActive && isMounted) {
        setError(err.message || "Không thể tải lịch làm việc");
        Alert.alert(
          "Lỗi",
          "Không thể tải lịch làm việc. Vui lòng thử lại sau."
        );
      }
    } finally {
      if (isActive && isMounted) {
        setLoading(false);
      }
    }

    return () => {
      isActive = false;
    };
  }, [isMounted]);

  // Component lifecycle management
  useEffect(() => {
    setIsMounted(true);

    // Load data when component mounts
    loadSchedules();

    // Cleanup when component unmounts
    return () => {
      setIsMounted(false);
    };
  }, [loadSchedules]);

  // Reset states when view mode changes
  useEffect(() => {
    if (!isMounted) return;

    // Skip during transitions to prevent state update conflicts
    if (viewTransitioning) return;

    // Reset filter for LIST view
    if (viewMode === VIEW_MODES.LIST) {
      setListFilter("all");
    }

    // Reset common states for all view changes
    setSelectedDate(format(new Date(), "yyyy-MM-dd"));
    setSelectedSchedule(null);
    setDetailModalVisible(false);
  }, [viewMode, isMounted, viewTransitioning]);

  // Marked dates for calendar
  const markedDates = useMemo(() => {
    const marked = {};
    schedules.forEach((schedule) => {
      if (schedule && schedule.timestamp) {
        const scheduleDate = format(
          safeParseISO(schedule.timestamp),
          "yyyy-MM-dd"
        );
        marked[scheduleDate] = {
          marked: true,
          dotColor: getScheduleTypeColor(schedule.scheduleType),
        };
      }
    });
  
    // Highlight selected date
    if (marked[selectedDate]) {
      marked[selectedDate] = {
        ...marked[selectedDate],
        selected: true,
        selectedColor: "#e63946",
      };
    } else {
      marked[selectedDate] = {
        selected: true,
        selectedColor: "#e63946",
      };
    }
  
    return marked;
  }, [schedules, selectedDate]);

  // Get schedules for selected date
  const selectedDateSchedules = useMemo(() => {
    return schedules.filter((schedule) => {
      if (!schedule || !schedule.timestamp) return false;

      try {
        const scheduleDate = safeParseISO(schedule.timestamp);
        return isSameDay(scheduleDate, safeParseISO(selectedDate));
      } catch (e) {
        console.error("Error comparing dates:", e);
        return false;
      }
    });
  }, [schedules, selectedDate]);

  // Get filtered schedules for list view
  const filteredSchedulesSorted = useMemo(() => {
    // Always start with a fresh copy of valid schedules
    let filteredSchedules = schedules.filter(
      (schedule) => schedule && schedule.timestamp
    );

    // Apply filter based on selected filter type
    switch (listFilter) {
      case "week": {
        // Create fresh date objects each time to avoid mutation issues
        const currentDate = new Date();
        const dayOfWeek = currentDate.getDay() || 7; // Convert Sunday (0) to 7
        const weekStart = new Date(currentDate);
        weekStart.setDate(currentDate.getDate() - dayOfWeek + 1); // Monday
        weekStart.setHours(0, 0, 0, 0);

        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6); // Sunday
        weekEnd.setHours(23, 59, 59, 999);

        filteredSchedules = filteredSchedules.filter((schedule) => {
          try {
            if (!schedule || !schedule.timestamp) return false;
            const scheduleDate = safeParseISO(schedule.timestamp);
            return scheduleDate >= weekStart && scheduleDate <= weekEnd;
          } catch (e) {
            console.error("Error filtering by week:", e);
            return false;
          }
        });
        break;
      }

      case "month": {
        const today = new Date();
        // Create fresh date objects to avoid mutation issues
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        const monthEnd = new Date(
          today.getFullYear(),
          today.getMonth() + 1,
          0,
          23,
          59,
          59,
          999
        );

        filteredSchedules = filteredSchedules.filter((schedule) => {
          try {
            if (!schedule || !schedule.timestamp) return false;
            const scheduleDate = safeParseISO(schedule.timestamp);
            return scheduleDate >= monthStart && scheduleDate <= monthEnd;
          } catch (e) {
            console.error("Error filtering by month:", e);
            return false;
          }
        });
        break;
      }

      default:
        // "all" filter, no additional filtering needed
        break;
    }

    // Safer sort with error handling
    return filteredSchedules.sort((a, b) => {
      try {
        if (!a.timestamp && !b.timestamp) return 0;
        if (!a.timestamp) return 1;
        if (!b.timestamp) return -1;
        return safeParseISO(a.timestamp) - safeParseISO(b.timestamp);
      } catch (e) {
        console.error("Error sorting schedules:", e);
        return 0;
      }
    });
  }, [schedules, listFilter]);

  // Load schedule details
  const loadScheduleDetails = async (scheduleId) => {
    if (!scheduleId || !isMounted) {
      console.warn(
        "Attempted to load schedule with undefined ID or unmounted component"
      );
      return;
    }

    let isActive = true;
    try {
      setLoading(true);
      const details = await getEmployeeScheduleById(scheduleId);

      if (isActive && isMounted) {
        if (details) {
          setSelectedSchedule(details);
          setDetailModalVisible(true);
        } else {
          Alert.alert("Thông báo", "Không tìm thấy chi tiết lịch làm việc");
          setSelectedSchedule(null);
        }
      }
    } catch (err) {
      console.error("Failed to load schedule details:", err);

      if (isActive && isMounted) {
        Alert.alert(
          "Lỗi",
          "Không thể tải chi tiết lịch làm việc. Vui lòng thử lại sau."
        );
        setSelectedSchedule(null);
      }
    } finally {
      if (isActive && isMounted) {
        setLoading(false);
      }
    }

    return () => {
      isActive = false;
    };
  };

  // Change view mode with safer transitions
  const changeViewMode = (mode) => {
    if (mode === viewMode) {
      setMenuVisible(false);
      return;
    }

    // Set transition flag to prevent state updates during transition
    setViewTransitioning(true);
    setMenuVisible(false);

    // Add a small delay for menu animation to complete
    setTimeout(() => {
      // Change view mode
      setViewMode(mode);

      // Reset necessary states for the new view
      setSelectedDate(format(new Date(), "yyyy-MM-dd"));
      if (mode === VIEW_MODES.LIST) {
        setListFilter("all");
      }
      setSelectedSchedule(null);
      setDetailModalVisible(false);

      // Clear transition flag after state updates
      setTimeout(() => {
        setViewTransitioning(false);
      }, 50);
    }, 100);
  };

  // Toggle menu
  const toggleMenu = () => {
    setMenuVisible(!menuVisible);
  };

  // Render a schedule item
  const renderScheduleItem = ({ item }) => {
    return (
      <TouchableOpacity
        style={styles.scheduleItem}
        onPress={() => {
          if (item.scheduleID) {
            loadScheduleDetails(item.scheduleID);
          } else {
            console.warn("Cannot load schedule details: missing ID");
          }
        }}
      >
        <View
          style={[
            styles.scheduleItemStrip,
            { backgroundColor: getScheduleTypeColor(item.scheduleType) },
          ]}
        />
        <View style={styles.scheduleItemContent}>
          <Text style={styles.scheduleItemTitle}>
            {item.title || "Không có tiêu đề"}
          </Text>
          <Text style={styles.scheduleItemTime}>
            {formatTime(item.startTime)} - {formatTime(item.endTime)}
          </Text>
          <Text style={styles.scheduleItemLocation} numberOfLines={1}>
            {item.locationAddress || "Chưa có địa điểm"}
          </Text>
        </View>
        <View style={styles.scheduleItemTypeContainer}>
          <View
            style={[
              styles.scheduleTypeBadge,
              { backgroundColor: getScheduleTypeColor(item.scheduleType) },
            ]}
          >
            <Text style={styles.scheduleTypeText}>
              {translateScheduleType(item.scheduleType)}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Render the appropriate content based on view mode
  const renderContent = () => {
    if (viewTransitioning) {
      return (
        <View style={{ flex: 1 }}>
          <ActivityIndicator size="large" color="#e63946" />
        </View>
      );
    }

    switch (viewMode) {
      case VIEW_MODES.CALENDAR:
        return (
          <View style={{ flex: 1 }} key="calendar-view">
            <Calendar
              // Customize calendar appearance
              theme={{
                backgroundColor: "#0a0a0a",
                calendarBackground: "#0a0a0a",
                textSectionTitleColor: "#cccccc",
                selectedDayBackgroundColor: "#e63946",
                selectedDayTextColor: "white",
                textMonthFontSize: 18,
                textDayFontSize: 16,
                textDayHeaderFontSize: 14,
                todayTextColor: "#e63946",
                dayTextColor: "white",
                textDisabledColor: "#666666",
                dotColor: "#e63946",
                selectedDotColor: "white",
                monthTextMarginTop: 8,
                arrowColor: "white",
                monthTextColor: "white",
              }}
              // Current date
              current={selectedDate}
              // Mark dates
              markedDates={markedDates}
              // Handle date selection
              onDayPress={(day) => {
                setSelectedDate(day.dateString);
                if (selectedDateSchedules.length > 0) {
                  loadScheduleDetails(selectedDateSchedules[0]?.scheduleID);
                }
              }}
              // Enable swipe
              enableSwipeMonths={true}
            />
          </View>
        );

      case VIEW_MODES.AGENDA:
        return (
          <View style={{ flex: 1 }} key="agenda-view">
            <View style={[styles.agendaDateHeader, { height: 60 }]}>
              <Text style={[styles.agendaDateText, { fontSize: 18 }]}>
                {format(safeParseISO(selectedDate), "cccc, dd/MM/yyyy", {
                  locale: viVN,
                })
                  .charAt(0)
                  .toUpperCase() +
                  format(safeParseISO(selectedDate), "cccc, dd/MM/yyyy", {
                    locale: viVN,
                  }).slice(1)}
              </Text>
            </View>

            {isMounted && selectedDateSchedules.length > 0 ? (
              <FlatList
                data={selectedDateSchedules}
                renderItem={renderScheduleItem}
                keyExtractor={(item, index) =>
                  item && item.scheduleID
                    ? `agenda-${item.scheduleID}`
                    : `agenda-${index}`
                }
                contentContainerStyle={styles.agendaList}
                initialNumToRender={10}
                maxToRenderPerBatch={5}
                windowSize={5}
                removeClippedSubviews={true}
              />
            ) : (
              <View style={styles.emptyAgenda}>
                <Text style={styles.emptyText}>
                  Không có lịch trình nào trong ngày này
                </Text>
              </View>
            )}
          </View>
        );

      case VIEW_MODES.LIST:
        return (
          <View style={{ flex: 1 }} key="list-view">
            {/* Filter buttons */}
            <View style={styles.listFilterContainer}>
              <TouchableOpacity
                style={[
                  styles.filterButton,
                  listFilter === "all" && styles.activeFilterButton,
                ]}
                onPress={() => setListFilter("all")}
              >
                <Text style={styles.filterButtonText}>Tất cả</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.filterButton,
                  listFilter === "week" && styles.activeFilterButton,
                ]}
                onPress={() => setListFilter("week")}
              >
                <Text style={styles.filterButtonText}>Tuần</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.filterButton,
                  listFilter === "month" && styles.activeFilterButton,
                ]}
                onPress={() => setListFilter("month")}
              >
                <Text style={styles.filterButtonText}>Tháng</Text>
              </TouchableOpacity>
            </View>

            {/* List header outside of FlatList */}
            <View style={styles.listHeader}>
              <Text style={styles.listHeaderText}>
                {listFilter === "week"
                  ? "Lịch trong tuần"
                  : listFilter === "month"
                  ? "Lịch trong tháng"
                  : "Tất cả các lịch"}
              </Text>
            </View>

            {isMounted && filteredSchedulesSorted.length > 0 ? (
              <FlatList
                data={filteredSchedulesSorted}
                renderItem={({ item }) => renderScheduleItem({ item })}
                keyExtractor={(item, index) =>
                  item && item.scheduleID
                    ? `list-${item.scheduleID}-${listFilter}`
                    : `list-${index}-${listFilter}`
                }
                contentContainerStyle={styles.listContainer}
                initialNumToRender={10}
                maxToRenderPerBatch={5}
                windowSize={5}
                removeClippedSubviews={true}
              />
            ) : (
              <View style={styles.emptyList}>
                <Text style={styles.emptyText}>
                  {listFilter === "week"
                    ? "Không có lịch làm việc trong tuần này"
                    : listFilter === "month"
                    ? "Không có lịch làm việc trong tháng này"
                    : "Không có lịch làm việc"}
                </Text>
              </View>
            )}
          </View>
        );

      default:
        return null;
    }
  };

  // Render schedule detail modal
  const renderScheduleDetailModal = () => (
    <Modal
      visible={detailModalVisible}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setDetailModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Chi tiết lịch làm việc</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setDetailModalVisible(false)}
            >
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>

          {selectedSchedule ? (
            <ScrollView style={styles.modalBody}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Tiêu đề:</Text>
                <Text style={styles.detailValue}>
                  {selectedSchedule.title || "Không có tiêu đề"}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Ngày chi tiết:</Text>
                <Text style={styles.detailValue}>
                  {selectedSchedule.timestamp
                    ? formatVietnameseDate(selectedSchedule.timestamp)
                    : "Không xác định"}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Thời gian:</Text>
                <Text style={styles.detailValue}>
                  {formatTime(selectedSchedule.startTime)} -{" "}
                  {formatTime(selectedSchedule.endTime)}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Loại lịch:</Text>
                <View
                  style={[
                    styles.scheduleTypeBadge,
                    {
                      backgroundColor: getScheduleTypeColor(
                        selectedSchedule.scheduleType
                      ),
                    },
                  ]}
                >
                  <Text style={styles.scheduleTypeText}>
                    {translateScheduleType(selectedSchedule.scheduleType)}
                  </Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Địa điểm:</Text>
                <Text style={styles.detailValue}>
                  {selectedSchedule.locationAddress || "Chưa có địa điểm"}
                </Text>
              </View>

              {selectedSchedule.startDate && selectedSchedule.endDate && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Thời gian hiệu lực:</Text>
                  <Text style={styles.detailValue}>
                    {format(
                      safeParseISO(selectedSchedule.startDate),
                      "dd MMMM yyyy"
                    )}{" "}
                    -{" "}
                    {format(
                      safeParseISO(selectedSchedule.endDate),
                      "dd MMMM yyyy"
                    )}
                  </Text>
                </View>
              )}
            </ScrollView>
          ) : (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#e63946" />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );

  // Custom active button style for menu
  const activeButtonStyle = (mode) => ({
    backgroundColor: viewMode === mode ? "#e63946" : "#2a2a2a",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    marginBottom: 10,
    alignItems: "center",
    width: "100%",
  });

  // If component is not mounted, don't render anything
  if (!isMounted) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#0a0a0a" barStyle="light-content" />

      {/* Header with view title and menu button */}
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Image
            source={
              icons.arrowleft || require("../../assets/icons/arrow-left.png")
            }
            style={styles.backIcon}
            resizeMode="contain"
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{viewMode}</Text>
        <TouchableOpacity style={styles.menuButton} onPress={toggleMenu}>
          <Image
            source={icons.menu || require("../../assets/icons/menu.png")}
            style={styles.menuIcon}
            resizeMode="contain"
          />
        </TouchableOpacity>
      </View>

      {/* Menu Dropdown */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={menuVisible}
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity
          style={styles.menuOverlay}
          activeOpacity={1}
          onPress={() => setMenuVisible(false)}
        >
          <View style={styles.menuContent}>
            {Object.values(VIEW_MODES).map((mode) => (
              <TouchableOpacity
                key={mode}
                style={activeButtonStyle(mode)}
                onPress={() => changeViewMode(mode)}
              >
                <Text style={styles.menuItemText}>{mode}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#e63946" />
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadSchedules}>
            <Text style={styles.retryButtonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : (
        renderContent()
      )}

      {/* Schedule Detail Modal */}
      {renderScheduleDetailModal()}
    </SafeAreaView>
  );
}

// Styles remain the same as in the previous implementation
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  headerBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#121212",
    borderBottomWidth: 1,
    borderBottomColor: "#333333",
  },
  headerTitle: {
    color: "white",
    fontSize: 18,
    fontFamily: "Poppins-Bold",
  },
  menuButton: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 18,
    backgroundColor: "#2a2a2a",
  },
  menuIcon: {
    width: 20,
    height: 20,
    tintColor: "white",
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "flex-start",
    alignItems: "flex-end",
  },
  menuContent: {
    position: "absolute",
    top: 60,
    right: 16,
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 12,
    width: 180,
    borderWidth: 1,
    borderColor: "#333333",
  },
  menuItemText: {
    color: "white",
    fontFamily: "Poppins-Medium",
    fontSize: 14,
  },
  upcomingSchedules: {
    flex: 0,
    maxHeight: "30%", // Only show a small portion for upcoming schedules when needed
  },
  schedulesList: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 20,
  },
  scheduleItem: {
    backgroundColor: "#1a1a1a",
    borderRadius: 8,
    marginBottom: 10,
    overflow: "hidden",
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#333333",
  },
  scheduleItemStrip: {
    width: 5,
    height: "100%",
  },
  scheduleItemContent: {
    padding: 12,
    flex: 1,
  },
  scheduleItemTitle: {
    color: "white",
    fontFamily: "Poppins-Bold",
    fontSize: 16,
    marginBottom: 4,
  },
  scheduleItemTime: {
    color: "#e63946",
    fontFamily: "Poppins-Medium",
    fontSize: 14,
    marginBottom: 4,
  },
  scheduleItemLocation: {
    color: "#cccccc",
    fontFamily: "Poppins-Regular",
    fontSize: 12,
  },
  scheduleItemTypeContainer: {
    padding: 12,
    justifyContent: "center",
  },
  scheduleTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 16,
    alignSelf: "flex-start",
  },
  scheduleTypeText: {
    color: "white",
    fontFamily: "Poppins-Medium",
    fontSize: 12,
  },
  agendaDateHeader: {
    backgroundColor: "#121212",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#333333",
  },
  agendaDateText: {
    color: "white",
    fontFamily: "Poppins-Bold",
    fontSize: 16,
    textTransform: "capitalize",
  },
  agendaList: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 20,
  },
  emptyAgenda: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
  },
  emptyText: {
    color: "#aaaaaa",
    fontFamily: "Poppins-Medium",
    fontSize: 14,
    textAlign: "center",
    marginTop: 12,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  listHeader: {
    backgroundColor: "#0a0a0a",
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  listHeaderText: {
    color: "white",
    fontFamily: "Poppins-Bold",
    fontSize: 16,
  },
  emptyList: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    color: "#e63946",
    fontFamily: "Poppins-Medium",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: "#e63946",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  retryButtonText: {
    color: "white",
    fontFamily: "Poppins-Medium",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#1a1a1a",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    minHeight: "60%",
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#333333",
  },
  modalTitle: {
    color: "white",
    fontFamily: "Poppins-Bold",
    fontSize: 18,
  },
  closeButton: {
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  closeButtonText: {
    color: "white",
    fontSize: 24,
  },
  modalBody: {
    padding: 16,
  },
  detailRow: {
    marginBottom: 16,
  },
  detailLabel: {
    color: "#aaaaaa",
    fontFamily: "Poppins-Medium",
    fontSize: 14,
    marginBottom: 4,
  },
  detailValue: {
    color: "white",
    fontFamily: "Poppins-Regular",
    fontSize: 16,
  },
  listFilterContainer: {
    flexDirection: "row",
    justifyContent: "center",
    paddingVertical: 10,
    backgroundColor: "#121212",
    borderBottomWidth: 1,
    borderBottomColor: "#333333",
  },
  filterButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginHorizontal: 5,
    backgroundColor: "#2a2a2a",
    borderRadius: 20,
  },
  activeFilterButton: {
    backgroundColor: "#e63946",
  },
  filterButtonText: {
    color: "white",
    fontFamily: "Poppins-Medium",
    fontSize: 14,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 18,
    backgroundColor: "#2a2a2a",
  },
  backIcon: {
    width: 20,
    height: 20,
    tintColor: "white",
  },
});
