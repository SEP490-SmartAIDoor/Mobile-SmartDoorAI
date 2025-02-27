import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { FlatList, Image, RefreshControl, Text, View } from "react-native";

import { images } from "../../constants";
import useAppwrite from "../../lib/useAppwrite";
import { getAllPosts, getLatestPosts } from "../../lib/appwrite";
import { EmptyState, SearchInput, Trending, VideoCard } from "../../components";

const Home = () => {
  return (
    <SafeAreaView className="bg-primary h-full">
      <View className="flex-1 justify-center items-center">
        <Text className="text-white text-xl">Welcome to Smart Door AI</Text>
        <Text className="text-gray-100 text-base mt-2">Employee Portal</Text>
      </View>
    </SafeAreaView>
  );
};

export default Home;
