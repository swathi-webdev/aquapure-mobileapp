/**
 * Customer Orders Screen (Stage 1 UI Preview)
 *
 * Shows the order history cards and tracking status badges.
 * In Stage 3, real customer orders will be fetched from Cloud Firestore.
 */

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { SAMPLE_ORDERS, type SampleOrder } from "@/data/catalogData";

const ORDER_STATUS_STYLES: Record<
  SampleOrder["status"],
  { color: string; background: string }
> = {
  Pending: { color: AQUAPURE_COLORS.warning, background: AQUAPURE_COLORS.warningBackground },
  Confirmed: { color: AQUAPURE_COLORS.info, background: AQUAPURE_COLORS.infoBackground },
  Processing: { color: AQUAPURE_COLORS.primary, background: AQUAPURE_COLORS.primaryLight },
  Shipped: { color: AQUAPURE_COLORS.info, background: AQUAPURE_COLORS.infoBackground },
  Delivered: { color: AQUAPURE_COLORS.success, background: AQUAPURE_COLORS.successBackground },
  Cancelled: { color: AQUAPURE_COLORS.danger, background: AQUAPURE_COLORS.dangerBackground },
};

export default function OrdersScreen() {
  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.headerBlock}>
        <Text style={styles.screenTitle}>My Orders</Text>
        <Text style={styles.previewNotice}>
          Stage 1 UI Preview — Live Firestore order tracking connects in Stage 3.
        </Text>
      </View>

      <FlatList
        data={SAMPLE_ORDERS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const badgeStyle = ORDER_STATUS_STYLES[item.status];
          return (
            <Pressable
              onPress={() =>
                Alert.alert(
                  `Order ${item.orderNumber}`,
                  `Status: ${item.status}\nPayment: ${item.paymentStatus}\nDelivery City: ${item.deliveryCity}\nTotal: ₹${item.totalAmount.toLocaleString("en-IN")}`
                )
              }
              style={styles.orderCard}>
              <View style={styles.topRow}>
                <Text style={styles.orderNumber}>{item.orderNumber}</Text>
                <View style={[styles.statusBadge, { backgroundColor: badgeStyle.background }]}>
                  <Text style={[styles.statusText, { color: badgeStyle.color }]}>
                    {item.status}
                  </Text>
                </View>
              </View>

              <Text style={styles.productName}>{item.primaryProductName}</Text>
              <Text style={styles.metaText}>
                Ordered on {item.createdAt} • {item.itemCount} item(s) • {item.deliveryCity}
              </Text>

              <View style={styles.bottomRow}>
                <Text style={styles.amountText}>
                  ₹{item.totalAmount.toLocaleString("en-IN")}
                </Text>
                <View style={styles.trackRow}>
                  <Ionicons
                    name="navigate-circle-outline"
                    size={16}
                    color={AQUAPURE_COLORS.primary}
                  />
                  <Text style={styles.trackLabel}>View Details</Text>
                </View>
              </View>
            </Pressable>
          );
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
  headerBlock: {
    paddingHorizontal: AQUAPURE_SPACING.lg,
    paddingTop: AQUAPURE_SPACING.md,
    paddingBottom: AQUAPURE_SPACING.sm,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  previewNotice: {
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
    marginTop: 4,
  },
  listContent: {
    padding: AQUAPURE_SPACING.lg,
  },
  orderCard: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.lg,
    marginBottom: AQUAPURE_SPACING.md,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    ...AQUAPURE_SHADOW,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  orderNumber: {
    fontSize: 13,
    fontWeight: "700",
    color: AQUAPURE_COLORS.textMuted,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: AQUAPURE_RADIUS.full,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  productName: {
    fontSize: 15,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  metaText: {
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
    marginTop: 4,
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: AQUAPURE_SPACING.md,
    paddingTop: AQUAPURE_SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: AQUAPURE_COLORS.border,
  },
  amountText: {
    fontSize: 16,
    fontWeight: "800",
    color: AQUAPURE_COLORS.primary,
  },
  trackRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  trackLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.primary,
  },
});
