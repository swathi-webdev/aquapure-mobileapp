/**
 * Home Screen (Customer App)
 *
 * Displays the AquaPure header, search bar, promotional banners,
 * 7 product categories, service booking shortcut, featured products,
 * popular products, and recently added products.
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ProductCard } from "@/components/aquapure/ProductCard";
import { SearchBar } from "@/components/aquapure/SearchBar";
import { SectionHeader } from "@/components/aquapure/SectionAndEmpty";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useCart } from "@/context/CartContext";
import {
  CATALOG_PRODUCTS,
  PRODUCT_CATEGORIES,
  PROMOTIONAL_BANNERS,
  type Product,
  type ProductCategoryName,
} from "@/data/catalogData";

export default function HomeScreen() {
  const router = useRouter();
  const { addProductToCart } = useCart();
  const [homeSearchText, setHomeSearchText] = useState("");

  // Group active products into Home showcase sections.
  const activeProducts = useMemo(
    () => CATALOG_PRODUCTS.filter((product) => product.isActive),
    []
  );

  const featuredProducts = useMemo(
    () => activeProducts.filter((product) => product.isFeatured).slice(0, 8),
    [activeProducts]
  );

  const popularProducts = useMemo(
    () => activeProducts.filter((product) => product.isPopular).slice(0, 8),
    [activeProducts]
  );

  const recentlyAddedProducts = useMemo(
    () => activeProducts.filter((product) => product.isRecentlyAdded).slice(0, 8),
    [activeProducts]
  );

  function openProductDetails(product: Product) {
    router.push({
      pathname: "/product/[id]",
      params: { id: product.id },
    });
  }

  function handleQuickAddToCart(product: Product) {
    const added = addProductToCart(product, 1);
    if (added) {
      Alert.alert("Added to Cart", `${product.name} has been added to your cart.`);
    }
  }

  function navigateToCategories(category?: ProductCategoryName, search?: string) {
    router.push({
      pathname: "/(tabs)/categories",
      params: {
        ...(category ? { category } : {}),
        ...(search ? { search } : {}),
      },
    });
  }

  function handleSearchSubmit() {
    navigateToCategories(undefined, homeSearchText.trim());
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Top Brand Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brandName}>AquaPure</Text>
            <Text style={styles.brandSubtitle}>Trusted Water Purifiers & Spares</Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => router.push("/notifications")}
              style={styles.iconCircleButton}>
              <Ionicons
                name="notifications-outline"
                size={22}
                color={AQUAPURE_COLORS.primary}
              />
              <View style={styles.unreadDot} />
            </Pressable>

            <Pressable
              onPress={() => router.push("/(auth)/login")}
              style={styles.signInPill}>
              <Ionicons
                name="person-circle-outline"
                size={18}
                color={AQUAPURE_COLORS.primary}
              />
              <Text style={styles.signInPillText}>Sign In</Text>
            </Pressable>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchSection}>
          <SearchBar
            value={homeSearchText}
            onChangeText={setHomeSearchText}
            onSubmitSearch={handleSearchSubmit}
          />
        </View>

        {/* Promotional Banners */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.bannersList}>
          {PROMOTIONAL_BANNERS.map((banner) => (
            <Pressable
              key={banner.id}
              onPress={() => navigateToCategories(banner.targetCategory)}
              style={[styles.bannerCard, { backgroundColor: banner.backgroundColor }]}>
              <View style={styles.bannerBadge}>
                <Text style={styles.bannerBadgeText}>{banner.badgeText}</Text>
              </View>
              <Text style={styles.bannerTitle}>{banner.title}</Text>
              <Text style={styles.bannerSubtitle}>{banner.subtitle}</Text>
              <View style={styles.bannerCtaRow}>
                <Text style={styles.bannerCtaText}>Explore Collection</Text>
                <Ionicons
                  name="arrow-forward"
                  size={15}
                  color={AQUAPURE_COLORS.secondary}
                />
              </View>
            </Pressable>
          ))}
        </ScrollView>

        {/* 7 Product Categories */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Shop by Category"
            actionLabel="View All"
            onPressAction={() => navigateToCategories()}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesScroll}>
            {PRODUCT_CATEGORIES.map((category) => (
              <Pressable
                key={category.id}
                onPress={() => navigateToCategories(category.name)}
                style={styles.categoryTile}>
                <View
                  style={[
                    styles.categoryIconCircle,
                    { backgroundColor: `${category.tintColor}18` },
                  ]}>
                  <Ionicons
                    name={category.iconName as keyof typeof Ionicons.glyphMap}
                    size={24}
                    color={category.tintColor}
                  />
                </View>
                <Text numberOfLines={2} style={styles.categoryTileLabel}>
                  {category.shortLabel}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Service Booking Shortcut */}
        <Pressable
          onPress={() => router.push("/service-booking")}
          style={styles.serviceShortcutCard}>
          <View style={styles.serviceIconBox}>
            <Ionicons name="build-outline" size={26} color={AQUAPURE_COLORS.secondary} />
          </View>
          <View style={styles.serviceTextCol}>
            <Text style={styles.serviceTitle}>Need Installation or Filter Service?</Text>
            <Text style={styles.serviceSubtitle}>
              Book installation, general servicing, filter change or repair in minutes.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={AQUAPURE_COLORS.primary} />
        </Pressable>

        {/* Featured Products */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Featured Products"
            actionLabel="See All"
            onPressAction={() => navigateToCategories()}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                variant="horizontal"
                onPressProduct={openProductDetails}
                onAddToCart={handleQuickAddToCart}
              />
            ))}
          </ScrollView>
        </View>

        {/* Popular Products */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Popular Products"
            actionLabel="See All"
            onPressAction={() => navigateToCategories()}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {popularProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                variant="horizontal"
                onPressProduct={openProductDetails}
                onAddToCart={handleQuickAddToCart}
              />
            ))}
          </ScrollView>
        </View>

        {/* Recently Added Products */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title="Recently Added"
            actionLabel="See All"
            onPressAction={() => navigateToCategories()}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {recentlyAddedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                variant="horizontal"
                onPressProduct={openProductDetails}
                onAddToCart={handleQuickAddToCart}
              />
            ))}
          </ScrollView>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
  },
  scrollContent: {
    padding: AQUAPURE_SPACING.lg,
    paddingBottom: AQUAPURE_SPACING.xxl,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: AQUAPURE_SPACING.md,
  },
  brandName: {
    fontSize: 24,
    fontWeight: "800",
    color: AQUAPURE_COLORS.primary,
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
  },
  iconCircleButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadDot: {
    position: "absolute",
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AQUAPURE_COLORS.danger,
  },
  signInPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: AQUAPURE_COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: AQUAPURE_RADIUS.full,
  },
  signInPillText: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.primary,
  },
  searchSection: {
    marginBottom: AQUAPURE_SPACING.lg,
  },
  bannersList: {
    paddingBottom: AQUAPURE_SPACING.sm,
    gap: AQUAPURE_SPACING.md,
  },
  bannerCard: {
    width: 288,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.lg,
    marginRight: AQUAPURE_SPACING.md,
  },
  bannerBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: AQUAPURE_RADIUS.full,
    marginBottom: AQUAPURE_SPACING.sm,
  },
  bannerBadgeText: {
    color: AQUAPURE_COLORS.secondary,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  bannerTitle: {
    color: AQUAPURE_COLORS.secondary,
    fontSize: 18,
    fontWeight: "700",
  },
  bannerSubtitle: {
    color: AQUAPURE_COLORS.primaryLight,
    fontSize: 12,
    marginTop: 6,
    lineHeight: 17,
  },
  bannerCtaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: AQUAPURE_SPACING.md,
  },
  bannerCtaText: {
    color: AQUAPURE_COLORS.secondary,
    fontSize: 13,
    fontWeight: "600",
  },
  sectionBlock: {
    marginTop: AQUAPURE_SPACING.xl,
  },
  categoriesScroll: {
    gap: AQUAPURE_SPACING.md,
  },
  categoryTile: {
    width: 84,
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.md,
    paddingVertical: AQUAPURE_SPACING.md,
    paddingHorizontal: AQUAPURE_SPACING.xs,
    alignItems: "center",
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
  },
  categoryIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  categoryTileLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: AQUAPURE_COLORS.text,
    textAlign: "center",
  },
  serviceShortcutCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.md,
    marginTop: AQUAPURE_SPACING.xl,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.primaryLight,
    ...AQUAPURE_SHADOW,
  },
  serviceIconBox: {
    width: 48,
    height: 48,
    borderRadius: AQUAPURE_RADIUS.md,
    backgroundColor: AQUAPURE_COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
    marginRight: AQUAPURE_SPACING.md,
  },
  serviceTextCol: {
    flex: 1,
  },
  serviceTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  serviceSubtitle: {
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
    marginTop: 2,
    lineHeight: 16,
  },
});
