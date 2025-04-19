import { useEffect, useState, useCallback, useRef } from "react";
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
  RefreshControl,
} from "react-native";

import { images, icons } from "../../constants";
import { CustomButton, FaceRegistrationCard } from "../../components";
import { useGlobalContext } from "../../context/GlobalProvider";
import { getFaceRegistrationStatus } from "../../lib/employee-face-api";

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
        <Text className="text-[#e63946] font-pmedium text-xs mb-1">{date}</Text>
        <Text className="text-white font-pbold text-base mb-2">{title}</Text>
        <Text className="text-gray-300 font-pregular text-xs">{summary}</Text>
      </View>
      {image && (
        <Image
          source={image}
          className="w-20 h-20 rounded-lg"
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
  const [refreshing, setRefreshing] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [isFaceApproved, setIsFaceApproved] = useState(false);
  
  // Kiểm tra trạng thái đăng ký khuôn mặt
  useEffect(() => {
    const checkFaceRegistration = async () => {
      if (!user || !user.id) return;
      
      try {
        const response = await getFaceRegistrationStatus(user.id);
        
        if (response && response.success && response.data) {
          // Cập nhật trạng thái đã được phê duyệt hay chưa
          setIsFaceApproved(response.data.status === "APPROVED" || response.data.status === "WAITING_APPROVAL");
        }
      } catch (error) {
        console.error("Error checking face registration:", error);
      }
    };
    
    checkFaceRegistration();
  }, [user, refreshTrigger]);
  
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Increment the refresh trigger to force API refresh
    setRefreshTrigger(prev => prev + 1);
    // Simulate fetching new data
    setTimeout(() => {
      // Update notification count as an example of refreshed data
      setNotificationCount(Math.floor(Math.random() * 10) + 1);
      setRefreshing(false);
    }, 1500);
  }, []);
  
  const formatWelcomeMessage = () => {
    if (!user || !user.name) return null;

    const nameParts = user.name.split(" ");
    const firstName = nameParts.pop();
    const lastName = nameParts.join(" ");

    if (user.name.length < 20) {
      return (
        <View>
          <Text className="text-white font-pbold text-sm">
            Chào mừng bạn đã trở lại,{" "}
            <Text className="text-[#e63946] font-pbold text-base">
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
          <Text className="text-white font-pbold text-base w-full">
            Chào mừng bạn đã trở lại,
          </Text>
          <Text className="text-[#e63946] font-pbold text-base mt-1">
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
      <View className="flex-row justify-between items-center px-7 py-3 border-b border-[#333333] bg-[#121212]">
        <View className="flex-row px-2 items-center">
          <Image
            source={images.logo}
            style={{ width: 42, height: 44 }}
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
              style={{ width: 24, height: 24 }}
              resizeMode="contain"
            />
            {notificationCount > 0 && (
              <View className="absolute -top-1 -right-1 bg-[#e63946] rounded-full w-4 h-4 items-center justify-center">
                <Text className="text-white text-xs font-pbold">
                  {notificationCount > 9 ? '9+' : notificationCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={toggleMenu}>
            <Image
              source={images.menu}
              style={{ width: 24, height: 24 }}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Welcome Section */}
      <View className="px-5 py-3 bg-[#1a1a1a] border-b border-[#333333]">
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
          <View className="absolute right-4 top-16 bg-[#1a1a1a] rounded-xl p-3 border border-[#333333] w-44 shadow-xl">
            <TouchableOpacity
              className="py-2 px-2 flex-row items-center"
              onPress={() => {
                setMenuVisible(false);
                router.push("/profile");
              }}
            >
              <Image
                source={icons.profile}
                className="w-4 h-4 mr-3"
                resizeMode="contain"
              />
              <Text className="text-white font-pmedium text-sm">Hồ sơ</Text>
            </TouchableOpacity>

            <View className="border-t border-[#333333] my-1" />

            <TouchableOpacity
              className="py-2 px-2 flex-row items-center"
              onPress={() => {
                setMenuVisible(false);
                logout();
              }}
            >
              <Image
                source={icons.logout}
                className="w-4 h-4 mr-3"
                resizeMode="contain"
              />
              <Text className="text-white font-pmedium text-sm">Đăng xuất</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor="#e63946"
            colors={["#e63946"]}
            progressBackgroundColor="#1a1a1a"
          />
        }
      >
        {/* Face Registration Status Card */}
        {isLogged && user && (
          <View className="px-5 mt-5">
            <Text className="text-white text-lg font-pbold mb-3">Trạng thái đăng ký</Text>
            <FaceRegistrationCard 
              userId={user.id} 
              refreshTrigger={refreshTrigger}
            />
          </View>
        )}

        {/* Tiện ích Section */}
        <View className="px-5 mt-4">
          <Text className="text-white text-lg font-pbold mb-4">Tiện ích</Text>

          <View className="bg-[#151515] rounded-xl p-4 border border-[#333333] mb-6">
            <View className="flex-row justify-between">
              <View className="w-[31%]">
                <FeatureCard
                  icon={images.log}
                  title="Nhật ký truy cập"
                  onPress={() => router.push("/(access-log)/access-log")}
                  iconSize="w-6 h-6"
                />
              </View>
              <View className="w-[31%]">
                <FeatureCard
                  icon={images.schedule}
                  title="Lịch làm việc"
                  onPress={() => router.push("/(schedule)/schedule")}
                  iconSize="w-6 h-6"
                />
              </View>
              {/* Chỉ hiển thị nút đăng ký khuôn mặt nếu chưa được phê duyệt */}
              {!isFaceApproved && (
                <View className="w-[31%]">
                  <FeatureCard
                    icon={images.face}
                    title="Đăng ký khuôn mặt"
                    onPress={() => router.push("/(face-register)/register-face")}
                    iconSize="w-6 h-6"
                  />
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Tin tức Section */}
        <View className="px-5 mt-3 mb-6">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-white text-lg font-pbold">
              Tin tức công nghệ
            </Text>
            <TouchableOpacity onPress={() => setExpandedNews(!expandedNews)}>
              <Text className="text-[#e63946] font-pbold text-xs">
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
              className="bg-[#1a1a1a] p-3 rounded-xl flex items-center justify-center border border-[#333333]"
              onPress={() => setExpandedNews(true)}
            >
              <Text className="text-[#e63946] font-pbold text-xs">
                Xem thêm {allNews.length - 3} tin tức
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Footer with Version */}
        <View className="px-5 py-3 bg-[#121212] border-t border-[#333333] items-center">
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