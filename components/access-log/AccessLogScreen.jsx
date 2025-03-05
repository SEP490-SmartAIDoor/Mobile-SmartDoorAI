import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  RefreshControl,
  Alert,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Animatable from "react-native-animatable";
import { Ionicons } from "@expo/vector-icons";
import { VIEW_MODES } from "../../constants/access-log";
import { useGlobalContext } from "../../context/GlobalProvider";
import { getEmployeeAccessLogs } from "../../lib/api/accessLogApi";
import signalRService from "../../app/services/signalRService";
import AccessLogFilter from "./AccessLogFilter";

const AccessLogScreen = () => {
  const [viewMode, setViewMode] = useState(VIEW_MODES.WEEK);
  const [allLogs, setAllLogs] = useState([]);
  const [accessLogs, setAccessLogs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSize] = useState(10);
  const [filterVisible, setFilterVisible] = useState(false);
  const [filters, setFilters] = useState({
    timestamp: null,
    accessType: "ALL",
  });

  const router = useRouter();
  const { signalRConnected, user } = useGlobalContext();

  // Format helpers
  const formatDate = (date) => {
    return `${date.getDate().toString().padStart(2, "0")}/${(
      date.getMonth() + 1
    )
      .toString()
      .padStart(2, "0")}/${date.getFullYear()}`;
  };

  const formatTimeFromAPIString = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return `${date.getHours().toString().padStart(2, "0")}:${date
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;
  };

  const getDayOfWeek = (dateObj) => {
    const dayOfWeek = dateObj.getDay();
    const dayNames = [
      "CHỦ NHẬT",
      "THỨ HAI",
      "THỨ BA",
      "THỨ TƯ",
      "THỨ NĂM",
      "THỨ SÁU",
      "THỨ BẢY",
    ];
    return dayNames[dayOfWeek];
  };

  // Date filters
  const getWeekStart = (date) => {
    const d = new Date(date);
    const day = d.getDay() === 0 ? 7 : d.getDay();
    const diff = day - 1;
    const weekStart = new Date(d);
    weekStart.setDate(d.getDate() - diff);
    weekStart.setHours(0, 0, 0, 0);
    return weekStart;
  };

  const getWeekEnd = (date) => {
    const weekStart = getWeekStart(date);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);
    return weekEnd;
  };

  const isSameWeek = (date1, date2) => {
    const weekStart = getWeekStart(date2);
    const weekEnd = getWeekEnd(date2);
    return date1 >= weekStart && date1 <= weekEnd;
  };

  const isSameMonth = (date1, date2) => {
    return (
      date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth()
    );
  };

  // API and data handling
  const fetchAccessLogs = useCallback(
    async (page = 1) => {
      if (page === 1) {
        setLoading(true);
      }
      try {
        const response = await getEmployeeAccessLogs(
          page,
          pageSize,
          "createdDate",
          "desc",
          ""
        );

        if (response.success) {
          setAllLogs(response.data);
          setCurrentPage(response.currentPage);
          setTotalPages(Math.ceil(response.totalCount / response.pageSize));
        } else {
          console.error("Failed to fetch access logs:", response.message);
          Alert.alert("Error", "Unable to load access logs.");
        }
      } catch (error) {
        console.error("Error fetching access logs:", error);
        Alert.alert("Error", "Something went wrong when loading data.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [pageSize]
  );

  // Filter logs locally
  const applyLocalFilters = (logs, { timestamp, accessType }) => {
    if (!logs || logs.length === 0) return [];

    let filtered = [...logs];

    if (accessType && accessType !== "ALL") {
      filtered = filtered.filter((item) => item.accessType === accessType);
    }

    if (timestamp) {
      filtered = filtered.filter((item) => {
        const itemDate = new Date(item.timestamp);
        return (
          itemDate.getDate() === timestamp.getDate() &&
          itemDate.getMonth() === timestamp.getMonth() &&
          itemDate.getFullYear() === timestamp.getFullYear()
        );
      });
    }

    return filtered;
  };

  // Parse date from label
  function parseDateFromLabel(label, viewMode) {
    let dateStr = label;
    if (viewMode === VIEW_MODES.WEEK) {
      const parts = label.split(" - ");
      dateStr = parts[1];
    }
    const [day, month, year] = dateStr.split("/");
    return new Date(+year, +month - 1, +day);
  }

  // Group logs based on date
  const formatLogsIntoGroups = (logs, viewMode) => {
    const currentDate = new Date();
    let filteredLogs = logs;

    // Filter by time period
    if (viewMode === VIEW_MODES.WEEK) {
      filteredLogs = logs.filter((log) => {
        const d = new Date(log.timestamp);
        return isSameWeek(d, currentDate);
      });
    } else if (viewMode === VIEW_MODES.MONTH) {
      filteredLogs = logs.filter((log) => {
        const d = new Date(log.timestamp);
        return isSameMonth(d, currentDate);
      });
    }

    if (!filteredLogs || filteredLogs.length === 0) {
      return [];
    }

    // Group by date
    const groups = {};
    filteredLogs.forEach((log) => {
      const dateObj = new Date(log.timestamp);
      const dateStr = formatDate(dateObj);

      if (!groups[dateStr]) {
        groups[dateStr] = [];
      }

      const formattedLog = {
        id: log.id,
        name: log.employee.employeeName || "Unknown",
        email: log.employee.employeeEmail || "N/A",
        date: dateStr,
        time: formatTimeFromAPIString(log.timestamp),
        type: log.accessType || "ENTRY",
        dayOfWeek: getDayOfWeek(dateObj),
      };

      groups[dateStr].push(formattedLog);
    });

    // Convert map to array
    const result = Object.keys(groups).map((dateStr) => {
      const firstLog = groups[dateStr][0];
      let label;
      if (viewMode === VIEW_MODES.WEEK) {
        label = `${firstLog.dayOfWeek} - ${dateStr}`;
      } else {
        label = dateStr;
      }
      return { label, entries: groups[dateStr] };
    });

    // Sort by date (newest first)
    result.sort((a, b) => {
      const dateA = parseDateFromLabel(a.label, viewMode);
      const dateB = parseDateFromLabel(b.label, viewMode);
      return dateB - dateA;
    });

    return result;
  };

  // Handle filter application
  const handleApplyFilters = (newFilters) => {
    setFilters(newFilters);
  };

  // Refresh data
  const onRefresh = () => {
    setRefreshing(true);
    fetchAccessLogs(1);
  };

  // Effect hooks
  useEffect(() => {
    fetchAccessLogs(1);
  }, [fetchAccessLogs]);

  useEffect(() => {
    const newFiltered = applyLocalFilters(allLogs, filters);
    const grouped = formatLogsIntoGroups(newFiltered, viewMode);
    setAccessLogs(grouped);
  }, [allLogs, filters, viewMode]);

  useEffect(() => {
    if (signalRConnected) {
      const handleNewAccessLog = (newLog) => {
        console.log("New access log received:", newLog);
        setAllLogs((prevLogs) => [newLog, ...prevLogs]);
      };

      signalRService.addListener("ReceiveAccessLog", handleNewAccessLog);

      return () => {
        signalRService.removeListener("ReceiveAccessLog", handleNewAccessLog);
      };
    }
  }, [signalRConnected]);

  useEffect(() => {
    if (signalRConnected && user) {
      const handleNewAccessLog = (newLog) => {
        if (user.employeeId && newLog.employeeId === user.employeeId) {
          setAllLogs((prevLogs) => {
            if (!prevLogs) return prevLogs;
            return [newLog, ...prevLogs];
          });
        }
      };

      signalRService.addListener("ReceiveAccessLog", handleNewAccessLog);

      return () => {
        signalRService.removeListener("ReceiveAccessLog", handleNewAccessLog);
      };
    }
  }, [signalRConnected, user]);

  // Render components
  const renderLogEntry = (entry) => {
    const entryColor = entry.type === "EXIT" ? "#e63946" : "#4CAF50";

    return (
      <Animatable.View
        key={entry.id}
        animation="fadeIn"
        duration={500}
        className="flex-row items-center py-4 border-b border-[#222]"
      >
        {/* Avatar or Icon */}
        <View className="w-10 h-10 rounded-full bg-[#1a1a1a] items-center justify-center mr-3">
          <Ionicons
            name={entry.type === "EXIT" ? "log-out-outline" : "log-in-outline"}
            size={18}
            color={entryColor}
          />
        </View>

        {/* Name, Email and Time */}
        <View className="flex-1">
          <View className="flex-row items-center">
            <Text
              className="text-white font-pmedium text-base"
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {entry.name}
            </Text>
            <View
              className="py-1 px-2 rounded-full ml-2"
              style={{
                backgroundColor:
                  entry.type === "EXIT"
                    ? "rgba(230, 57, 70, 0.15)"
                    : "rgba(76, 175, 80, 0.15)",
              }}
            >
              <Text
                className="text-xs font-medium"
                style={{ color: entryColor }}
              >
                {entry.type}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center mt-1">
            <Text
              className="text-gray-400 text-xs"
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {entry.email}
            </Text>
            <View className="w-1 h-1 bg-gray-600 rounded-full mx-2" />
            <Text className="text-gray-400 text-xs">{entry.time}</Text>
          </View>
        </View>

        {/* Action button */}
        <TouchableOpacity
          className="w-8 h-8 items-center justify-center bg-[#1a1a1a] rounded-full"
          onPress={() => router.push(`/access-log/${entry.id}`)}
        >
          <Ionicons name="chevron-forward" size={18} color="#3498db" />
        </TouchableOpacity>
      </Animatable.View>
    );
  };

  const renderSectionHeader = (title) => (
    <View className="flex-row items-center bg-[#1a1a1a] py-3 px-4 rounded-t-xl mb-0.5">
      <View className="w-1 h-4 bg-[#e63946] rounded-full mr-2" />
      <Text className="text-white font-pmedium flex-1">{title}</Text>
      <TouchableOpacity>
        <Ionicons name="ellipsis-horizontal" size={18} color="#999" />
      </TouchableOpacity>
    </View>
  );

  const renderEmptyList = () => (
    <View className="flex-1 justify-center items-center py-16">
      <View className="w-16 h-16 rounded-full bg-[#1a1a1a] items-center justify-center mb-4">
        <Ionicons name="document-text-outline" size={32} color="#666" />
      </View>
      <Text className="text-white text-base font-pmedium mb-2">
        Không có dữ liệu
      </Text>
      <Text className="text-gray-400 text-sm text-center max-w-xs mb-6">
        Hiện tại không có nhật ký truy cập nào được tìm thấy
      </Text>
      <TouchableOpacity
        className="bg-[#e63946] px-5 py-3 rounded-lg"
        onPress={onRefresh}
      >
        <Text className="text-white font-pmedium">Làm mới</Text>
      </TouchableOpacity>
    </View>
  );

  const renderFooter = () => {
    return (
      <View className="mt-6 mb-10 px-6">
        {/* Centered pagination control */}
        <View
          className="bg-[#1a1a1a] rounded-full overflow-hidden border border-[#333333] flex-row justify-center mx-auto"
          style={{ width: "auto", alignSelf: "center" }}
        >
          <TouchableOpacity
            className="px-3 py-2"
            disabled={currentPage <= 1}
            onPress={() => fetchAccessLogs(currentPage - 1)}
            style={{ opacity: currentPage <= 1 ? 0.5 : 1 }}
          >
            <Ionicons name="chevron-back" size={22} color="white" />
          </TouchableOpacity>

          <View className="flex-row items-center px-3 border-l border-r border-[#333333]">
            <Text className="text-white font-pmedium">{currentPage}</Text>
            <Text className="text-gray-400 mx-1">/</Text>
            <Text className="text-gray-400">{totalPages}</Text>
          </View>

          <TouchableOpacity
            className="px-3 py-2"
            disabled={currentPage >= totalPages}
            onPress={() => fetchAccessLogs(currentPage + 1)}
            style={{ opacity: currentPage >= totalPages ? 0.5 : 1 }}
          >
            <Ionicons name="chevron-forward" size={22} color="white" />
          </TouchableOpacity>
        </View>

        {/* Optional jump to first/last page */}
        {totalPages > 3 && (
          <View className="flex-row justify-between mt-3">
            <TouchableOpacity
              className="bg-[#1a1a1a] px-3 py-2 rounded-full"
              disabled={currentPage <= 1}
              onPress={() => fetchAccessLogs(1)}
              style={{ opacity: currentPage <= 1 ? 0.5 : 1 }}
            >
              <Text className="text-white text-xs">Trang đầu</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="bg-[#1a1a1a] px-3 py-2 rounded-full"
              disabled={currentPage >= totalPages}
              onPress={() => fetchAccessLogs(totalPages)}
              style={{ opacity: currentPage >= totalPages ? 0.5 : 1 }}
            >
              <Text className="text-white text-xs">Trang cuối</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  const renderContent = () => {
    if (loading) {
      return (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#e63946" />
          <Text className="text-white mt-4">Đang tải dữ liệu...</Text>
        </View>
      );
    }

    if (!accessLogs || accessLogs.length === 0) {
      return (
        <FlatList
          data={[]}
          renderItem={null}
          ListEmptyComponent={renderEmptyList}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#e63946"]}
            />
          }
        />
      );
    }

    return (
      <FlatList
        data={accessLogs}
        keyExtractor={(item) => item.label}
        renderItem={({ item }) => (
          <View className="px-4 mb-4">
            {renderSectionHeader(item.label)}
            <View className="bg-[#121212] px-4 rounded-b-xl">
              {item.entries.map(renderLogEntry)}
            </View>
          </View>
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#e63946"]}
          />
        }
        ListFooterComponent={renderFooter}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={10}
      />
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#0a0a0a]">
      <StatusBar barStyle="light-content" backgroundColor="#0a0a0a" />

      <Stack.Screen
        options={{
          headerStyle: {
            backgroundColor: "#0a0a0a",
          },
          headerShadowVisible: false,
          headerTitle: () => (
            <View className="flex-row items-center">
              <View className="h-6 w-1 bg-[#e63946] rounded-full mr-2" />
              <Text className="text-white text-xl font-pbold">
                Quản lý truy cập
              </Text>
            </View>
          ),
          headerRight: () => (
            <View className="flex-row items-center">
              {signalRConnected && (
                <View className="flex-row items-center bg-green-900 bg-opacity-20 px-2 py-1 rounded-full mr-3">
                  <View className="w-2 h-2 rounded-full bg-green-500 mr-1" />
                  <Text className="text-green-400 text-xs">Live</Text>
                </View>
              )}
              <TouchableOpacity className="mr-2 bg-[#1a1a1a] p-2 rounded-full">
                <Ionicons
                  name="notifications-outline"
                  size={22}
                  color="white"
                />
              </TouchableOpacity>
            </View>
          ),
          headerLeft: () => (
            <TouchableOpacity
              className="ml-2 bg-[#1a1a1a] p-2 rounded-full flex items-center justify-center"
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={22} color="white" />
            </TouchableOpacity>
          ),
        }}
      />

      {/* Header Area */}
      <View className="px-4 pt-2 pb-4">
        {/* Title and Search */}
        <View className="flex-row justify-between items-center mb-4">
          <View>
            <Text className="text-gray-400 text-xs font-medium mb-1">
              NHẬT KÝ
            </Text>
            <Text className="text-white text-xl font-pbold">
              Danh sách truy cập
            </Text>
          </View>

          <TouchableOpacity className="bg-[#1a1a1a] p-2 rounded-full">
            <Ionicons name="search-outline" size={22} color="white" />
          </TouchableOpacity>
        </View>

        {/* Filter and View Controls */}
        <View className="flex-row items-center justify-between bg-[#121212] rounded-xl p-1.5 shadow-md">
          {/* View Mode Selection */}
          <View className="flex-row bg-[#1a1a1a] rounded-lg overflow-hidden">
            <TouchableOpacity
              className={`px-4 py-2.5 flex items-center justify-center rounded-lg ${
                viewMode === VIEW_MODES.WEEK ? "bg-[#e63946]" : ""
              }`}
              onPress={() => setViewMode(VIEW_MODES.WEEK)}
            >
              <Text
                className={`${
                  viewMode === VIEW_MODES.WEEK ? "text-white" : "text-gray-400"
                } font-pmedium text-sm`}
              >
                TUẦN
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className={`px-4 py-2.5 flex items-center justify-center rounded-lg ${
                viewMode === VIEW_MODES.MONTH ? "bg-[#e63946]" : ""
              }`}
              onPress={() => setViewMode(VIEW_MODES.MONTH)}
            >
              <Text
                className={`${
                  viewMode === VIEW_MODES.MONTH ? "text-white" : "text-gray-400"
                } font-pmedium text-sm`}
              >
                THÁNG
              </Text>
            </TouchableOpacity>
          </View>

          {/* Action Buttons */}
          <View className="flex-row">
            <TouchableOpacity
              className="bg-[#1a1a1a] h-10 w-10 rounded-lg items-center justify-center mr-2"
              activeOpacity={0.8}
              onPress={onRefresh}
            >
              <Ionicons name="refresh" size={18} color="white" />
            </TouchableOpacity>

            <TouchableOpacity
              className="bg-[#1a1a1a] h-10 px-3 flex-row items-center justify-center rounded-lg"
              onPress={() => setFilterVisible(true)}
            >
              <Ionicons name="filter" size={16} color="white" />
              <Text className="text-white text-sm ml-1.5">Lọc</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Content Area */}
      {renderContent()}

      {/* Filter Modal */}
      <AccessLogFilter
        visible={filterVisible}
        onClose={() => setFilterVisible(false)}
        onApply={handleApplyFilters}
        initialFilters={{
          timestamp: filters.timestamp
            ? formatDateToDDMMYYYY(filters.timestamp)
            : "",
          accessType: filters.accessType || "ALL",
        }}
      />
    </SafeAreaView>
  );
};

// Helper to format date
const formatDateToDDMMYYYY = (date) => {
  if (!date) return "";
  if (typeof date === "string") {
    if (/^\d{2}-\d{2}-\d{4}$/.test(date)) {
      return date;
    }
    date = new Date(date);
  }
  if (!(date instanceof Date) || isNaN(date)) {
    return "";
  }
  const day = date.getDate().toString().padStart(2, "0");
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
};

export default AccessLogScreen;
