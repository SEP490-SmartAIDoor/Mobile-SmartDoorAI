import React, { useEffect } from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Loader } from "../../components";
import { useGlobalContext } from "../../context/GlobalProvider";
import { useRouter, Stack } from "expo-router";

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
          name="register-face"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="capture-face"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="preview-face"
          options={{
            headerShown: false,
          }}
        />
      </Stack>
      <Loader isLoading={loading} />
      <StatusBar backgroundColor="#161622" style="light" />
    </View>
  );
}
