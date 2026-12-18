/**
 * Product Details Screen
 *
 * Displays full details for a selected water purifier or spare part,
 * including stock availability, warranty, specifications, quantity selector,
 * Add to Cart, and Buy Now actions.
 */

import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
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
import { useProducts } from "@/context/ProductsContext";

export default function ProductDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { addProductToCart } = useCart();
  const { productList } = useProducts();

  const [selectedQuantity, setSelectedQuantity] = useState(1);

  const product = productList.find((item) => item.id === id);

  if (!product) {
    return (
      <View style={styles.notFoundContainer}>
        <EmptyState
          iconName="alert-circle-outline"
          title="Product Not Found"
          message="This product could not be located in the AquaPure catalog."
          buttonLabel="Back to Catalog"
          onPressButton={() => router.replace("/(tabs)/categories")}
        />
      </View>
    );
  }

  const isAvailable = product.isActive && product.stock > 0;

  function decreaseQuantity() {
    setSelectedQuantity((prev) => (prev > 1 ? prev - 1 : 1));
  }

  function increaseQuantity() {
    if (!product) return;
    if (selectedQuantity >= product.stock) {
      Alert.alert("Stock Limit", `Only ${product.stock} unit(s) available.`);
      return;
    }
    setSelectedQuantity((prev) => prev + 1);
  }

  function handleAddToCart() {
    if (!product) return;
    const added = addProductToCart(product, selectedQuantity);
    if (added) {
      Alert.alert(
        "Added to Cart",
        `${selectedQuantity} x ${product.name} added to your cart.`
      );
    }
  }

  function handleBuyNow() {
    if (!product) return;
    const added = addProductToCart(product, selectedQuantity);
    if (added) {
      router.push("/(tabs)/cart");
    }
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <ProductImage
          imageUrl={product.imageUrl}
          localImage={product.localImage}
          productName={product.name}
          category={product.category}
          style={styles.heroImage}
          iconSize={64}
        />

        <View style={styles.detailsCard}>
          <View style={styles.badgeRow}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{product.category}</Text>
            </View>

            <View
              style={[
                styles.stockBadge,
                {
                  backgroundColor: isAvailable
                    ? AQUAPURE_COLORS.successBackground
                    : AQUAPURE_COLORS.dangerBackground,
                },
              ]}>
              <Text
                style={[
                  styles.stockText,
                  { color: isAvailable ? AQUAPURE_COLORS.success : AQUAPURE_COLORS.danger },
                ]}>
                {isAvailable ? `In Stock (${product.stock})` : "Out of Stock"}
              </Text>
            </View>
          </View>

          <Text style={styles.productName}>{product.name}</Text>
          <Text style={styles.priceText}>
            ₹{product.price.toLocaleString("en-IN")}
          </Text>

          <View style={styles.warrantyRow}>
            <Ionicons
              name="shield-checkmark-outline"
              size={16}
              color={AQUAPURE_COLORS.primary}
            />
            <Text style={styles.warrantyText}>{product.warranty}</Text>
          </View>

          <Text style={styles.sectionHeading}>Description</Text>
          <Text style={styles.descriptionText}>{product.description}</Text>

          <Text style={styles.sectionHeading}>Key Specifications</Text>
          {product.specifications.map((specLine) => (
            <View key={specLine} style={styles.specRow}>
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={AQUAPURE_COLORS.accent}
              />
              <Text style={styles.specText}>{specLine}</Text>
            </View>
          ))}

          {/* Quantity Selector */}
          <View style={styles.quantityRow}>
            <Text style={styles.quantityLabel}>Quantity</Text>
            <View style={styles.quantityBox}>
              <Pressable onPress={decreaseQuantity} style={styles.qtyBtn}>
                <Ionicons name="remove" size={18} color={AQUAPURE_COLORS.text} />
              </Pressable>
              <Text style={styles.qtyValue}>{selectedQuantity}</Text>
              <Pressable onPress={increaseQuantity} style={styles.qtyBtn}>
                <Ionicons name="add" size={18} color={AQUAPURE_COLORS.text} />
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <SafeAreaView
        edges={["bottom"]}
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, AQUAPURE_SPACING.md) },
        ]}>
        <Pressable
          disabled={!isAvailable}
          onPress={handleAddToCart}
          style={[styles.outlineBtn, !isAvailable && styles.disabledOutline]}>
          <Text numberOfLines={1} style={styles.outlineBtnText}>Add to Cart</Text>
        </Pressable>

        <Pressable
          disabled={!isAvailable}
          onPress={handleBuyNow}
          style={[styles.primaryBtn, !isAvailable && styles.disabledPrimary]}>
          <Text numberOfLines={1} style={styles.primaryBtnText}>Buy Now</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
  },
  notFoundContainer: {
    flex: 1,
    justifyContent: "center",
    padding: AQUAPURE_SPACING.xl,
  },
  scrollContent: {
    padding: AQUAPURE_SPACING.lg,
    paddingBottom: 100,
  },
  heroImage: {
    width: "100%",
    height: 220,
    marginBottom: AQUAPURE_SPACING.lg,
  },
  detailsCard: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.lg,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    ...AQUAPURE_SHADOW,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginBottom: AQUAPURE_SPACING.sm,
  },
  categoryBadge: {
    flexShrink: 1,
    backgroundColor: AQUAPURE_COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: AQUAPURE_RADIUS.full,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: AQUAPURE_COLORS.primary,
  },
  stockBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: AQUAPURE_RADIUS.full,
  },
  stockText: {
    fontSize: 11,
    fontWeight: "700",
  },
  productName: {
    fontSize: 20,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    lineHeight: 26,
  },
  priceText: {
    fontSize: 22,
    fontWeight: "800",
    color: AQUAPURE_COLORS.primary,
    marginTop: 6,
  },
  warrantyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: AQUAPURE_SPACING.sm,
    paddingBottom: AQUAPURE_SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: AQUAPURE_COLORS.border,
  },
  warrantyText: {
    fontSize: 12,
    fontWeight: "600",
    color: AQUAPURE_COLORS.textMuted,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    marginTop: AQUAPURE_SPACING.lg,
    marginBottom: 6,
  },
  descriptionText: {
    fontSize: 13,
    color: AQUAPURE_COLORS.textMuted,
    lineHeight: 20,
  },
  specRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  specText: {
    fontSize: 13,
    color: AQUAPURE_COLORS.text,
    flex: 1,
  },
  quantityRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: AQUAPURE_SPACING.xl,
    paddingTop: AQUAPURE_SPACING.md,
    borderTopWidth: 1,
    borderTopColor: AQUAPURE_COLORS.border,
  },
  quantityLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  quantityBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AQUAPURE_COLORS.background,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    borderRadius: AQUAPURE_RADIUS.md,
  },
  qtyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  qtyValue: {
    paddingHorizontal: 10,
    fontSize: 15,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: AQUAPURE_SPACING.md,
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderTopWidth: 1,
    borderTopColor: AQUAPURE_COLORS.border,
    padding: AQUAPURE_SPACING.lg,
  },
  outlineBtn: {
    flex: 1,
    minWidth: 0,
    height: 48,
    borderRadius: AQUAPURE_RADIUS.md,
    borderWidth: 1.5,
    borderColor: AQUAPURE_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  outlineBtnText: {
    color: AQUAPURE_COLORS.primary,
    fontSize: 15,
    fontWeight: "700",
  },
  primaryBtn: {
    flex: 1,
    minWidth: 0,
    height: 48,
    borderRadius: AQUAPURE_RADIUS.md,
    backgroundColor: AQUAPURE_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  primaryBtnText: {
    color: AQUAPURE_COLORS.secondary,
    fontSize: 15,
    fontWeight: "700",
  },
  disabledOutline: {
    borderColor: AQUAPURE_COLORS.textLight,
  },
  disabledPrimary: {
    backgroundColor: AQUAPURE_COLORS.textLight,
  },
});
