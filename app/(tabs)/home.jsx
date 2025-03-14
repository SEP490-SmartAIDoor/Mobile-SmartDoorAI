import { useEffect, useState } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  FlatList,
  Image,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Modal,
  StatusBar,
  Dimensions,
  ActivityIndicator,
} from "react-native";

import { images, icons } from "../../constants";
import { CustomButton, FaceRegistrationCard } from "../../components";
import { useGlobalContext } from "../../context/GlobalProvider";
const FeatureCard = ({ icon, title, onPress, iconSize = "w-10 h-10" }) => {
  return (
    <TouchableOpacity
      className="bg-[#1a1a1a] p-3 rounded-xl border border-[#333333]"
      style={{ borderRadius: 16, minHeight: 100 }}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View className="items-center justify-center flex-1">
        <View className={`justify-center items-center mb-2 ${iconSize}`}>
          <Image
            source={icon}
            style={{ width: "80%", height: "80%" }}
            resizeMode="contain"
          />
        </View>
        <Text
          className="text-white font-pbold text-xs text-center"
          numberOfLines={2}
        >
          {title}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const NewsCard = ({ title, date, summary, image, onPress }) => (
  <TouchableOpacity
    className="bg-[#1a1a1a] p-4 rounded-xl mb-4 border border-[#333333]"
    activeOpacity={0.8}
    onPress={onPress}
  >
    <View className="flex-row">
      <View className="flex-1 mr-4">
        <Text className="text-[#e63946] font-pmedium mb-1">{date}</Text>
        <Text className="text-white font-pbold text-lg mb-2">{title}</Text>
        <Text className="text-gray-300 font-pregular">{summary}</Text>
      </View>
      {image && (
        <Image
          source={image}
          className="w-24 h-24 rounded-lg"
          resizeMode="cover"
        />
      )}
    </View>
  </TouchableOpacity>
);

const Home = () => {
  const { isLogged, user, logout } = useGlobalContext();
  const [menuVisible, setMenuVisible] = useState(false);
  const [notificationCount, setNotificationCount] = useState(10);
  const [expandedNews, setExpandedNews] = useState(false);
  
  const formatWelcomeMessage = () => {
    if (!user || !user.name) return null;

    const nameParts = user.name.split(" ");
    const firstName = nameParts.pop();
    const lastName = nameParts.join(" ");

    if (user.name.length < 20) {
      return (
        <View>
          <Text className="text-white font-pbold text-md">
            Chào mừng bạn đã trở lại,{" "}
            <Text className="text-[#e63946] font-pbold text-lg">
              {`\n${user.name}`}
            </Text>
          </Text>
        </View>
      );
    }
    // Otherwise split into two lines
    else {
      return (
        <View>
          <Text className="text-white font-pbold text-xl w-full">
            Chào mừng bạn đã trở lại,
          </Text>
          <Text className="text-[#e63946] font-pbold text-xl mt-1">
            {user.name}
          </Text>
        </View>
      );
    }
  };

  // Dummy news data
  const allNews = [
    {
      id: 1,
      title: "AI nhận diện khuôn mặt đạt độ chính xác 99.9%",
      date: "28/02/2025",
      summary:
        "Công nghệ AI mới nhất giúp nhận diện khuôn mặt chính xác hơn trong mọi điều kiện ánh sáng và góc độ.",
      image: images.news1,
    },
    {
      id: 2,
      title: "Bảo mật thông tin cá nhân trong hệ thống nhận diện",
      date: "25/02/2025",
      summary:
        "Các biện pháp mới nhất để bảo vệ dữ liệu sinh trắc học và thông tin nhận dạng cá nhân trong thời đại số.",
    },
    {
      id: 3,
      title: "Tích hợp hệ thống nhận diện với IoT",
      date: "22/02/2025",
      summary:
        "Kết nối thiết bị thông minh với hệ thống nhận diện khuôn mặt mang lại trải nghiệm liền mạch cho doanh nghiệp.",
      image: images.news3,
    },
    {
      id: 4,
      title:
        "Khắc phục lỗi hệ thống nhận diện khuôn mặt trong điều kiện ánh sáng yếu",
      date: "20/02/2025",
      summary:
        "Phiên bản cập nhật mới đã khắc phục các vấn đề thường gặp khi sử dụng trong môi trường thiếu sáng.",
      image: images.news4,
    },
    {
      id: 5,
      title: "Đào tạo nhân viên sử dụng hệ thống AI mới",
      date: "18/02/2025",
      summary:
        "Lịch đào tạo nhân viên sử dụng hệ thống nhận diện khuôn mặt đã được cập nhật.",
    },
    {
      id: 6,
      title: "Cập nhật chính sách bảo mật dữ liệu sinh trắc học",
      date: "15/02/2025",
      summary:
        "Các quy định mới về việc lưu trữ và xử lý dữ liệu khuôn mặt của nhân viên.",
      image: images.news6,
    },
  ];

  const displayedNews = expandedNews ? allNews : allNews.slice(0, 3);

  const toggleMenu = () => {
    setMenuVisible(!menuVisible);
  };

  return (
    <SafeAreaView className="bg-[#0a0a0a] h-full">
      <StatusBar backgroundColor="#0a0a0a" barStyle="light-content" />

      {/* Header with Menu */}
      <View className="flex-row justify-between items-center px-7 py-4 border-b border-[#333333] bg-[#121212]">
        <View className="flex-row px-2 items-center">
          <Image
            source={images.logo}
            style={{ width: 48, height: 50 }}
            resizeMode="contain"
          />
        </View>

        <View className="flex-row items-center">
          <TouchableOpacity
            className="mr-5 relative"
            onPress={() => router.push("/notification")}
          >
            <Image
              source={icons.bell}
              style={{ width: 28, height: 28 }}
              resizeMode="contain"
            />
            {notificationCount > 0 && (
              <View className="absolute -top-1 -right-1 bg-[#e63946] rounded-full w-5 h-5 items-center justify-center">
                <Text className="text-white text-xs font-pbold">
                  {notificationCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={toggleMenu}>
            <Image
              source={images.menu}
              style={{ width: 28, height: 28 }}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Welcome Section */}
      <View className="px-5 py-4 bg-[#1a1a1a] border-b border-[#333333]">
        {isLogged && user && formatWelcomeMessage()}
      </View>

      {/* Menu Dropdown */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={menuVisible}
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity
          className="flex-1 bg-black/80"
          activeOpacity={1}
          onPress={() => setMenuVisible(false)}
        >
          <View className="absolute right-4 top-16 bg-[#1a1a1a] rounded-xl p-3 border border-[#333333] w-48 shadow-xl">
            <TouchableOpacity
              className="py-3 px-2 flex-row items-center"
              onPress={() => {
                setMenuVisible(false);
                router.push("/profile");
              }}
            >
              <Image
                source={icons.profile}
                className="w-5 h-5 mr-3"
                resizeMode="contain"
              />
              <Text className="text-white font-pmedium">Hồ sơ</Text>
            </TouchableOpacity>

            <View className="border-t border-[#333333] my-1" />

            <TouchableOpacity
              className="py-3 px-2 flex-row items-center"
              onPress={() => {
                setMenuVisible(false);
                logout();
              }}
            >
              <Image
                source={icons.logout}
                className="w-5 h-5 mr-3"
                resizeMode="contain"
              />
              <Text className="text-white font-pmedium">Đăng xuất</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Face Registration Status Card */}
        {isLogged && user && (
          <View className="px-5 mt-6">
            <Text className="text-white text-xl font-pbold mb-4">Trạng thái đăng ký</Text>
            <FaceRegistrationCard userId={user.id} />
          </View>
        )}

        {/* Tiện ích Section */}
        <View className="px-5 mt-4">
          <Text className="text-white text-xl font-pbold mb-5">Tiện ích</Text>

          <View className="bg-[#151515] rounded-xl p-5 border border-[#333333] mb-8">
            <View className="flex-row justify-between">
              <View className="w-[31%]">
                <FeatureCard
                  icon={images.log}
                  title="Nhật ký truy cập"
                  onPress={() => router.push("/(access-log)/access-log")}
                  iconSize="w-7 h-7"
                />
              </View>
              <View className="w-[31%]">
                <FeatureCard
                  icon={images.schedule}
                  title="Lịch làm việc"
                  onPress={() => router.push("/(schedule)/schedule")}
                  iconSize="w-7 h-7"
                />
              </View>
              <View className="w-[31%]">
                <FeatureCard
                  icon={images.face}
                  title="Đăng ký khuôn mặt"
                  onPress={() => router.push("/(face-register)/register-face")}
                  iconSize="w-7 h-7"
                />
              </View>
            </View>
          </View>
        </View>

        {/* Tin tức Section */}
        <View className="px-5 mt-4 mb-8">
          <View className="flex-row justify-between items-center mb-5">
            <Text className="text-white text-xl font-pbold">
              Tin tức công nghệ
            </Text>
            <TouchableOpacity onPress={() => setExpandedNews(!expandedNews)}>
              <Text className="text-[#e63946] font-pbold">
                {expandedNews ? "Thu gọn" : "Xem tất cả"}
              </Text>
            </TouchableOpacity>
          </View>

          {displayedNews.map((news) => (
            <NewsCard
              key={news.id}
              title={news.title}
              date={news.date}
              summary={news.summary}
              image={news.image}
              onPress={() => console.log(`News ${news.id} pressed`)}
            />
          ))}

          {!expandedNews && allNews.length > 3 && (
            <TouchableOpacity
              className="bg-[#1a1a1a] p-4 rounded-xl flex items-center justify-center border border-[#333333]"
              onPress={() => setExpandedNews(true)}
            >
              <Text className="text-[#e63946] font-pbold">
                Xem thêm {allNews.length - 3} tin tức
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Footer with Version */}
        <View className="px-5 py-4 bg-[#121212] border-t border-[#333333] items-center">
          <Text className="text-gray-500 font-pregular text-xs">
            © 2025 Hệ thống nhận diện khuôn mặt
          </Text>
          <Text className="text-gray-500 font-pregular text-xs mt-1">
            Phiên bản 1.0.5
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default Home;