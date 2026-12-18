/**
 * Customer Order Details & Tracking Screen (mobile-app)
 *
 * Displays order tracking steps, delivery address, payment status (including
 * Razorpay Test Mode checkout & verification), ordered items, and cancel support.
 */

import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ProductImage } from "@/components/aquapure/ProductImage";
import { RazorpayTestModal } from "@/components/aquapure/RazorpayTestModal";
import { EmptyState } from "@/components/aquapure/SectionAndEmpty";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { resolveProductImage } from "@/constants/productImages";
import { useOrders, type OrderStatus } from "@/context/OrdersContext";
import {
  fetchRazorpayPaymentStatus,
  startRazorpayTestCheckout,
} from "@/services/paymentService";

const TRACKING_STEPS: Exclude<OrderStatus, "Cancelled">[] = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
];

export default function OrderDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getOrderById, markOrderPaid, cancelOrder } = useOrders();

  const [isStartingPayment, setIsStartingPayment] = useState(false);
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [inAppRazorpayOrderId, setInAppRazorpayOrderId] = useState<string | null>(
    null
  );

  const order = id ? getOrderById(id) : undefined;

  if (!order) {
    return (
      <SafeAreaView style={styles.emptySafeArea} edges={["bottom"]}>
        <EmptyState
          iconName="receipt-outline"
          title="Order Not Found"
          message="We could not locate this AquaPure order."
          buttonLabel="View All Orders"
          onPressButton={() => router.replace("/(tabs)/orders")}
        />
      </SafeAreaView>
    );
  }

  const activeStepIndex =
    order.status === "Cancelled"
      ? -1
      : TRACKING_STEPS.indexOf(order.status as Exclude<OrderStatus, "Cancelled">);

  async function handlePayWithRazorpay() {
    if (!order) return;
    setIsStartingPayment(true);
    try {
      const session = await startRazorpayTestCheckout({
        aquapureOrderId: order.id,
        orderNumber: order.orderNumber,
        amountInInr: order.totalAmount,
        customerName: order.shippingAddress.fullName,
        customerEmail: "customer@aquapure.in",
        customerPhone: order.shippingAddress.phone,
      });

      if (session.mode === "backend" && session.checkoutUrl) {
        await Linking.openURL(session.checkoutUrl);
        return;
      }

      setInAppRazorpayOrderId(session.razorpayOrderId);
    } catch (error) {
      Alert.alert(
        "Payment Unavailable",
        error instanceof Error ? error.message : "Could not open Razorpay Checkout."
      );
    } finally {
      setIsStartingPayment(false);
    }
  }

  async function handleRefreshPaymentStatus() {
    if (!order) return;
    setIsCheckingPayment(true);
    try {
      const status = await fetchRazorpayPaymentStatus(order.id);
      if (status.verified) {
        markOrderPaid(order.id, {
          razorpayOrderId: status.razorpayOrderId,
          razorpayPaymentId: status.razorpayPaymentId,
        });
        Alert.alert("Payment Verified", `Order ${order.orderNumber} is marked Paid.`);
      } else {
        Alert.alert(
          "Payment Pending",
          "Backend verification has not confirmed this payment yet."
        );
      }
    } catch (error) {
      Alert.alert(
        "Verification Check",
        error instanceof Error ? error.message : "Could not check payment status."
      );
    } finally {
      setIsCheckingPayment(false);
    }
  }

  function handleCancelOrder() {
    if (!order) return;
    Alert.alert(
      "Cancel Order?",
      `Are you sure you want to cancel ${order.orderNumber}?`,
      [
        { text: "Keep Order", style: "cancel" },
        {
          text: "Cancel Order",
          style: "destructive",
          onPress: () => cancelOrder(order.id),
        },
      ]
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Order Header */}
        <View style={styles.card}>
          <View style={styles.headerTopRow}>
            <View>
              <Text style={styles.orderNumber}>{order.orderNumber}</Text>
              <Text style={styles.orderDate}>Placed on {order.createdAtLabel}</Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor:
                    order.status === "Cancelled"
                      ? AQUAPURE_COLORS.dangerBackground
                      : order.status === "Delivered" || order.status === "Confirmed"
                        ? AQUAPURE_COLORS.successBackground
                        : AQUAPURE_COLORS.primaryLight,
                },
              ]}>
              <Text
                style={[
                  styles.statusBadgeText,
                  {
                    color:
                      order.status === "Cancelled"
                        ? AQUAPURE_COLORS.danger
                        : order.status === "Delivered" || order.status === "Confirmed"
                          ? AQUAPURE_COLORS.success
                          : AQUAPURE_COLORS.primary,
                  },
                ]}>
                {order.status}
              </Text>
            </View>
          </View>

          <View style={styles.paymentSummaryRow}>
            <Text style={styles.paymentLabel}>
              Payment:{" "}
              {order.paymentMethod === "razorpay_pending"
                ? "Razorpay"
                : "Cash on Delivery"}
            </Text>
            <Text
              style={[
                styles.paymentStatusValue,
                {
                  color:
                    order.paymentStatus === "Paid"
                      ? AQUAPURE_COLORS.success
                      : AQUAPURE_COLORS.warning,
                },
              ]}>
              {order.paymentStatus}
            </Text>
          </View>

          {order.paymentMethod === "razorpay_pending" &&
          order.paymentStatus !== "Paid" &&
          order.status !== "Cancelled" ? (
            <View style={styles.paymentActionRow}>
              <Pressable
                onPress={handlePayWithRazorpay}
                disabled={isStartingPayment}
                style={styles.payNowButton}>
                {isStartingPayment ? (
                  <ActivityIndicator size="small" color={AQUAPURE_COLORS.secondary} />
                ) : (
                  <Text style={styles.payNowText}>Pay with Razorpay</Text>
                )}
              </Pressable>

              <Pressable
                onPress={handleRefreshPaymentStatus}
                disabled={isCheckingPayment}
                style={styles.refreshBtn}>
                <Text style={styles.refreshBtnText}>
                  {isCheckingPayment ? "Checking..." : "Refresh Status"}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* Order Tracking Timeline */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Order Tracking</Text>
          {order.status === "Cancelled" ? (
            <View style={styles.cancelledBanner}>
              <Ionicons name="close-circle" size={20} color={AQUAPURE_COLORS.danger} />
              <Text style={styles.cancelledText}>This order was cancelled.</Text>
            </View>
          ) : (
            TRACKING_STEPS.map((step, index) => {
              const reached = index <= activeStepIndex;
              const isLast = index === TRACKING_STEPS.length - 1;
              return (
                <View key={step} style={styles.timelineRow}>
                  <View style={styles.timelineLeft}>
                    <View
                      style={[
                        styles.timelineDot,
                        reached && styles.timelineDotActive,
                      ]}>
                      {reached ? (
                        <Ionicons
                          name="checkmark"
                          size={12}
                          color={AQUAPURE_COLORS.secondary}
                        />
                      ) : null}
                    </View>
                    {!isLast ? (
                      <View
                        style={[
                          styles.timelineLine,
                          index < activeStepIndex && styles.timelineLineActive,
                        ]}
                      />
                    ) : null}
                  </View>
                  <Text
                    style={[
                      styles.timelineLabel,
                      reached && styles.timelineLabelActive,
                    ]}>
                    {step}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        {/* Delivery Address */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Delivery Address</Text>
          <Text style={styles.addressName}>{order.shippingAddress.fullName}</Text>
          <Text style={styles.addressLine}>{order.shippingAddress.addressLine}</Text>
          <Text style={styles.addressLine}>
            {order.shippingAddress.city}, {order.shippingAddress.state} -{" "}
            {order.shippingAddress.pincode}
          </Text>
          <Text style={styles.addressPhone}>
            Phone: {order.shippingAddress.phone}
          </Text>
        </View>

        {/* Ordered Items */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Items Ordered ({order.items.length})
          </Text>
          {order.items.map((item) => (
            <View key={item.productId} style={styles.itemRow}>
              <ProductImage
                imageUrl={item.imageUrl}
                localImage={resolveProductImage(
                  item.productName,
                  item.category,
                  item.imageKey
                )}
                productName={item.productName}
                category={item.category}
                style={styles.itemThumb}
                iconSize={22}
                showCategoryBadge={false}
              />
              <View style={styles.itemDetails}>
                <Text numberOfLines={2} style={styles.itemName}>
                  {item.productName}
                </Text>
                <Text style={styles.itemMeta}>
                  Qty: {item.quantity} × ₹{item.unitPrice.toLocaleString("en-IN")}
                </Text>
              </View>
              <Text style={styles.itemTotal}>
                ₹{item.lineTotal.toLocaleString("en-IN")}
              </Text>
            </View>
          ))}

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>
              ₹{order.totalAmount.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {order.status === "Pending" ? (
          <Pressable onPress={handleCancelOrder} style={styles.cancelOrderButton}>
            <Text style={styles.cancelOrderText}>Cancel Pending Order</Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <RazorpayTestModal
        visible={Boolean(inAppRazorpayOrderId)}
        orderNumber={order.orderNumber}
        amountInInr={order.totalAmount}
        razorpayOrderId={inAppRazorpayOrderId ?? ""}
        customerName={order.shippingAddress.fullName}
        customerPhone={order.shippingAddress.phone}
        onSuccess={(razorpayPaymentId) => {
          markOrderPaid(order.id, {
            razorpayOrderId: inAppRazorpayOrderId ?? undefined,
            razorpayPaymentId,
          });
          setInAppRazorpayOrderId(null);
          Alert.alert(
            "Payment Successful",
            `Payment ${razorpayPaymentId} verified via Razorpay!`
          );
        }}
        onDismiss={() => setInAppRazorpayOrderId(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
  },
  emptySafeArea: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
    justifyContent: "center",
    padding: AQUAPURE_SPACING.lg,
  },
  scrollContent: {
    padding: AQUAPURE_SPACING.lg,
    paddingBottom: AQUAPURE_SPACING.xxl,
  },
  card: {
    backgroundColor: AQUAPURE_COLORS.cardBackground,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.md,
    marginBottom: AQUAPURE_SPACING.md,
    ...AQUAPURE_SHADOW,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  orderNumber: {
    fontSize: 17,
    fontWeight: "800",
    color: AQUAPURE_COLORS.primaryDark,
  },
  orderDate: {
    marginTop: 2,
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: AQUAPURE_RADIUS.full,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  paymentSummaryRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: AQUAPURE_COLORS.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  paymentLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.text,
  },
  paymentStatusValue: {
    fontSize: 13,
    fontWeight: "800",
  },
  paymentActionRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  payNowButton: {
    flex: 1,
    height: 42,
    borderRadius: AQUAPURE_RADIUS.sm,
    backgroundColor: AQUAPURE_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  payNowText: {
    fontSize: 13,
    fontWeight: "700",
    color: AQUAPURE_COLORS.secondary,
  },
  refreshBtn: {
    paddingHorizontal: 14,
    height: 42,
    borderRadius: AQUAPURE_RADIUS.sm,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  refreshBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: AQUAPURE_COLORS.primary,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    marginBottom: AQUAPURE_SPACING.sm,
  },
  cancelledBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: AQUAPURE_COLORS.dangerBackground,
    borderRadius: AQUAPURE_RADIUS.sm,
    padding: AQUAPURE_SPACING.sm,
  },
  cancelledText: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.danger,
  },
  timelineRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  timelineLeft: {
    alignItems: "center",
  },
  timelineDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: AQUAPURE_COLORS.border,
    backgroundColor: AQUAPURE_COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineDotActive: {
    borderColor: AQUAPURE_COLORS.primary,
    backgroundColor: AQUAPURE_COLORS.primary,
  },
  timelineLine: {
    width: 2,
    height: 20,
    backgroundColor: AQUAPURE_COLORS.border,
  },
  timelineLineActive: {
    backgroundColor: AQUAPURE_COLORS.primary,
  },
  timelineLabel: {
    fontSize: 13,
    color: AQUAPURE_COLORS.textMuted,
    paddingTop: 2,
    paddingBottom: 14,
  },
  timelineLabelActive: {
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  addressName: {
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  addressLine: {
    marginTop: 2,
    fontSize: 13,
    color: AQUAPURE_COLORS.textMuted,
    lineHeight: 18,
  },
  addressPhone: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.text,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  itemThumb: {
    width: 52,
    height: 52,
    borderRadius: AQUAPURE_RADIUS.sm,
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.text,
  },
  itemMeta: {
    marginTop: 2,
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
  },
  itemTotal: {
    fontSize: 13,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  divider: {
    height: 1,
    backgroundColor: AQUAPURE_COLORS.border,
    marginVertical: AQUAPURE_SPACING.sm,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  totalValue: {
    fontSize: 17,
    fontWeight: "800",
    color: AQUAPURE_COLORS.primary,
  },
  cancelOrderButton: {
    height: 46,
    borderRadius: AQUAPURE_RADIUS.md,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.danger,
    backgroundColor: AQUAPURE_COLORS.dangerBackground,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelOrderText: {
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.danger,
  },
});
