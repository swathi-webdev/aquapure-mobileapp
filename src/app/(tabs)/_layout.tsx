/**
 * Bottom Tab Navigation Layout
 *
 * Defines the 5 main customer tabs: Home, Categories, Cart, Orders, and Profile.
 * Displays a live item count badge on the Cart tab from CartContext.
 */

import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AQUAPURE_COLORS } from "@/constants/aquapureTheme";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

export default function CustomerTabLayout() {
  const { user, isAuthenticated } = useAuth();
  const { cartTotalItemCount } = useCart();
  const safeAreaInsets = useSafeAreaInsets();
  const bottomSafePadding = Math.max(safeAreaInsets.bottom, 8);
  const tabBarContentHeight = 58;

  if (isAuthenticated && user?.role === "dealer") {
    return (
      <View style={{ flex: 1, backgroundColor: AQUAPURE_COLORS.background }} />
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: AQUAPURE_COLORS.primary,
        tabBarInactiveTintColor: AQUAPURE_COLORS.textMuted,
        tabBarHideOnKeyboard: true,
        tabBarAllowFontScaling: false,
        tabBarStyle: {
          backgroundColor: AQUAPURE_COLORS.secondary,
          borderTopColor: AQUAPURE_COLORS.border,
          borderTopWidth: 1,
          height: tabBarContentHeight + bottomSafePadding,
          paddingBottom: bottomSafePadding,
          paddingTop: 6,
          elevation: 8,
        },
        tabBarItemStyle: {
          paddingHorizontal: 2,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginBottom: 2,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "home" : "home-outline"}
              size={size}
              color={focused ? AQUAPURE_COLORS.primary : AQUAPURE_COLORS.textMuted}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="categories"
        options={{
          title: "Categories",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "grid" : "grid-outline"}
              size={size}
              color={focused ? AQUAPURE_COLORS.primary : AQUAPURE_COLORS.textMuted}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="cart"
        options={{
          title: "Cart",
          tabBarBadge: cartTotalItemCount > 0 ? cartTotalItemCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: AQUAPURE_COLORS.accent,
            color: AQUAPURE_COLORS.secondary,
            fontSize: 10,
            fontWeight: "700",
          },
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "cart" : "cart-outline"}
              size={size}
              color={focused ? AQUAPURE_COLORS.primary : AQUAPURE_COLORS.textMuted}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="orders"
        options={{
          title: "Orders",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "receipt" : "receipt-outline"}
              size={size}
              color={focused ? AQUAPURE_COLORS.primary : AQUAPURE_COLORS.textMuted}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "person" : "person-outline"}
              size={size}
              color={focused ? AQUAPURE_COLORS.primary : AQUAPURE_COLORS.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}
