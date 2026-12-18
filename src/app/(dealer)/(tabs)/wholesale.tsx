/**
 * Dealer Wholesale Catalog & Bulk Order Checkout Screen (mobile-app)
 *
 * Displays wholesale pricing, lets dealers add bulk quantities, select
 * Cash on Delivery or Razorpay Test Mode, and pay immediately via Razorpay.
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { ProductImage } from "@/components/aquapure/ProductImage";
import { RazorpayTestModal } from "@/components/aquapure/RazorpayTestModal";
import { StatusPopupModal } from "@/components/aquapure/StatusPopupModal";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useAuth } from "@/context/AuthContext";
import {
  useOrders,
  type BulkWholesaleOrder,
  type PaymentMethod,
} from "@/context/OrdersContext";
import { useProducts } from "@/context/ProductsContext";
import { useServicesAndNotifications } from "@/context/ServiceContext";
import { startRazorpayTestCheckout } from "@/services/paymentService";

export default function DealerWholesaleScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { productList } = useProducts();
  const { placeBulkOrder, markBulkOrderPaid } = useOrders();
  const { addNotification } = useServicesAndNotifications();

  const [searchQuery, setSearchQuery] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<PaymentMethod>("cod");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [razorpaySession, setRazorpaySession] = useState<{
    order: BulkWholesaleOrder;
    razorpayOrderId: string;
  } | null>(null);
  const [popup, setPopup] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: "success" | "error";
    openBulkOrders?: boolean;
  }>({
    visible: false,
    title: "",
    message: "",
    variant: "success",
  });

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return productList.filter(
      (item) =>
        item.isActive &&
        (q.length === 0 ||
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q))
    );
  }, [productList, searchQuery]);

  const selectedEntries = useMemo(() => {
    return productList
      .filter((p) => (quantities[p.id] ?? 0) > 0)
      .map((product) => ({ product, quantity: quantities[product.id] ?? 0 }));
  }, [productList, quantities]);

  const bulkTotalAmount = useMemo(
    () =>
      selectedEntries.reduce(
        (sum, entry) => sum + entry.product.wholesalePrice * entry.quantity,
        0
      ),
    [selectedEntries]
  );

  function adjustQty(productId: string, delta: number) {
    setQuantities((prev) => {
      const current = prev[productId] ?? 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [productId]: next };
    });
  }

  async function handleSubmitBulkOrder() {
    if (selectedEntries.length === 0) {
      setPopup({
        visible: true,
        title: "No Wholesale Items Selected",
        message: "Tap + to select wholesale quantities before submitting a bulk order.",
        variant: "error",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const created = placeBulkOrder({
        dealerName: user?.fullName ?? "Approved Dealer",
        businessName: user?.businessName ?? "AquaPure Partner",
        deliveryAddress:
          user?.businessAddress ??
          user?.addressLine ??
          "Registered Dealer Warehouse",
        paymentMethod: selectedPaymentMethod,
        items: selectedEntries,
      });

      addNotification({
        type: "Order confirmation",
        title: `Bulk Order ${created.orderNumber} Submitted`,
        message: `${created.totalUnits} wholesale unit(s) totaling ₹${created.totalAmount.toLocaleString("en-IN")} (${selectedPaymentMethod === "razorpay_pending" ? "Razorpay" : "Cash on Delivery"}).`,
      });

      setQuantities({});

      if (selectedPaymentMethod === "razorpay_pending") {
        const session = await startRazorpayTestCheckout({
          aquapureOrderId: created.id,
          orderNumber: created.orderNumber,
          amountInInr: created.totalAmount,
          customerName: user?.businessName ?? user?.fullName ?? "AquaPure Dealer",
          customerEmail: user?.email ?? "dealer@aquapure.in",
          customerPhone: user?.phone ?? "9876543210",
        });

        if (session.mode === "backend" && session.checkoutUrl) {
          await Linking.openURL(session.checkoutUrl);
          router.push("/(dealer)/(tabs)/bulk-orders");
          return;
        }

        setRazorpaySession({
          order: created,
          razorpayOrderId: session.razorpayOrderId,
        });
        return;
      }

      setPopup({
        visible: true,
        title: "Bulk Order Placed!",
        message: `Bulk order ${created.orderNumber} for ₹${created.totalAmount.toLocaleString("en-IN")} has been created.`,
        variant: "success",
        openBulkOrders: true,
      });
    } catch (error) {
      setPopup({
        visible: true,
        title: "Bulk Order Error",
        message:
          error instanceof Error
            ? error.message
            : "Could not complete wholesale checkout.",
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Wholesale Catalog</Text>
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search wholesale products..."
          placeholderTextColor={AQUAPURE_COLORS.textLight}
          style={styles.searchInput}
        />
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const qty = quantities[item.id] ?? 0;
          return (
            <View style={styles.card}>
              <ProductImage
                imageUrl={item.imageUrl}
                localImage={productList.find((p) => p.id === item.id)?.localImage}
                productName={item.name}
                category={item.category}
                style={styles.thumb}
                iconSize={26}
                showCategoryBadge={false}
              />
              <View style={styles.infoCol}>
                <Text numberOfLines={2} style={styles.productName}>
                  {item.name}
                </Text>
                <Text style={styles.wholesalePrice}>
                  Wholesale: ₹{item.wholesalePrice.toLocaleString("en-IN")}
                </Text>
                <Text style={styles.retailMrp}>
                  MRP: ₹{item.price.toLocaleString("en-IN")} • Stock: {item.stock}
                </Text>
              </View>
              <View style={styles.qtyBox}>
                <Pressable
                  onPress={() => adjustQty(item.id, -1)}
                  style={styles.qtyBtn}>
                  <Ionicons name="remove" size={16} color={AQUAPURE_COLORS.text} />
                </Pressable>
                <Text style={styles.qtyValue}>{qty}</Text>
                <Pressable
                  onPress={() => adjustQty(item.id, 1)}
                  style={styles.qtyBtn}>
                  <Ionicons name="add" size={16} color={AQUAPURE_COLORS.primaryDark} />
                </Pressable>
              </View>
            </View>
          );
        }}
      />

      {selectedEntries.length > 0 ? (
        <View
          style={[
            styles.footerBar,
            { paddingBottom: Math.max(insets.bottom, 10) + 4 },
          ]}>
          <View style={styles.paymentToggleRow}>
            <Pressable
              onPress={() => setSelectedPaymentMethod("cod")}
              style={[
                styles.paymentChip,
                selectedPaymentMethod === "cod" && styles.paymentChipActive,
              ]}>
              <Ionicons
                name={
                  selectedPaymentMethod === "cod"
                    ? "radio-button-on"
                    : "radio-button-off"
                }
                size={14}
                color={
                  selectedPaymentMethod === "cod"
                    ? AQUAPURE_COLORS.secondary
                    : AQUAPURE_COLORS.primaryDark
                }
              />
              <Text
                style={[
                  styles.paymentChipText,
                  selectedPaymentMethod === "cod" && styles.paymentChipTextActive,
                ]}>
                Cash on Delivery
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setSelectedPaymentMethod("razorpay_pending")}
              style={[
                styles.paymentChip,
                selectedPaymentMethod === "razorpay_pending" &&
                  styles.paymentChipActive,
              ]}>
              <Ionicons
                name={
                  selectedPaymentMethod === "razorpay_pending"
                    ? "radio-button-on"
                    : "radio-button-off"
                }
                size={14}
                color={
                  selectedPaymentMethod === "razorpay_pending"
                    ? AQUAPURE_COLORS.secondary
                    : AQUAPURE_COLORS.primaryDark
                }
              />
              <Text
                style={[
                  styles.paymentChipText,
                  selectedPaymentMethod === "razorpay_pending" &&
                    styles.paymentChipTextActive,
                ]}>
                Razorpay
              </Text>
            </Pressable>
          </View>

          <View style={styles.footerActionRow}>
            <View>
              <Text style={styles.footerMeta}>
                {selectedEntries.length} product(s) selected
              </Text>
              <Text style={styles.footerTotal}>
                ₹{bulkTotalAmount.toLocaleString("en-IN")}
              </Text>
            </View>
            <Pressable
              onPress={handleSubmitBulkOrder}
              disabled={isSubmitting}
              style={styles.submitBtn}>
              {isSubmitting ? (
                <ActivityIndicator size="small" color={AQUAPURE_COLORS.secondary} />
              ) : (
                <Text style={styles.submitBtnText}>
                  {selectedPaymentMethod === "razorpay_pending"
                    ? "Pay with Razorpay"
                    : "Submit Bulk Order"}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      ) : null}

      <RazorpayTestModal
        visible={Boolean(razorpaySession)}
        orderNumber={razorpaySession?.order.orderNumber ?? ""}
        amountInInr={razorpaySession?.order.totalAmount ?? 0}
        razorpayOrderId={razorpaySession?.razorpayOrderId ?? ""}
        customerName={user?.businessName ?? user?.fullName ?? "AquaPure Dealer"}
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
          setPopup({
            visible: true,
            title: "Payment Successful",
            message: `Payment ${razorpayPaymentId} verified for bulk order ${razorpaySession.order.orderNumber}.`,
            variant: "success",
            openBulkOrders: true,
          });
        }}
        onDismiss={() => {
          setRazorpaySession(null);
          router.push("/(dealer)/(tabs)/bulk-orders");
        }}
      />

      <StatusPopupModal
        visible={popup.visible}
        title={popup.title}
        message={popup.message}
        variant={popup.variant}
        confirmLabel={popup.openBulkOrders ? "View Bulk Orders" : "OK"}
        onConfirm={() => {
          const goBulk = popup.openBulkOrders;
          setPopup((prev) => ({ ...prev, visible: false }));
          if (goBulk) {
            router.push("/(dealer)/(tabs)/bulk-orders");
          }
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: AQUAPURE_COLORS.background },
  header: {
    paddingHorizontal: AQUAPURE_SPACING.lg,
    paddingTop: AQUAPURE_SPACING.md,
    paddingBottom: AQUAPURE_SPACING.sm,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    marginBottom: 8,
  },
  searchInput: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    borderRadius: AQUAPURE_RADIUS.md,
    paddingHorizontal: AQUAPURE_SPACING.md,
    paddingVertical: 10,
    fontSize: 14,
    color: AQUAPURE_COLORS.text,
  },
  listContent: { padding: AQUAPURE_SPACING.lg, paddingBottom: 140 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.md,
    padding: AQUAPURE_SPACING.sm,
    marginBottom: AQUAPURE_SPACING.sm,
    ...AQUAPURE_SHADOW,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: AQUAPURE_RADIUS.sm,
    marginRight: AQUAPURE_SPACING.sm,
  },
  infoCol: { flex: 1, minWidth: 0, marginRight: 6 },
  productName: { fontSize: 13, fontWeight: "700", color: AQUAPURE_COLORS.text },
  wholesalePrice: {
    marginTop: 3,
    fontSize: 13,
    fontWeight: "800",
    color: AQUAPURE_COLORS.primaryDark,
  },
  retailMrp: { marginTop: 2, fontSize: 11, color: AQUAPURE_COLORS.textMuted },
  qtyBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    borderRadius: AQUAPURE_RADIUS.sm,
  },
  qtyBtn: { paddingHorizontal: 8, paddingVertical: 6 },
  qtyValue: {
    minWidth: 22,
    textAlign: "center",
    fontSize: 13,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  footerBar: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderTopWidth: 1,
    borderTopColor: AQUAPURE_COLORS.border,
    paddingHorizontal: AQUAPURE_SPACING.lg,
    paddingTop: AQUAPURE_SPACING.sm,
  },
  paymentToggleRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: AQUAPURE_SPACING.sm,
  },
  paymentChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: AQUAPURE_RADIUS.full,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.primaryDark,
    backgroundColor: AQUAPURE_COLORS.primaryLight,
  },
  paymentChipActive: {
    backgroundColor: AQUAPURE_COLORS.primaryDark,
  },
  paymentChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: AQUAPURE_COLORS.primaryDark,
  },
  paymentChipTextActive: {
    color: AQUAPURE_COLORS.secondary,
  },
  footerActionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerMeta: { fontSize: 12, color: AQUAPURE_COLORS.textMuted },
  footerTotal: { fontSize: 18, fontWeight: "800", color: AQUAPURE_COLORS.primaryDark },
  submitBtn: {
    backgroundColor: AQUAPURE_COLORS.primaryDark,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: AQUAPURE_RADIUS.md,
    minWidth: 160,
    alignItems: "center",
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.secondary,
  },
});
