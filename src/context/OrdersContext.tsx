/**
 * Orders & Saved Delivery Addresses Context (mobile-app)
 *
 * Manages customer orders created from Checkout, payment status updates
 * (COD & Razorpay Test Mode), pending order cancellation, and saved addresses.
 */

import React, { createContext, useContext, useState } from "react";

import type { ProductImageKey } from "@/constants/productImages";
import { resolveProductImageKey } from "@/constants/productImages";
import {
  SAMPLE_ORDERS,
  type Product,
  type ProductCategoryName,
} from "@/data/catalogData";

export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export type PaymentMethod = "cod" | "razorpay_pending";
export type PaymentStatus = "Pending" | "Paid" | "Failed";

export interface DeliveryAddress {
  fullName: string;
  phone: string;
  addressLine: string;
  pincode: string;
  city: string;
  state: string;
}

export interface SavedDeliveryAddress extends DeliveryAddress {
  id: string;
  label: string;
}

export interface MobileOrderItem {
  productId: string;
  productName: string;
  category: ProductCategoryName;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  imageUrl: string;
  imageKey: ProductImageKey;
}

export interface MobileCustomerOrder {
  id: string;
  orderNumber: string;
  createdAtLabel: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  items: MobileOrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  shippingAddress: DeliveryAddress;
}

export interface PlaceMobileOrderInput {
  items: Array<{ product: Product; quantity: number }>;
  shippingAddress: DeliveryAddress;
  paymentMethod: PaymentMethod;
  saveAddress?: boolean;
}

export interface BulkWholesaleOrderItem {
  productId: string;
  productName: string;
  category: ProductCategoryName;
  wholesaleUnitPrice: number;
  quantity: number;
  lineTotal: number;
  imageUrl: string;
}

export interface BulkWholesaleOrder {
  id: string;
  orderNumber: string;
  createdAtLabel: string;
  dealerName: string;
  businessName: string;
  deliveryAddress: string;
  status: "Pending" | "Confirmed" | "Dispatched" | "Delivered" | "Cancelled";
  paymentMethod: PaymentMethod;
  paymentStatus: "Pending" | "Paid";
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  totalUnits: number;
  totalAmount: number;
  items: BulkWholesaleOrderItem[];
}

interface OrdersContextValue {
  orders: MobileCustomerOrder[];
  bulkOrders: BulkWholesaleOrder[];
  savedAddresses: SavedDeliveryAddress[];
  placeOrder: (input: PlaceMobileOrderInput) => MobileCustomerOrder;
  placeBulkOrder: (input: {
    dealerName: string;
    businessName: string;
    deliveryAddress: string;
    paymentMethod?: PaymentMethod;
    items: Array<{ product: Product; quantity: number }>;
  }) => BulkWholesaleOrder;
  markBulkOrderPaid: (
    orderId: string,
    paymentDetails: { razorpayOrderId?: string; razorpayPaymentId?: string }
  ) => void;
  cancelBulkOrder: (orderId: string) => void;
  saveDeliveryAddress: (address: DeliveryAddress) => void;
  markOrderPaid: (
    orderId: string,
    paymentDetails: { razorpayOrderId?: string; razorpayPaymentId?: string }
  ) => void;
  cancelOrder: (orderId: string) => void;
  getOrderById: (orderId: string) => MobileCustomerOrder | undefined;
}

export function calculateOrderDeliveryFee(subtotal: number): number {
  if (subtotal <= 0 || subtotal >= 1000) {
    return 0;
  }
  return 80;
}

const INITIAL_SAVED_ADDRESSES: SavedDeliveryAddress[] = [
  {
    id: "addr-home",
    label: "Home",
    fullName: "AquaPure Customer",
    phone: "9876543210",
    addressLine: "Flat 304, Pearl Residency, Baner Road",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411045",
  },
];

const INITIAL_ORDERS: MobileCustomerOrder[] = SAMPLE_ORDERS.map((sample) => {
  const deliveryFee = calculateOrderDeliveryFee(sample.totalAmount);
  const subtotal = Math.max(0, sample.totalAmount - deliveryFee);
  return {
    id: sample.id,
    orderNumber: sample.orderNumber,
    createdAtLabel: sample.createdAt,
    status: sample.status,
    paymentMethod: "razorpay_pending",
    paymentStatus: sample.paymentStatus,
    items: [
      {
        productId: `sample-${sample.id}`,
        productName: sample.primaryProductName,
        category: sample.primaryProductName.toLowerCase().includes("filter")
          ? "Filter Cartridges"
          : "RO Water Purifiers",
        unitPrice: sample.itemCount > 1 ? Math.round(subtotal / sample.itemCount) : subtotal,
        quantity: sample.itemCount,
        lineTotal: subtotal,
        imageUrl: "",
        imageKey: resolveProductImageKey(
          sample.primaryProductName,
          sample.primaryProductName.toLowerCase().includes("filter")
            ? "Filter Cartridges"
            : "RO Water Purifiers"
        ),
      },
    ],
    subtotal,
    deliveryFee,
    totalAmount: sample.totalAmount,
    shippingAddress: {
      fullName: "AquaPure Customer",
      phone: "9876543210",
      addressLine: "Flat 304, Pearl Residency, Baner Road",
      city: sample.deliveryCity,
      state: "Maharashtra",
      pincode: "411045",
    },
  };
});

const OrdersContext = createContext<OrdersContextValue | undefined>(undefined);

