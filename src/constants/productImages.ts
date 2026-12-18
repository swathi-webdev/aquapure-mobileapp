/**
 * AquaPure Studio Product Images Registry (mobile-app)
 *
 * Bundles verified local product photography for every product category and type
 * so product cards and detail pages always render sharp product visuals even when
 * a Firestore product omits an external Cloudinary URL.
 */

import type { ImageSourcePropType } from "react-native";

export type ProductImageKey =
  | "ro_purifier"
  | "ro_uv_purifier"
  | "undersink_ro"
  | "commercial_ro"
  | "uv_purifier"
  | "online_uv"
  | "gravity_purifier"
  | "water_dispenser"
  | "bottom_load_dispenser"
  | "usb_bottle_pump"
  | "water_pump"
  | "ro_membrane"
  | "filter_cartridge"
  | "spare_parts";

export const PRODUCT_STUDIO_IMAGES: Record<ProductImageKey, ImageSourcePropType> = {
  ro_purifier: require("../../assets/images/products/ro-purifier.webp"),
  ro_uv_purifier: require("../../assets/images/products/ro-uv-purifier.webp"),
  undersink_ro: require("../../assets/images/products/undersink-ro.webp"),
  commercial_ro: require("../../assets/images/products/commercial-ro.webp"),
  uv_purifier: require("../../assets/images/products/uv-purifier.webp"),
  online_uv: require("../../assets/images/products/online-uv.webp"),
  gravity_purifier: require("../../assets/images/products/gravity-purifier.webp"),
  water_dispenser: require("../../assets/images/products/water-dispenser.webp"),
  bottom_load_dispenser: require("../../assets/images/products/bottom-load-dispenser.webp"),
  usb_bottle_pump: require("../../assets/images/products/usb-bottle-pump.webp"),
  water_pump: require("../../assets/images/products/water-pump.webp"),
  ro_membrane: require("../../assets/images/products/ro-membrane.webp"),
  filter_cartridge: require("../../assets/images/products/filter-cartridge.webp"),
  spare_parts: require("../../assets/images/products/spare-parts.webp"),
};

/**
 * Default studio image key per category.
 */
export function getCategoryFallbackImageKey(category: string): ProductImageKey {
  switch (category) {
    case "RO Water Purifiers":
      return "ro_purifier";
    case "UV Water Purifiers":
      return "uv_purifier";
    case "Water Dispensers":
      return "water_dispenser";
    case "Water Pumps":
      return "water_pump";
    case "RO Membranes":
      return "ro_membrane";
    case "Filter Cartridges":
      return "filter_cartridge";
    case "Spare Parts":
      return "spare_parts";
    default:
      return "ro_purifier";
  }
}

/**
 * Selects the best studio image key based on product name, category, and explicit key.
 */
export function resolveProductImageKey(
  productName: string,
  category: string,
  explicitKey?: string
): ProductImageKey {
  if (explicitKey && explicitKey in PRODUCT_STUDIO_IMAGES) {
    return explicitKey as ProductImageKey;
  }

  const normalized = productName.toLowerCase();

  if (normalized.includes("usb") || normalized.includes("bottle pump")) {
    return "usb_bottle_pump";
  }
  if (normalized.includes("bottom") && normalized.includes("dispenser")) {
    return "bottom_load_dispenser";
  }
  if (normalized.includes("under") || normalized.includes("undersink")) {
    return "undersink_ro";
  }
  if (
    normalized.includes("commercial") ||
    normalized.includes("25 lph") ||
    normalized.includes("50 lph") ||
    normalized.includes("100 lph")
  ) {
    return "commercial_ro";
  }
  if (normalized.includes("gravity") || normalized.includes("non-electric")) {
    return "gravity_purifier";
  }
  if (normalized.includes("online uv")) {
    return "online_uv";
  }
  if (normalized.includes("ro+uv") || normalized.includes("copper")) {
    return "ro_uv_purifier";
  }

  return getCategoryFallbackImageKey(category);
}

/**
 * Resolves the bundled ImageSourcePropType for any product.
 */
export function resolveProductImage(
  productName: string,
  category: string,
  explicitKey?: string
): ImageSourcePropType {
  const key = resolveProductImageKey(productName, category, explicitKey);
  return PRODUCT_STUDIO_IMAGES[key];
}
