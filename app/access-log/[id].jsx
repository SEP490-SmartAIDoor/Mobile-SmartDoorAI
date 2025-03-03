import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity, ScrollView } from 'react-native';
import { useLocalSearchParams, Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

export default function AccessLogDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [logEntry, setLogEntry] = useState(null);

  useEffect(() => {
    // Simulate fetching the specific log entry
    const fetchLogEntry = async () => {
      try {
        // In a real app, this would be an API call
        await new Promise(resolve => setTimeout(resolve, 1000));

        setLogEntry({
          id,
          name: 'Bảo Ngọc',
          email: 'kieutranquocson5@gmail.com',
          date: '03/03/2025',
          time: '21:43',
          type: id.includes('0') ? 'EXIT' : 'ENTRY'
        });
      } catch (error) {
        console.error('Error fetching log entry:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchLogEntry();
  }, [id]);

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#0a0a0a]">
        <StatusBar style="light" backgroundColor="#0a0a0a" />
        <Stack.Screen
          options={{
            headerStyle: { backgroundColor: '#121212' },
            headerShadowVisible: false,
            headerTitle: () => (
              <Text className="text-white text-xl font-pbold">Chi tiết nhật ký</Text>
            ),
            headerTintColor: 'white',
          }}
        />
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#e63946" />
          <Text className="text-white mt-4 font-pmedium">Đang tải dữ liệu...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!logEntry) {
    return (
      <SafeAreaView className="flex-1 bg-[#0a0a0a]">
        <StatusBar style="light" backgroundColor="#0a0a0a" />
        <Stack.Screen
          options={{
            headerStyle: { backgroundColor: '#121212' },
            headerShadowVisible: false,
            headerTitle: () => (
              <Text className="text-white text-xl font-pbold">Chi tiết nhật ký</Text>
            ),
            headerTintColor: 'white',
          }}
        />
        <View className="flex-1 justify-center items-center px-4">
          <Ionicons name="alert-circle-outline" size={48} color="#e63946" />
          <Text className="text-white mt-4 font-pmedium text-center">
            Không tìm thấy dữ liệu cho bản ghi này.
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
      <Text className={`${isHighlighted ? 'text-[#e63946]' : 'text-white'} font-pmedium`}>
        {value}
      </Text>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-[#0a0a0a]">
      <StatusBar style="light" backgroundColor="#0a0a0a" />
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: '#121212' },
          headerShadowVisible: false,
          headerTitle: () => (
            <Text className="text-white text-xl font-pbold">Chi tiết nhật ký</Text>
          ),
          headerTintColor: 'white',
        }}
      />

      <ScrollView className="flex-1 px-5 py-4">
        {/* User info section */}
        <View className="bg-[#1a1a1a] rounded-xl p-4 mb-5 border border-[#333333]">
          <View className="flex-row items-center mb-4">
            <View className="bg-[#252525] w-16 h-16 rounded-full justify-center items-center mr-4">
              <Text className="text-white text-2xl font-pbold">
                {logEntry.name.charAt(0)}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-white text-lg font-pbold mb-1">{logEntry.name}</Text>
              <Text className="text-gray-400 font-pregular">{logEntry.email}</Text>
            </View>
            <View
              className="py-2 px-3 rounded-xl"
              style={{
                backgroundColor: logEntry.type === 'EXIT'
                  ? 'rgba(230, 57, 70, 0.2)'
                  : 'rgba(76, 175, 80, 0.2)'
              }}
            >
              <Text
                className="font-pbold"
                style={{
                  color: logEntry.type === 'EXIT'
                    ? '#e63946'
                    : '#4CAF50'
                }}
              >
                {logEntry.type}
              </Text>
            </View>
          </View>

          <InfoRow label="Ngày" value={logEntry.date} />
          <InfoRow label="Thời gian" value={logEntry.time} isHighlighted={true} />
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
              alert('Tính năng báo cáo đang được phát triển.');
            }}
          >
            <Text className="text-white font-pbold">Báo cáo</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}