/**
 * Categories & Full Product Catalog Screen
 *
 * Displays all 54 AquaPure products with live search, category filtering
 * across the 7 required categories, and price sorting (Featured, Low-to-High, High-to-Low).
 */

import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import {
  CategoryChips,
  type CategoryFilterValue,
} from "@/components/aquapure/CategoryChips";
import { ProductCard } from "@/components/aquapure/ProductCard";
import { SearchBar } from "@/components/aquapure/SearchBar";
import { EmptyState } from "@/components/aquapure/SectionAndEmpty";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useCart } from "@/context/CartContext";
import { useProducts } from "@/context/ProductsContext";
import type { Product } from "@/data/catalogData";

type PriceSortOption = "default" | "price_asc" | "price_desc";

export default function CategoriesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isMobileScreen = Platform.OS !== "web" || width < 720;
  const mobilePad = width < 360 ? 12 : AQUAPURE_SPACING.lg;
  const routeParams = useLocalSearchParams<{ category?: string; search?: string }>();
  const { addProductToCart } = useCart();
  const { productList } = useProducts();

  const [selectedCategory, setSelectedCategory] = useState<CategoryFilterValue>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [priceSortOption, setPriceSortOption] = useState<PriceSortOption>("default");

  // Prefer incoming route params from Home banners/search until the user changes filters here.
  const activeCategory: CategoryFilterValue = routeParams.category
    ? (routeParams.category as CategoryFilterValue)
    : selectedCategory;
  const activeSearchQuery =
    typeof routeParams.search === "string" ? routeParams.search : searchQuery;

  function handleSelectCategory(category: CategoryFilterValue) {
    if (routeParams.category) {
      router.setParams({ category: undefined });
    }
    setSelectedCategory(category);
  }

  function handleChangeSearchText(text: string) {
    if (typeof routeParams.search === "string") {
      router.setParams({ search: undefined });
    }
    setSearchQuery(text);
  }

  // Filter active products by category and search keyword, then apply price sorting.
  const filteredProducts = useMemo(() => {
    const normalizedQuery = activeSearchQuery.trim().toLowerCase();

    const matchingProducts = productList.filter((product) => {
      if (!product.isActive) return false;

      const matchesCategory =
        activeCategory === "All" || product.category === activeCategory;

      const matchesSearch =
        normalizedQuery.length === 0 ||
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.category.toLowerCase().includes(normalizedQuery) ||
        product.description.toLowerCase().includes(normalizedQuery);

      return matchesCategory && matchesSearch;
    });

    if (priceSortOption === "price_asc") {
      return [...matchingProducts].sort((first, second) => first.price - second.price);
    }

    if (priceSortOption === "price_desc") {
      return [...matchingProducts].sort((first, second) => second.price - first.price);
    }

    return matchingProducts;
  }, [activeCategory, activeSearchQuery, priceSortOption, productList]);

  function openProductDetails(product: Product) {
    router.push({
      pathname: "/product/[id]",
      params: { id: product.id },
    });
  }

  function handleAddToCart(product: Product) {
    const added = addProductToCart(product, 1);
    if (added) {
      Alert.alert("Added to Cart", `${product.name} added to your shopping cart.`);
    }
  }

  function resetAllFilters() {
    router.setParams({ category: undefined, search: undefined });
    setSelectedCategory("All");
    setSearchQuery("");
    setPriceSortOption("default");
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View
        style={[
          styles.topControls,
          isMobileScreen && { paddingHorizontal: mobilePad },
        ]}>
        <Text style={styles.screenTitle}>AquaPure Catalog</Text>

        <SearchBar
          value={activeSearchQuery}
          onChangeText={handleChangeSearchText}
          placeholder="Search purifiers, membranes, spares..."
        />

        <View style={styles.chipsWrap}>
          <CategoryChips
            selectedCategory={activeCategory}
            onSelectCategory={handleSelectCategory}
          />
        </View>

        {/* Price Sort Controls & Result Count */}
        <View style={styles.sortRow}>
          <Text style={styles.countText}>
            {filteredProducts.length} product{filteredProducts.length === 1 ? "" : "s"}
          </Text>

          <View style={styles.sortPills}>
            <Pressable
              onPress={() => setPriceSortOption("default")}
              style={[
                styles.sortPill,
                priceSortOption === "default" && styles.sortPillSelected,
              ]}>
              <Text
                style={[
                  styles.sortPillText,
                  priceSortOption === "default" && styles.sortPillTextSelected,
                ]}>
                Default
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setPriceSortOption("price_asc")}
              style={[
                styles.sortPill,
                priceSortOption === "price_asc" && styles.sortPillSelected,
              ]}>
              <Text
                style={[
                  styles.sortPillText,
                  priceSortOption === "price_asc" && styles.sortPillTextSelected,
                ]}>
                Price ↑
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setPriceSortOption("price_desc")}
              style={[
                styles.sortPill,
                priceSortOption === "price_desc" && styles.sortPillSelected,
              ]}>
              <Text
                style={[
                  styles.sortPillText,
                  priceSortOption === "price_desc" && styles.sortPillTextSelected,
                ]}>
                Price ↓
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          isMobileScreen && {
            paddingHorizontal: mobilePad,
            paddingBottom: AQUAPURE_SPACING.xxl + insets.bottom,
          },
        ]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            variant="list"
            onPressProduct={openProductDetails}
            onAddToCart={handleAddToCart}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            iconName="search-outline"
            title="No Matching Products"
            message="Try adjusting your category filter or search keywords to browse our full water purifier range."
            buttonLabel="Reset Filters"
            onPressButton={resetAllFilters}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
  },
  topControls: {
    paddingHorizontal: AQUAPURE_SPACING.lg,
    paddingTop: AQUAPURE_SPACING.md,
    paddingBottom: AQUAPURE_SPACING.sm,
    backgroundColor: AQUAPURE_COLORS.background,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    marginBottom: AQUAPURE_SPACING.md,
  },
  chipsWrap: {
    marginTop: AQUAPURE_SPACING.sm,
  },
  sortRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: AQUAPURE_SPACING.sm,
    marginTop: AQUAPURE_SPACING.sm,
  },
  countText: {
    fontSize: 12,
    fontWeight: "600",
    color: AQUAPURE_COLORS.textMuted,
  },
  sortPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  sortPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: AQUAPURE_RADIUS.full,
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
  },
  sortPillSelected: {
    backgroundColor: AQUAPURE_COLORS.primaryLight,
    borderColor: AQUAPURE_COLORS.primary,
  },
  sortPillText: {
    fontSize: 11,
    fontWeight: "600",
    color: AQUAPURE_COLORS.textMuted,
  },
  sortPillTextSelected: {
    color: AQUAPURE_COLORS.primary,
  },
  listContent: {
    paddingHorizontal: AQUAPURE_SPACING.lg,
    paddingBottom: AQUAPURE_SPACING.xxl,
  },
});
