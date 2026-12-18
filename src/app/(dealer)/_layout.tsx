/**
 * Dealer Stack Navigation Layout (mobile-app)
 */

import { Stack } from "expo-router";
import React from "react";

import { AQUAPURE_COLORS } from "@/constants/aquapureTheme";
import { useAuth } from "@/context/AuthContext";

export default function DealerStackLayout() {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || user?.role !== "dealer") {
    return null;
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: AQUAPURE_COLORS.primaryDark },
        headerTintColor: AQUAPURE_COLORS.secondary,
        headerTitleStyle: { fontWeight: "700" },
        contentStyle: { backgroundColor: AQUAPURE_COLORS.background },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="pending" options={{ title: "Application Pending" }} />
      <Stack.Screen name="rejected" options={{ title: "Application Status" }} />
    </Stack>
  );
}
