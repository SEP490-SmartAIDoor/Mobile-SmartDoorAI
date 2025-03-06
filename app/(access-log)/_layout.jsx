import React, { useEffect } from "react";
import { View, TouchableOpacity } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Loader } from "../../components";
import { useGlobalContext } from "../../context/GlobalProvider";
import { useRouter, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

export default function FaceRegisterLayout() {
  const { loading, user } = useGlobalContext();
  const router = useRouter();

  useEffect(() => {
    if (!user) {
      router.replace("/login");
    }
  }, [user]);

  if (!user) return null;

  return (
    <View className="flex-1 bg-primary">
      <Stack>
        <Stack.Screen
          name="access-log"
          options={{
            // Cho hiện header
            headerShown: true,
            headerBackVisible: false,
            // Đổi màu header nếu muốn
            headerStyle: { backgroundColor: "#161622" },
            // Màu icon, text
            headerTintColor: "#fff",
            // Tuỳ chỉnh nút quay lại trang chủ
            headerLeft: () => (
              <TouchableOpacity
                style={{ marginLeft: 12 }}
                onPress={() => router.push("/home")}
              >
                <Ionicons name="home" size={24} color="white" />
              </TouchableOpacity>
            ),
            // Nếu muốn tiêu đề
            headerTitle: "Access Log",
          }}
        />
      </Stack>

      {/* Loader hiển thị khi đang loading */}
      <Loader isLoading={loading} />

      {/* Thanh status bar */}
      <StatusBar backgroundColor="#161622" style="light" />
    </View>
  );
}
