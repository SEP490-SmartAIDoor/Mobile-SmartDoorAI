import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StatusBar,
  FlatList
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Animatable from 'react-native-animatable';
import { Ionicons } from '@expo/vector-icons';
import { VIEW_MODES } from '../../constants/access-log';

const AccessLogScreen = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState(VIEW_MODES.WEEK); // 'WEEK' or 'MONTH'
  const [accessLogs, setAccessLogs] = useState(null);
  const [loading, setLoading] = useState(true);

  const router = useRouter();

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Sample data based on the screenshot
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);

        const formatDate = (date) => {
          return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
        };

        const formatTime = (date) => {
          return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
        };

        setAccessLogs({
          today: {
            date: formatDate(today),
            entries: Array(6).fill(null).map((_, i) => ({
              id: `today-${i}`,
              name: 'Bảo Ngọc',
              email: 'kieutranquocson5@gmail.com',
              date: formatDate(today),
              time: `21:${(43 - i).toString().padStart(2, '0')}`,
              type: i === 0 ? 'EXIT' : 'ENTRY'
            }))
          },
          yesterday: {
            date: formatDate(yesterday),
            entries: Array(2).fill(null).map((_, i) => ({
              id: `yesterday-${i}`,
              name: 'Bảo Ngọc',
              email: 'kieutranquocson5@gmail.com',
              date: formatDate(yesterday),
              time: `21:${(43 - i).toString().padStart(2, '0')}`,
              type: i === 1 ? 'EXIT' : 'ENTRY'
            }))
          }
        });
      } catch (error) {
        console.error('Error fetching access logs:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const renderLogEntry = (entry) => {
    return (
      <Animatable.View
        key={entry.id}
        animation="fadeIn"
        duration={500}
        className="flex-row items-center py-4 border-b border-[#333333]"
      >
        <View className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: entry.type === 'EXIT' ? '#e63946' : '#4CAF50' }} />
        <View className="flex-1">
          <Text className="text-white font-pmedium">{entry.name}</Text>
          <Text className="text-gray-400 text-xs">{entry.email}</Text>
        </View>
        <View className="items-end mr-4">
          <Text className="text-white">{`${entry.date}`}</Text>
          <Text className="text-gray-400 text-xs">{entry.time}</Text>
        </View>
        <View className="w-20 items-center">
          <View
            className="py-1 px-2 rounded-md"
            style={{ backgroundColor: entry.type === 'EXIT' ? 'rgba(230, 57, 70, 0.2)' : 'rgba(76, 175, 80, 0.2)' }}
          >
            <Text
              className="text-xs font-pmedium"
              style={{ color: entry.type === 'EXIT' ? '#e63946' : '#4CAF50' }}
            >
              {entry.type}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          className="w-8 items-center"
          onPress={() => router.push(`/access-log/${entry.id}`)}
        >
          <Ionicons name="eye-outline" size={20} color="#3498db" />
        </TouchableOpacity>
      </Animatable.View>
    );
  };

  const renderLogGroup = (title, entries) => {
    return (
      <View className="mb-4">
        <View className="bg-[#1a1a1a] py-3 px-4 rounded-t-md">
          <Text className="text-white font-pmedium">{title}</Text>
        </View>
        <View className="bg-[#121212] px-4">
          <View className="flex-row py-3 border-b border-[#333333]">
            <Text className="flex-1 text-gray-400 text-xs font-pmedium">HỌ VÀ TÊN</Text>
            <Text className="w-24 text-gray-400 text-xs font-pmedium text-right">NGÀY THÁNG NĂM</Text>
            <Text className="w-20 text-gray-400 text-xs font-pmedium text-center">LOẠI ENTRY</Text>
            <Text className="w-8 text-gray-400 text-xs font-pmedium text-center">ACTION</Text>
          </View>
          {entries.map(renderLogEntry)}
        </View>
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

    if (!accessLogs) {
      return (
        <View className="flex-1 justify-center items-center">
          <Ionicons name="alert-circle-outline" size={48} color="#e63946" />
          <Text className="text-white mt-4">Không thể tải dữ liệu</Text>
        </View>
      );
    }

    return (
      <ScrollView className="flex-1">
        <View className="px-4 py-2">
          {renderLogGroup(`HÔM NAY - ${accessLogs.today.date}`, accessLogs.today.entries)}
          {renderLogGroup(`HÔM QUA - ${accessLogs.yesterday.date}`, accessLogs.yesterday.entries)}

          <View className="flex-row justify-between items-center mt-4 mb-8">
            <View className="flex-row items-center">
              <Text className="text-white mr-2">Hiển thị</Text>
              <View className="bg-[#1a1a1a] rounded-md px-2 py-1">
                <Text className="text-white">10</Text>
              </View>
              <Text className="text-white ml-2">dòng mỗi trang</Text>
            </View>

            <View className="flex-row">
              <TouchableOpacity className="bg-[#1a1a1a] rounded-l-md px-3 py-1 border-r border-[#333333]">
                <Text className="text-white">TRƯỚC</Text>
              </TouchableOpacity>
              <View className="bg-[#1a1a1a] px-3 py-1 border-r border-[#333333]">
                <Text className="text-white">Trang 1 / 1</Text>
              </View>
              <TouchableOpacity className="bg-[#1a1a1a] rounded-r-md px-3 py-1">
                <Text className="text-white">SAU</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#0a0a0a]">
      <StatusBar barStyle="light-content" backgroundColor="#0a0a0a" />

      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: '#121212' },
          headerShadowVisible: false,
          headerTitle: () => (
            <Text className="text-white text-xl font-pbold">Bảng quản lý</Text>
          ),
          headerRight: () => (
            <TouchableOpacity className="mr-4">
              <Ionicons name="notifications-outline" size={24} color="white" />
            </TouchableOpacity>
          ),
          headerLeft: () => (
            <TouchableOpacity className="ml-4" onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color="white" />
            </TouchableOpacity>
          ),
        }}
      />

      <View className="px-4 pt-4">
        <Text className="text-white text-xl font-pbold mb-4">Danh sách nhật ký truy cập</Text>

        <View className="flex-row mb-4">
          <View className="flex-1 mr-2 bg-[#1a1a1a] rounded-md flex-row items-center px-3">
            <Ionicons name="search" size={20} color="#CDCDE0" />
            <TextInput
              className="flex-1 py-2 px-2 text-white"
              placeholder="Tìm kiếm nhật ký truy cập..."
              placeholderTextColor="#CDCDE0"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <TouchableOpacity
            className="bg-[#e63946] rounded-md px-4 py-2 flex-row items-center"
            activeOpacity={0.8}
          >
            <Ionicons name="refresh" size={20} color="white" />
            <Text className="text-white font-pmedium ml-1">Làm mới</Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row justify-end mb-4">
          <View className="bg-[#1a1a1a] rounded-md overflow-hidden flex-row">
            <TouchableOpacity
              className={`px-4 py-2 ${viewMode === VIEW_MODES.WEEK ? 'bg-[#e63946]' : ''}`}
              onPress={() => setViewMode(VIEW_MODES.WEEK)}
            >
              <Text className="text-white font-pmedium">TUẦN</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className={`px-4 py-2 ${viewMode === VIEW_MODES.MONTH ? 'bg-[#e63946]' : ''}`}
              onPress={() => setViewMode(VIEW_MODES.MONTH)}
            >
              <Text className="text-white font-pmedium">THÁNG</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity className="ml-2 bg-[#1a1a1a] rounded-md px-4 py-2 flex-row items-center">
            <Ionicons name="filter" size={18} color="white" />
            <Text className="text-white ml-1">Hiển bộ lọc</Text>
          </TouchableOpacity>
        </View>
      </View>

      {renderContent()}
    </SafeAreaView>
  );
};

export default AccessLogScreen;