/**
 * Home Screen (Customer App)
 *
 * Displays the AquaPure header, search bar, promotional banners,
 * 7 product categories, service booking shortcut, featured products,
 * popular products, and recently added products.
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { ProductCard } from "@/components/aquapure/ProductCard";
import { SearchBar } from "@/components/aquapure/SearchBar";
import { SectionHeader } from "@/components/aquapure/SectionAndEmpty";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import { useServicesAndNotifications } from "@/context/ServiceContext";
import {
  PRODUCT_CATEGORIES,
  PROMOTIONAL_BANNERS,
  type Product,
  type ProductCategoryName,
} from "@/data/catalogData";

const USE_NATIVE_DRIVER = Platform.OS !== "web";

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isMobileScreen = Platform.OS !== "web" || width < 720;
  const isCompactMobile = isMobileScreen && width < 380;
  const mobilePad = width < 360 ? 12 : AQUAPURE_SPACING.lg;
  const bannerWidth = isMobileScreen
    ? Math.min(Math.max(width - mobilePad * 2 - 28, 236), 312)
    : 288;
  const categoryTileWidth = isMobileScreen
    ? Math.max(74, Math.min(92, Math.floor((width - mobilePad * 2 - 30) / 4)))
    : 84;
  const { user, isAuthenticated } = useAuth();
  const { addProductToCart } = useCart();
  const { productList, isLoadingProducts, refreshProducts } = useProducts();
  const { unreadCount } = useServicesAndNotifications();
  const [homeSearchText, setHomeSearchText] = useState("");

  const welcomeOpacity = useRef(new Animated.Value(0)).current;
  const welcomeTranslateY = useRef(new Animated.Value(14)).current;
  const welcomeScale = useRef(new Animated.Value(0.97)).current;

  const customerDisplayName = useMemo(() => {
    const rawName = (user?.fullName ?? "").trim();
    if (rawName && rawName !== "AquaPure Customer") {
      return rawName;
    }
    const emailPrefix = (user?.email ?? "").split("@")[0]?.trim();
    return emailPrefix || "Customer";
  }, [user?.fullName, user?.email]);

  const customerFirstName = customerDisplayName.split(/\s+/)[0] || customerDisplayName;
  const customerInitial = customerDisplayName.charAt(0).toUpperCase() || "A";

  useEffect(() => {
    welcomeOpacity.setValue(0);
    welcomeTranslateY.setValue(14);
    welcomeScale.setValue(0.97);
    Animated.parallel([
      Animated.timing(welcomeOpacity, {
        toValue: 1,
        duration: 460,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(welcomeTranslateY, {
        toValue: 0,
        duration: 460,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(welcomeScale, {
        toValue: 1,
        friction: 8,
        tension: 60,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [isAuthenticated, customerDisplayName, welcomeOpacity, welcomeTranslateY, welcomeScale]);

  // Group active products into Home showcase sections.
  const activeProducts = useMemo(
    () => productList.filter((product) => product.isActive),
    [productList]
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
        refreshControl={
          <RefreshControl
            refreshing={isLoadingProducts}
            onRefresh={refreshProducts}
            tintColor={AQUAPURE_COLORS.primary}
          />
        }
        contentContainerStyle={[
          styles.scrollContent,
          isMobileScreen && {
            paddingHorizontal: mobilePad,
            paddingBottom: AQUAPURE_SPACING.xxl + insets.bottom,
          },
        ]}>
        {/* Top Brand Header */}
        <View style={styles.headerRow}>
          <View style={styles.headerTextCol}>
            <Text style={styles.brandName}>AquaPure</Text>
            <Text numberOfLines={1} style={styles.brandSubtitle}>
              {isAuthenticated
                ? `Welcome, ${customerDisplayName}`
                : "Trusted Water Purifiers & Spares"}
            </Text>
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
              {unreadCount > 0 ? <View style={styles.unreadDot} /> : null}
            </Pressable>

            <Pressable
              onPress={() =>
                router.push(isAuthenticated ? "/(tabs)/profile" : "/(auth)/login")
              }
              style={[
                styles.signInPill,
                isAuthenticated && styles.signedInHeaderPill,
              ]}>
              <Ionicons
                name={isAuthenticated ? "person-circle" : "person-circle-outline"}
                size={18}
                color={
                  isAuthenticated
                    ? AQUAPURE_COLORS.secondary
                    : AQUAPURE_COLORS.primary
                }
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.signInPillText,
                  isAuthenticated && styles.signedInHeaderPillText,
                ]}>
                {isAuthenticated ? customerFirstName : "Sign In"}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Clean Animated Welcome Card */}
        <Animated.View
          style={[
            styles.welcomeCard,
            isCompactMobile && styles.welcomeCardCompact,
            {
              opacity: welcomeOpacity,
              transform: [{ translateY: welcomeTranslateY }, { scale: welcomeScale }],
            },
          ]}>
          <View
            style={[
              styles.welcomeAvatarCircle,
              isCompactMobile && styles.welcomeAvatarCompact,
            ]}>
            {isAuthenticated ? (
              <Text style={styles.welcomeAvatarText}>{customerInitial}</Text>
            ) : (
              <Ionicons name="water" size={20} color={AQUAPURE_COLORS.primary} />
            )}
          </View>
          <View style={styles.welcomeTextCol}>
            <Text numberOfLines={1} style={styles.welcomeTitle}>
              {isAuthenticated
                ? `Welcome, ${customerDisplayName}!`
                : "Welcome to AquaPure"}
            </Text>
            <Text numberOfLines={1} style={styles.welcomeSubtitle}>
              {isAuthenticated
                ? "Track orders & service updates"
                : "Sign in for orders & warranty"}
            </Text>
          </View>
          <Pressable
            onPress={() =>
              router.push(isAuthenticated ? "/(tabs)/orders" : "/(auth)/login")
            }
            style={styles.welcomeActionBtn}>
            <Text style={styles.welcomeActionText}>
              {isAuthenticated ? "Orders" : "Sign In"}
            </Text>
          </Pressable>
        </Animated.View>

        {/* Search Bar */}
        <View style={styles.searchSection}>
          <SearchBar
            value={homeSearchText}
            onChangeText={setHomeSearchText}
            onSubmitSearch={handleSearchSubmit}
          />
        </View>

        {/* Promotional Highlights */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.bannersList}>
          {PROMOTIONAL_BANNERS.map((banner) => (
            <Pressable
              key={banner.id}
              onPress={() => navigateToCategories(banner.targetCategory)}
              style={[styles.bannerCard, { width: bannerWidth }]}>
              <View style={styles.bannerAccentStrip} />
              <View style={styles.bannerBadge}>
                <Text style={styles.bannerBadgeText}>{banner.badgeText}</Text>
              </View>
              <Text numberOfLines={1} style={styles.bannerTitle}>
                {banner.title}
              </Text>
              <Text numberOfLines={1} style={styles.bannerSubtitle}>
                {banner.subtitle}
              </Text>
              <View style={styles.bannerCtaRow}>
                <Text style={styles.bannerCtaText}>Shop Now</Text>
                <Ionicons
                  name="arrow-forward"
                  size={14}
                  color={AQUAPURE_COLORS.primary}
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
                style={[styles.categoryTile, { width: categoryTileWidth }]}>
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
            <Text numberOfLines={1} style={styles.serviceTitle}>
              Book Purifier Service
            </Text>
            <Text numberOfLines={1} style={styles.serviceSubtitle}>
              Installation, filter change & repair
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
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalProductsRow}>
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
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalProductsRow}>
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
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalProductsRow}>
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
    gap: AQUAPURE_SPACING.sm,
    marginBottom: AQUAPURE_SPACING.md,
  },
  headerTextCol: {
    flex: 1,
    minWidth: 0,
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
    flexShrink: 0,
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
    maxWidth: 132,
    backgroundColor: AQUAPURE_COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: AQUAPURE_RADIUS.full,
  },
  signedInHeaderPill: {
    backgroundColor: AQUAPURE_COLORS.primary,
  },
  signInPillText: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.primary,
    flexShrink: 1,
  },
  signedInHeaderPillText: {
    color: AQUAPURE_COLORS.secondary,
    fontWeight: "700",
  },
  welcomeCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    padding: AQUAPURE_SPACING.md,
    marginBottom: AQUAPURE_SPACING.md,
    gap: AQUAPURE_SPACING.md,
    ...AQUAPURE_SHADOW,
  },
  welcomeCardCompact: {
    padding: AQUAPURE_SPACING.sm + 2,
    gap: AQUAPURE_SPACING.sm,
  },
  welcomeAvatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: AQUAPURE_COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  welcomeAvatarCompact: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  welcomeAvatarText: {
    fontSize: 17,
    fontWeight: "800",
    color: AQUAPURE_COLORS.primary,
  },
  welcomeTextCol: {
    flex: 1,
    minWidth: 0,
  },
  welcomeTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  welcomeSubtitle: {
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
    marginTop: 2,
  },
  welcomeActionBtn: {
    flexShrink: 0,
    backgroundColor: AQUAPURE_COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: AQUAPURE_RADIUS.full,
  },
  welcomeActionText: {
    fontSize: 12,
    fontWeight: "700",
    color: AQUAPURE_COLORS.secondary,
  },
  searchSection: {
    marginBottom: AQUAPURE_SPACING.lg,
  },
  bannersList: {
    paddingBottom: AQUAPURE_SPACING.sm,
    paddingRight: AQUAPURE_SPACING.xs,
    gap: AQUAPURE_SPACING.md,
  },
  bannerCard: {
    width: 288,
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    padding: AQUAPURE_SPACING.md + 2,
    overflow: "hidden",
    ...AQUAPURE_SHADOW,
  },
  bannerAccentStrip: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: AQUAPURE_COLORS.primary,
  },
  bannerBadge: {
    alignSelf: "flex-start",
    backgroundColor: AQUAPURE_COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: AQUAPURE_RADIUS.full,
    marginBottom: AQUAPURE_SPACING.sm,
  },
  bannerBadgeText: {
    color: AQUAPURE_COLORS.primaryDark,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  bannerTitle: {
    color: AQUAPURE_COLORS.text,
    fontSize: 16,
    fontWeight: "700",
  },
  bannerSubtitle: {
    color: AQUAPURE_COLORS.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  bannerCtaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: AQUAPURE_SPACING.md,
  },
  bannerCtaText: {
    color: AQUAPURE_COLORS.primary,
    fontSize: 13,
    fontWeight: "700",
  },
  sectionBlock: {
    marginTop: AQUAPURE_SPACING.xl,
  },
  horizontalProductsRow: {
    alignItems: "stretch",
    paddingBottom: 4,
  },
  categoriesScroll: {
    gap: AQUAPURE_SPACING.sm + 2,
    paddingRight: AQUAPURE_SPACING.xs,
  },
  categoryTile: {
    width: 84,
    minHeight: 100,
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.md,
    paddingVertical: AQUAPURE_SPACING.md,
    paddingHorizontal: AQUAPURE_SPACING.xs,
    alignItems: "center",
    justifyContent: "flex-start",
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
    lineHeight: 14,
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
    flexShrink: 0,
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
    minWidth: 0,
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
