import { useState } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { View, Image, TouchableOpacity, Text } from "react-native";

import { icons } from "../../constants";
import { logoutUser } from "../../lib/auth"; // Use your custom auth functions
import { useGlobalContext } from "../../context/GlobalProvider";
import { EmptyState, InfoBox, Loader } from "../../components";

const Profile = () => {
  const { user, logout } = useGlobalContext();
  const [isLoading, setIsLoading] = useState(false);

  // Handle logout with confirmation
  const handleLogout = () => {
    logout(); // Use the logout function from GlobalContext
  };

  if (!user) {
    return (
      <SafeAreaView className="bg-primary h-full">
        <View className="flex-1 justify-center items-center">
          <Text className="text-white text-lg">
            Please login to view your profile
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="bg-primary h-full">
      <Loader isLoading={isLoading} />

      <View className="w-full flex justify-center items-center mt-6 mb-12 px-4">
        <TouchableOpacity
          onPress={handleLogout}
          className="flex w-full items-end mb-10"
        >
          <Image
            source={icons.logout}
            resizeMode="contain"
            className="w-6 h-6"
          />
        </TouchableOpacity>

        {/* Profile Avatar - create placeholder if none available */}
        <View className="w-16 h-16 border border-secondary rounded-lg flex justify-center items-center bg-black-100">
          {user.avatarUrl ? (
            <Image
              source={{ uri: user.avatarUrl }}
              className="w-[90%] h-[90%] rounded-lg"
              resizeMode="cover"
            />
          ) : (
            <Text className="text-xl text-white font-bold">
              {user.name ? user.name.charAt(0).toUpperCase() : "U"}
            </Text>
          )}
        </View>

        <InfoBox
          title={user.name || "Employee"}
          containerStyles="mt-5"
          titleStyles="text-lg"
        />

        <Text className="text-gray-100 text-sm mt-1">{user.email}</Text>

        <View className="mt-5 flex flex-row">
          <InfoBox
            title="0"
            subtitle="Posts"
            titleStyles="text-xl"
            containerStyles="mr-10"
          />
          <InfoBox title="1.2k" subtitle="Followers" titleStyles="text-xl" />
        </View>
      </View>

      <EmptyState
        title="No Videos Found"
        subtitle="No videos found for this profile"
      />
    </SafeAreaView>
  );
};

export default Profile;
