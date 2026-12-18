/**
 * Bottom Tab Navigation Layout
 *
 * Defines the 5 main customer tabs: Home, Categories, Cart, Orders, and Profile.
 * Displays a live item count badge on the Cart tab from CartContext.
 */

import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";

import { AQUAPURE_COLORS } from "@/constants/aquapureTheme";
import { useCart } from "@/context/CartContext";

export default function CustomerTabLayout() {
  const { cartTotalItemCount } = useCart();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: AQUAPURE_COLORS.primary,
        tabBarInactiveTintColor: AQUAPURE_COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: AQUAPURE_COLORS.secondary,
          borderTopColor: AQUAPURE_COLORS.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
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
