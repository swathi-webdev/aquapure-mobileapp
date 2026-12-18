/**
 * Dealer Registration / Application Screen (mobile-app)
 *
 * Collects dealer contact, business name, GST number, and OpenStreetMap business
 * address, validates all inputs, and opens the Dealer Portal cleanly.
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
import { SafeAreaView } from "react-native-safe-area-context";

import { AddressSearchPicker } from "@/components/aquapure/AddressSearchPicker";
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

export default function DealerApplyScreen() {
  const router = useRouter();
  const { applyAsDealer } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [popup, setPopup] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: "success" | "error" | "info";
    navigateToPortal?: boolean;
  }>({
    visible: false,
    title: "",
    message: "",
    variant: "info",
  });

  async function handleSubmitApplication() {
    const nameErr = validatePersonName(fullName, "Owner / Contact name");
    if (nameErr) {
      setPopup({ visible: true, title: "Invalid Name", message: nameErr, variant: "error" });
      return;
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setPopup({
        visible: true,
        title: "Invalid Email",
        message: "Please enter a valid business email address.",
        variant: "error",
      });
      return;
    }

    const phoneErr = validatePhoneNumber(phone);
    if (phoneErr) {
      setPopup({ visible: true, title: "Invalid Phone", message: phoneErr, variant: "error" });
      return;
    }

    if (password.length < 6) {
      setPopup({
        visible: true,
        title: "Weak Password",
        message: "Password must be at least 6 characters.",
        variant: "error",
      });
      return;
    }

    if (businessName.trim().length < 2) {
      setPopup({
        visible: true,
        title: "Business Name Required",
        message: "Please enter your dealership or company name.",
        variant: "error",
      });
      return;
    }

    if (businessAddress.trim().length < 6) {
      setPopup({
        visible: true,
        title: "Business Address Required",
        message: "Please enter or auto-fill your business address.",
        variant: "error",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const dealerUser = await applyAsDealer({
        fullName,
        email,
        phone: sanitizePhoneInput(phone),
        password,
        businessName,
        gstNumber,
        businessAddress,
      });

      setPopup({
        visible: true,
        title: "Dealer Account Ready",
        message: `Welcome, ${dealerUser.businessName}! Your AquaPure Dealer Wholesale Portal is active.`,
        variant: "success",
        navigateToPortal: true,
      });
    } catch (error) {
      setPopup({
        visible: true,
        title: "Registration Error",
        message:
          error instanceof Error
            ? error.message
            : "Could not register dealer account.",
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Become an AquaPure Dealer</Text>
          <Text style={styles.subtitle}>
            Access wholesale RO & purifier slab pricing and submit bulk orders.
          </Text>

          <View style={styles.card}>
            <Text style={styles.label}>Owner / Contact Full Name *</Text>
            <TextInput
              value={fullName}
              onChangeText={(text) => setFullName(sanitizeNameInput(text))}
              placeholder="Contact person name"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />

            <Text style={styles.label}>Business Email *</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="dealer@company.com"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />

            <Text style={styles.label}>Mobile Number *</Text>
            <TextInput
              value={phone}
              onChangeText={(text) => setPhone(sanitizePhoneInput(text))}
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="10-digit mobile number"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />

            <Text style={styles.label}>Password *</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Minimum 6 characters"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />

            <Text style={styles.label}>Business / Shop Name *</Text>
            <TextInput
              value={businessName}
              onChangeText={setBusinessName}
              placeholder="e.g., Sri Aqua Enterprises"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />

            <Text style={styles.label}>GST Number (Optional)</Text>
            <TextInput
              value={gstNumber}
              onChangeText={setGstNumber}
              autoCapitalize="characters"
              maxLength={15}
              placeholder="e.g., 33ABCDE1234F1Z5"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />

            <Text style={styles.label}>Business Address *</Text>
            <AddressSearchPicker
              title="Auto-Fill Business Address via OpenStreetMap"
              onSelectAddress={(loc) => {
                setBusinessAddress(
                  [loc.addressLine, loc.city, loc.state, loc.pincode]
                    .filter(Boolean)
                    .join(", ")
                );
              }}
            />
            <TextInput
              value={businessAddress}
              onChangeText={setBusinessAddress}
              multiline
              placeholder="Shop no, street, city, state, pincode"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={[styles.input, styles.multiline]}
            />

            <Pressable
              onPress={handleSubmitApplication}
              disabled={isSubmitting}
              style={[styles.submitBtn, isSubmitting && { opacity: 0.7 }]}>
              {isSubmitting ? (
                <ActivityIndicator size="small" color={AQUAPURE_COLORS.secondary} />
              ) : (
                <>
                  <Ionicons
                    name="briefcase-outline"
                    size={18}
                    color={AQUAPURE_COLORS.secondary}
                  />
                  <Text style={styles.submitText}>Submit & Open Dealer Portal</Text>
                </>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <StatusPopupModal
        visible={popup.visible}
        title={popup.title}
        message={popup.message}
        variant={popup.variant}
        confirmLabel={popup.navigateToPortal ? "Open Dealer Portal" : "OK"}
        onConfirm={() => {
          const goPortal = popup.navigateToPortal;
          setPopup((prev) => ({ ...prev, visible: false }));
          if (goPortal) {
            router.replace("/(dealer)/(tabs)" as never);
          }
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
  },
  scrollContent: {
    padding: AQUAPURE_SPACING.lg,
    paddingBottom: AQUAPURE_SPACING.xxl,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  subtitle: {
    marginTop: 4,
    marginBottom: AQUAPURE_SPACING.lg,
    fontSize: 13,
    color: AQUAPURE_COLORS.textMuted,
    lineHeight: 19,
  },
  card: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.lg,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    ...AQUAPURE_SHADOW,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    marginTop: AQUAPURE_SPACING.md,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    borderRadius: AQUAPURE_RADIUS.sm,
    backgroundColor: AQUAPURE_COLORS.background,
    paddingHorizontal: AQUAPURE_SPACING.sm,
    paddingVertical: 10,
    fontSize: 14,
    color: AQUAPURE_COLORS.text,
  },
  multiline: {
    minHeight: 72,
    textAlignVertical: "top",
  },
  submitBtn: {
    marginTop: AQUAPURE_SPACING.xl,
    height: 48,
    borderRadius: AQUAPURE_RADIUS.md,
    backgroundColor: AQUAPURE_COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  submitText: {
    fontSize: 15,
    fontWeight: "700",
    color: AQUAPURE_COLORS.secondary,
  },
});
