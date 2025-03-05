import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
} from "react-native";
import { useLocalSearchParams, Stack, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { getAccessLogDetails } from "../../lib/api/accessLogApi";

export default function AccessLogDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [logEntry, setLogEntry] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchLogEntry = async () => {
      try {
        setLoading(true);
        const response = await getAccessLogDetails(id);

        if (response.success) {
          // Format the API response data into the structure we need
          const data = response.data;

          // Get face image URL (avatar) if available
          let avatar = null;
          if (
            data.employee &&
            data.employee.employeeFaces &&
            data.employee.employeeFaces.length > 0 &&
            data.employee.employeeFaces[0].faceImageURL
          ) {
            avatar = data.employee.employeeFaces[0].faceImageURL;
          }

          setLogEntry({
            id: data.id,
            name: data.employee.employeeName || "Không xác định",
            email: data.employee.employeeEmail || "N/A",
            date: formatDateFromAPIString(data.timestamp),
            time: formatTimeFromAPIString(data.timestamp),
            type: data.accessType || "ENTRY",
            avatar: avatar,
            position: data.employee.position || "N/A",
            phoneNumber: data.employee.phoneNumber || "N/A",
          });
        } else {
          setError(response.message || "Không thể tải dữ liệu chi tiết");
        }
      } catch (error) {
        console.error("Error fetching log entry:", error);
        setError("Có lỗi xảy ra khi tải dữ liệu");
      } finally {
        setLoading(false);
      }
    };

    fetchLogEntry();
  }, [id]);

  const formatDateFromAPIString = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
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

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#0a0a0a]">
        <StatusBar style="light" backgroundColor="#0a0a0a" />
        <Stack.Screen
          options={{
            headerStyle: { backgroundColor: "#121212" },
            headerShadowVisible: false,
            headerTitle: () => (
              <Text className="text-white text-xl font-pbold">
                Chi tiết nhật ký
              </Text>
            ),
            headerTintColor: "white",
          }}
        />
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#e63946" />
          <Text className="text-white mt-4 font-pmedium">
            Đang tải dữ liệu...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !logEntry) {
    return (
      <SafeAreaView className="flex-1 bg-[#0a0a0a]">
        <StatusBar style="light" backgroundColor="#0a0a0a" />
        <Stack.Screen
          options={{
            headerStyle: { backgroundColor: "#121212" },
            headerShadowVisible: false,
            headerTitle: () => (
              <Text className="text-white text-xl font-pbold">
                Chi tiết nhật ký
              </Text>
            ),
            headerTintColor: "white",
          }}
        />
        <View className="flex-1 justify-center items-center px-4">
          <Ionicons name="alert-circle-outline" size={48} color="#e63946" />
          <Text className="text-white mt-4 font-pmedium text-center">
            {error || "Không tìm thấy dữ liệu cho bản ghi này."}
          </Text>
          <TouchableOpacity
            className="mt-6 bg-[#1a1a1a] py-3 px-6 rounded-xl border border-[#333333]"
            onPress={() => router.back()}
          >
            <Text className="text-white font-pbold">Quay lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const InfoRow = ({ label, value, isHighlighted = false }) => (
    <View className="flex-row justify-between py-3 border-b border-[#333333]">
      <Text className="text-gray-400 font-pmedium">{label}</Text>
      <Text
        className={`${
          isHighlighted ? "text-[#e63946]" : "text-white"
        } font-pmedium`}
      >
        {value}
      </Text>
    </View>
  );

  const renderAvatar = () => {
    if (logEntry.avatar) {
      return (
        <View className="w-16 h-16 rounded-full overflow-hidden mr-4">
          <Image
            source={{ uri: logEntry.avatar }}
            className="w-full h-full"
            resizeMode="cover"
            onError={() => console.log("Error loading avatar image")}
          />
        </View>
      );
    } else {
      return (
        <View className="bg-[#252525] w-16 h-16 rounded-full justify-center items-center mr-4">
          <Text className="text-white text-2xl font-pbold">
            {logEntry.name.charAt(0)}
          </Text>
        </View>
      );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#0a0a0a]">
      <StatusBar style="light" backgroundColor="#0a0a0a" />
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: "#121212" },
          headerShadowVisible: false,
          headerTitle: () => (
            <Text className="text-white text-xl font-pbold">
              Chi tiết nhật ký
            </Text>
          ),
          headerTintColor: "white",
        }}
      />

      <ScrollView className="flex-1 px-5 py-4">
        {/* User info section */}
        <View className="bg-[#1a1a1a] rounded-xl p-4 mb-5 border border-[#333333]">
          <View className="flex-row items-center mb-4">
            {renderAvatar()}
            <View className="flex-1">
              <Text className="text-white text-lg font-pbold mb-1">
                {logEntry.name}
              </Text>
              <Text className="text-gray-400 font-pregular">
                {logEntry.email}
              </Text>
              {logEntry.position && logEntry.position !== "N/A" && (
                <Text className="text-gray-400 font-pregular mt-1">
                  {logEntry.position}
                </Text>
              )}
            </View>
            <View
              className="py-2 px-3 rounded-xl"
              style={{
                backgroundColor:
                  logEntry.type === "EXIT"
                    ? "rgba(230, 57, 70, 0.2)"
                    : "rgba(76, 175, 80, 0.2)",
              }}
            >
              <Text
                className="font-pbold"
                style={{
                  color: logEntry.type === "EXIT" ? "#e63946" : "#4CAF50",
                }}
              >
                {logEntry.type}
              </Text>
            </View>
          </View>

          <InfoRow label="Ngày" value={logEntry.date} />
          <InfoRow
            label="Thời gian"
            value={logEntry.time}
            isHighlighted={true}
          />
          {logEntry.phoneNumber && logEntry.phoneNumber !== "N/A" && (
            <InfoRow label="Số điện thoại" value={logEntry.phoneNumber} />
          )}
        </View>

        {/* Actions */}
        <View className="flex-row justify-between mb-8">
          <TouchableOpacity
            className="bg-[#1a1a1a] py-3 px-4 rounded-xl border border-[#333333] flex-1 mr-2 items-center"
            onPress={() => router.back()}
          >
            <Text className="text-white font-pbold">Quay lại</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="bg-[#e63946] py-3 px-4 rounded-xl flex-1 ml-2 items-center"
            onPress={() => {
              // Report or flag this entry
              Alert.alert(
                "Thông báo",
                "Tính năng báo cáo đang được phát triển."
              );
            }}
          >
            <Text className="text-white font-pbold">Báo cáo</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
