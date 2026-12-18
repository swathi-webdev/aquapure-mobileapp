/**
 * Cart Context (mobile-app, synced with Cloud Firestore `carts/{uid}`)
 *
 * Manages shopping cart items with stock validation and automatically saves
 * & restores the signed-in customer's cart from Cloud Firestore across logins.
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Alert } from "react-native";

import { resolveProductImage } from "@/constants/productImages";
import { useAuth } from "@/context/AuthContext";
import { useProducts } from "@/context/ProductsContext";
import type { Product, ProductCategoryName } from "@/data/catalogData";
import {
  firestoreGetDocRest,
  firestoreSetDocRest,
} from "@/services/firestoreRestClient";

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartContextValue {
  cartItems: CartItem[];
  cartTotalItemCount: number;
  cartSubtotal: number;
  addProductToCart: (product: Product, quantity?: number) => boolean;
  removeProductFromCart: (productId: string) => void;
  increaseCartItemQuantity: (productId: string) => void;
  decreaseCartItemQuantity: (productId: string) => void;
  clearCart: () => void;
  validateCartStock: () => { isValid: boolean; message?: string };
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const { productList } = useProducts();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const productListRef = useRef(productList);
  productListRef.current = productList;
  const loadedUidRef = useRef<string | null>(null);
  const skipNextSyncRef = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || !user?.uid || !user?.idToken) {
      if (loadedUidRef.current !== null) {
        loadedUidRef.current = null;
        skipNextSyncRef.current = true;
        setCartItems([]);
      }
      return;
    }

    if (user.role !== "customer" || loadedUidRef.current === user.uid) {
      return;
    }

    let cancelled = false;
    const uid = user.uid;
    const token = user.idToken;

    (async () => {
      const cartDoc = await firestoreGetDocRest("carts", uid, token).catch(
        () => null
      );
      if (cancelled) return;
      loadedUidRef.current = uid;

      const rawItems = Array.isArray(cartDoc?.data.items)
        ? cartDoc.data.items
        : [];
      const remoteItems: CartItem[] = [];

      for (const entry of rawItems) {
        const obj = (entry && typeof entry === "object" ? entry : {}) as Record<
          string,
          unknown
        >;
        const productId = String(obj.productId ?? "");
        const qty = Number(obj.quantity ?? 1);
        if (!productId || !Number.isFinite(qty) || qty <= 0) continue;

        const catalogMatch = productListRef.current.find(
          (p) => p.id === productId
        );
        if (catalogMatch) {
          remoteItems.push({ product: catalogMatch, quantity: qty });
          continue;
        }

        const name = String(obj.productName ?? obj.name ?? "AquaPure Product");
        const category = String(
          obj.category ?? "RO Water Purifiers"
        ) as ProductCategoryName;
        const price = Number(obj.price ?? 0);
        remoteItems.push({
          product: {
            id: productId,
            name,
            category,
            description: "Genuine AquaPure water purification product.",
            price: Number.isFinite(price) ? price : 0,
            wholesalePrice: Number(obj.wholesalePrice ?? Math.round(price * 0.75)),
            stock: Number(obj.stock ?? 10),
            imageUrl: String(obj.imageUrl ?? ""),
            localImage: resolveProductImage(name, category),
            isActive: true,
            warranty: "1 Year Standard Warranty",
            specifications: [],
          },
          quantity: qty,
        });
      }

      if (remoteItems.length > 0) {
        setCartItems((guestItems) => {
          const merged = [...remoteItems];
          for (const g of guestItems) {
            if (!merged.some((r) => r.product.id === g.product.id)) {
              merged.push(g);
            }
          }
          if (merged.length === remoteItems.length) {
            skipNextSyncRef.current = true;
          }
          return merged;
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.uid, user?.idToken, user?.role]);

  useEffect(() => {
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    if (
      !isAuthenticated ||
      !user?.uid ||
      !user?.idToken ||
      user.role !== "customer" ||
      loadedUidRef.current !== user.uid
    ) {
      return;
    }

    const serialized = cartItems.map(({ product, quantity }) => ({
      productId: product.id,
      productName: product.name,
      category: product.category,
      price: product.price,
      wholesalePrice: product.wholesalePrice,
      stock: product.stock,
      imageUrl: product.imageUrl,
      quantity,
    }));

    firestoreSetDocRest(
      "carts",
      user.uid,
      {
        userId: user.uid,
        items: serialized,
        updatedAt: new Date(),
      },
      user.idToken
    ).catch(() => {});
  }, [cartItems, isAuthenticated, user?.uid, user?.idToken, user?.role]);

  function addProductToCart(product: Product, quantityToAdd = 1): boolean {
    if (!product.isActive || product.stock <= 0) {
      Alert.alert("Out of Stock", `${product.name} is currently unavailable.`);
      return false;
    }

    const existingItem = cartItems.find((item) => item.product.id === product.id);
    const currentQuantity = existingItem ? existingItem.quantity : 0;
    const desiredQuantity = currentQuantity + quantityToAdd;

    if (desiredQuantity > product.stock) {
      Alert.alert(
        "Stock Limit Reached",
        `Only ${product.stock} unit(s) of ${product.name} are available in stock.`
      );
      return false;
    }

    setCartItems((previousItems) => {
      if (existingItem) {
        return previousItems.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantityToAdd }
            : item
        );
      }

      return [...previousItems, { product, quantity: quantityToAdd }];
    });

    return true;
  }

  function removeProductFromCart(productId: string) {
    setCartItems((previousItems) =>
      previousItems.filter((item) => item.product.id !== productId)
    );
  }

  function increaseCartItemQuantity(productId: string) {
    const targetItem = cartItems.find((item) => item.product.id === productId);
    if (!targetItem) return;

    if (targetItem.quantity >= targetItem.product.stock) {
      Alert.alert(
        "Stock Limit Reached",
        `Maximum available stock is ${targetItem.product.stock} unit(s).`
      );
      return;
    }

    setCartItems((previousItems) =>
      previousItems.map((item) =>
        item.product.id === productId ? { ...item, quantity: item.quantity + 1 } : item
      )
    );
  }

  function decreaseCartItemQuantity(productId: string) {
    setCartItems((previousItems) =>
      previousItems
        .map((item) =>
          item.product.id === productId ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function clearCart() {
    setCartItems([]);
  }

  function validateCartStock(): { isValid: boolean; message?: string } {
    if (cartItems.length === 0) {
      return { isValid: false, message: "Your cart is currently empty." };
    }

    for (const item of cartItems) {
      if (!item.product.isActive || item.product.stock <= 0) {
        return {
          isValid: false,
          message: `${item.product.name} is currently out of stock.`,
        };
      }
      if (item.quantity > item.product.stock) {
        return {
          isValid: false,
          message: `Only ${item.product.stock} unit(s) of ${item.product.name} remain in stock.`,
        };
      }
    }

    return { isValid: true };
  }

  const cartTotalItemCount = useMemo(
    () => cartItems.reduce((total, item) => total + item.quantity, 0),
    [cartItems]
  );

  const cartSubtotal = useMemo(
    () =>
      cartItems.reduce((total, item) => total + item.product.price * item.quantity, 0),
    [cartItems]
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartTotalItemCount,
        cartSubtotal,
        addProductToCart,
        removeProductFromCart,
        increaseCartItemQuantity,
        decreaseCartItemQuantity,
        clearCart,
        validateCartStock,
      }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return context;
}
