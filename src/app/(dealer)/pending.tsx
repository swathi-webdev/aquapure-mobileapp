/**
 * Dealer Pending Approval Screen (mobile-app)
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useAuth } from "@/context/AuthContext";

export default function DealerPendingScreen() {
  const router = useRouter();
  const { user, updateDealerStatusLocal, logout } = useAuth();

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="time-outline" size={34} color={AQUAPURE_COLORS.warning} />
        </View>
        <Text style={styles.title}>Dealer Application Pending</Text>
        <Text style={styles.subtitle}>
          {user?.businessName ?? "Your dealership"} is awaiting AquaPure admin verification.
        </Text>

        <Pressable
          onPress={() => {
            updateDealerStatusLocal("approved");
            router.replace("/(dealer)/(tabs)" as never);
          }}
          style={styles.primaryBtn}>
          <Text style={styles.primaryText}>Activate & Open Dealer Portal</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            logout();
            router.replace("/(auth)/login");
          }}
          style={styles.logoutLink}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
    justifyContent: "center",
    padding: AQUAPURE_SPACING.xl,
  },
  card: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.xl,
    alignItems: "center",
    ...AQUAPURE_SHADOW,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: AQUAPURE_COLORS.warningBackground,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: AQUAPURE_SPACING.md,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    textAlign: "center",
  },
  subtitle: {
    marginTop: 8,
    marginBottom: AQUAPURE_SPACING.xl,
    fontSize: 13,
    color: AQUAPURE_COLORS.textMuted,
    textAlign: "center",
    lineHeight: 19,
  },
  primaryBtn: {
    width: "100%",
    height: 46,
    borderRadius: AQUAPURE_RADIUS.md,
    backgroundColor: AQUAPURE_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: {
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.secondary,
  },
  secondaryBtn: {
    width: "100%",
    height: 44,
    marginTop: AQUAPURE_SPACING.sm,
    borderRadius: AQUAPURE_RADIUS.md,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: {
    fontSize: 14,
    fontWeight: "600",
    color: AQUAPURE_COLORS.primary,
  },
  logoutLink: {
    marginTop: AQUAPURE_SPACING.md,
    paddingVertical: 8,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.danger,
  },
});
