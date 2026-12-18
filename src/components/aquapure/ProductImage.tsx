/**
 * Product Image Component (mobile-app)
 *
 * Displays remote HTTPS/Cloudinary product photos with ActivityIndicator loading,
 * falling back cleanly to bundled studio product photography when a product
 * omits an imageUrl or fails to load, and Ionicons only if local assets fail.
 */

import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  type ImageSourcePropType,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";

import { AQUAPURE_COLORS, AQUAPURE_RADIUS } from "@/constants/aquapureTheme";
import { resolveProductImage } from "@/constants/productImages";
import { PRODUCT_CATEGORIES, type ProductCategoryName } from "@/data/catalogData";
import { sanitizeProductImageUrl } from "@/utils/productImageUrl";

interface ProductImageProps {
  imageUrl?: string;
  localImage?: ImageSourcePropType;
  productName?: string;
  category: ProductCategoryName;
  style?: ViewStyle;
  iconSize?: number;
  showCategoryBadge?: boolean;
}

export function ProductImage({
  imageUrl,
  localImage,
  productName = "",
  category,
  style,
  iconSize = 38,
  showCategoryBadge = true,
}: ProductImageProps) {
  const normalizedImageUrl = sanitizeProductImageUrl(imageUrl);
  const [isRemoteLoading, setIsRemoteLoading] = useState(false);
  const [failedRemoteUrl, setFailedRemoteUrl] = useState<string | null>(null);
  const [isFallbackLoading, setIsFallbackLoading] = useState(false);
  const [failedFallbackKey, setFailedFallbackKey] = useState<string | null>(null);

  const fallbackKey = `${category}::${productName}`;

  useEffect(() => {
    setIsRemoteLoading(false);
    setIsFallbackLoading(false);
    setFailedRemoteUrl(null);
    setFailedFallbackKey(null);
  }, [normalizedImageUrl, fallbackKey]);

  // Safety guard: never leave the spinner overlay stuck if a cached image skips onLoadEnd.
  useEffect(() => {
    if (!isRemoteLoading) return;
    const timer = setTimeout(() => setIsRemoteLoading(false), 3000);
    return () => clearTimeout(timer);
  }, [isRemoteLoading]);

  const hasValidRemoteUrl = normalizedImageUrl.length > 0;
  const hasRemoteFailed = Boolean(
    normalizedImageUrl && failedRemoteUrl === normalizedImageUrl
  );
  const shouldRenderRemoteImage = hasValidRemoteUrl && !hasRemoteFailed;
  const hasFallbackFailed = failedFallbackKey === fallbackKey;

  const fallbackImageSource = localImage ?? resolveProductImage(productName, category);

  const categoryInfo = PRODUCT_CATEGORIES.find((item) => item.name === category);
  const fallbackIconName = (categoryInfo?.iconName ??
    "water-outline") as keyof typeof Ionicons.glyphMap;
  const fallbackTintColor = categoryInfo?.tintColor ?? AQUAPURE_COLORS.primary;

  return (
    <View style={[styles.container, style]}>
      {shouldRenderRemoteImage ? (
        <>
          <Image
            key={normalizedImageUrl}
            source={{ uri: normalizedImageUrl }}
            style={styles.image}
            resizeMode="contain"
            onLoadStart={() => setIsRemoteLoading(true)}
            onLoad={() => setIsRemoteLoading(false)}
            onLoadEnd={() => setIsRemoteLoading(false)}
            onError={() => {
              setIsRemoteLoading(false);
              setFailedRemoteUrl(normalizedImageUrl);
            }}
          />
          {isRemoteLoading ? (
            <View pointerEvents="none" style={styles.loadingOverlay}>
              <ActivityIndicator size="small" color={AQUAPURE_COLORS.primary} />
            </View>
          ) : null}
        </>
      ) : !hasFallbackFailed ? (
        <>
          <Image
            key={fallbackKey}
            source={fallbackImageSource}
            style={styles.image}
            resizeMode="contain"
            onLoadStart={() => setIsFallbackLoading(true)}
            onLoad={() => setIsFallbackLoading(false)}
            onLoadEnd={() => setIsFallbackLoading(false)}
            onError={() => {
              setIsFallbackLoading(false);
              setFailedFallbackKey(fallbackKey);
            }}
          />
          {isFallbackLoading ? (
            <View pointerEvents="none" style={styles.loadingOverlay}>
              <ActivityIndicator size="small" color={AQUAPURE_COLORS.primary} />
            </View>
          ) : null}
        </>
      ) : (
        <View style={[styles.fallbackBox, { backgroundColor: `${fallbackTintColor}14` }]}>
          <View style={[styles.iconCircle, { backgroundColor: `${fallbackTintColor}22` }]}>
            <Ionicons name={fallbackIconName} size={iconSize} color={fallbackTintColor} />
          </View>
          {showCategoryBadge ? (
            <Text numberOfLines={1} style={[styles.fallbackLabel, { color: fallbackTintColor }]}>
              {categoryInfo?.shortLabel ?? category}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    backgroundColor: AQUAPURE_COLORS.background,
    borderRadius: AQUAPURE_RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.78)",
  },
  fallbackBox: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  fallbackLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});
