/**
 * Forgot Password Screen (mobile-app)
 *
 * Allows a customer or dealer to request a password reset email cleanly.
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { StatusPopupModal } from "@/components/aquapure/StatusPopupModal";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useAuth } from "@/context/AuthContext";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { sendPasswordReset } = useAuth();
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [isResetRequested, setIsResetRequested] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [popup, setPopup] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: "success" | "error" | "info";
  }>({
    visible: false,
    title: "",
    message: "",
    variant: "info",
  });

  async function handleSendResetEmail() {
    const trimmed = recoveryEmail.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setPopup({
        visible: true,
        title: "Invalid Email",
        message: "Please enter a valid registered email address.",
        variant: "error",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await sendPasswordReset(trimmed);
      setIsResetRequested(true);
      setPopup({
        visible: true,
        title: "Reset Instructions Sent",
        message: `Password reset instructions have been prepared for ${trimmed}. Check your inbox.`,
        variant: "success",
      });
    } catch (error) {
      setPopup({
        visible: true,
        title: "Reset Failed",
        message:
          error instanceof Error
            ? error.message
            : "Unable to send password reset right now.",
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="key-outline" size={28} color={AQUAPURE_COLORS.primary} />
        </View>

        <Text style={styles.title}>Reset Your Password</Text>
        <Text style={styles.subtitle}>
          Enter your registered email address and we will send password reset instructions.
        </Text>

        <Text style={styles.fieldLabel}>Registered Email</Text>
        <View style={styles.inputBox}>
          <Ionicons name="mail-outline" size={18} color={AQUAPURE_COLORS.textMuted} />
          <TextInput
            value={recoveryEmail}
            onChangeText={setRecoveryEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="name@example.com"
            placeholderTextColor={AQUAPURE_COLORS.textLight}
            style={styles.input}
          />
        </View>

        {isResetRequested ? (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={18} color={AQUAPURE_COLORS.success} />
            <Text style={styles.successText}>
              Password reset link requested for {recoveryEmail.trim()}.
            </Text>
          </View>
        ) : null}

        <Pressable
          onPress={handleSendResetEmail}
          disabled={isSubmitting}
          style={[styles.primaryButton, isSubmitting && { opacity: 0.7 }]}>
          {isSubmitting ? (
            <ActivityIndicator size="small" color={AQUAPURE_COLORS.secondary} />
          ) : (
            <Text style={styles.primaryButtonText}>Send Reset Link</Text>
          )}
        </Pressable>

        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backButtonText}>Back to Sign In</Text>
        </Pressable>
      </View>

      <StatusPopupModal
        visible={popup.visible}
        title={popup.title}
        message={popup.message}
        variant={popup.variant}
        onConfirm={() => setPopup((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
    padding: AQUAPURE_SPACING.xl,
    justifyContent: "center",
  },
  card: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.xl,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    ...AQUAPURE_SHADOW,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: AQUAPURE_COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: AQUAPURE_SPACING.md,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    color: AQUAPURE_COLORS.textMuted,
    textAlign: "center",
    marginTop: 6,
    marginBottom: AQUAPURE_SPACING.lg,
    lineHeight: 19,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.text,
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AQUAPURE_COLORS.background,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    borderRadius: AQUAPURE_RADIUS.md,
    paddingHorizontal: AQUAPURE_SPACING.md,
    height: 46,
    gap: AQUAPURE_SPACING.sm,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: AQUAPURE_COLORS.text,
  },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: AQUAPURE_COLORS.successBackground,
    padding: AQUAPURE_SPACING.md,
    borderRadius: AQUAPURE_RADIUS.md,
    marginTop: AQUAPURE_SPACING.md,
  },
  successText: {
    flex: 1,
    fontSize: 12,
    color: AQUAPURE_COLORS.text,
    lineHeight: 17,
  },
  primaryButton: {
    marginTop: AQUAPURE_SPACING.lg,
    backgroundColor: AQUAPURE_COLORS.primary,
    borderRadius: AQUAPURE_RADIUS.md,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: AQUAPURE_COLORS.secondary,
    fontSize: 15,
    fontWeight: "700",
  },
  backButton: {
    marginTop: AQUAPURE_SPACING.md,
    alignItems: "center",
    paddingVertical: 8,
  },
  backButtonText: {
    color: AQUAPURE_COLORS.primary,
    fontSize: 13,
    fontWeight: "600",
  },
});
