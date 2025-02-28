import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StatusBar,
  ScrollView,
} from "react-native";

import { icons } from "../../constants";

// Component cho từng thông báo
const NotificationItem = ({ item, onPress }) => (
  <TouchableOpacity
    className="bg-[#1a1a1a] p-4 rounded-xl mb-3 border border-[#333333]"
    activeOpacity={0.8}
    onPress={() => onPress(item)}
  >
    <View className="flex-row">
      <View className="w-10 h-10 bg-[#2a2a2a] rounded-full items-center justify-center mr-3">
        <Image
          source={
            item.type === "face" ? icons.face :
            item.type === "access" ? icons.log :
            item.type === "schedule" ? icons.schedule :
            icons.bell
          }
          className="w-5 h-5"
          resizeMode="contain"
        />
      </View>
      <View className="flex-1">
        <View className="flex-row justify-between items-start">
          <Text className="text-white font-pbold text-base flex-1 mr-2">{item.title}</Text>
          <Text className="text-gray-400 text-xs">{item.time}</Text>
        </View>
        <Text className="text-gray-300 mt-1">{item.message}</Text>
        {!item.read && (
          <View className="absolute -top-1 -left-12 w-3 h-3 rounded-full bg-[#e63946]" />
        )}
      </View>
    </View>
  </TouchableOpacity>
);

const Notifications = () => {
  // Dữ liệu mẫu cho thông báo
  const [notifications, setNotifications] = useState([
    {
      id: "1",
      title: "Đăng ký khuôn mặt thành công",
      message: "Khuôn mặt của bạn đã được đăng ký thành công vào hệ thống.",
      time: "Hôm nay, 10:30",
      read: false,
      type: "face",
    },
    {
      id: "2",
      title: "Truy cập hệ thống",
      message: "Phát hiện truy cập hệ thống từ thiết bị mới ở Hà Nội.",
      time: "Hôm nay, 09:15",
      read: false,
      type: "access",
    },
    {
      id: "3",
      title: "Lịch làm việc đã được cập nhật",
      message: "Lịch làm việc tuần tới của bạn đã được cập nhật. Bấm để xem chi tiết.",
      time: "Hôm qua, 17:45",
      read: true,
      type: "schedule",
    },
    {
      id: "4",
      title: "Cập nhật chính sách bảo mật",
      message: "Chính sách bảo mật dữ liệu sinh trắc học đã được cập nhật.",
      time: "28/02/2025, 14:20",
      read: true,
      type: "system",
    },
    {
      id: "5",
      title: "Nhắc nhở xác thực hai lớp",
      message: "Vui lòng bật xác thực hai lớp để tăng cường bảo mật tài khoản.",
      time: "27/02/2025, 11:05",
      read: true,
      type: "system",
    },
    {
      id: "6",
      title: "Thiết bị mới được đăng ký",
      message: "Thiết bị Samsung Galaxy S25 vừa được đăng ký cho tài khoản của bạn.",
      time: "26/02/2025, 15:22",
      read: true,
      type: "access",
    },
    {
      id: "7",
      title: "Cập nhật phần mềm nhận diện",
      message: "Hệ thống nhận diện khuôn mặt đã được nâng cấp lên phiên bản 2.4.5.",
      time: "25/02/2025, 09:17",
      read: true,
      type: "system",
    },
    {
      id: "8",
      title: "Nhắc nhở lịch họp",
      message: "Cuộc họp đánh giá Q1 sẽ diễn ra vào ngày 03/03/2025 lúc 14:00.",
      time: "23/02/2025, 08:30",
      read: true,
      type: "schedule",
    },
    {
      id: "9",
      title: "Thông báo nghỉ lễ",
      message: "Công ty sẽ nghỉ lễ từ ngày 30/04 đến hết ngày 03/05/2025.",
      time: "22/02/2025, 16:45",
      read: true,
      type: "system",
    },
    {
      id: "10",
      title: "Mô hình AI mới",
      message: "Mô hình AI mới đã được triển khai với độ chính xác tăng 15%.",
      time: "21/02/2025, 10:12",
      read: true,
      type: "system",
    },
  ]);

  const [expandedList, setExpandedList] = useState(false);
  const displayedNotifications = expandedList ? notifications : notifications.slice(0, 5);

  const handleNotificationPress = (notification) => {
    setNotifications(
      notifications.map((item) =>
        item.id === notification.id ? { ...item, read: true } : item
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications(
      notifications.map((item) => ({ ...item, read: true }))
    );
  };

  // Đếm số thông báo chưa đọc
  const unreadCount = notifications.filter(item => !item.read).length;

  return (
    <SafeAreaView className="bg-[#0a0a0a] h-full">
      <StatusBar backgroundColor="#0a0a0a" barStyle="light-content" />

      <View className="flex-row justify-between items-center px-5 py-4 border-b border-[#333333] bg-[#121212]">
        <Text className="text-white text-xl font-pbold">Thông báo</Text>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={markAllAsRead}>
            <Text className="text-[#e63946] font-pbold text-sm">Đánh dấu đã đọc</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {displayedNotifications.length > 0 ? (
          <>
            {displayedNotifications.map((item) => (
              <NotificationItem
                key={item.id}
                item={item}
                onPress={handleNotificationPress}
              />
            ))}

            {!expandedList && notifications.length > 5 && (
              <TouchableOpacity
                className="bg-[#1a1a1a] p-4 rounded-xl flex items-center justify-center border border-[#333333] mt-2"
                onPress={() => setExpandedList(true)}
              >
                <Text className="text-[#e63946] font-pbold">
                  Xem thêm {notifications.length - 5} thông báo
                </Text>
              </TouchableOpacity>
            )}

            {expandedList && (
              <TouchableOpacity
                className="bg-[#1a1a1a] p-4 rounded-xl flex items-center justify-center border border-[#333333] mt-2"
                onPress={() => setExpandedList(false)}
              >
                <Text className="text-[#e63946] font-pbold">
                  Thu gọn
                </Text>
              </TouchableOpacity>
            )}
          </>
        ) : (
          <View className="flex items-center justify-center py-10">
            <Text className="text-white text-center font-pbold text-lg">Không có thông báo nào</Text>
            <Text className="text-gray-400 text-center mt-2">Các thông báo mới sẽ xuất hiện ở đây</Text>
          </View>
        )}
      </ScrollView>

      {/* Footer với phiên bản */}
      <View className="px-5 py-4 bg-[#121212] border-t border-[#333333] items-center">
        <Text className="text-gray-500 font-pregular text-xs">
          © 2025 Hệ thống nhận diện khuôn mặt
        </Text>
        <Text className="text-gray-500 font-pregular text-xs mt-1">
          Phiên bản 1.0.5
        </Text>
      </View>
    </SafeAreaView>
  );
};

export default Notifications;