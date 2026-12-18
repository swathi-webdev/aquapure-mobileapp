/**
 * Customer Login Screen (Stage 1 UI)
 *
 * Collects customer email and password with basic input validation.
 * In Stage 2, handleCustomerLogin will connect to Firebase Authentication.
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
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

export default function CustomerLoginScreen() {
  const router = useRouter();
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPassword, setCustomerPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Validate email/password fields before moving forward.
  function handleCustomerLogin() {
    if (!customerEmail.trim() || !customerEmail.includes("@")) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    if (customerPassword.length < 6) {
      Alert.alert("Invalid Password", "Password must be at least 6 characters.");
      return;
    }

    // Stage 1 preview feedback before Firebase Authentication is connected in Stage 2.
    Alert.alert(
      "UI Preview",
      "Login form validated successfully. Firebase Authentication will be connected in Stage 2.",
      [{ text: "Continue to App", onPress: () => router.replace("/(tabs)") }]
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.brandHeader}>
          <View style={styles.iconCircle}>
            <Ionicons name="water" size={36} color={AQUAPURE_COLORS.secondary} />
          </View>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to your AquaPure customer account</Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.fieldLabel}>Email Address</Text>
          <View style={styles.inputBox}>
            <Ionicons name="mail-outline" size={18} color={AQUAPURE_COLORS.textMuted} />
            <TextInput
              value={customerEmail}
              onChangeText={setCustomerEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="name@example.com"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />
          </View>

          <Text style={styles.fieldLabel}>Password</Text>
          <View style={styles.inputBox}>
            <Ionicons name="lock-closed-outline" size={18} color={AQUAPURE_COLORS.textMuted} />
            <TextInput
              value={customerPassword}
              onChangeText={setCustomerPassword}
              secureTextEntry={!showPassword}
              placeholder="Enter password"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />
            <Pressable onPress={() => setShowPassword((prev) => !prev)}>
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={AQUAPURE_COLORS.textMuted}
              />
            </Pressable>
          </View>

          <Pressable
            onPress={() => router.push("/(auth)/forgot-password")}
            style={styles.forgotLinkWrap}>
            <Text style={styles.linkText}>Forgot Password?</Text>
          </Pressable>

          <Pressable onPress={handleCustomerLogin} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Sign In</Text>
          </Pressable>

          <Pressable
            onPress={() => router.replace("/(tabs)")}
            style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Browse as Guest</Text>
          </Pressable>
        </View>

        <View style={styles.bottomRow}>
          <Text style={styles.bottomMuted}>New to AquaPure? </Text>
          <Pressable onPress={() => router.push("/(auth)/register")}>
            <Text style={styles.linkText}>Create Account</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
  },
  scrollContainer: {
    padding: AQUAPURE_SPACING.xl,
    paddingBottom: 40,
  },
  brandHeader: {
    alignItems: "center",
    marginTop: AQUAPURE_SPACING.md,
    marginBottom: AQUAPURE_SPACING.xl,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: AQUAPURE_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: AQUAPURE_SPACING.md,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  subtitle: {
    fontSize: 14,
    color: AQUAPURE_COLORS.textMuted,
    marginTop: 4,
    textAlign: "center",
  },
  formCard: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.xl,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    ...AQUAPURE_SHADOW,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.text,
    marginBottom: 6,
    marginTop: AQUAPURE_SPACING.md,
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
  forgotLinkWrap: {
    alignSelf: "flex-end",
    marginTop: AQUAPURE_SPACING.sm,
    marginBottom: AQUAPURE_SPACING.lg,
  },
  linkText: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.primary,
  },
  primaryButton: {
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
  secondaryButton: {
    marginTop: AQUAPURE_SPACING.md,
    borderRadius: AQUAPURE_RADIUS.md,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.primary,
  },
  secondaryButtonText: {
    color: AQUAPURE_COLORS.primary,
    fontSize: 14,
    fontWeight: "600",
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: AQUAPURE_SPACING.xl,
  },
  bottomMuted: {
    fontSize: 13,
    color: AQUAPURE_COLORS.textMuted,
  },
});
