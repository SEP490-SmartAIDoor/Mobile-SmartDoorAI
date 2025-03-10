import { Stack } from "expo-router";
import CalendarScheduleScreen from "./CalendarSchedule";

export default function Schedule() {
  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      <CalendarScheduleScreen />
    </>
  );
}
