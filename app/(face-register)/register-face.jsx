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
import { router } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import Gif from "react-native-gif";
import { images, icons } from "../../constants";

const RegisterFace = () => {
  const instructions = [
    "Đảm bảo khuôn mặt được nhìn thấy rõ ràng",
    "Không đeo kính, khẩu trang hoặc các vật che khuôn mặt",
    "Đảm bảo ánh sáng đầy đủ và không bị ngược sáng",
    "Giữ điện thoại thẳng và để mặt trong khung hình trắng",
  ];

  return (
    <SafeAreaView
      className="bg-[#0a0a0a] flex-1"
      edges={["right", "left", "top"]}
    >
      <View
        className="bg-primary"
        style={{
          paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
        }}
      >
        <StatusBar backgroundColor="#0a0a0a" barStyle="light-content" />

        {/* Header */}
        <View className="bg-[#121212] border-b border-[#333333]">
          <View className="flex-row items-center h-16 px-5">
            <TouchableOpacity onPress={() => router.back()} className="p-2">
              <MaterialIcons name="arrow-back" size={24} color="white" />
            </TouchableOpacity>
            <Text className="text-white text-xl ml-2 font-pbold">
              Đăng ký khuôn mặt
            </Text>
          </View>
        </View>
      </View>

      {/* Scrollable Content */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20 }}
      >
        {/* Title and Description */}
        <View className="mb-6">
          <Text className="text-white text-2xl font-pbold mb-2">
            Chuẩn bị đăng ký
          </Text>
          <Text className="text-gray-300 text-base font-pregular">
            Vui lòng thực hiện theo hướng dẫn để đảm bảo chất lượng nhận diện
            tốt nhất
          </Text>
        </View>

        {/* Instructions */}
        <View className="mb-8 bg-[#1a1a1a] p-5 rounded-xl border border-[#333333]">
          <Text className="text-white text-lg font-pbold mb-4">
            Hướng dẫn đăng ký
          </Text>
          {instructions.map((instruction, index) => (
            <View key={index} className="flex-row items-start mb-4">
              <View className="w-2 h-2 bg-[#e63946] rounded-full mr-3 mt-2" />
              <Text className="text-gray-300 text-base font-pregular flex-1">
                {instruction}
              </Text>
            </View>
          ))}
        </View>

        {/* Example Image Space */}
        <View className="items-center mb-8">
          <View className="w-72 h-72 bg-[#1a1a1a] rounded-xl items-center justify-center overflow-hidden border border-[#333333]">
            <Gif
              source={require("../../assets/gif/guidance.gif")}
              style={{ width: "100%", height: "100%" }}
              resizeMode="contain"
            />
          </View>
          <Text className="text-gray-500 mt-3 text-sm font-pregular">
            Di chuyển đầu theo hướng dẫn để hoàn tất đăng ký
          </Text>
        </View>
      </ScrollView>

      {/* Bottom Button - Fixed */}
      <SafeAreaView edges={["bottom"]} className="bg-[#121212]">
        <View className="px-5 py-4 border-t border-[#333333]">
          <TouchableOpacity
            onPress={() => router.push("/capture-face")}
            className="bg-[#e63946] py-4 rounded-xl items-center"
          >
            <Text className="text-white font-pbold text-base">Tiếp tục</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
};

export default RegisterFace;
