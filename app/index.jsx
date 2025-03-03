import { StatusBar } from "expo-status-bar";
import { Redirect, router } from "expo-router";
import { View, Text, Image, ScrollView, ImageBackground } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { images } from "../constants";
import { CustomButton, Loader } from "../components";
import { useGlobalContext } from "../context/GlobalProvider";

const Welcome = () => {
  const { loading, isLogged } = useGlobalContext();

  if (!loading && isLogged) return <Redirect href="/home" />;

  return (
    <ImageBackground
      source={images.gif}
      style={{ flex: 1 }}
      resizeMode="cover"
    >
      <SafeAreaView className="h-full">
        <Loader isLoading={loading} />

        <ScrollView
          contentContainerStyle={{
            height: "100%",
          }}
        >
          <View className="w-full flex justify-center items-center h-full px-4 bg-black/70">
            <Image
              source={images.logo}
              className="w-[160px] h-[100px]"
              resizeMode="contain"
            />

            <View className="relative mt-8">
              <Text className="text-3xl text-white font-bold text-center">
                Khám Phá Vô Tận{"\n"}
                Tiềm Năng Cùng{" "}
                <Text className="text-[#e63946]">ADSFO</Text>
              </Text>
            </View>

            <Text className="text-sm font-pregular text-gray-100 mt-7 text-center">
              Nơi Công Nghệ Gặp Gỡ Sáng Tạo: Hãy Bắt Đầu Hành Trình
              Không Giới Hạn Cùng Hệ Thống Nhận Diện Khuôn Mặt
            </Text>

            <CustomButton
              title="Tiếp Tục Với Email"
              handlePress={() => router.push("/sign-in")}
              containerStyles="w-full mt-12 bg-[#e63946]"
            />
          </View>
        </ScrollView>

        <StatusBar backgroundColor="transparent" translucent style="light" />
      </SafeAreaView>
    </ImageBackground>
  );
};

export default Welcome;