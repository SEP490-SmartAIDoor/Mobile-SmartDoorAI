import { useEffect, useState, useCallback } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Image,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Modal,
  StatusBar,
  RefreshControl,
} from "react-native";

import { images, icons } from "../../constants";
import { CustomButton, FaceRegistrationCard } from "../../components";
import { useGlobalContext } from "../../context/GlobalProvider";
import { getFaceRegistrationStatus } from "../../lib/employee-face-api";
import AsyncStorage from "@react-native-async-storage/async-storage";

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

const FACE_STATUS_KEY = "face_registration_status";

const Home = () => {
  const { isLogged, user, logout } = useGlobalContext();
  const [menuVisible, setMenuVisible] = useState(false);
  const [notificationCount, setNotificationCount] = useState(10);
  const [expandedNews, setExpandedNews] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [isFaceApproved, setIsFaceApproved] = useState(false);
  const [isLoadingFaceStatus, setIsLoadingFaceStatus] = useState(true);
  const [faceStatus, setFaceStatus] = useState(null);
  const [faceStatusError, setFaceStatusError] = useState(false);
  const [lastCheckedTime, setLastCheckedTime] = useState(null);

  const loadSavedFaceStatus = async () => {
    try {
      if (!user?.id) return false;

      const savedData = await AsyncStorage.getItem(FACE_STATUS_KEY);
      if (savedData) {
        const parsedData = JSON.parse(savedData);

        if (parsedData.userId === user.id) {
          const status = parsedData.status;
          const timestamp = new Date(parsedData.timestamp);
          const now = new Date();

          setFaceStatus(status);
          setLastCheckedTime(timestamp);

          const isApproved =
            status === "APPROVED" || status === "WAITING_APPROVAL";
          setIsFaceApproved(isApproved);

          const hoursSinceLastCheck = (now - timestamp) / (1000 * 60 * 60);

          return hoursSinceLastCheck < 12; // Coi là dữ liệu còn mới nếu check dưới 12 giờ
        }
      }
      return false;
    } catch (error) {
      console.log("Lỗi khi đọc trạng thái đã lưu:", error);
      return false;
    }
  };

  const saveFaceStatus = async (status) => {
    try {
      if (!user?.id) return;

      const now = new Date();
      const dataToSave = {
        userId: user.id,
        status: status,
        timestamp: now.toISOString(),
      };

      await AsyncStorage.setItem(FACE_STATUS_KEY, JSON.stringify(dataToSave));
      setLastCheckedTime(now);
    } catch (error) {
      console.log("Lỗi khi lưu trạng thái:", error);
    }
  };

  const checkFaceRegistration = async (showLoading = true) => {
    if (!user?.id) return;

    if (showLoading) {
      setIsLoadingFaceStatus(true);
      setFaceStatusError(false);
    }

    try {
      const response = await getFaceRegistrationStatus(user.id);

      if (response && response.success && response.data) {
        const status = response.data.status;
        setFaceStatus(status);

        const isApproved =
          status === "APPROVED" || status === "WAITING_APPROVAL";
        setIsFaceApproved(isApproved);

        saveFaceStatus(status);
      } else {
        setFaceStatus("UNKNOWN");
        setIsFaceApproved(false);
      }
    } catch (error) {
      console.log("Lỗi khi kiểm tra trạng thái khuôn mặt:", error);
      setFaceStatusError(true);
    } finally {
      setIsLoadingFaceStatus(false);
    }
  };

  useEffect(() => {
    const initializeFaceStatus = async () => {
      if (!user?.id) return;

      const hasFreshData = await loadSavedFaceStatus();

      if (!hasFreshData) {
        checkFaceRegistration(true);
      } else {
        setIsLoadingFaceStatus(false);
      }
    };

    initializeFaceStatus();
  }, [user, refreshTrigger]);

  const handleRetryCheckStatus = () => {
    checkFaceRegistration(true);
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    checkFaceRegistration(false);

    setRefreshTrigger((prev) => prev + 1);

    setTimeout(() => {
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
    } else {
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
                  {notificationCount > 9 ? "9+" : notificationCount}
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

      <View className="px-5 py-3 bg-[#1a1a1a] border-b border-[#333333]">
        {isLogged && user && formatWelcomeMessage()}
      </View>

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
        {isLogged && user && (
          <View className="px-5 mt-5">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-white text-lg font-pbold">
                Trạng thái đăng ký
              </Text>

              {faceStatusError && (
                <TouchableOpacity
                  onPress={handleRetryCheckStatus}
                  className="bg-[#e63946] px-3 py-1 rounded-lg"
                >
                  <Text className="text-white font-pmedium text-xs">
                    Kiểm tra lại
                  </Text>
                </TouchableOpacity>
              )}

              {!isLoadingFaceStatus && lastCheckedTime && (
                <Text className="text-gray-400 text-xs">
                  Cập nhật: {new Date(lastCheckedTime).toLocaleTimeString()}
                </Text>
              )}
            </View>

            <FaceRegistrationCard
              userId={user.id}
              refreshTrigger={refreshTrigger}
              isLoading={isLoadingFaceStatus}
              status={faceStatus}
              onRetry={handleRetryCheckStatus}
              hasError={faceStatusError}
            />
          </View>
        )}

        <View className="px-5 mt-4">
          <Text className="text-white text-lg font-pbold mb-4">Tiện ích</Text>

          <View className="bg-[#151515] rounded-xl p-4 border border-[#333333] mb-6">
            {/* Hiển thị tiện ích dựa trên trạng thái của isFaceApproved */}
            {isFaceApproved ? (
              // Chỉ hiển thị 2 tiện ích khi đã đăng ký khuôn mặt, chiếm full width
              <View className="flex-row justify-between">
                <View className="w-[48%]">
                  <FeatureCard
                    icon={images.log}
                    title="Nhật ký truy cập"
                    onPress={() => router.push("/(access-log)/access-log")}
                    iconSize="w-6 h-6"
                  />
                </View>
                <View className="w-[48%]">
                  <FeatureCard
                    icon={images.schedule}
                    title="Lịch làm việc"
                    onPress={() => router.push("/(schedule)/schedule")}
                    iconSize="w-6 h-6"
                  />
                </View>
              </View>
            ) : (
              // Hiển thị 3 tiện ích khi chưa đăng ký khuôn mặt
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
                <View className="w-[31%]">
                  <FeatureCard
                    icon={images.face}
                    title="Đăng ký khuôn mặt"
                    onPress={() =>
                      router.push("/(face-register)/register-face")
                    }
                    iconSize="w-6 h-6"
                  />
                </View>
              </View>
            )}
          </View>
        </View>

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
