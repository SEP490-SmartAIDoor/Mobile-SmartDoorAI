import React, { useEffect, useState } from 'react';
import { View, Text, Image, ActivityIndicator, TouchableOpacity } from 'react-native';
import { getFaceRegistrationStatus } from '../lib/employee-face-api';
import { router } from 'expo-router';
import { images, icons } from '../constants';
import AsyncStorage from "@react-native-async-storage/async-storage";

const FACE_STATUS_KEY = "face_registration_status";

const FaceRegistrationCard = ({ userId, refreshTrigger }) => {
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(false);
  const [lastCheckedTime, setLastCheckedTime] = useState(null);
  const [apiTimeout, setApiTimeout] = useState(false);
  const apiTimeoutRef = React.useRef(null);
  
  // Lưu trạng thái vào bộ nhớ
  const saveFaceStatus = async (newStatus) => {
    try {
      if (!userId) return;
      
      const now = new Date();
      const dataToSave = {
        userId: userId,
        status: newStatus,
        timestamp: now.toISOString()
      };
      
      await AsyncStorage.setItem(FACE_STATUS_KEY, JSON.stringify(dataToSave));
      setLastCheckedTime(now);
    } catch (error) {
      console.log("Lỗi khi lưu trạng thái:", error);
    }
  };
  
  // Lấy trạng thái đã lưu
  const loadSavedFaceStatus = async () => {
    try {
      if (!userId) return false;
      
      const savedData = await AsyncStorage.getItem(FACE_STATUS_KEY);
      if (savedData) {
        const parsedData = JSON.parse(savedData);
        
        // Kiểm tra xem dữ liệu có phải của người dùng hiện tại
        if (parsedData.userId === userId) {
          const savedStatus = parsedData.status;
          const timestamp = new Date(parsedData.timestamp);
          
          setStatus(savedStatus);
          setLastCheckedTime(timestamp);
          return true;
        }
      }
      return false;
    } catch (error) {
      console.log("Lỗi khi đọc trạng thái đã lưu:", error);
      return false;
    }
  };
  
  const checkFaceRegistration = async () => {
    if (!userId) return;
    
    setLoading(true);
    setError(false);
    setApiTimeout(false);
    
    // Thiết lập timeout 15 giây
    if (apiTimeoutRef.current) {
      clearTimeout(apiTimeoutRef.current);
    }
    
    apiTimeoutRef.current = setTimeout(() => {
      setApiTimeout(true);
      setLoading(false);
    }, 15000);
    
    try {
      const response = await getFaceRegistrationStatus(userId);
      
      // Xóa timeout vì đã nhận được phản hồi
      if (apiTimeoutRef.current) {
        clearTimeout(apiTimeoutRef.current);
        apiTimeoutRef.current = null;
      }
      
      if (response && response.success && response.data) {
        const currentStatus = response.data.status;
        setStatus(currentStatus);
        saveFaceStatus(currentStatus);
      } else {
        setStatus('UNKNOWN');
      }
    } catch (error) {
      console.error('Lỗi khi kiểm tra trạng thái khuôn mặt:', error);
      setError(true);
    } finally {
      setLoading(false);
      
      // Xóa timeout nếu có
      if (apiTimeoutRef.current) {
        clearTimeout(apiTimeoutRef.current);
        apiTimeoutRef.current = null;
      }
    }
  };
  
  useEffect(() => {
    const initializeStatus = async () => {
      // Đầu tiên, thử tải trạng thái đã lưu
      const hasSavedStatus = await loadSavedFaceStatus();
      
      // Nếu có trạng thái đã lưu, tạm thời hiển thị nó và giảm loading
      if (hasSavedStatus) {
        setLoading(false);
      }
      
      // Luôn kiểm tra trạng thái mới từ server
      checkFaceRegistration();
    };
    
    initializeStatus();
    
    // Cleanup
    return () => {
      if (apiTimeoutRef.current) {
        clearTimeout(apiTimeoutRef.current);
      }
    };
  }, [userId, refreshTrigger]);
  
  const handleRetry = () => {
    checkFaceRegistration();
  };
  
  const renderStatus = () => {
    if (loading) {
      return (
        <View className="flex-row justify-center items-center py-8">
          <ActivityIndicator size="large" color="#e63946" />
          <Text className="text-white font-pmedium ml-3">
            Đang kiểm tra trạng thái khuôn mặt...
          </Text>
        </View>
      );
    }
    
    if (error || apiTimeout) {
      return (
        <View className="items-center py-6">
          <Image
            source={icons.warning}
            style={{ width: 40, height: 40, tintColor: '#e63946' }}
            resizeMode="contain"
          />
          <Text className="text-white font-pmedium text-center mt-3 mb-4">
            {apiTimeout 
              ? "Thời gian kiểm tra quá lâu. Vui lòng thử lại." 
              : "Không thể kiểm tra trạng thái. Vui lòng thử lại sau."}
          </Text>
          
          <TouchableOpacity
            className="bg-[#e63946] px-4 py-2 rounded-lg"
            onPress={handleRetry}
          >
            <Text className="text-white font-pbold">Thử lại</Text>
          </TouchableOpacity>
        </View>
      );
    }
    
    switch (status) {
      case 'APPROVED':
        return (
          <View className="flex-row items-center p-4">
            <View className="bg-green-700/20 p-3 rounded-full mr-4">
              <Image
                source={icons.checkmark}
                style={{ width: 24, height: 24, tintColor: '#4ade80' }}
                resizeMode="contain"
              />
            </View>
            <View className="flex-1">
              <Text className="text-green-400 font-pbold text-base">
                Đã đăng ký khuôn mặt
              </Text>
              <Text className="text-gray-300 font-pregular text-xs mt-1">
                Bạn có thể sử dụng nhận diện khuôn mặt để truy cập hệ thống.
              </Text>
            </View>
          </View>
        );
        
      case 'WAITING_APPROVAL':
        return (
          <View className="flex-row items-center p-4">
            <View className="bg-yellow-600/20 p-3 rounded-full mr-4">
              <Image
                source={icons.hourglass}
                style={{ width: 24, height: 24, tintColor: '#fbbf24' }}
                resizeMode="contain"
              />
            </View>
            <View className="flex-1">
              <Text className="text-yellow-400 font-pbold text-base">
                Đang chờ phê duyệt
              </Text>
              <Text className="text-gray-300 font-pregular text-xs mt-1">
                Đăng ký khuôn mặt của bạn đang được xem xét. Vui lòng chờ phê duyệt.
              </Text>
            </View>
          </View>
        );
        
      case 'FAILED':
        return (
          <View className="flex-row items-center p-4">
            <View className="bg-red-700/20 p-3 rounded-full mr-4">
              <Image
                source={icons.warning}
                style={{ width: 24, height: 24, tintColor: '#f87171' }}
                resizeMode="contain"
              />
            </View>
            <View className="flex-1">
              <Text className="text-red-400 font-pbold text-base">
                Đăng ký không thành công
              </Text>
              <Text className="text-gray-300 font-pregular text-xs mt-1 mb-2">
                Đăng ký khuôn mặt của bạn không được chấp nhận hoặc đã hết hạn, vui lòng đăng ký lại.
              </Text>
              
              <TouchableOpacity
                className="bg-[#e63946] px-3 py-1.5 rounded-lg self-start"
                onPress={() => router.push("/(face-register)/register-face")}
              >
                <Text className="text-white font-pmedium text-xs">Đăng ký lại</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
        
      default:
        return (
          <View className="flex-row items-center p-4">
            <View className="bg-gray-700/20 p-3 rounded-full mr-4">
              <Image
                source={icons.face}
                style={{ width: 24, height: 24, tintColor: '#d1d5db' }}
                resizeMode="contain"
              />
            </View>
            <View className="flex-1">
              <Text className="text-gray-300 font-pbold text-base">
                Chưa đăng ký khuôn mặt
              </Text>
              <Text className="text-gray-400 font-pregular text-xs mt-1 mb-2">
                Bạn cần đăng ký khuôn mặt để sử dụng tính năng nhận diện khuôn mặt.
              </Text>
              
              <TouchableOpacity
                className="bg-[#e63946] px-3 py-1.5 rounded-lg self-start"
                onPress={() => router.push("/(face-register)/register-face")}
              >
                <Text className="text-white font-pmedium text-xs">Đăng ký ngay</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
    }
  };
  
  return (
    <View className="bg-[#1a1a1a] rounded-xl overflow-hidden border border-[#333333] mb-4">
      {renderStatus()}
      
      {lastCheckedTime && !loading && !error && !apiTimeout && (
        <View className="px-4 pb-2">
          <Text className="text-gray-500 text-xs italic">
            Cập nhật lúc: {new Date(lastCheckedTime).toLocaleTimeString()} {new Date(lastCheckedTime).toLocaleDateString()}
          </Text>
        </View>
      )}
    </View>
  );
};

export default FaceRegistrationCard;