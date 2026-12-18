/**
 * AquaPure Splash Screen Overlay
 *
 * Displays the branded AquaPure welcome screen briefly while the app initializes,
 * then hides the native Expo splash screen and fades out cleanly.
 */

import { Ionicons } from "@expo/vector-icons";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

import { AQUAPURE_COLORS } from "@/constants/aquapureTheme";

export function AquaPureSplash() {
  const [isVisible, setIsVisible] = useState(true);
  const [fadeAnimation] = useState(() => new Animated.Value(1));

  useEffect(() => {
    // Keep the splash visible briefly so the brand intro feels smooth, then fade out.
    const hideTimer = setTimeout(() => {
      Animated.timing(fadeAnimation, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start(() => {
        setIsVisible(false);
      });
    }, 900);

    return () => clearTimeout(hideTimer);
  }, [fadeAnimation]);

  if (!isVisible) {
    return null;
  }

  return (
    <Animated.View
      onLayout={() => {
        // Hide the native splash screen once our custom AquaPure splash has rendered.
        SplashScreen.hideAsync().catch(() => {});
      }}
      style={[styles.overlay, { opacity: fadeAnimation }]}>
      <View style={styles.logoCircle}>
        <Ionicons name="water" size={52} color={AQUAPURE_COLORS.primary} />
      </View>
      <Text style={styles.brandTitle}>AquaPure</Text>
      <Text style={styles.tagline}>Pure Water. Healthy Living.</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: AQUAPURE_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
  },
  logoCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: AQUAPURE_COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: "700",
    color: AQUAPURE_COLORS.secondary,
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 14,
    color: AQUAPURE_COLORS.primaryLight,
    marginTop: 6,
  },
});
