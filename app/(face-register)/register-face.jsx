import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Platform,
  StatusBar,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import Gif from "react-native-gif";

const RegisterFace = () => {
  const router = useRouter();

  const instructions = [
    "Đảm bảo khuôn mặt được nhìn thấy rõ ràng",
    "Không đeo kính, khẩu trang hoặc các vật che khuôn mặt",
    "Đảm bảo ánh sáng đầy đủ và không bị ngược sáng",
    "Giữ điện thoại thẳng và để mặt trong khung hình trắng",
  ];

  return (
    <View
      className="flex-1 bg-primary"
      style={{
        paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
      }}
    >
      {/* Header */}
      <View className="z-10 bg-primary">
        <View className="flex-row items-center h-16 px-4 border-b border-gray-700">
          <TouchableOpacity onPress={() => router.back()} className="p-2">
            <MaterialIcons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text className="text-white text-xl ml-2 font-medium">Face ID</Text>
        </View>
      </View>

      {/* Scrollable Content */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16 }}
      >
        {/* Title and Description */}
        <View className="mb-6">
          <Text className="text-white text-2xl font-semibold mb-2">
            Chuẩn bị đăng ký
          </Text>
          <Text className="text-gray-400 text-base">
            Vui lòng thực hiện theo hướng dẫn để đảm bảo chất lượng nhận diện
            tốt nhất
          </Text>
        </View>

        {/* Instructions */}
        <View className="mb-8">
          <Text className="text-white text-lg font-medium mb-4">
            Hướng dẫn đăng ký
          </Text>
          {instructions.map((instruction, index) => (
            <View key={index} className="flex-row items-center mb-4">
              <View className="w-2 h-2 bg-blue-500 rounded-full mr-3" />
              <Text className="text-gray-300 text-base flex-1">
                {instruction}
              </Text>
            </View>
          ))}
        </View>

        {/* Example Image Space */}
        <View className="items-center mb-8">
          <View className="w-72 h-72 bg-gray-800 rounded-lg items-center justify-center overflow-hidden">
            <Gif
              source={require("../../assets/gif/guidance.gif")}
              style={{ width: "100%", height: "100%" }}
              resizeMode="contain"
            />
          </View>
          <Text className="text-gray-500 mt-3 text-sm">
            Di chuyển đầu theo hướng dẫn để hoàn tất đăng ký
          </Text>
        </View>
      </ScrollView>

      {/* Bottom Button - Fixed */}
      <View className="px-4 py-4 border-t border-gray-700 bg-primary">
        <TouchableOpacity
          onPress={() => router.push("/capture-face")}
          className="bg-blue-500 py-4 rounded-lg items-center"
        >
          <Text className="text-white font-semibold text-base">Tiếp tục</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default RegisterFace;
