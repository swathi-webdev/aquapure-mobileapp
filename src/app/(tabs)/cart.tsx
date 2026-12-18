/**
 * Shopping Cart Screen (Stage 1 Interactive UI)
 *
 * Allows customers to inspect cart items, increase/decrease quantities
 * with stock validation, remove items, and review subtotal calculations.
 * Full Firestore persistence and Checkout will be added in Stage 3.
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { ProductImage } from "@/components/aquapure/ProductImage";
import { EmptyState } from "@/components/aquapure/SectionAndEmpty";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useCart } from "@/context/CartContext";
import { calculateOrderDeliveryFee } from "@/context/OrdersContext";

export default function CartScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    cartItems,
    cartSubtotal,
    increaseCartItemQuantity,
    decreaseCartItemQuantity,
    removeProductFromCart,
    clearCart,
    validateCartStock,
  } = useCart();

  // Standard free delivery threshold for AquaPure customer orders.
  const deliveryFee = calculateOrderDeliveryFee(cartSubtotal);
  const cartTotalAmount = cartSubtotal + deliveryFee;

  function handleProceedToCheckout() {
    const stockCheck = validateCartStock();
    if (!stockCheck.isValid) {
      Alert.alert(
        "Stock Issue",
        stockCheck.message ?? "Please review your cart items."
      );
      return;
    }

    router.push("/checkout");
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.headerRow}>
        <Text style={styles.screenTitle}>Your Cart</Text>
        {cartItems.length > 0 ? (
          <Pressable onPress={clearCart}>
            <Text style={styles.clearText}>Clear All</Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={cartItems}
        keyExtractor={(item) => item.product.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.cartCard}>
            <ProductImage
              imageUrl={item.product.imageUrl}
              localImage={item.product.localImage}
              productName={item.product.name}
              category={item.product.category}
              style={styles.itemImage}
              iconSize={28}
              showCategoryBadge={false}
            />

            <View style={styles.itemDetails}>
              <Text numberOfLines={2} style={styles.itemTitle}>
                {item.product.name}
              </Text>
              <Text style={styles.itemPrice}>
                ₹{item.product.price.toLocaleString("en-IN")} each
              </Text>

              <View style={styles.controlsRow}>
                <View style={styles.quantityBox}>
                  <Pressable
                    onPress={() => decreaseCartItemQuantity(item.product.id)}
                    style={styles.qtyButton}>
                    <Ionicons name="remove" size={16} color={AQUAPURE_COLORS.text} />
                  </Pressable>
                  <Text style={styles.qtyValue}>{item.quantity}</Text>
                  <Pressable
                    onPress={() => increaseCartItemQuantity(item.product.id)}
                    style={styles.qtyButton}>
                    <Ionicons name="add" size={16} color={AQUAPURE_COLORS.text} />
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => removeProductFromCart(item.product.id)}
                  hitSlop={8}>
                  <Ionicons name="trash-outline" size={20} color={AQUAPURE_COLORS.danger} />
                </Pressable>
              </View>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            iconName="cart-outline"
            title="Your Cart is Empty"
            message="Explore AquaPure RO purifiers, water dispensers, membranes, and genuine filter cartridges."
            buttonLabel="Browse Products"
            onPressButton={() => router.push("/(tabs)/categories")}
          />
        }
      />

      {cartItems.length > 0 ? (
        <View
          style={[
            styles.summaryFooter,
            { paddingBottom: AQUAPURE_SPACING.md + insets.bottom },
          ]}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>
              ₹{cartSubtotal.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Delivery Fee</Text>
            <Text style={styles.summaryValue}>
              {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
            </Text>
          </View>
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>
              ₹{cartTotalAmount.toLocaleString("en-IN")}
            </Text>
          </View>

          <Text style={styles.paymentHintText}>
            Checkout supports Cash on Delivery & Razorpay
          </Text>

          <Pressable onPress={handleProceedToCheckout} style={styles.checkoutButton}>
            <Text style={styles.checkoutButtonText}>Proceed to Checkout</Text>
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: AQUAPURE_SPACING.lg,
    paddingVertical: AQUAPURE_SPACING.md,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  clearText: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.danger,
  },
  listContent: {
    paddingHorizontal: AQUAPURE_SPACING.lg,
    paddingBottom: AQUAPURE_SPACING.xxl,
  },
  cartCard: {
    flexDirection: "row",
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.md,
    marginBottom: AQUAPURE_SPACING.md,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    ...AQUAPURE_SHADOW,
  },
  itemImage: {
    width: 78,
    height: 84,
    marginRight: AQUAPURE_SPACING.md,
  },
  itemDetails: {
    flex: 1,
    minWidth: 0,
    justifyContent: "space-between",
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.primary,
    marginTop: 4,
  },
  controlsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginTop: AQUAPURE_SPACING.sm,
  },
  quantityBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AQUAPURE_COLORS.background,
    borderRadius: AQUAPURE_RADIUS.sm,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
  },
  qtyButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  qtyValue: {
    paddingHorizontal: 8,
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  summaryFooter: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderTopWidth: 1,
    borderTopColor: AQUAPURE_COLORS.border,
    padding: AQUAPURE_SPACING.lg,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 13,
    color: AQUAPURE_COLORS.textMuted,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.text,
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: AQUAPURE_COLORS.border,
    paddingTop: 8,
    marginTop: 4,
    marginBottom: AQUAPURE_SPACING.md,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  totalValue: {
    fontSize: 17,
    fontWeight: "800",
    color: AQUAPURE_COLORS.primary,
  },
  paymentHintText: {
    fontSize: 11,
    fontWeight: "600",
    color: AQUAPURE_COLORS.primaryDark,
    textAlign: "center",
    marginBottom: AQUAPURE_SPACING.sm,
  },
  checkoutButton: {
    backgroundColor: AQUAPURE_COLORS.primary,
    borderRadius: AQUAPURE_RADIUS.md,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  checkoutButtonText: {
    color: AQUAPURE_COLORS.secondary,
    fontSize: 15,
    fontWeight: "700",
  },
});
