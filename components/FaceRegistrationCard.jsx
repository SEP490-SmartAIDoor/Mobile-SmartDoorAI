import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { getFaceRegistrationStatus } from "../lib/employee-face-api";
import { images, icons } from "../constants";

const FaceRegistrationCard = ({ userId, refreshTrigger }) => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStatus = async () => {
      if (!userId) return;
      
      try {
        setLoading(true);
        setError(null);
        const response = await getFaceRegistrationStatus(userId);
        
        if (response && response.success) {
          setStatus(response.data);
        } else {
          setError("Không thể lấy trạng thái đăng ký khuôn mặt");
        }
      } catch (err) {
        console.error("Error fetching face status:", err);
        setError("Đã xảy ra lỗi khi kiểm tra trạng thái đăng ký khuôn mặt");
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();
  }, [userId, refreshTrigger]);

  const handleRegisterPress = () => {
    router.push("/(face-register)/register-face");
  };

  // Loading state
  if (loading) {
    return (
      <View className="bg-[#151515] rounded-xl p-4 border border-[#333333] mb-5">
        <View className="flex-row items-center justify-center py-2">
          <ActivityIndicator size="small" color="#3B82F6" />
          <Text className="text-gray-300 ml-3 font-pmedium text-xs">
            Đang kiểm tra trạng thái...
          </Text>
        </View>
      </View>
    );
  }

  // Error state
  if (error) {
    return (
      <View className="bg-[#151515] rounded-xl p-4 border border-[#333333] mb-5">
        <View className="flex-row items-center">
          <View className="w-9 h-9 bg-red-900/30 rounded-full items-center justify-center mr-3">
            <Image
              source={icons.error}
              style={{ width: 18, height: 18 }}
              resizeMode="contain"
            />
          </View>
          <View className="flex-1">
            <Text className="text-white font-pbold text-sm">Lỗi kết nối</Text>
            <Text className="text-gray-400 mt-1 text-xs">{error}</Text>
          </View>
        </View>
      </View>
    );
  }

  // No registration data (never registered)
  if (!status || !status.faces || status.faces.length === 0) {
    return (
      <View className="bg-[#151515] rounded-xl p-4 border border-[#333333] mb-5">
        <View className="flex-row items-center">
          <View className="w-9 h-9 bg-blue-900/30 rounded-full items-center justify-center mr-3">
            <Image
              source={images.face}
              style={{ width: 18, height: 18 }}
              resizeMode="contain"
            />
          </View>
          <View className="flex-1">
            <Text className="text-white font-pbold text-sm">Đăng ký khuôn mặt</Text>
            <Text className="text-gray-400 mt-1 text-xs">
              Bạn chưa đăng ký khuôn mặt để sử dụng dịch vụ ra vào cửa
            </Text>
          </View>
        </View>
        <TouchableOpacity
          className="bg-[#3B82F6] rounded-lg mt-3 py-2 items-center"
          onPress={handleRegisterPress}
        >
          <Text className="text-white font-pbold text-xs">Đăng ký ngay</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Waiting for approval
  if (status.status === "WAITING_APPROVAL") {
    return (
      <View className="bg-[#151515] rounded-xl p-4 border border-[#333333] mb-5">
        <View className="flex-row items-center">
          <View className="w-9 h-9 bg-yellow-900/30 rounded-full items-center justify-center mr-3">
            <Image
              source={icons.pending}
              style={{ width: 18, height: 18 }}
              resizeMode="contain"
            />
          </View>
          <View className="flex-1">
            <Text className="text-white font-pbold text-sm">Đang chờ phê duyệt</Text>
            <Text className="text-gray-400 mt-1 text-xs">
              Yêu cầu đăng ký khuôn mặt của bạn đang chờ được xét duyệt
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // Declined (FAILED)
  if (status.status === "FAILED") {
    return (
      <View className="bg-[#151515] rounded-xl p-4 border border-[#333333] mb-5">
        <View className="flex-row items-center">
          <View className="w-9 h-9 bg-red-900/30 rounded-full items-center justify-center mr-3">
            <Image
              source={icons.declined}
              style={{ width: 18, height: 18 }}
              resizeMode="contain"
            />
          </View>
          <View className="flex-1">
            <Text className="text-white font-pbold text-sm">Yêu cầu bị từ chối</Text>
            <Text className="text-gray-400 mt-1 text-xs">
              Yêu cầu đăng ký khuôn mặt của bạn đã bị từ chối. Vui lòng đăng ký lại.
            </Text>
          </View>
        </View>
        <TouchableOpacity
          className="bg-[#3B82F6] rounded-lg mt-3 py-2 items-center"
          onPress={handleRegisterPress}
        >
          <Text className="text-white font-pbold text-xs">Đăng ký lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Approved / Active
  if (status.status === "APPROVED") {
    return (
      <View className="bg-[#151515] rounded-xl p-4 border border-[#333333] mb-5">
        <View className="flex-row items-center">
          <View className="w-9 h-9 bg-green-900/30 rounded-full items-center justify-center mr-3">
            <Image
              source={icons.approved}
              style={{ width: 18, height: 18 }}
              resizeMode="contain"
            />
          </View>
          <View className="flex-1">
            <Text className="text-white font-pbold text-sm">Đã đăng ký</Text>
            <Text className="text-gray-400 mt-1 text-xs">
              Đăng ký khuôn mặt của bạn đã được phê duyệt và đang hoạt động
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // Default fallback
  return (
    <View className="bg-[#151515] rounded-xl p-4 border border-[#333333] mb-5">
      <View className="flex-row items-center">
        <View className="w-9 h-9 bg-gray-800 rounded-full items-center justify-center mr-3">
          <Image
            source={images.face}
            style={{ width: 18, height: 18 }}
            resizeMode="contain"
          />
        </View>
        <View className="flex-1">
          <Text className="text-white font-pbold text-sm">Trạng thái: {status.status}</Text>
          <Text className="text-gray-400 mt-1 text-xs">
            Trạng thái đăng ký khuôn mặt
          </Text>
        </View>
      </View>
    </View>
  );
};

export default FaceRegistrationCard;