/**
 * Firestore Products REST Service (mobile-app)
 *
 * Fetches active products (and their Cloudinary image URLs) directly from the
 * Cloud Firestore v1 REST API without requiring extra SDK dependencies, and
 * merges them cleanly with bundled catalog entries so every item has a verified image.
 */

import Constants from "expo-constants";
import { resolveProductImage } from "@/constants/productImages";
import {
  CATALOG_PRODUCTS,
  PRODUCT_CATEGORIES,
  type Product,
  type ProductCategoryName,
} from "@/data/catalogData";
import { pickFirstValidImageUrl } from "@/utils/productImageUrl";

const DEFAULT_FIREBASE_PROJECT_ID = "waterpurifierapp-8af26";

interface FirestoreRestValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  arrayValue?: {
    values?: FirestoreRestValue[];
  };
}

interface FirestoreRestDocument {
  name?: string;
  fields?: Record<string, FirestoreRestValue>;
  updateTime?: string;
  createTime?: string;
}

const VALID_CATEGORIES = new Set<ProductCategoryName>(
  PRODUCT_CATEGORIES.map((item) => item.name)
);

function normalizeCategory(rawCategory: string): ProductCategoryName {
  if (VALID_CATEGORIES.has(rawCategory as ProductCategoryName)) {
    return rawCategory as ProductCategoryName;
  }

  const lower = rawCategory.toLowerCase();
  if (lower.includes("uv")) return "UV Water Purifiers";
  if (lower.includes("dispenser")) return "Water Dispensers";
  if (lower.includes("pump")) return "Water Pumps";
  if (lower.includes("membrane")) return "RO Membranes";
  if (lower.includes("filter") || lower.includes("cartridge")) return "Filter Cartridges";
  if (lower.includes("spare")) return "Spare Parts";
  return "RO Water Purifiers";
}

function readRestString(field?: FirestoreRestValue, fallback = ""): string {
  return typeof field?.stringValue === "string" ? field.stringValue : fallback;
}

function readRestNumber(field?: FirestoreRestValue, fallback = 0): number {
  if (typeof field?.doubleValue === "number") return field.doubleValue;
  if (typeof field?.integerValue === "string") {
    const parsed = Number(field.integerValue);
    return Number.isNaN(parsed) ? fallback : parsed;
  }
  return fallback;
}

function readRestBoolean(field?: FirestoreRestValue, fallback = false): boolean {
  return typeof field?.booleanValue === "boolean" ? field.booleanValue : fallback;
}

function readRestStringArray(field?: FirestoreRestValue): string[] {
  const values = field?.arrayValue?.values;
  if (!Array.isArray(values)) return [];
  return values
    .map((entry) => readRestString(entry))
    .filter((item) => item.length > 0);
}

/**
 * Attaches bundled local studio product images to static catalog products.
 */
export function getCatalogProductsWithLocalImages(): Product[] {
  return CATALOG_PRODUCTS.map((product) => ({
    ...product,
    imageUrl: pickFirstValidImageUrl(product.imageUrl),
    localImage: product.localImage ?? resolveProductImage(product.name, product.category),
  }));
}

/**
 * Fetches active products from Firestore REST API and merges them with
 * bundled catalog items so Cloudinary admin uploads appear immediately.
 */
export async function fetchMobileCatalogProducts(): Promise<Product[]> {
  const extraFirebase =
    (
      Constants.expoConfig?.extra as
        | { firebase?: Record<string, string | undefined> }
        | undefined
    )?.firebase ?? {};
  const projectId =
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    extraFirebase.projectId?.trim() ||
    DEFAULT_FIREBASE_PROJECT_ID;
  const baseEndpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/products?pageSize=200`;

  const docs: FirestoreRestDocument[] = [];
  let pageToken = "";
  let guard = 0;

  while (guard < 5) {
    guard += 1;
    const url = pageToken
      ? `${baseEndpoint}&pageToken=${encodeURIComponent(pageToken)}`
      : baseEndpoint;

    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Firestore REST HTTP ${response.status}`);
    }

    const payload = (await response.json()) as {
      documents?: FirestoreRestDocument[];
      nextPageToken?: string;
    };

    if (Array.isArray(payload.documents)) {
      docs.push(...payload.documents);
    }
    if (!payload.nextPageToken) break;
    pageToken = payload.nextPageToken;
  }

  const parsedWithOrder = docs
    .map((docItem): { product: Product; updatedMs: number } | null => {
      const fields = docItem.fields ?? {};
      const id = docItem.name?.split("/").pop() ?? "";
      if (!id) return null;

      const isActive =
        fields.isActive !== undefined ? readRestBoolean(fields.isActive, true) : true;
      if (!isActive) return null;

      const name = readRestString(fields.name, "AquaPure Water Purifier").trim();
      const category = normalizeCategory(
        readRestString(fields.category, "RO Water Purifiers")
      );
      const imageUrl = pickFirstValidImageUrl(
        readRestString(fields.imageUrl),
        readRestString(fields.image),
        readRestString(fields.photoUrl),
        readRestString(fields.thumbnail),
        readRestString(fields.secureUrl)
      );
      const imageKey = readRestString(fields.imageKey);

      const timestampStr =
        fields.updatedAt?.timestampValue ||
        fields.createdAt?.timestampValue ||
        docItem.updateTime ||
        docItem.createTime ||
        "";
      const parsedTime = timestampStr ? Date.parse(timestampStr) : 0;

      return {
        updatedMs: Number.isFinite(parsedTime) ? parsedTime : 0,
        product: {
          id,
          name,
          category,
          description:
            readRestString(fields.description).trim() ||
            "Genuine AquaPure water purification product.",
          price: readRestNumber(fields.price, 0),
          wholesalePrice: readRestNumber(fields.wholesalePrice, 0),
          stock: readRestNumber(fields.stock, 0),
          imageUrl,
          localImage: resolveProductImage(name, category, imageKey),
          isActive,
          isFeatured:
            fields.isFeatured !== undefined
              ? readRestBoolean(fields.isFeatured, true)
              : true,
          isPopular:
            fields.isPopular !== undefined
              ? readRestBoolean(fields.isPopular, true)
              : true,
          isRecentlyAdded:
            fields.isRecentlyAdded !== undefined
              ? readRestBoolean(fields.isRecentlyAdded, true)
              : true,
          warranty: readRestString(fields.warranty, "1 Year Standard Warranty"),
          specifications: readRestStringArray(fields.specifications),
        },
      };
    })
    .filter((item): item is { product: Product; updatedMs: number } => item !== null)
    .sort((a, b) => b.updatedMs - a.updatedMs);

  const liveProducts = parsedWithOrder.map((entry) => entry.product);

  const catalogFallback = getCatalogProductsWithLocalImages();
  if (liveProducts.length === 0) {
    return catalogFallback;
  }

  const liveIds = new Set(liveProducts.map((item) => item.id));
  const liveNames = new Set(liveProducts.map((item) => item.name.trim().toLowerCase()));
  const remainingCatalog = catalogFallback.filter(
    (item) => !liveIds.has(item.id) && !liveNames.has(item.name.trim().toLowerCase())
  );

  return [...liveProducts, ...remainingCatalog];
}
