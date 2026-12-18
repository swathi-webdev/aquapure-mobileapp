/**
 * Customer Registration Screen (Stage 1 UI)
 *
 * Collects full name, email, phone number, and password with validation.
 * In Stage 2, handleCustomerRegistration will create the Firebase Auth user
 * and save the customer profile in Firestore's users collection.
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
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
import {
  sanitizeNameInput,
  sanitizePhoneInput,
  validatePersonName,
  validatePhoneNumber,
} from "@/services/validationHelper";

export default function CustomerRegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();
  const [customerFullName, setCustomerFullName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerPassword, setCustomerPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [popup, setPopup] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: "success" | "error" | "info";
    confirmLabel: string;
    navigateHomeOnConfirm?: boolean;
  }>({
    visible: false,
    title: "",
    message: "",
    variant: "info",
    confirmLabel: "OK",
  });

  async function handleCustomerRegistration() {
    const nameErr = validatePersonName(customerFullName, "Full name");
    if (nameErr) {
      setPopup({
        visible: true,
        title: "Invalid Name",
        message: nameErr,
        variant: "error",
        confirmLabel: "OK",
      });
      return;
    }

    if (!customerEmail.trim() || !customerEmail.includes("@")) {
      setPopup({
        visible: true,
        title: "Invalid Email",
        message: "Please enter a valid email address.",
        variant: "error",
        confirmLabel: "OK",
      });
      return;
    }

    const phoneErr = validatePhoneNumber(customerPhone);
    if (phoneErr) {
      setPopup({
        visible: true,
        title: "Invalid Phone",
        message: phoneErr,
        variant: "error",
        confirmLabel: "OK",
      });
      return;
    }

    if (customerPassword.length < 6) {
      setPopup({
        visible: true,
        title: "Weak Password",
        message: "Password must be at least 6 characters long.",
        variant: "error",
        confirmLabel: "OK",
      });
      return;
    }

    if (customerPassword !== confirmPassword) {
      setPopup({
        visible: true,
        title: "Password Mismatch",
        message: "Passwords do not match.",
        variant: "error",
        confirmLabel: "OK",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const createdUser = await register({
        fullName: customerFullName,
        email: customerEmail,
        phone: sanitizePhoneInput(customerPhone),
        password: customerPassword,
      });
      setPopup({
        visible: true,
        title: "Signed In Successfully",
        message: `Account created and signed in as ${createdUser.fullName}!`,
        variant: "success",
        confirmLabel: "Continue to App",
        navigateHomeOnConfirm: true,
      });
    } catch (error) {
      setPopup({
        visible: true,
        title: "Registration Failed",
        message:
          error instanceof Error
            ? error.message
            : "Unable to create account right now.",
        variant: "error",
        confirmLabel: "OK",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.title}>Create Customer Account</Text>
        <Text style={styles.subtitle}>
          Shop genuine AquaPure purifiers, spares & book home servicing
        </Text>

        <View style={styles.formCard}>
          <Text style={styles.fieldLabel}>Full Name</Text>
          <View style={styles.inputBox}>
            <Ionicons name="person-outline" size={18} color={AQUAPURE_COLORS.textMuted} />
            <TextInput
              value={customerFullName}
              onChangeText={(text) => setCustomerFullName(sanitizeNameInput(text))}
              placeholder="Aarav Sharma"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />
          </View>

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

          <Text style={styles.fieldLabel}>Phone Number</Text>
          <View style={styles.inputBox}>
            <Ionicons name="call-outline" size={18} color={AQUAPURE_COLORS.textMuted} />
            <TextInput
              value={customerPhone}
              onChangeText={(text) => setCustomerPhone(sanitizePhoneInput(text))}
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="9876543210"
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
              secureTextEntry
              placeholder="Minimum 6 characters"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />
          </View>

          <Text style={styles.fieldLabel}>Confirm Password</Text>
          <View style={styles.inputBox}>
            <Ionicons name="shield-checkmark-outline" size={18} color={AQUAPURE_COLORS.textMuted} />
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              placeholder="Re-enter password"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />
          </View>

          <Pressable
            onPress={handleCustomerRegistration}
            disabled={isSubmitting}
            style={[styles.primaryButton, isSubmitting && { opacity: 0.7 }]}>
            {isSubmitting ? (
              <ActivityIndicator size="small" color={AQUAPURE_COLORS.secondary} />
            ) : (
              <Text style={styles.primaryButtonText}>Create Account</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.bottomRow}>
          <Text style={styles.bottomMuted}>Already have an account? </Text>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.linkText}>Sign In</Text>
          </Pressable>
        </View>
      </ScrollView>

      <StatusPopupModal
        visible={popup.visible}
        title={popup.title}
        message={popup.message}
        variant={popup.variant}
        confirmLabel={popup.confirmLabel}
        onConfirm={() => {
          const shouldNavigate = popup.navigateHomeOnConfirm;
          setPopup((prev) => ({ ...prev, visible: false }));
          if (shouldNavigate) {
            router.replace("/(tabs)");
          }
        }}
      />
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
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: AQUAPURE_COLORS.textMuted,
    marginTop: 4,
    marginBottom: AQUAPURE_SPACING.lg,
    lineHeight: 19,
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
  primaryButton: {
    marginTop: AQUAPURE_SPACING.xl,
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
  bottomRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: AQUAPURE_SPACING.xl,
  },
  bottomMuted: {
    fontSize: 13,
    color: AQUAPURE_COLORS.textMuted,
  },
  linkText: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.primary,
  },
});
