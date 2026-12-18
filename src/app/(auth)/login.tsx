/**
 * Separate Customer & Dealer Sign In Screen (mobile-app)
 *
 * Provides strictly isolated Customer Login and Dealer Login flows so Customer
 * and Dealer credentials and sessions never merge or cross into the wrong portal.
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
import { useAuth, type MobileAuthUser, type UserRole } from "@/context/AuthContext";

function resolvePortalRouteForUser(authUser: MobileAuthUser): string {
  if (authUser.role === "dealer") {
    if (authUser.dealerStatus === "rejected") return "/(dealer)/rejected";
    if (authUser.dealerStatus === "pending") return "/(dealer)/pending";
    return "/(dealer)/(tabs)";
  }
  return "/(tabs)";
}

export default function SignInScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [selectedPortal, setSelectedPortal] = useState<UserRole>("customer");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [popup, setPopup] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: "success" | "error" | "info";
    confirmLabel: string;
    targetRoute?: string;
  }>({
    visible: false,
    title: "",
    message: "",
    variant: "info",
    confirmLabel: "OK",
  });

  async function handleLoginSubmit() {
    if (!emailInput.trim() || !emailInput.includes("@")) {
      setPopup({
        visible: true,
        title: "Invalid Email",
        message: "Please enter a valid email address.",
        variant: "error",
        confirmLabel: "OK",
      });
      return;
    }

    if (passwordInput.length < 6) {
      setPopup({
        visible: true,
        title: "Invalid Password",
        message: "Password must be at least 6 characters.",
        variant: "error",
        confirmLabel: "OK",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const signedInUser = await signIn(emailInput, passwordInput, selectedPortal);
      setPopup({
        visible: true,
        title: "Signed In Successfully",
        message:
          signedInUser.role === "dealer"
            ? `Welcome, ${signedInUser.businessName || signedInUser.fullName}!`
            : `Welcome back, ${signedInUser.fullName}!`,
        variant: "success",
        confirmLabel:
          signedInUser.role === "dealer"
            ? "Open Dealer Portal"
            : "Continue to App",
        targetRoute: resolvePortalRouteForUser(signedInUser),
      });
    } catch (error) {
      setPopup({
        visible: true,
        title: "Sign In Failed",
        message:
          error instanceof Error ? error.message : "Unable to sign in right now.",
        variant: "error",
        confirmLabel: "Try Again",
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
        <View style={styles.brandHeader}>
          <View
            style={[
              styles.iconCircle,
              selectedPortal === "dealer" && styles.iconCircleDealer,
            ]}>
            <Ionicons
              name={selectedPortal === "dealer" ? "briefcase" : "water"}
              size={34}
              color={AQUAPURE_COLORS.secondary}
            />
          </View>
          <Text style={styles.title}>
            {selectedPortal === "dealer" ? "Dealer Portal Sign In" : "Customer Sign In"}
          </Text>
          <Text style={styles.subtitle}>
            {selectedPortal === "dealer"
              ? "Sign in with your AquaPure Wholesale Dealer account"
              : "Sign in to your AquaPure Customer account"}
          </Text>
        </View>

        <View style={styles.portalSwitchRow}>
          <Pressable
            onPress={() => setSelectedPortal("customer")}
            style={[
              styles.portalTab,
              selectedPortal === "customer" && styles.portalTabActive,
            ]}>
            <Ionicons
              name="person-outline"
              size={16}
              color={
                selectedPortal === "customer"
                  ? AQUAPURE_COLORS.secondary
                  : AQUAPURE_COLORS.textMuted
              }
            />
            <Text
              style={[
                styles.portalTabText,
                selectedPortal === "customer" && styles.portalTabTextActive,
              ]}>
              Customer Login
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setSelectedPortal("dealer")}
            style={[
              styles.portalTab,
              selectedPortal === "dealer" && styles.portalTabDealerActive,
            ]}>
            <Ionicons
              name="briefcase-outline"
              size={16}
              color={
                selectedPortal === "dealer"
                  ? AQUAPURE_COLORS.secondary
                  : AQUAPURE_COLORS.textMuted
              }
            />
            <Text
              style={[
                styles.portalTabText,
                selectedPortal === "dealer" && styles.portalTabTextActive,
              ]}>
              Dealer Login
            </Text>
          </Pressable>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.fieldLabel}>
            {selectedPortal === "dealer" ? "Dealer Email Address" : "Email Address"}
          </Text>
          <View style={styles.inputBox}>
            <Ionicons name="mail-outline" size={18} color={AQUAPURE_COLORS.textMuted} />
            <TextInput
              value={emailInput}
              onChangeText={setEmailInput}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder={
                selectedPortal === "dealer" ? "dealer@company.com" : "name@example.com"
              }
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />
          </View>

          <Text style={styles.fieldLabel}>Password</Text>
          <View style={styles.inputBox}>
            <Ionicons name="lock-closed-outline" size={18} color={AQUAPURE_COLORS.textMuted} />
            <TextInput
              value={passwordInput}
              onChangeText={setPasswordInput}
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

          <Pressable
            onPress={handleLoginSubmit}
            disabled={isSubmitting}
            style={[
              styles.primaryButton,
              selectedPortal === "dealer" && styles.primaryButtonDealer,
              isSubmitting && { opacity: 0.7 },
            ]}>
            {isSubmitting ? (
              <ActivityIndicator size="small" color={AQUAPURE_COLORS.secondary} />
            ) : (
              <Text style={styles.primaryButtonText}>
                {selectedPortal === "dealer" ? "Sign In as Dealer" : "Sign In as Customer"}
              </Text>
            )}
          </Pressable>

          {selectedPortal === "customer" ? (
            <Pressable
              onPress={() => router.replace("/(tabs)")}
              style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Browse as Guest</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.bottomRow}>
          {selectedPortal === "customer" ? (
            <>
              <Text style={styles.bottomMuted}>New Customer? </Text>
              <Pressable onPress={() => router.push("/(auth)/register")}>
                <Text style={styles.linkText}>Create Customer Account</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.bottomMuted}>New Dealer Partner? </Text>
              <Pressable onPress={() => router.push("/(auth)/dealer-apply")}>
                <Text style={styles.linkText}>Apply as Dealer</Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>

      <StatusPopupModal
        visible={popup.visible}
        title={popup.title}
        message={popup.message}
        variant={popup.variant}
        confirmLabel={popup.confirmLabel}
        onConfirm={() => {
          const targetRoute = popup.targetRoute;
          setPopup((prev) => ({ ...prev, visible: false }));
          if (targetRoute) {
            router.replace(targetRoute as never);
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
  brandHeader: {
    alignItems: "center",
    marginTop: AQUAPURE_SPACING.sm,
    marginBottom: AQUAPURE_SPACING.lg,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: AQUAPURE_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: AQUAPURE_SPACING.md,
  },
  iconCircleDealer: {
    backgroundColor: AQUAPURE_COLORS.primaryDark,
  },
  title: {
    fontSize: 23,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: AQUAPURE_COLORS.textMuted,
    marginTop: 4,
    textAlign: "center",
  },
  portalSwitchRow: {
    flexDirection: "row",
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.md,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    padding: 4,
    marginBottom: AQUAPURE_SPACING.md,
    gap: 6,
  },
  portalTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: AQUAPURE_RADIUS.sm,
  },
  portalTabActive: {
    backgroundColor: AQUAPURE_COLORS.primary,
  },
  portalTabDealerActive: {
    backgroundColor: AQUAPURE_COLORS.primaryDark,
  },
  portalTabText: {
    fontSize: 13,
    fontWeight: "700",
    color: AQUAPURE_COLORS.textMuted,
  },
  portalTabTextActive: {
    color: AQUAPURE_COLORS.secondary,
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
  primaryButtonDealer: {
    backgroundColor: AQUAPURE_COLORS.primaryDark,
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
