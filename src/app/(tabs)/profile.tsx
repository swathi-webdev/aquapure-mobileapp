/**
 * Customer Profile Screen (Stage 1 UI)
 *
 * Provides quick access to Sign In / Register, saved delivery address preview,
 * service booking, notifications, and logout action.
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";

export default function ProfileScreen() {
  const router = useRouter();

  function handleLogoutPreview() {
    Alert.alert(
      "Sign Out",
      "You are viewing Stage 1 UI mode. Navigate to Sign In screen?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Go to Sign In", onPress: () => router.push("/(auth)/login") },
      ]
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.screenTitle}>My Profile</Text>

        {/* Customer Info Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={32} color={AQUAPURE_COLORS.secondary} />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.customerName}>Guest Customer</Text>
            <Text style={styles.customerEmail}>Sign in to sync orders & addresses</Text>
          </View>
          <Pressable
            onPress={() => router.push("/(auth)/login")}
            style={styles.authButton}>
            <Text style={styles.authButtonText}>Sign In</Text>
          </Pressable>
        </View>

        {/* Navigation Menu Items */}
        <View style={styles.menuCard}>
          <ProfileMenuItem
            iconName="construct-outline"
            title="Book Water Purifier Service"
            subtitle="Installation, repair, filter replacement"
            onPress={() => router.push("/service-booking")}
          />
          <ProfileMenuItem
            iconName="notifications-outline"
            title="Notifications"
            subtitle="Order updates, service alerts & offers"
            onPress={() => router.push("/notifications")}
          />
          <ProfileMenuItem
            iconName="location-outline"
            title="Delivery Address"
            subtitle="Add or update address (OpenStreetMap in Stage 7)"
            onPress={() =>
              Alert.alert(
                "Saved Address",
                "Address editing and OpenStreetMap selection will be added in Stage 4 & Stage 7."
              )
            }
          />
          <ProfileMenuItem
            iconName="briefcase-outline"
            title="Dealer Wholesale Portal"
            subtitle="Coming in Stage 5 (Dealer Registration & Bulk Orders)"
            onPress={() =>
              Alert.alert(
                "Dealer Portal (Stage 5)",
                "Separate dealer registration, approval check, and bulk pricing will be built in Stage 5."
              )
            }
            isLast
          />
        </View>

        {/* Logout Button */}
        <Pressable onPress={handleLogoutPreview} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={20} color={AQUAPURE_COLORS.danger} />
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

interface ProfileMenuItemProps {
  iconName: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
  isLast?: boolean;
}

function ProfileMenuItem({
  iconName,
  title,
  subtitle,
  onPress,
  isLast = false,
}: ProfileMenuItemProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.menuRow, !isLast && styles.menuRowBorder]}>
      <View style={styles.menuIconWrap}>
        <Ionicons name={iconName} size={20} color={AQUAPURE_COLORS.primary} />
      </View>
      <View style={styles.menuTextCol}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={AQUAPURE_COLORS.textLight} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
  },
  scrollContent: {
    padding: AQUAPURE_SPACING.lg,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    marginBottom: AQUAPURE_SPACING.md,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.lg,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    marginBottom: AQUAPURE_SPACING.lg,
    ...AQUAPURE_SHADOW,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: AQUAPURE_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: AQUAPURE_SPACING.md,
  },
  profileInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  customerEmail: {
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
    marginTop: 2,
  },
  authButton: {
    backgroundColor: AQUAPURE_COLORS.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: AQUAPURE_RADIUS.full,
  },
  authButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: AQUAPURE_COLORS.primary,
  },
  menuCard: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    overflow: "hidden",
    ...AQUAPURE_SHADOW,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: AQUAPURE_SPACING.lg,
  },
  menuRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: AQUAPURE_COLORS.border,
  },
  menuIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: AQUAPURE_COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: AQUAPURE_SPACING.md,
  },
  menuTextCol: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  menuSubtitle: {
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
    marginTop: 2,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: AQUAPURE_COLORS.dangerBackground,
    borderRadius: AQUAPURE_RADIUS.md,
    paddingVertical: 14,
    marginTop: AQUAPURE_SPACING.xl,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: "700",
    color: AQUAPURE_COLORS.danger,
  },
});
