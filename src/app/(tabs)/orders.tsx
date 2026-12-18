/**
 * Customer Orders Screen (Stage 1 UI Preview)
 *
 * Shows the order history cards and tracking status badges.
 * In Stage 3, real customer orders will be fetched from Cloud Firestore.
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/aquapure/SectionAndEmpty";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useOrders, type OrderStatus } from "@/context/OrdersContext";

const ORDER_STATUS_STYLES: Record<
  OrderStatus,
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
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { orders, isLoadingOrders, refreshOrders } = useOrders();

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.headerBlock}>
        <Text style={styles.screenTitle}>My Orders</Text>
        <Text style={styles.previewNotice}>
          Track delivery status, payment details, and order history.
        </Text>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        refreshing={isLoadingOrders}
        onRefresh={refreshOrders}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: AQUAPURE_SPACING.xxl + insets.bottom },
        ]}
        ListEmptyComponent={
          <EmptyState
            iconName="receipt-outline"
            title="No Orders Yet"
            message="Once you complete checkout, your AquaPure orders will appear here."
            buttonLabel="Browse Products"
            onPressButton={() => router.push("/(tabs)/categories")}
          />
        }
        renderItem={({ item }) => {
          const badgeStyle = ORDER_STATUS_STYLES[item.status];
          const totalItems = item.items.reduce((sum, entry) => sum + entry.quantity, 0);
          const primaryProductName =
            item.items[0]?.productName ?? "AquaPure Order";

          return (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/order/[id]",
                  params: { id: item.id },
                })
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

              <Text style={styles.productName}>{primaryProductName}</Text>
              <Text style={styles.metaText}>
                Ordered on {item.createdAtLabel} • {totalItems} item(s) •{" "}
                {item.shippingAddress.city} • {item.paymentStatus}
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
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  orderNumber: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "700",
    color: AQUAPURE_COLORS.textMuted,
  },
  statusBadge: {
    flexShrink: 0,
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
