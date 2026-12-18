/**
 * Products Context (mobile-app)
 *
 * Supplies products enriched with both live Cloudinary imageUrls from Firestore
 * and bundled local studio images so cards render immediately in Expo Go & APK.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { AppState } from "react-native";

import type { Product } from "@/data/catalogData";
import {
  fetchMobileCatalogProducts,
  getCatalogProductsWithLocalImages,
} from "@/services/firestoreProducts";

interface ProductsContextValue {
  productList: Product[];
  isLoadingProducts: boolean;
  refreshProducts: () => Promise<void>;
}

const ProductsContext = createContext<ProductsContextValue | undefined>(undefined);

export function ProductsProvider({ children }: { children: React.ReactNode }) {
  const [productList, setProductList] = useState<Product[]>(() =>
    getCatalogProductsWithLocalImages()
  );
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  const refreshProducts = useCallback(async () => {
    setIsLoadingProducts(true);
    try {
      const products = await fetchMobileCatalogProducts();
      setProductList(products);
    } catch (error) {
      console.warn("[AquaPure Mobile] Firestore REST fetch fallback:", error);
      setProductList((prev) =>
        prev.length > 0 ? prev : getCatalogProductsWithLocalImages()
      );
    } finally {
      setIsLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    refreshProducts();

    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        refreshProducts();
      }
    });
    return () => sub.remove();
  }, [refreshProducts]);

  return (
    <ProductsContext.Provider
      value={{ productList, isLoadingProducts, refreshProducts }}>
      {children}
    </ProductsContext.Provider>
  );
}

export function useProducts() {
  const context = useContext(ProductsContext);
  if (!context) {
    throw new Error("useProducts must be used within a ProductsProvider.");
  }
  return context;
}
