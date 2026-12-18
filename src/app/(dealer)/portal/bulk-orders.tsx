/**
 * Dealer Bulk Order History & Razorpay Payment Screen (mobile-app)
 */

import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { RazorpayTestModal } from "@/components/aquapure/RazorpayTestModal";
import { EmptyState } from "@/components/aquapure/SectionAndEmpty";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useAuth } from "@/context/AuthContext";
import { useOrders, type BulkWholesaleOrder } from "@/context/OrdersContext";
import { useServicesAndNotifications } from "@/context/ServiceContext";
import {
  fetchRazorpayPaymentStatus,
  startRazorpayTestCheckout,
} from "@/services/paymentService";

export default function DealerBulkOrdersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, showPaymentSuccessToast } = useAuth();
  const { bulkOrders, isLoadingOrders, refreshOrders, markBulkOrderPaid, cancelBulkOrder } =
    useOrders();
  const { addNotification } = useServicesAndNotifications();

  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [checkingOrderId, setCheckingOrderId] = useState<string | null>(null);
  const [razorpaySession, setRazorpaySession] = useState<{
    order: BulkWholesaleOrder;
    razorpayOrderId: string;
  } | null>(null);

  async function handlePayWithRazorpay(order: BulkWholesaleOrder) {
    setPayingOrderId(order.id);
    try {
      const session = await startRazorpayTestCheckout({
        aquapureOrderId: order.id,
        orderNumber: order.orderNumber,
        amountInInr: order.totalAmount,
        customerName: order.businessName || order.dealerName,
        customerEmail: user?.email ?? "dealer@aquapure.in",
        customerPhone: user?.phone ?? "9876543210",
      });

      if (session.mode === "backend" && session.checkoutUrl) {
        await Linking.openURL(session.checkoutUrl);
        return;
      }

      setRazorpaySession({
        order,
        razorpayOrderId: session.razorpayOrderId,
      });
    } catch (error) {
      Alert.alert(
        "Razorpay Checkout Unavailable",
        error instanceof Error
          ? error.message
          : "Could not open Razorpay Checkout."
      );
    } finally {
      setPayingOrderId(null);
    }
  }

  async function handleRefreshStatus(order: BulkWholesaleOrder) {
    setCheckingOrderId(order.id);
    try {
      const status = await fetchRazorpayPaymentStatus(order.id);
      if (status.verified) {
        markBulkOrderPaid(order.id, {
          razorpayOrderId: status.razorpayOrderId,
          razorpayPaymentId: status.razorpayPaymentId,
        });
        Alert.alert(
          "Payment Verified",
          `Bulk order ${order.orderNumber} is marked Paid.`
        );
      } else {
        Alert.alert(
          "Payment Pending",
          "Payment is not verified yet. Complete checkout or tap Pay with Razorpay."
        );
      }
    } catch (error) {
      Alert.alert(
        "Status Check",
        error instanceof Error ? error.message : "Unable to check payment status."
      );
    } finally {
      setCheckingOrderId(null);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <FlatList
        data={bulkOrders}
        keyExtractor={(item) => item.id}
        refreshing={isLoadingOrders}
        onRefresh={refreshOrders}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: AQUAPURE_SPACING.xxl + insets.bottom },
        ]}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Bulk Order History</Text>
            <Text style={styles.subtitle}>
              Track wholesale shipments and complete Razorpay payments.
            </Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            iconName="layers-outline"
            title="No Bulk Orders Yet"
            message="Select wholesale quantities from the Wholesale tab to submit your first bulk order."
            buttonLabel="Browse Wholesale Catalog"
            onPressButton={() => router.push("/(dealer)/portal/wholesale")}
          />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.topRow}>
              <Text style={styles.orderNum}>{item.orderNumber}</Text>
              <View
                style={[
                  styles.badge,
                  item.status === "Confirmed" && styles.badgeConfirmed,
                  item.status === "Cancelled" && styles.badgeCancelled,
                ]}>
                <Text
                  style={[
                    styles.badgeText,
                    item.status === "Confirmed" && styles.badgeTextConfirmed,
                    item.status === "Cancelled" && styles.badgeTextCancelled,
                  ]}>
                  {item.status}
                </Text>
              </View>
            </View>
            <Text style={styles.meta}>
              {item.createdAtLabel} • {item.totalUnits} total unit(s) •{" "}
              {item.paymentMethod === "razorpay_pending"
                ? "Razorpay"
                : "Cash on Delivery"}
            </Text>
            <Text style={styles.address} numberOfLines={2}>
              Delivery: {item.deliveryAddress}
            </Text>
            <View style={styles.bottomRow}>
              <Text style={styles.amount}>
                ₹{item.totalAmount.toLocaleString("en-IN")}
              </Text>
              <Text
                style={[
                  styles.payment,
                  item.paymentStatus === "Paid" && styles.paymentPaid,
                ]}>
                {item.paymentStatus}
              </Text>
            </View>

            {item.paymentStatus !== "Paid" && item.status !== "Cancelled" ? (
              <View style={styles.paymentActionsRow}>
                <Pressable
                  onPress={() => handlePayWithRazorpay(item)}
                  disabled={payingOrderId === item.id}
                  style={styles.payNowBtn}>
                  {payingOrderId === item.id ? (
                    <ActivityIndicator size="small" color={AQUAPURE_COLORS.secondary} />
                  ) : (
                    <Text style={styles.payNowText}>Pay with Razorpay</Text>
                  )}
                </Pressable>
                <Pressable
                  onPress={() => handleRefreshStatus(item)}
                  disabled={checkingOrderId === item.id}
                  style={styles.refreshBtn}>
                  <Text style={styles.refreshText}>
                    {checkingOrderId === item.id ? "Checking..." : "Refresh Status"}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {item.status === "Pending" ? (
              <Pressable
                onPress={() => cancelBulkOrder(item.id)}
                style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Cancel Pending Order</Text>
              </Pressable>
            ) : null}
          </View>
        )}
      />

      <RazorpayTestModal
        visible={Boolean(razorpaySession)}
        orderNumber={razorpaySession?.order.orderNumber ?? ""}
        amountInInr={razorpaySession?.order.totalAmount ?? 0}
        razorpayOrderId={razorpaySession?.razorpayOrderId ?? ""}
        customerName={
          razorpaySession?.order.businessName ??
          user?.businessName ??
          "AquaPure Dealer"
        }
        customerPhone={user?.phone ?? "9876543210"}
        onSuccess={(razorpayPaymentId) => {
          if (!razorpaySession) return;
          markBulkOrderPaid(razorpaySession.order.id, {
            razorpayOrderId: razorpaySession.razorpayOrderId,
            razorpayPaymentId,
          });
          addNotification({
            type: "Order updates",
            title: `Bulk Payment Verified (${razorpaySession.order.orderNumber})`,
            message: `Razorpay Payment ${razorpayPaymentId} completed.`,
          });
          setRazorpaySession(null);
          showPaymentSuccessToast();
        }}
        onDismiss={() => setRazorpaySession(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: AQUAPURE_COLORS.background },
  header: {
    paddingBottom: AQUAPURE_SPACING.md,
  },
  title: { fontSize: 22, fontWeight: "700", color: AQUAPURE_COLORS.text },
  subtitle: { fontSize: 12, color: AQUAPURE_COLORS.textMuted, marginTop: 2 },
  listContent: { padding: AQUAPURE_SPACING.lg },
  card: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.md,
    marginBottom: AQUAPURE_SPACING.md,
    ...AQUAPURE_SHADOW,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderNum: { fontSize: 15, fontWeight: "800", color: AQUAPURE_COLORS.primaryDark },
  badge: {
    backgroundColor: AQUAPURE_COLORS.warningBackground,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: AQUAPURE_RADIUS.full,
  },
  badgeConfirmed: { backgroundColor: AQUAPURE_COLORS.successBackground },
  badgeCancelled: { backgroundColor: AQUAPURE_COLORS.dangerBackground },
  badgeText: { fontSize: 11, fontWeight: "700", color: AQUAPURE_COLORS.warning },
  badgeTextConfirmed: { color: AQUAPURE_COLORS.success },
  badgeTextCancelled: { color: AQUAPURE_COLORS.danger },
  meta: { marginTop: 6, fontSize: 12, color: AQUAPURE_COLORS.textMuted },
  address: { marginTop: 4, fontSize: 12, color: AQUAPURE_COLORS.text },
  bottomRow: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: AQUAPURE_COLORS.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  amount: { fontSize: 16, fontWeight: "800", color: AQUAPURE_COLORS.primaryDark },
  payment: { fontSize: 12, fontWeight: "700", color: AQUAPURE_COLORS.warning },
  paymentPaid: { color: AQUAPURE_COLORS.success },
  paymentActionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: AQUAPURE_SPACING.sm,
  },
  payNowBtn: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.primaryDark,
    borderRadius: AQUAPURE_RADIUS.sm,
    paddingVertical: 9,
    alignItems: "center",
  },
  payNowText: {
    fontSize: 12,
    fontWeight: "700",
    color: AQUAPURE_COLORS.secondary,
  },
  refreshBtn: {
    paddingHorizontal: 12,
    borderRadius: AQUAPURE_RADIUS.sm,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.primaryDark,
    justifyContent: "center",
  },
  refreshText: {
    fontSize: 12,
    fontWeight: "700",
    color: AQUAPURE_COLORS.primaryDark,
  },
  cancelBtn: {
    marginTop: 8,
    alignSelf: "flex-end",
    paddingVertical: 4,
  },
  cancelText: {
    fontSize: 12,
    fontWeight: "700",
    color: AQUAPURE_COLORS.danger,
  },
});
