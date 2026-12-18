/**
 * Dealer Stack Navigation Layout (mobile-app)
 */

import { Stack } from "expo-router";
import React from "react";
import { View } from "react-native";

import { AQUAPURE_COLORS } from "@/constants/aquapureTheme";
import { useAuth } from "@/context/AuthContext";

export const unstable_settings = {
  anchor: "portal",
};

export default function DealerStackLayout() {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || user?.role !== "dealer") {
    return (
      <View style={{ flex: 1, backgroundColor: AQUAPURE_COLORS.background }} />
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: AQUAPURE_COLORS.primaryDark },
        headerTintColor: AQUAPURE_COLORS.secondary,
        headerTitleStyle: { fontWeight: "700" },
        contentStyle: { backgroundColor: AQUAPURE_COLORS.background },
      }}>
      <Stack.Screen name="portal" options={{ headerShown: false }} />
      <Stack.Screen name="pending" options={{ title: "Application Pending" }} />
      <Stack.Screen name="rejected" options={{ title: "Application Status" }} />
    </Stack>
  );
}
