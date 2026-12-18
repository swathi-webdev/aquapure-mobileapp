/**
 * Customer Profile Screen (Stage 1 UI)
 *
 * Provides quick access to Sign In / Register, saved delivery address preview,
 * service booking, notifications, and logout action.
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StatusPopupModal } from "@/components/aquapure/StatusPopupModal";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useAuth } from "@/context/AuthContext";
import { useOrders } from "@/context/OrdersContext";

export default function ProfileScreen() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const { savedAddresses } = useOrders();
  const [confirmLogoutVisible, setConfirmLogoutVisible] = useState(false);
  const [loggedOutPopupVisible, setLoggedOutPopupVisible] = useState(false);

  const savedAddr = savedAddresses[0];
  const savedAddressSubtitle =
    user?.addressLine
      ? `${user.addressLine}${user.city ? `, ${user.city}` : ""}`
      : savedAddr
        ? `${savedAddr.addressLine}, ${savedAddr.city}`
        : "Add or update saved delivery address";

  function handleLogoutPress() {
    setConfirmLogoutVisible(true);
  }

  function handleConfirmLogout() {
    setConfirmLogoutVisible(false);
    logout();
    setLoggedOutPopupVisible(true);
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
            <Text style={styles.customerName}>
              {isAuthenticated && user ? user.fullName : "Guest Customer"}
            </Text>
            <Text style={styles.customerEmail}>
              {isAuthenticated && user
                ? user.email
                : "Sign in to sync orders & addresses"}
            </Text>
          </View>
          {isAuthenticated ? (
            <View style={styles.signedInPill}>
              <Text style={styles.signedInPillText}>Signed In</Text>
            </View>
          ) : (
            <Pressable
              onPress={() => router.push("/(auth)/login")}
              style={styles.authButton}>
              <Text style={styles.authButtonText}>Sign In</Text>
            </Pressable>
          )}
        </View>

        {/* Navigation Menu Items */}
        <View style={styles.menuCard}>
          {isAuthenticated ? (
            <ProfileMenuItem
              iconName="create-outline"
              title="Edit Profile"
              subtitle="Update your name, mobile number & address"
              onPress={() => router.push("/edit-profile")}
            />
          ) : null}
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
            subtitle={savedAddressSubtitle}
            onPress={() => router.push("/edit-profile")}
            isLast
          />
        </View>

        {/* Logout or Sign In Action */}
        {isAuthenticated ? (
          <Pressable onPress={handleLogoutPress} style={styles.logoutButton}>
            <Ionicons name="log-out-outline" size={20} color={AQUAPURE_COLORS.danger} />
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => router.push("/(auth)/login")}
            style={styles.signInActionButton}>
            <Ionicons name="log-in-outline" size={20} color={AQUAPURE_COLORS.secondary} />
            <Text style={styles.signInActionText}>Sign In / Create Account</Text>
          </Pressable>
        )}
      </ScrollView>

      <StatusPopupModal
        visible={confirmLogoutVisible}
        title="Confirm Logout"
        message="Are you sure you want to log out of AquaPure?"
        variant="info"
        cancelLabel="Cancel"
        confirmLabel="Logout"
        onCancel={() => setConfirmLogoutVisible(false)}
        onConfirm={handleConfirmLogout}
      />

      <StatusPopupModal
        visible={loggedOutPopupVisible}
        title="Logged Out Successfully"
        message="You have been signed out of your AquaPure account."
        variant="success"
        cancelLabel="Stay as Guest"
        confirmLabel="Sign In"
        onCancel={() => setLoggedOutPopupVisible(false)}
        onConfirm={() => {
          setLoggedOutPopupVisible(false);
          router.push("/(auth)/login");
        }}
      />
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
    gap: AQUAPURE_SPACING.sm,
    ...AQUAPURE_SHADOW,
  },
  avatarCircle: {
    flexShrink: 0,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: AQUAPURE_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: AQUAPURE_SPACING.xs,
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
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
    flexShrink: 0,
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
    flexShrink: 0,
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
    minWidth: 0,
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
  signedInPill: {
    flexShrink: 0,
    backgroundColor: AQUAPURE_COLORS.successBackground,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: AQUAPURE_RADIUS.full,
  },
  signedInPillText: {
    fontSize: 12,
    fontWeight: "700",
    color: AQUAPURE_COLORS.success,
  },
  signInActionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: AQUAPURE_COLORS.primary,
    borderRadius: AQUAPURE_RADIUS.md,
    paddingVertical: 14,
    marginTop: AQUAPURE_SPACING.xl,
  },
  signInActionText: {
    fontSize: 15,
    fontWeight: "700",
    color: AQUAPURE_COLORS.secondary,
  },
});
