import { useState } from "react";
import { Link, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { View, Text, ScrollView, Dimensions, Alert, Image } from "react-native";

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
      Alert.alert("Error", "Please fill in all fields");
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

      Alert.alert("Success", "Login successful");
      router.replace("/home");
    } catch (error) {
      Alert.alert("Error", error.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="bg-primary h-full">
      <ScrollView>
        <View
          className="w-full flex justify-center h-full px-4 my-6"
          style={{
            minHeight: Dimensions.get("window").height - 100,
          }}
        >
          <Image
            source={images.logo}
            resizeMode="contain"
            className="w-[115px] h-[34px]"
          />

          <Text className="text-2xl font-semibold text-white mt-10 font-psemibold">
            Employee Login
          </Text>

          <FormField
            title="Email"
            value={form.email}
            handleChangeText={(e) => setForm({ ...form, email: e })}
            otherStyles="mt-7"
            keyboardType="email-address"
          />

          <FormField
            title="Login Code"
            value={form.code}
            handleChangeText={(e) => setForm({ ...form, code: e })}
            otherStyles="mt-7"
            keyboardType="default"
            secureTextEntry={false} // No password hiding for code
          />

          <CustomButton
            title="Login"
            handlePress={submit}
            containerStyles="mt-7"
            isLoading={isSubmitting}
          />

          <View className="flex justify-center pt-5 flex-row">
            <Text className="text-base text-gray-100 font-pregular text-center">
              Enter your employee email and login code
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default SignIn;
