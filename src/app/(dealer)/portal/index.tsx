/**
 * Dealer Home Dashboard (mobile-app)
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { ProductImage } from "@/components/aquapure/ProductImage";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useAuth } from "@/context/AuthContext";
import { useOrders } from "@/context/OrdersContext";
import { useProducts } from "@/context/ProductsContext";

export default function DealerDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { productList } = useProducts();
  const { bulkOrders } = useOrders();

  const businessDisplay = (
    user?.businessName ??
    user?.fullName ??
    "Partner"
  ).trim();
  const businessShort = businessDisplay.split(/\s+/)[0] || "Partner";
  const wholesaleHighlights = productList.slice(0, 6);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: AQUAPURE_SPACING.xxl + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextCol}>
            <Text style={styles.brandName}>AquaPure</Text>
            <Text numberOfLines={1} style={styles.brandSubtitle}>
              Wholesale Supply & Bulk Orders
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => router.push("/notifications")}
              style={styles.notifButton}>
              <Ionicons
                name="notifications-outline"
                size={21}
                color={AQUAPURE_COLORS.primary}
              />
            </Pressable>
            <Pressable
              onPress={() => router.push("/(dealer)/portal/business")}
              style={styles.partnerPill}>
              <Ionicons
                name="briefcase"
                size={15}
                color={AQUAPURE_COLORS.secondary}
              />
              <Text numberOfLines={1} style={styles.partnerPillText}>
                {businessShort}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{productList.length}</Text>
            <Text style={styles.statLabel}>Wholesale Products</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>25-40%</Text>
            <Text style={styles.statLabel}>Dealer Margin</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{bulkOrders.length}</Text>
            <Text style={styles.statLabel}>Bulk Orders</Text>
          </View>
        </View>

        <Pressable
          onPress={() => router.push("/(dealer)/portal/wholesale")}
          style={styles.offersBanner}>
          <View style={styles.offerIconBox}>
            <Ionicons name="pricetag" size={22} color={AQUAPURE_COLORS.secondary} />
          </View>
          <View style={styles.offerTextCol}>
            <Text style={styles.offerTitle}>Dealer Bulk Slab Catalog</Text>
            <Text style={styles.offerSubtitle}>
              Order wholesale RO units & filter cartons at partner slab rates
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={AQUAPURE_COLORS.primaryDark}
          />
        </Pressable>

        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Wholesale Price Highlights</Text>
          <Pressable onPress={() => router.push("/(dealer)/portal/wholesale")}>
            <Text style={styles.seeAllText}>Order Bulk</Text>
          </Pressable>
        </View>

        {wholesaleHighlights.map((product) => (
          <Pressable
            key={product.id}
            onPress={() => router.push("/(dealer)/portal/wholesale")}
            style={styles.wholesaleRowCard}>
            <ProductImage
              imageUrl={product.imageUrl}
              localImage={product.localImage}
              productName={product.name}
              category={product.category}
              style={styles.thumb}
              iconSize={24}
              showCategoryBadge={false}
            />
            <View style={styles.rowTextCol}>
              <Text numberOfLines={1} style={styles.productTitle}>
                {product.name}
              </Text>
              <Text style={styles.mrpText}>
                Retail MRP: ₹{product.price.toLocaleString("en-IN")}
              </Text>
              <Text style={styles.wholesalePriceText}>
                Wholesale: ₹{product.wholesalePrice.toLocaleString("en-IN")}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={AQUAPURE_COLORS.textLight}
            />
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: AQUAPURE_COLORS.background },
  scrollContent: { padding: AQUAPURE_SPACING.lg },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: AQUAPURE_SPACING.sm,
    marginBottom: AQUAPURE_SPACING.md,
  },
  headerTextCol: { flex: 1, minWidth: 0 },
  brandName: {
    fontSize: 24,
    fontWeight: "800",
    color: AQUAPURE_COLORS.primaryDark,
  },
  brandSubtitle: {
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: AQUAPURE_SPACING.sm,
    flexShrink: 0,
  },
  notifButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  partnerPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    maxWidth: 124,
    backgroundColor: AQUAPURE_COLORS.primaryDark,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: AQUAPURE_RADIUS.full,
  },
  partnerPillText: {
    fontSize: 13,
    fontWeight: "700",
    color: AQUAPURE_COLORS.secondary,
    flexShrink: 1,
  },
  verifiedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },
  verifiedText: {
    fontSize: 12,
    fontWeight: "600",
    color: AQUAPURE_COLORS.successBackground,
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: AQUAPURE_SPACING.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.md,
    padding: AQUAPURE_SPACING.md,
    alignItems: "center",
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
  },
  statValue: {
    fontSize: 17,
    fontWeight: "800",
    color: AQUAPURE_COLORS.primaryDark,
  },
  statLabel: {
    marginTop: 2,
    fontSize: 11,
    color: AQUAPURE_COLORS.textMuted,
  },
  offersBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AQUAPURE_COLORS.primaryLight,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.md,
    marginBottom: AQUAPURE_SPACING.lg,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
  },
  offerIconBox: {
    width: 44,
    height: 44,
    borderRadius: AQUAPURE_RADIUS.md,
    backgroundColor: AQUAPURE_COLORS.primaryDark,
    alignItems: "center",
    justifyContent: "center",
    marginRight: AQUAPURE_SPACING.md,
  },
  offerTextCol: { flex: 1 },
  offerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.primaryDark,
  },
  offerSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: AQUAPURE_SPACING.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: "700",
    color: AQUAPURE_COLORS.primary,
  },
  wholesaleRowCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.md,
    padding: AQUAPURE_SPACING.sm,
    marginBottom: AQUAPURE_SPACING.sm,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: AQUAPURE_RADIUS.sm,
    marginRight: AQUAPURE_SPACING.md,
  },
  rowTextCol: { flex: 1, minWidth: 0 },
  productTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  mrpText: {
    marginTop: 2,
    fontSize: 11,
    color: AQUAPURE_COLORS.textLight,
    textDecorationLine: "line-through",
  },
  wholesalePriceText: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: "800",
    color: AQUAPURE_COLORS.primaryDark,
  },
});
