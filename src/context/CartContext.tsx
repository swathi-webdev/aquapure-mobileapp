/**
 * Cart Context (Stage 1 Local State)
 *
 * Manages shopping cart items in React state so customers can add products,
 * adjust quantities with stock validation, and view live cart counts across tabs.
 * In Stage 3, this context will sync directly with Cloud Firestore.
 */

import React, { createContext, useContext, useMemo, useState } from "react";
import { Alert } from "react-native";

import type { Product } from "@/data/catalogData";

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
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Add a product to the cart while checking available stock.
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

  // Remove a product completely from the cart.
  function removeProductFromCart(productId: string) {
    setCartItems((previousItems) =>
      previousItems.filter((item) => item.product.id !== productId)
    );
  }

  // Increase quantity by 1 if stock allows.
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

  // Decrease quantity by 1, or remove the item if quantity reaches 0.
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

  // Calculate total item badge count and subtotal amount whenever cartItems changes.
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
    throw new Error("useCart must be used inside a CartProvider");
  }
  return context;
}
