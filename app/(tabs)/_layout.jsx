import { StatusBar } from "expo-status-bar";
import { Redirect, Tabs } from "expo-router";
import { Image, Text, View } from "react-native";

import { icons } from "../../constants";
import { Loader } from "../../components";
import { useGlobalContext } from "../../context/GlobalProvider";

const TabIcon = ({ icon, color, name, focused, badge = 0 }) => {
  return (
    <View className="flex items-center justify-center gap-2">
      <View className="relative">
        <Image
          source={icon}
          resizeMode="contain"
          tintColor={color}
          className="w-6 h-6"
        />
        {badge > 0 && (
          <View className="absolute -top-1 -right-1 bg-[#e63946] rounded-full w-4 h-4 items-center justify-center">
            <Text className="text-white text-xs font-pbold">{badge}</Text>
          </View>
        )}
      </View>
      <Text
        className={`${focused ? "font-psemibold" : "font-pregular"} text-xs`}
        style={{ color: color }}
      >
        {name}
      </Text>
    </View>
  );
};

const TabLayout = () => {
  const { loading, isLogged } = useGlobalContext();
  // Số thông báo để hiển thị badge
  const notificationCount = 10;

  if (!loading && !isLogged) return <Redirect href="/sign-in" />;

  return (
    <>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: "#e63946", // Màu đỏ cho tab active
          tabBarInactiveTintColor: "#CDCDE0",
          tabBarShowLabel: false,
          tabBarStyle: {
            backgroundColor: "#121212", // Màu nền đen
            borderTopWidth: 1,
            borderTopColor: "#333333",
            height: 60,
          },
        }}
      >
        <Tabs.Screen
          name="home"
          options={{
            title: "Trang chủ",
            headerShown: false,
            tabBarIcon: ({ color, focused }) => (
              <TabIcon
                icon={icons.home}
                color={color}
                name="Trang chủ"
                focused={focused}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="notification"
          options={{
            title: "Thông báo",
            headerShown: false,
            tabBarIcon: ({ color, focused }) => (
              <TabIcon
                icon={icons.bell}
                color={color}
                name="Thông báo"
                focused={focused}
                badge={notificationCount}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="profile"
          options={{
            title: "Hồ sơ",
            headerShown: false,
            tabBarIcon: ({ color, focused }) => (
              <TabIcon
                icon={icons.profile}
                color={color}
                name="Hồ sơ"
                focused={focused}
              />
            ),
          }}
        />
      </Tabs>

      <Loader isLoading={loading} />
      <StatusBar backgroundColor="#121212" style="light" />
    </>
  );
};

export default TabLayout;