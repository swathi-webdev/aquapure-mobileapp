/**
 * Forgot Password Screen (Stage 1 UI)
 *
 * Allows a customer to request a password reset link by entering their email.
 * In Stage 2, sendPasswordResetEmail from Firebase Auth will be connected here.
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [isResetRequested, setIsResetRequested] = useState(false);

  function handleSendResetEmail() {
    if (!recoveryEmail.trim() || !recoveryEmail.includes("@")) {
      Alert.alert("Invalid Email", "Please enter a valid registered email address.");
      return;
    }

    setIsResetRequested(true);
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
              UI Preview: Reset link preview prepared for {recoveryEmail}. Live emails connect in
              Stage 2.
            </Text>
          </View>
        ) : null}

        <Pressable onPress={handleSendResetEmail} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>Send Reset Link</Text>
        </Pressable>

        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backButtonText}>Back to Sign In</Text>
        </Pressable>
      </View>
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
    gap: AQUAPURE_SPACING.sm,
    backgroundColor: AQUAPURE_COLORS.successBackground,
    borderRadius: AQUAPURE_RADIUS.sm,
    padding: AQUAPURE_SPACING.md,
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
    height: 48,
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
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.primary,
  },
});
