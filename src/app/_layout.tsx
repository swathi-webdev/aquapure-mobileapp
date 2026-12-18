/**
 * Root Navigation Layout & Role Guard (mobile-app)
 *
 * Sets up the top-level Stack navigator, wraps the app in Auth/Products/Orders/
 * Service/Cart providers, and keeps Customer and Dealer portals isolated using a
 * single stabilized navigation guard (preventing recursive setState loops).
 */

import { Ionicons } from "@expo/vector-icons";
import {
  Stack,
  useRootNavigationState,
  useRouter,
  useSegments,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { AquaPureSplash } from "@/components/aquapure/AquaPureSplash";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { OrdersProvider } from "@/context/OrdersContext";
import { ProductsProvider } from "@/context/ProductsContext";
import { ServiceProvider } from "@/context/ServiceContext";

SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = {
  anchor: "(tabs)",
};

function RolePortalGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const routerRef = useRef(router);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  const segments = useSegments();
  const rootNavigationState = useRootNavigationState();
  const { user, isAuthenticated, authFeedback, clearAuthFeedback } = useAuth();
  const lastRedirectKeyRef = useRef<string | null>(null);

  const segmentList = segments as string[];
  const currentPath = segmentList.join("/");
  const topSegment = segmentList[0];

  useEffect(() => {
    if (!rootNavigationState?.key || !topSegment) return;

    let targetRoute: string | null = null;

    if (topSegment === "(dealer)") {
      if (!isAuthenticated || user?.role !== "dealer") {
        targetRoute = "/(auth)/login";
      }
    } else if (topSegment === "(tabs)") {
      if (isAuthenticated && user?.role === "dealer") {
        if (user.dealerStatus === "rejected") {
          targetRoute = "/(dealer)/rejected";
        } else if (user.dealerStatus === "pending") {
          targetRoute = "/(dealer)/pending";
        } else {
          targetRoute = "/(dealer)/portal";
        }
      }
    }

    if (!targetRoute) {
      lastRedirectKeyRef.current = null;
      return;
    }

    const redirectKey = `${currentPath}->${targetRoute}`;
    if (lastRedirectKeyRef.current === redirectKey) {
      return;
    }

    lastRedirectKeyRef.current = redirectKey;
    routerRef.current.replace(targetRoute as never);
  }, [
    rootNavigationState?.key,
    topSegment,
    currentPath,
    isAuthenticated,
    user?.role,
    user?.dealerStatus,
  ]);

  useEffect(() => {
    if (!authFeedback) return;
    const timer = setTimeout(() => {
      clearAuthFeedback();
    }, 3000);
    return () => clearTimeout(timer);
  }, [authFeedback, clearAuthFeedback]);

  return (
    <>
      {children}
      {authFeedback ? (
        <View pointerEvents="box-none" style={feedbackStyles.overlay}>
          <Pressable onPress={clearAuthFeedback} style={feedbackStyles.banner}>
            <Ionicons
              name={
                authFeedback.variant === "success"
                  ? "checkmark-circle"
                  : "information-circle"
              }
              size={22}
              color={AQUAPURE_COLORS.secondary}
            />
            <View style={feedbackStyles.bannerTextCol}>
              <Text style={feedbackStyles.bannerTitle}>{authFeedback.title}</Text>
              {authFeedback.message ? (
                <Text style={feedbackStyles.bannerMessage} numberOfLines={2}>
                  {authFeedback.message}
                </Text>
              ) : null}
            </View>
            <Ionicons name="close" size={18} color={AQUAPURE_COLORS.secondary} />
          </Pressable>
        </View>
      ) : null}
    </>
  );
}

const feedbackStyles = StyleSheet.create({
  overlay: {
    position: "absolute",
    bottom: 84,
    left: AQUAPURE_SPACING.lg,
    right: AQUAPURE_SPACING.lg,
    zIndex: 9999,
    elevation: 16,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: AQUAPURE_SPACING.md,
    backgroundColor: AQUAPURE_COLORS.primaryDark,
    borderRadius: AQUAPURE_RADIUS.lg,
    paddingHorizontal: AQUAPURE_SPACING.lg,
    paddingVertical: AQUAPURE_SPACING.md,
    ...AQUAPURE_SHADOW,
  },
  bannerTextCol: {
    flex: 1,
  },
  bannerTitle: {
    color: AQUAPURE_COLORS.secondary,
    fontSize: 14,
    fontWeight: "700",
  },
  bannerMessage: {
    color: AQUAPURE_COLORS.secondary,
    fontSize: 12,
    opacity: 0.92,
    marginTop: 2,
  },
});

export default function RootLayout() {
  return (
    <AuthProvider>
      <ProductsProvider>
        <OrdersProvider>
          <ServiceProvider>
            <CartProvider>
              <RolePortalGuard>
                <StatusBar style="dark" />
                <Stack
                  screenOptions={{
                    headerStyle: { backgroundColor: AQUAPURE_COLORS.secondary },
                    headerTintColor: AQUAPURE_COLORS.primary,
                    headerTitleStyle: {
                      fontWeight: "700",
                      color: AQUAPURE_COLORS.text,
                    },
                    contentStyle: { backgroundColor: AQUAPURE_COLORS.background },
                  }}>
                  {/* Main 5-tab Customer App */}
                  <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

                  {/* Dealer Portal Flow */}
                  <Stack.Screen name="(dealer)" options={{ headerShown: false }} />

                  {/* Customer & Dealer Authentication Flow */}
                  <Stack.Screen name="(auth)/login" options={{ title: "Sign In" }} />
                  <Stack.Screen
                    name="(auth)/register"
                    options={{ title: "Create Account" }}
                  />
                  <Stack.Screen
                    name="(auth)/dealer-apply"
                    options={{ title: "Apply as Dealer" }}
                  />
                  <Stack.Screen
                    name="(auth)/forgot-password"
                    options={{ title: "Reset Password" }}
                  />

                  {/* Product, Checkout, Orders, Profile, Service & Notification Screens */}
                  <Stack.Screen
                    name="product/[id]"
                    options={{ title: "Product Details" }}
                  />
                  <Stack.Screen name="checkout" options={{ title: "Checkout" }} />
                  <Stack.Screen
                    name="order/[id]"
                    options={{ title: "Order Details" }}
                  />
                  <Stack.Screen
                    name="edit-profile"
                    options={{ title: "Edit Profile & Address" }}
                  />
                  <Stack.Screen
                    name="service-booking"
                    options={{ title: "Book a Service" }}
                  />
                  <Stack.Screen
                    name="notifications"
                    options={{ title: "Notifications" }}
                  />
                </Stack>

                <AquaPureSplash />
              </RolePortalGuard>
            </CartProvider>
          </ServiceProvider>
        </OrdersProvider>
      </ProductsProvider>
    </AuthProvider>
  );
}
