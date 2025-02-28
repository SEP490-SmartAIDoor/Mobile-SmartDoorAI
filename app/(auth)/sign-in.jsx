import { useState } from "react";
import { Link, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  ScrollView,
  Dimensions,
  Alert,
  Image,
  ImageBackground,
  StatusBar // Thêm import StatusBar từ react-native
} from "react-native";

import { images } from "../../constants";
import { CustomButton, FormField } from "../../components";
// Import from auth.js instead of appwrite.js
import { employeeLogin, getCurrentUser } from "../../lib/auth";
import { useGlobalContext } from "../../context/GlobalProvider";

const SignIn = () => {
  const { setUser, setIsLogged } = useGlobalContext();
  const [isSubmitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    email: "",
    code: "", // Changed from password to code for employee login
  });

  const submit = async () => {
    if (form.email === "" || form.code === "") {
      Alert.alert("Lỗi", "Vui lòng điền đầy đủ thông tin");
      return;
    }

    setSubmitting(true);

    try {
      // Use employeeLogin instead of signIn
      const result = await employeeLogin(form.email, form.code);

      // Set user data directly from the login response
      setUser({
        email: result.email,
        name: result.employeeName,
      });
      setIsLogged(true);

      Alert.alert("Thành công", "Đăng nhập thành công");
      router.replace("/home");
    } catch (error) {
      Alert.alert("Lỗi", error.message || "Đăng nhập thất bại");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ImageBackground
      source={images.gif}
      style={{ flex: 1 }}
      resizeMode="cover"
    >
      <SafeAreaView className="h-full">
        <ScrollView>
          <View
            className="w-full flex justify-center h-full px-4 py-8 bg-black/70"
            style={{
              minHeight: Dimensions.get("window").height - 100,
            }}
          >
            <View className="items-center mb-6">
              <Image
                source={images.logo}
                resizeMode="contain"
                className="w-[160px] h-[100px]"
              />
            </View>

            <Text className="text-2xl font-semibold text-white mt-6 font-psemibold">
              Đăng Nhập Nhân Viên
            </Text>

            <FormField
              title="Email"
              value={form.email}
              handleChangeText={(e) => setForm({ ...form, email: e })}
              otherStyles="mt-7"
              keyboardType="email-address"
              placeholder="Nhập email của bạn..."
            />

            <FormField
              title="Mã Đăng Nhập"
              value={form.code}
              handleChangeText={(e) => setForm({ ...form, code: e })}
              otherStyles="mt-7"
              keyboardType="default"
              secureTextEntry={false} // No password hiding for code
              placeholder="Nhập mã đăng nhập của bạn..."
            />

            <CustomButton
              title="Đăng Nhập"
              handlePress={submit}
              containerStyles="mt-7"
              isLoading={isSubmitting}
            />

            <View className="flex justify-center pt-5 flex-row">
              <Text className="text-base text-gray-100 font-pregular text-center">
                Nhập email và mã đăng nhập của nhân viên
              </Text>
            </View>
          </View>
        </ScrollView>
        {/* Sử dụng StatusBar nhưng không gọi .setBarStyle vì đó không phải là phương thức của component */}
        <StatusBar backgroundColor="transparent" translucent={true} barStyle="light-content" />
      </SafeAreaView>
    </ImageBackground>
  );
};

export default SignIn;