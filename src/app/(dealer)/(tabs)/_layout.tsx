/**
 * Dealer Bottom Tab Navigation Layout (mobile-app)
 */

import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AQUAPURE_COLORS } from "@/constants/aquapureTheme";
import { useOrders } from "@/context/OrdersContext";

export default function DealerTabsLayout() {
  const safeInsets = useSafeAreaInsets();
  const { bulkOrders } = useOrders();
  const bottomPad = Math.max(safeInsets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: AQUAPURE_COLORS.primaryDark,
        tabBarInactiveTintColor: AQUAPURE_COLORS.textMuted,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: AQUAPURE_COLORS.secondary,
          borderTopColor: AQUAPURE_COLORS.border,
          borderTopWidth: 1,
          height: 58 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 6,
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
          title: "Dashboard",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "stats-chart" : "stats-chart-outline"}
              size={size}
              color={focused ? AQUAPURE_COLORS.primaryDark : AQUAPURE_COLORS.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="wholesale"
        options={{
          title: "Wholesale",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "cube" : "cube-outline"}
              size={size}
              color={focused ? AQUAPURE_COLORS.primaryDark : AQUAPURE_COLORS.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="bulk-orders"
        options={{
          title: "Bulk Orders",
          tabBarBadge: bulkOrders.length > 0 ? bulkOrders.length : undefined,
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "layers" : "layers-outline"}
              size={size}
              color={focused ? AQUAPURE_COLORS.primaryDark : AQUAPURE_COLORS.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="business"
        options={{
          title: "Business",
          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={focused ? "business" : "business-outline"}
              size={size}
              color={focused ? AQUAPURE_COLORS.primaryDark : AQUAPURE_COLORS.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}
