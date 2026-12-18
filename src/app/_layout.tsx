/**
 * Root Navigation Layout
 *
 * Sets up the top-level Stack navigator for the entire AquaPure mobile app,
 * provides CartContext to all screens, and renders the AquaPure splash overlay.
 */

import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React from "react";
import { StatusBar } from "expo-status-bar";

import { AquaPureSplash } from "@/components/aquapure/AquaPureSplash";
import { AQUAPURE_COLORS } from "@/constants/aquapureTheme";
import { CartProvider } from "@/context/CartContext";

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <CartProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: AQUAPURE_COLORS.secondary },
          headerTintColor: AQUAPURE_COLORS.primary,
          headerTitleStyle: { fontWeight: "700", color: AQUAPURE_COLORS.text },
          contentStyle: { backgroundColor: AQUAPURE_COLORS.background },
        }}>
        {/* Main 5-tab Customer App */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

        {/* Customer Authentication Flow */}
        <Stack.Screen name="(auth)/login" options={{ title: "Sign In" }} />
        <Stack.Screen name="(auth)/register" options={{ title: "Create Account" }} />
        <Stack.Screen name="(auth)/forgot-password" options={{ title: "Reset Password" }} />

        {/* Product, Service & Notification Screens */}
        <Stack.Screen name="product/[id]" options={{ title: "Product Details" }} />
        <Stack.Screen name="service-booking" options={{ title: "Book a Service" }} />
        <Stack.Screen name="notifications" options={{ title: "Notifications" }} />
      </Stack>

      <AquaPureSplash />
    </CartProvider>
  );
}
