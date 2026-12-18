/**
 * Root Navigation Layout & Role Guard (mobile-app)
 *
 * Sets up the top-level Stack navigator, wraps the app in Auth/Products/Orders/
 * Service/Cart providers, and keeps Customer and Dealer portals isolated using a
 * single stabilized navigation guard (preventing recursive setState loops).
 */

import {
  Stack,
  useRootNavigationState,
  useRouter,
  useSegments,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef } from "react";

import { AquaPureSplash } from "@/components/aquapure/AquaPureSplash";
import { AQUAPURE_COLORS } from "@/constants/aquapureTheme";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { OrdersProvider } from "@/context/OrdersContext";
import { ProductsProvider } from "@/context/ProductsContext";
import { ServiceProvider } from "@/context/ServiceContext";

SplashScreen.preventAutoHideAsync().catch(() => {});

function RolePortalGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const routerRef = useRef(router);
  routerRef.current = router;

  const segments = useSegments();
  const rootNavigationState = useRootNavigationState();
  const { user, isAuthenticated } = useAuth();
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
          targetRoute = "/(dealer)/(tabs)";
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

  return <>{children}</>;
}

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