export function OrdersProvider({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = useState<MobileCustomerOrder[]>(INITIAL_ORDERS);
  const [bulkOrders, setBulkOrders] = useState<BulkWholesaleOrder[]>([]);
  const [savedAddresses, setSavedAddresses] =
    useState<SavedDeliveryAddress[]>(INITIAL_SAVED_ADDRESSES);

  function saveDeliveryAddress(address: DeliveryAddress) {
    setSavedAddresses((prev) => {
      const normalizedLine = address.addressLine.trim().toLowerCase();
      const filtered = prev.filter(
        (item) =>
          !(
            item.addressLine.trim().toLowerCase() === normalizedLine &&
            item.pincode === address.pincode
          )
      );
      return [
        {
          ...address,
          id: `addr-${Date.now().toString(36)}`,
          label: address.city || "Saved Address",
        },
        ...filtered,
      ];
    });
  }

  function placeBulkOrder(input: {
    dealerName: string;
    businessName: string;
    deliveryAddress: string;
    paymentMethod?: PaymentMethod;
    items: Array<{ product: Product; quantity: number }>;
  }): BulkWholesaleOrder {
    const mapped: BulkWholesaleOrderItem[] = input.items.map(({ product, quantity }) => ({
      productId: product.id,
      productName: product.name,
      category: product.category,
      wholesaleUnitPrice: product.wholesalePrice,
      quantity,
      lineTotal: product.wholesalePrice * quantity,
      imageUrl: product.imageUrl,
    }));

    const totalAmount = mapped.reduce((sum, item) => sum + item.lineTotal, 0);
    const totalUnits = mapped.reduce((sum, item) => sum + item.quantity, 0);
    const now = new Date();
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);

    const created: BulkWholesaleOrder = {
      id: `bulk-${Date.now().toString(36)}-${randomSuffix}`,
      orderNumber: `AQP-BLK-${now.getFullYear()}-${randomSuffix}`,
      createdAtLabel: now.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      dealerName: input.dealerName,
      businessName: input.businessName,
      deliveryAddress: input.deliveryAddress,
      status: "Pending",
      paymentMethod: input.paymentMethod ?? "cod",
      paymentStatus: "Pending",
      totalUnits,
      totalAmount,
      items: mapped,
    };

    setBulkOrders((prev) => [created, ...prev]);
    return created;
  }

  function markBulkOrderPaid(
    orderId: string,
    paymentDetails: { razorpayOrderId?: string; razorpayPaymentId?: string }
  ) {
    setBulkOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              paymentStatus: "Paid",
              status: order.status === "Pending" ? "Confirmed" : order.status,
              razorpayOrderId: paymentDetails.razorpayOrderId ?? order.razorpayOrderId,
              razorpayPaymentId:
                paymentDetails.razorpayPaymentId ?? order.razorpayPaymentId,
            }
          : order
      )
    );
  }

  function cancelBulkOrder(orderId: string) {
    setBulkOrders((prev) =>
      prev.map((order) =>
        order.id === orderId && order.status === "Pending"
          ? { ...order, status: "Cancelled" }
          : order
      )
    );
  }

  function placeOrder(input: PlaceMobileOrderInput): MobileCustomerOrder {
    const mappedItems: MobileOrderItem[] = input.items.map(({ product, quantity }) => ({
      productId: product.id,
      productName: product.name,
      category: product.category,
      unitPrice: product.price,
      quantity,
      lineTotal: product.price * quantity,
      imageUrl: product.imageUrl,
      imageKey: resolveProductImageKey(product.name, product.category),
    }));

    const subtotal = mappedItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const deliveryFee = calculateOrderDeliveryFee(subtotal);
    const totalAmount = subtotal + deliveryFee;
    const now = new Date();
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const orderId = `ord-${Date.now().toString(36)}-${randomSuffix}`;

    const newOrder: MobileCustomerOrder = {
      id: orderId,
      orderNumber: `AQP-${now.getFullYear()}-${randomSuffix}`,
      createdAtLabel: now.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      status: "Pending",
      paymentMethod: input.paymentMethod,
      paymentStatus: "Pending",
      items: mappedItems,
      subtotal,
      deliveryFee,
      totalAmount,
      shippingAddress: input.shippingAddress,
    };

    setOrders((prev) => [newOrder, ...prev]);

    if (input.saveAddress) {
      saveDeliveryAddress(input.shippingAddress);
    }

    return newOrder;
  }

  function markOrderPaid(
    orderId: string,
    paymentDetails: { razorpayOrderId?: string; razorpayPaymentId?: string }
  ) {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              paymentStatus: "Paid",
              status: order.status === "Pending" ? "Confirmed" : order.status,
              razorpayOrderId: paymentDetails.razorpayOrderId ?? order.razorpayOrderId,
              razorpayPaymentId:
                paymentDetails.razorpayPaymentId ?? order.razorpayPaymentId,
            }
          : order
      )
    );
  }

  function cancelOrder(orderId: string) {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId && order.status === "Pending"
          ? { ...order, status: "Cancelled" }
          : order
      )
    );
  }

  function getOrderById(orderId: string) {
    return orders.find((item) => item.id === orderId);
  }

  return (
    <OrdersContext.Provider
      value={{
        orders,
        bulkOrders,
        savedAddresses,
        placeOrder,
        placeBulkOrder,
        markBulkOrderPaid,
        cancelBulkOrder,
        saveDeliveryAddress,
        markOrderPaid,
        cancelOrder,
        getOrderById,
      }}>
      {children}
    </OrdersContext.Provider>
  );
}

export function useOrders() {
  const context = useContext(OrdersContext);
  if (!context) {
    throw new Error("useOrders must be used within an OrdersProvider.");
  }
  return context;
}
