import { useEffect, useState } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Image,
  TouchableOpacity,
  Text,
  StatusBar,
  ScrollView,
} from "react-native";

import { images, icons } from "../../constants";
import { useGlobalContext } from "../../context/GlobalProvider";
import { Loader } from "../../components";

const InfoItem = ({ icon, title, value }) => (
  <View className="flex-row items-center bg-[#1a1a1a] p-4 rounded-xl mb-4 border border-[#333333]">
    <View className="w-10 h-10 bg-[#2a2a2a] rounded-full items-center justify-center mr-4">
      <Image source={icon} className="w-5 h-5" resizeMode="contain" />
    </View>
    <View className="flex-1">
      <Text className="text-gray-400 text-sm font-pmedium">{title}</Text>
      <Text className="text-white text-base font-pbold mt-1">{value}</Text>
    </View>
  </View>
);

const SettingItem = ({ icon, title, onPress }) => (
  <TouchableOpacity
    className="flex-row items-center bg-[#1a1a1a] p-4 rounded-xl mb-4 border border-[#333333]"
    activeOpacity={0.7}
    onPress={onPress}
  >
    <View className="w-10 h-10 bg-[#2a2a2a] rounded-full items-center justify-center mr-4">
      <Image source={icon} className="w-5 h-5" resizeMode="contain" />
    </View>
    <View className="flex-1">
      <Text className="text-white text-base font-pbold">{title}</Text>
    </View>
    <Image source={icons.arrowRight} className="w-5 h-5" resizeMode="contain" />
  </TouchableOpacity>
);

const Profile = () => {
  const { user, logout } = useGlobalContext();
  const [isLoading, setIsLoading] = useState(false);

  // Handle logout with confirmation
  const handleLogout = () => {
    logout(); // Use the logout function from GlobalContext
  };

  if (!user) {
    return (
      <SafeAreaView className="bg-[#0a0a0a] h-full">
        <View className="flex-1 justify-center items-center">
          <Text className="text-white text-lg font-pmedium">
            Vui lòng đăng nhập để xem thông tin
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="bg-[#0a0a0a] h-full">
      <StatusBar backgroundColor="#0a0a0a" barStyle="light-content" />
      <Loader isLoading={isLoading} />

      {/* Header with back button */}
      <View className="flex-row justify-between items-center px-5 py-4 border-b border-[#333333] bg-[#121212]">
        <TouchableOpacity onPress={() => router.back()} className="p-1">
          <Image source={icons.back} className="w-6 h-6" resizeMode="contain" />
        </TouchableOpacity>
        <Text className="text-white text-xl font-pbold">Hồ sơ cá nhân</Text>
        <View className="w-6" />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        className="px-5 py-4"
        contentContainerStyle={{ paddingBottom: 20 }}
      >
        {/* User Profile Section */}
        <View className="items-center mb-8">
          <View className="w-24 h-24 border-2 border-[#e63946] rounded-full items-center justify-center bg-[#1a1a1a] mb-3">
            {user.avatarUrl ? (
              <Image
                source={{ uri: user.avatarUrl }}
                className="w-full h-full rounded-full"
                resizeMode="cover"
              />
            ) : (
              <Text className="text-3xl text-white font-pbold">
                {user.name ? user.name.charAt(0).toUpperCase() : "U"}
              </Text>
            )}
          </View>
          <Text className="text-white text-xl font-pbold">
            {user.name || "Nhân viên"}
          </Text>
          <Text className="text-gray-400 mt-1 font-pmedium">{user.email}</Text>
        </View>

        {/* User Info Section */}
        <Text className="text-white text-lg font-pbold mb-4">
          Thông tin cá nhân
        </Text>

        <InfoItem
          icon={icons.profile}
          title="Mã nhân viên"
          value={user.code || "NV001"}
        />

        <InfoItem
          icon={icons.face}
          title="Trạng thái khuôn mặt"
          value="Đã đăng ký"
        />

        <InfoItem
          icon={icons.log}
          title="Lần truy cập gần nhất"
          value="Hôm nay, 10:30"
        />

        {/* Settings Section */}
        <Text className="text-white text-lg font-pbold mb-4 mt-6">Cài đặt</Text>

        <SettingItem
          icon={icons.face}
          title="Cập nhật khuôn mặt"
          onPress={() => console.log("Update face")}
        />

        <SettingItem
          icon={icons.logout}
          title="Đăng xuất"
          onPress={handleLogout}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

export default Profile;
