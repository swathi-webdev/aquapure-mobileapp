/**
 * Service Booking Screen (Stage 1 UI)
 *
 * Allows customers to book Installation, General servicing, Filter replacement,
 * Repair, or Maintenance by entering product, date, address, and issue details.
 * Live submission to Firestore's services collection will be connected in Stage 4.
 */

import React, { useState } from "react";
import {
  Alert,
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
import { SERVICE_TYPES } from "@/data/catalogData";

export default function ServiceBookingScreen() {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [purifierModel, setPurifierModel] = useState("");
  const [selectedServiceType, setSelectedServiceType] = useState(SERVICE_TYPES[0]);
  const [preferredDate, setPreferredDate] = useState("");
  const [serviceAddress, setServiceAddress] = useState("");
  const [problemDescription, setProblemDescription] = useState("");

  function handleSubmitServiceRequest() {
    if (!customerName.trim() || !customerPhone.trim() || !serviceAddress.trim()) {
      Alert.alert(
        "Missing Details",
        "Please fill in your name, phone number, and service address."
      );
      return;
    }

    Alert.alert(
      "Service Request Preview",
      `Selected Service: ${selectedServiceType}\n\nYour service booking form works! Live Firestore submission & status tracking will be connected in Stage 4.`
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.heading}>Request Technician Visit</Text>
      <Text style={styles.subheading}>
        Choose your service type and preferred visit date.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Service Type</Text>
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

        <Text style={styles.label}>Customer Name</Text>
        <TextInput
          value={customerName}
          onChangeText={setCustomerName}
          placeholder="Full name"
          placeholderTextColor={AQUAPURE_COLORS.textLight}
          style={styles.input}
        />

        <Text style={styles.label}>Phone Number</Text>
        <TextInput
          value={customerPhone}
          onChangeText={setCustomerPhone}
          keyboardType="phone-pad"
          placeholder="10-digit mobile number"
          placeholderTextColor={AQUAPURE_COLORS.textLight}
          style={styles.input}
        />

        <Text style={styles.label}>Water Purifier Model / Product</Text>
        <TextInput
          value={purifierModel}
          onChangeText={setPurifierModel}
          placeholder="e.g., AquaPure Crest Pro 12L RO"
          placeholderTextColor={AQUAPURE_COLORS.textLight}
          style={styles.input}
        />

        <Text style={styles.label}>Preferred Visit Date</Text>
        <TextInput
          value={preferredDate}
          onChangeText={setPreferredDate}
          placeholder="e.g., 20 Dec 2026 (Morning)"
          placeholderTextColor={AQUAPURE_COLORS.textLight}
          style={styles.input}
        />

        <Text style={styles.label}>Service Address</Text>
        <TextInput
          value={serviceAddress}
          onChangeText={setServiceAddress}
          multiline
          placeholder="House no, street, landmark, city, pincode"
          placeholderTextColor={AQUAPURE_COLORS.textLight}
          style={[styles.input, styles.multilineInput]}
        />

        <Text style={styles.label}>Problem Description</Text>
        <TextInput
          value={problemDescription}
          onChangeText={setProblemDescription}
          multiline
          placeholder="Describe low water flow, taste change, leakage, or installation need..."
          placeholderTextColor={AQUAPURE_COLORS.textLight}
          style={[styles.input, styles.multilineInput]}
        />

        <Pressable onPress={handleSubmitServiceRequest} style={styles.submitButton}>
          <Text style={styles.submitButtonText}>Submit Service Request</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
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
});
