/**
 * Edit Profile & Delivery Address Screen (mobile-app)
 *
 * Pre-fills the customer's existing profile and saved delivery address,
 * supports OpenStreetMap search & GPS auto-fill, validates fields strictly,
 * and updates AuthContext and OrdersContext saved addresses.
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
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
import { useOrders } from "@/context/OrdersContext";
import {
  sanitizeNameInput,
  sanitizePhoneInput,
  sanitizePincodeInput,
  validatePersonName,
  validatePhoneNumber,
  validatePincode,
} from "@/services/validationHelper";

type FieldKey =
  | "fullName"
  | "phone"
  | "businessName"
  | "address"
  | "pincode"
  | "city"
  | "state";

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, updateProfileAndAddress } = useAuth();
  const { savedAddresses, saveDeliveryAddress } = useOrders();
  const isDealer = user?.role === "dealer";

  const defaultAddr = savedAddresses[0];
  const [fullName, setFullName] = useState(
    user?.fullName || defaultAddr?.fullName || ""
  );
  const [phone, setPhone] = useState(user?.phone || defaultAddr?.phone || "");
  const [businessName, setBusinessName] = useState(user?.businessName || "");
  const [gstNumber, setGstNumber] = useState(user?.gstNumber || "");
  const [addressLine, setAddressLine] = useState(
    user?.businessAddress || user?.addressLine || defaultAddr?.addressLine || ""
  );
  const [pincode, setPincode] = useState(
    user?.pincode || defaultAddr?.pincode || ""
  );
  const [city, setCity] = useState(user?.city || defaultAddr?.city || "");
  const [state, setState] = useState(user?.state || defaultAddr?.state || "");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>(
    {}
  );
  const [savedPopupVisible, setSavedPopupVisible] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName((prev) => prev || user.fullName || "");
    setPhone((prev) => prev || user.phone || "");
    setBusinessName((prev) => prev || user.businessName || "");
    setGstNumber((prev) => prev || user.gstNumber || "");
    setAddressLine((prev) => prev || user.businessAddress || user.addressLine || "");
    setPincode((prev) => prev || user.pincode || "");
    setCity((prev) => prev || user.city || "");
    setState((prev) => prev || user.state || "");
  }, [user]);

  function clearError(field: FieldKey) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleSave() {
    const errors: Partial<Record<FieldKey, string>> = {};
    const nameErr = validatePersonName(fullName, "Full name");
    if (nameErr) errors.fullName = nameErr;

    const phoneErr = validatePhoneNumber(phone);
    if (phoneErr) errors.phone = phoneErr;

    if (isDealer && businessName.trim().length < 2) {
      errors.businessName = "Business name is required.";
    }

    if (addressLine.trim().length < 6) {
      errors.address = isDealer
        ? "Complete business address is required."
        : "Complete delivery address is required.";
    }

    if (!isDealer || pincode.trim().length > 0) {
      const pinErr = validatePincode(pincode, !isDealer);
      if (pinErr) errors.pincode = pinErr;
    }

    if (!isDealer || city.trim().length > 0) {
      const cityErr = validatePersonName(city, "City", !isDealer);
      if (cityErr) errors.city = cityErr;
    }

    if (!isDealer || state.trim().length > 0) {
      const stateErr = validatePersonName(state, "State", !isDealer);
      if (stateErr) errors.state = stateErr;
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const cleanPhone = sanitizePhoneInput(phone);
    const cleanPincode = sanitizePincodeInput(pincode);

    updateProfileAndAddress({
      fullName: fullName.trim(),
      phone: cleanPhone,
      addressLine: addressLine.trim(),
      city: city.trim(),
      state: state.trim(),
      pincode: cleanPincode,
      ...(isDealer
        ? {
            businessName: businessName.trim(),
            gstNumber: gstNumber.trim().toUpperCase(),
            businessAddress: addressLine.trim(),
          }
        : {}),
    });

    saveDeliveryAddress({
      fullName: fullName.trim(),
      phone: cleanPhone,
      addressLine: addressLine.trim(),
      city: city.trim(),
      state: state.trim(),
      pincode: cleanPincode,
    });

    setSavedPopupVisible(true);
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
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {isDealer ? "Dealer Business Profile" : "Profile & Saved Address"}
            </Text>

            <AddressSearchPicker
              onSelectAddress={(selected) => {
                setAddressLine(selected.addressLine);
                clearError("address");
                if (selected.city) {
                  setCity(sanitizeNameInput(selected.city));
                  clearError("city");
                }
                if (selected.state) {
                  setState(sanitizeNameInput(selected.state));
                  clearError("state");
                }
                if (selected.pincode) {
                  setPincode(sanitizePincodeInput(selected.pincode));
                  clearError("pincode");
                }
              }}
            />

            <Text style={[styles.label, fieldErrors.fullName && styles.labelErr]}>
              Full Name *
            </Text>
            <TextInput
              value={fullName}
              onChangeText={(text) => {
                setFullName(sanitizeNameInput(text));
                clearError("fullName");
              }}
              placeholder="Recipient full name"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={[styles.input, fieldErrors.fullName && styles.inputErr]}
            />
            {fieldErrors.fullName ? (
              <Text style={styles.errText}>{fieldErrors.fullName}</Text>
            ) : null}

            <Text style={[styles.label, fieldErrors.phone && styles.labelErr]}>
              Phone Number *
            </Text>
            <TextInput
              value={phone}
              onChangeText={(text) => {
                setPhone(sanitizePhoneInput(text));
                clearError("phone");
              }}
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="10-digit mobile number"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={[styles.input, fieldErrors.phone && styles.inputErr]}
            />
            {fieldErrors.phone ? (
              <Text style={styles.errText}>{fieldErrors.phone}</Text>
            ) : null}

            {isDealer ? (
              <>
                <Text
                  style={[
                    styles.label,
                    fieldErrors.businessName && styles.labelErr,
                  ]}>
                  Business Name *
                </Text>
                <TextInput
                  value={businessName}
                  onChangeText={(text) => {
                    setBusinessName(text);
                    clearError("businessName");
                  }}
                  placeholder="Dealership or company name"
                  placeholderTextColor={AQUAPURE_COLORS.textLight}
                  style={[
                    styles.input,
                    fieldErrors.businessName && styles.inputErr,
                  ]}
                />
                {fieldErrors.businessName ? (
                  <Text style={styles.errText}>{fieldErrors.businessName}</Text>
                ) : null}

                <Text style={styles.label}>GST Number (Optional)</Text>
                <TextInput
                  value={gstNumber}
                  onChangeText={(text) => setGstNumber(text.toUpperCase())}
                  autoCapitalize="characters"
                  placeholder="22AAAAA0000A1Z5"
                  placeholderTextColor={AQUAPURE_COLORS.textLight}
                  style={styles.input}
                />
              </>
            ) : null}

            <Text style={[styles.label, fieldErrors.address && styles.labelErr]}>
              {isDealer ? "Business Address *" : "Delivery Address *"}
            </Text>
            <TextInput
              value={addressLine}
              onChangeText={(text) => {
                setAddressLine(text);
                clearError("address");
              }}
              multiline
              placeholder="House/Flat No., Street, Area"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={[
                styles.input,
                styles.multiline,
                fieldErrors.address && styles.inputErr,
              ]}
            />
            {fieldErrors.address ? (
              <Text style={styles.errText}>{fieldErrors.address}</Text>
            ) : null}

            <View style={styles.row}>
              <View style={styles.half}>
                <Text style={[styles.label, fieldErrors.pincode && styles.labelErr]}>
                  Pincode *
                </Text>
                <TextInput
                  value={pincode}
                  onChangeText={(text) => {
                    setPincode(sanitizePincodeInput(text));
                    clearError("pincode");
                  }}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="600001"
                  placeholderTextColor={AQUAPURE_COLORS.textLight}
                  style={[styles.input, fieldErrors.pincode && styles.inputErr]}
                />
                {fieldErrors.pincode ? (
                  <Text style={styles.errText}>{fieldErrors.pincode}</Text>
                ) : null}
              </View>
              <View style={styles.half}>
                <Text style={[styles.label, fieldErrors.city && styles.labelErr]}>
                  City *
                </Text>
                <TextInput
                  value={city}
                  onChangeText={(text) => {
                    setCity(sanitizeNameInput(text));
                    clearError("city");
                  }}
                  placeholder="City"
                  placeholderTextColor={AQUAPURE_COLORS.textLight}
                  style={[styles.input, fieldErrors.city && styles.inputErr]}
                />
                {fieldErrors.city ? (
                  <Text style={styles.errText}>{fieldErrors.city}</Text>
                ) : null}
              </View>
            </View>

            <Text style={[styles.label, fieldErrors.state && styles.labelErr]}>
              State *
            </Text>
            <TextInput
              value={state}
              onChangeText={(text) => {
                setState(sanitizeNameInput(text));
                clearError("state");
              }}
              placeholder="State"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={[styles.input, fieldErrors.state && styles.inputErr]}
            />
            {fieldErrors.state ? (
              <Text style={styles.errText}>{fieldErrors.state}</Text>
            ) : null}

            <Pressable onPress={handleSave} style={styles.saveBtn}>
              <Ionicons
                name="checkmark-circle-outline"
                size={18}
                color={AQUAPURE_COLORS.secondary}
              />
              <Text style={styles.saveBtnText}>Save Profile & Address</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <StatusPopupModal
        visible={savedPopupVisible}
        title="Profile Updated"
        message="Your profile details and delivery address have been saved."
        variant="success"
        onConfirm={() => {
          setSavedPopupVisible(false);
          router.back();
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
  card: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.md,
    ...AQUAPURE_SHADOW,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    marginBottom: AQUAPURE_SPACING.sm,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    marginTop: 10,
    marginBottom: 4,
  },
  labelErr: {
    color: AQUAPURE_COLORS.danger,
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
    minHeight: 68,
    textAlignVertical: "top",
  },
  inputErr: {
    borderColor: AQUAPURE_COLORS.danger,
    backgroundColor: AQUAPURE_COLORS.dangerBackground,
  },
  errText: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: "600",
    color: AQUAPURE_COLORS.danger,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  half: {
    flex: 1,
  },
  saveBtn: {
    marginTop: AQUAPURE_SPACING.xl,
    height: 48,
    borderRadius: AQUAPURE_RADIUS.md,
    backgroundColor: AQUAPURE_COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: "700",
    color: AQUAPURE_COLORS.secondary,
  },
});
