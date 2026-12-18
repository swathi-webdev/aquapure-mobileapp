/**
 * Book Service Screen (mobile-app)
 *
 * Allows customers to pick a purchased or catalog water purifier, auto-fill
 * their service address via OpenStreetMap, submit a service request (saving to
 * ServiceContext and Firestore REST when signed in), and track submitted requests.
 */

import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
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
import { useOrders } from "@/context/OrdersContext";
import { useProducts } from "@/context/ProductsContext";
import { useServicesAndNotifications } from "@/context/ServiceContext";
import { SERVICE_TYPES } from "@/data/catalogData";
import {
  sanitizeNameInput,
  sanitizePhoneInput,
  validatePersonName,
  validatePhoneNumber,
} from "@/services/validationHelper";

export default function ServiceBookingScreen() {
  const { user } = useAuth();
  const { orders, savedAddresses } = useOrders();
  const { productList } = useProducts();
  const { serviceRequests, submitServiceRequest } = useServicesAndNotifications();

  const defaultAddr = savedAddresses[0];
  const initialAddress = user?.addressLine
    ? [user.addressLine, user.city, user.state, user.pincode]
        .filter(Boolean)
        .join(", ")
    : defaultAddr
      ? `${defaultAddr.addressLine}, ${defaultAddr.city}, ${defaultAddr.state} - ${defaultAddr.pincode}`
      : "";

  const purchasedProductNames = useMemo(() => {
    const names = new Set<string>();
    for (const ord of orders) {
      for (const item of ord.items) {
        if (item.productName) names.add(item.productName);
      }
    }
    if (names.size === 0) {
      for (const prod of productList.slice(0, 4)) {
        names.add(prod.name);
      }
    }
    return Array.from(names);
  }, [orders, productList]);

  const [customerName, setCustomerName] = useState(
    user?.fullName || defaultAddr?.fullName || ""
  );
  const [customerPhone, setCustomerPhone] = useState(
    user?.phone || defaultAddr?.phone || ""
  );
  const [purifierModel, setPurifierModel] = useState(
    purchasedProductNames[0] || ""
  );
  const [selectedServiceType, setSelectedServiceType] = useState(SERVICE_TYPES[0]);
  const [preferredDate, setPreferredDate] = useState("");
  const [serviceAddress, setServiceAddress] = useState(initialAddress);
  const [problemDescription, setProblemDescription] = useState("");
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

  async function handleSubmitServiceRequest() {
    const nameErr = validatePersonName(customerName, "Customer name");
    if (nameErr) {
      setPopup({ visible: true, title: "Invalid Name", message: nameErr, variant: "error" });
      return;
    }

    const phoneErr = validatePhoneNumber(customerPhone);
    if (phoneErr) {
      setPopup({ visible: true, title: "Invalid Phone", message: phoneErr, variant: "error" });
      return;
    }

    if (!purifierModel.trim()) {
      setPopup({
        visible: true,
        title: "Select Product",
        message: "Please select or enter your water purifier model.",
        variant: "error",
      });
      return;
    }

    if (!preferredDate.trim()) {
      setPopup({
        visible: true,
        title: "Preferred Date Required",
        message: "Please enter a preferred visit date (e.g., 22 Dec 2026).",
        variant: "error",
      });
      return;
    }

    if (serviceAddress.trim().length < 6) {
      setPopup({
        visible: true,
        title: "Service Address Required",
        message: "Please enter or auto-fill your complete service address.",
        variant: "error",
      });
      return;
    }

    if (problemDescription.trim().length < 5) {
      setPopup({
        visible: true,
        title: "Issue Description Required",
        message: "Please describe the service or repair issue.",
        variant: "error",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await submitServiceRequest({
        userId: user?.uid,
        idToken: user?.idToken,
        customerName,
        phone: sanitizePhoneInput(customerPhone),
        purifierModel,
        serviceType: selectedServiceType,
        preferredDate,
        serviceAddress,
        problemDescription,
      });

      setProblemDescription("");
      setPreferredDate("");
      setPopup({
        visible: true,
        title: "Service Request Submitted!",
        message: `Request ${created.requestNumber} for ${created.purifierModel} has been created with status: Pending.`,
        variant: "success",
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
          style={styles.screen}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.heading}>Book Water Purifier Service</Text>
          <Text style={styles.subheading}>
            Choose your purifier, service type, and preferred visit date.
          </Text>

          <View style={styles.card}>
            <Text style={styles.label}>Select Product / Purifier *</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.productChipsRow}>
              {purchasedProductNames.map((prodName) => {
                const selected = purifierModel === prodName;
                return (
                  <Pressable
                    key={prodName}
                    onPress={() => setPurifierModel(prodName)}
                    style={[
                      styles.productChip,
                      selected && styles.typeChipSelected,
                    ]}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.typeChipText,
                        selected && styles.typeChipTextSelected,
                      ]}>
                      {prodName}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <TextInput
              value={purifierModel}
              onChangeText={setPurifierModel}
              placeholder="Or enter water purifier model..."
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />

            <Text style={styles.label}>Service Type *</Text>
            <View style={styles.chipGrid}>
              {SERVICE_TYPES.map((serviceType) => {
                const isSelected = selectedServiceType === serviceType;
                return (
                  <Pressable
                    key={serviceType}
                    onPress={() => setSelectedServiceType(serviceType)}
                    style={[styles.typeChip, isSelected && styles.typeChipSelected]}>
                    <Text
                      style={[
                        styles.typeChipText,
                        isSelected && styles.typeChipTextSelected,
                      ]}>
                      {serviceType}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Customer Name *</Text>
            <TextInput
              value={customerName}
              onChangeText={(text) => setCustomerName(sanitizeNameInput(text))}
              placeholder="Full name"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />

            <Text style={styles.label}>Phone Number *</Text>
            <TextInput
              value={customerPhone}
              onChangeText={(text) => setCustomerPhone(sanitizePhoneInput(text))}
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="10-digit mobile number"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />

            <Text style={styles.label}>Preferred Visit Date *</Text>
            <TextInput
              value={preferredDate}
              onChangeText={setPreferredDate}
              placeholder="e.g., 22 Dec 2026 (Morning)"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={styles.input}
            />

            <Text style={styles.label}>Service Address *</Text>
            <AddressSearchPicker
              title="Auto-Fill Service Address via OpenStreetMap"
              onSelectAddress={(loc) => {
                const full = [loc.addressLine, loc.city, loc.state, loc.pincode]
                  .filter(Boolean)
                  .join(", ");
                setServiceAddress(full);
              }}
            />
            <TextInput
              value={serviceAddress}
              onChangeText={setServiceAddress}
              multiline
              placeholder="House no, street, landmark, city, pincode"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={[styles.input, styles.multilineInput]}
            />

            <Text style={styles.label}>Issue Description *</Text>
            <TextInput
              value={problemDescription}
              onChangeText={setProblemDescription}
              multiline
              placeholder="Describe low water flow, taste change, leakage, or installation need..."
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={[styles.input, styles.multilineInput]}
            />

            <Pressable
              onPress={handleSubmitServiceRequest}
              disabled={isSubmitting}
              style={[styles.submitButton, isSubmitting && { opacity: 0.7 }]}>
              {isSubmitting ? (
                <ActivityIndicator size="small" color={AQUAPURE_COLORS.secondary} />
              ) : (
                <Text style={styles.submitButtonText}>Submit Service Request</Text>
              )}
            </Pressable>
          </View>

          {serviceRequests.length > 0 ? (
            <View style={styles.requestsSection}>
              <Text style={styles.requestsHeading}>Your Service Requests</Text>
              {serviceRequests.map((req) => (
                <View key={req.id} style={styles.requestCard}>
                  <View style={styles.requestTopRow}>
                    <Text style={styles.requestNumber}>{req.requestNumber}</Text>
                    <View style={styles.requestStatusPill}>
                      <Text style={styles.requestStatusText}>{req.status}</Text>
                    </View>
                  </View>
                  <Text style={styles.requestProduct}>
                    {req.serviceType} • {req.purifierModel}
                  </Text>
                  <Text style={styles.requestMeta}>
                    Preferred: {req.preferredDate} • {req.serviceAddress}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <StatusPopupModal
        visible={popup.visible}
        title={popup.title}
        message={popup.message}
        variant={popup.variant}
        onConfirm={() => setPopup((prev) => ({ ...prev, visible: false }))}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
  },
  screen: {
    flex: 1,
  },
  scrollContent: {
    padding: AQUAPURE_SPACING.lg,
    paddingBottom: 40,
  },
  heading: {
    fontSize: 20,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  subheading: {
    fontSize: 13,
    color: AQUAPURE_COLORS.textMuted,
    marginTop: 4,
    marginBottom: AQUAPURE_SPACING.lg,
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
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.text,
    marginTop: AQUAPURE_SPACING.md,
    marginBottom: 6,
  },
  productChipsRow: {
    gap: 8,
    marginBottom: 8,
  },
  productChip: {
    maxWidth: 220,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: AQUAPURE_RADIUS.full,
    backgroundColor: AQUAPURE_COLORS.background,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
  },
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: AQUAPURE_SPACING.sm,
  },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: AQUAPURE_RADIUS.full,
    backgroundColor: AQUAPURE_COLORS.background,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
  },
  typeChipSelected: {
    backgroundColor: AQUAPURE_COLORS.primary,
    borderColor: AQUAPURE_COLORS.primary,
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: AQUAPURE_COLORS.textMuted,
  },
  typeChipTextSelected: {
    color: AQUAPURE_COLORS.secondary,
  },
  input: {
    backgroundColor: AQUAPURE_COLORS.background,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    borderRadius: AQUAPURE_RADIUS.md,
    paddingHorizontal: AQUAPURE_SPACING.md,
    paddingVertical: 11,
    fontSize: 14,
    color: AQUAPURE_COLORS.text,
  },
  multilineInput: {
    minHeight: 76,
    textAlignVertical: "top",
  },
  submitButton: {
    marginTop: AQUAPURE_SPACING.xl,
    backgroundColor: AQUAPURE_COLORS.primary,
    borderRadius: AQUAPURE_RADIUS.md,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButtonText: {
    color: AQUAPURE_COLORS.secondary,
    fontSize: 15,
    fontWeight: "700",
  },
  requestsSection: {
    marginTop: AQUAPURE_SPACING.xl,
  },
  requestsHeading: {
    fontSize: 16,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    marginBottom: AQUAPURE_SPACING.sm,
  },
  requestCard: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.md,
    padding: AQUAPURE_SPACING.md,
    marginBottom: AQUAPURE_SPACING.sm,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
  },
  requestTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  requestNumber: {
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.primaryDark,
  },
  requestStatusPill: {
    backgroundColor: AQUAPURE_COLORS.warningBackground,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: AQUAPURE_RADIUS.full,
  },
  requestStatusText: {
    fontSize: 11,
    fontWeight: "700",
    color: AQUAPURE_COLORS.warning,
  },
  requestProduct: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.text,
  },
  requestMeta: {
    marginTop: 2,
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
  },
});
