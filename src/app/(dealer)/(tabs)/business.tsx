/**
 * Dealer Business Profile Screen (mobile-app)
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { StatusPopupModal } from "@/components/aquapure/StatusPopupModal";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useAuth } from "@/context/AuthContext";

export default function DealerBusinessProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: AQUAPURE_SPACING.xxl + insets.bottom },
        ]}>
        <Text style={styles.title}>Business Profile</Text>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Ionicons name="business" size={28} color={AQUAPURE_COLORS.secondary} />
          </View>
          <View style={styles.infoCol}>
            <Text style={styles.businessName}>
              {user?.businessName ?? "AquaPure Dealership"}
            </Text>
            <Text style={styles.metaText}>{user?.fullName ?? "Partner"}</Text>
            <Text style={styles.metaText}>{user?.email ?? ""}</Text>
            {user?.phone ? (
              <Text style={styles.metaText}>{user.phone}</Text>
            ) : null}
            {user?.gstNumber ? (
              <Text style={styles.metaText}>GST: {user.gstNumber}</Text>
            ) : null}
            {user?.businessAddress ? (
              <Text style={styles.metaText}>{user.businessAddress}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.menuCard}>
          <Pressable
            onPress={() => router.push("/edit-profile")}
            style={[styles.menuRow, styles.menuBorder]}>
            <Ionicons name="create-outline" size={20} color={AQUAPURE_COLORS.primary} />
            <Text style={styles.menuText}>Edit Business Profile</Text>
            <Ionicons name="chevron-forward" size={18} color={AQUAPURE_COLORS.textLight} />
          </Pressable>
          <Pressable
            onPress={() => router.push("/(dealer)/(tabs)/wholesale")}
            style={[styles.menuRow, styles.menuBorder]}>
            <Ionicons name="cube-outline" size={20} color={AQUAPURE_COLORS.primary} />
            <Text style={styles.menuText}>Wholesale Catalog</Text>
            <Ionicons name="chevron-forward" size={18} color={AQUAPURE_COLORS.textLight} />
          </Pressable>
          <Pressable
            onPress={() => router.push("/notifications")}
            style={styles.menuRow}>
            <Ionicons name="notifications-outline" size={20} color={AQUAPURE_COLORS.primary} />
            <Text style={styles.menuText}>Notifications</Text>
            <Ionicons name="chevron-forward" size={18} color={AQUAPURE_COLORS.textLight} />
          </Pressable>
        </View>

        <Pressable
          onPress={() => setConfirmLogout(true)}
          style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={20} color={AQUAPURE_COLORS.danger} />
          <Text style={styles.logoutText}>Dealer Logout</Text>
        </Pressable>
      </ScrollView>

      <StatusPopupModal
        visible={confirmLogout}
        title="Confirm Dealer Logout"
        message="Sign out of your AquaPure Dealer account?"
        variant="info"
        cancelLabel="Cancel"
        confirmLabel="Logout"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          logout();
          router.replace("/(auth)/login");
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: AQUAPURE_COLORS.background },
  scrollContent: { padding: AQUAPURE_SPACING.lg },
  title: {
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
    marginBottom: AQUAPURE_SPACING.lg,
    gap: AQUAPURE_SPACING.md,
    ...AQUAPURE_SHADOW,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: AQUAPURE_COLORS.primaryDark,
    alignItems: "center",
    justifyContent: "center",
  },
  infoCol: { flex: 1 },
  businessName: { fontSize: 16, fontWeight: "800", color: AQUAPURE_COLORS.text },
  metaText: { marginTop: 2, fontSize: 12, color: AQUAPURE_COLORS.textMuted },
  menuCard: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    overflow: "hidden",
    ...AQUAPURE_SHADOW,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: AQUAPURE_SPACING.lg,
    gap: AQUAPURE_SPACING.md,
  },
  menuBorder: {
    borderBottomWidth: 1,
    borderBottomColor: AQUAPURE_COLORS.border,
  },
  menuText: { flex: 1, fontSize: 14, fontWeight: "600", color: AQUAPURE_COLORS.text },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: AQUAPURE_SPACING.xl,
    paddingVertical: 14,
    borderRadius: AQUAPURE_RADIUS.md,
    backgroundColor: AQUAPURE_COLORS.dangerBackground,
  },
  logoutText: { fontSize: 15, fontWeight: "700", color: AQUAPURE_COLORS.danger },
});
