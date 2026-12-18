/**
 * Product Image Component
 *
 * Renders the product image URL (from Cloudinary in Stage 7) with a loading indicator.
 * When no image URL is set yet or loading fails, displays a clean category-matched
 * AquaPure product visual instead of unrelated placeholder photos.
 */

import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View, type ViewStyle } from "react-native";

import { AQUAPURE_COLORS, AQUAPURE_RADIUS } from "@/constants/aquapureTheme";
import { PRODUCT_CATEGORIES, type ProductCategoryName } from "@/data/catalogData";

interface ProductImageProps {
  imageUrl?: string;
  category: ProductCategoryName;
  style?: ViewStyle;
  iconSize?: number;
  showCategoryBadge?: boolean;
}

export function ProductImage({
  imageUrl,
  category,
  style,
  iconSize = 38,
  showCategoryBadge = true,
}: ProductImageProps) {
  const [isImageLoading, setIsImageLoading] = useState(Boolean(imageUrl));
  const [hasImageError, setHasImageError] = useState(false);

  // Match the fallback icon and tint color to the product's category.
  const categoryInfo = PRODUCT_CATEGORIES.find((item) => item.name === category);
  const iconName = (categoryInfo?.iconName ?? "water-outline") as keyof typeof Ionicons.glyphMap;
  const tintColor = categoryInfo?.tintColor ?? AQUAPURE_COLORS.primary;

  const shouldShowFallback = !imageUrl || hasImageError;

  return (
    <View style={[styles.container, style]}>
      {shouldShowFallback ? (
        <View style={[styles.fallbackBox, { backgroundColor: `${tintColor}12` }]}>
          <View style={[styles.iconWrapper, { backgroundColor: `${tintColor}20` }]}>
            <Ionicons name={iconName} size={iconSize} color={tintColor} />
          </View>
          {showCategoryBadge ? (
            <Text numberOfLines={1} style={[styles.fallbackLabel, { color: tintColor }]}>
              {categoryInfo?.shortLabel ?? category}
            </Text>
          ) : null}
        </View>
      ) : (
        <>
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            resizeMode="cover"
            onLoadEnd={() => setIsImageLoading(false)}
            onError={() => {
              setIsImageLoading(false);
              setHasImageError(true);
            }}
          />
          {isImageLoading ? (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="small" color={AQUAPURE_COLORS.primary} />
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    borderRadius: AQUAPURE_RADIUS.md,
    backgroundColor: AQUAPURE_COLORS.primaryLight,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: AQUAPURE_COLORS.background,
  },
  fallbackBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
  },
  iconWrapper: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  fallbackLabel: {
    marginTop: 8,
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
});
