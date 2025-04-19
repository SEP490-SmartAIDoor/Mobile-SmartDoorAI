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
  StatusBar,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { images } from "../../constants";
import { CustomButton, FormField } from "../../components";
import { employeeLogin, getCurrentUser } from "../../lib/auth";
import { useGlobalContext } from "../../context/GlobalProvider";
import { translateError } from "../../lib/errorTranslation";

const SignIn = () => {
  const { setUser, setIsLogged } = useGlobalContext();
  const [isSubmitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    email: "",
    code: "",
  });

  const submit = async () => {
    if (form.email === "" || form.code === "") {
      Alert.alert("Lỗi", "Vui lòng điền đầy đủ thông tin");
      return;
    }

    setSubmitting(true);

    try {
      const result = await employeeLogin(form.email, form.code);

      await AsyncStorage.setItem('savedCredentials', JSON.stringify({
        email: form.email,
        code: form.code
      }));

      setUser({
        email: result.email,
        name: result.employeeName,
        id: result.employeeID,
        role: result.role,
        code: result.code,
        accessToken: result.token,
      });
      setIsLogged(true);

      router.replace("/home");
    } catch (error) {
      const errorMessage = translateError(
        error.message || "Đăng nhập thất bại"
      );
      Alert.alert("Lỗi", errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ImageBackground source={images.gif} style={{ flex: 1 }} resizeMode="cover">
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
              Đăng Nhập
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
              secureTextEntry={false}
              placeholder="Nhập mã đăng nhập của bạn..."
            />

            <CustomButton
              title="Đăng Nhập"
              handlePress={submit}
              containerStyles="mt-7 bg-[#e63946]"
              isLoading={isSubmitting}
            />

            <View className="flex justify-center pt-5 flex-row">
              <Text className="text-base text-gray-100 font-pregular text-center">
                Nhập email và mã đăng nhập của nhân viên
              </Text>
            </View>
          </View>
        </ScrollView>
        <StatusBar
          backgroundColor="transparent"
          translucent={true}
          barStyle="light-content"
        />
      </SafeAreaView>
    </ImageBackground>
  );
};

export default SignIn;
