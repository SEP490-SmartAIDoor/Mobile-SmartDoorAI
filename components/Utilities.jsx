import React from "react";
import { ScrollView, View, Text, Image, TouchableOpacity, Alert } from "react-native";
import { useRouter } from "expo-router";
import { images } from "../constants";
import { useGlobalContext } from "../context/GlobalProvider";

const Utilities = () => {
  const router = useRouter();
  const { user } = useGlobalContext();

  const handleFaceRegister = () => {
    if (!user) {
      Alert.alert(
        "Thông báo",
        "Vui lòng đăng nhập để sử dụng tính năng này",
        [
          {
            text: "Đăng nhập",
            onPress: () => router.push("/login"),
          },
          {
            text: "Hủy",
            style: "cancel",
          },
        ]
      );
      return;
    }
    router.push("/(face-register)/register-face");
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="px-4"
    >
      <View className="flex flex-row space-x-4">
        <TouchableOpacity className="flex items-center">
          <Image
            source={images.calendar}
            className="w-10 h-10"
            resizeMode="contain"
          />
          <Text className="mt-2 text-sm text-gray-100">Lịch làm việc</Text>
        </TouchableOpacity>

        <TouchableOpacity className="flex items-center">
          <Image
            source={images.history}
            className="w-10 h-10"
            resizeMode="contain"
          />
          <Text className="mt-2 text-sm text-gray-100">Lịch sử ra vào</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="flex items-center"
          onPress={handleFaceRegister}
        >
          <Image
            source={images.face_register}
            className="w-10 h-10"
            resizeMode="contain"
          />
          <Text className="mt-2 text-sm text-gray-100">
            Đăng ký khuôn mặt
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export default Utilities;
