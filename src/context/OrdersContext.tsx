/**
 * Orders & Saved Delivery Addresses Context (mobile-app)
 *
 * Syncs customer orders (`orders`), dealer bulk orders (`dealerOrders` / `bulkOrders`),
 * and saved delivery addresses with Cloud Firestore via REST when signed in so
 * re-logging in with the same account restores all existing user data.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import type { ProductImageKey } from "@/constants/productImages";
import { resolveProductImageKey } from "@/constants/productImages";
import { useAuth } from "@/context/AuthContext";
import {
  SAMPLE_ORDERS,
  type Product,
  type ProductCategoryName,
} from "@/data/catalogData";
import {
  firestorePatchFieldsRest,
  firestoreRunEqualsQueryRest,
  firestoreSetDocRest,
} from "@/services/firestoreRestClient";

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
  isLoadingOrders: boolean;
  refreshOrders: () => Promise<void>;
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

function formatDateFromMs(ms: number): string {
  const date = ms > 0 ? new Date(ms) : new Date();
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function normalizeOrderStatus(raw: unknown): OrderStatus {
  const val = String(raw ?? "Pending").trim();
  const valid: OrderStatus[] = [
    "Pending",
    "Confirmed",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled",
  ];
  return valid.includes(val as OrderStatus) ? (val as OrderStatus) : "Pending";
}

function normalizeBulkOrderStatus(
  raw: unknown
): BulkWholesaleOrder["status"] {
  const val = String(raw ?? "Pending").trim();
  if (val === "Confirmed" || val === "Dispatched" || val === "Delivered" || val === "Cancelled") {
    return val;
  }
  if (val === "Shipped" || val === "Processing") {
    return "Dispatched";
  }
  return "Pending";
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
        unitPrice:
          sample.itemCount > 1 ? Math.round(subtotal / sample.itemCount) : subtotal,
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
  const { user, isAuthenticated } = useAuth();
  const [orders, setOrders] = useState<MobileCustomerOrder[]>(INITIAL_ORDERS);
  const [bulkOrders, setBulkOrders] = useState<BulkWholesaleOrder[]>([]);
  const [savedAddresses, setSavedAddresses] =
    useState<SavedDeliveryAddress[]>(INITIAL_SAVED_ADDRESSES);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);

  const refreshOrders = useCallback(async () => {
    if (!isAuthenticated || !user?.uid || !user?.idToken) {
      setOrders(INITIAL_ORDERS);
      setBulkOrders([]);
      setSavedAddresses(INITIAL_SAVED_ADDRESSES);
      return;
    }

    setIsLoadingOrders(true);
    try {
      if (user.role === "dealer") {
        const [dealerOrderRows, bulkOrderRows] = await Promise.all([
          firestoreRunEqualsQueryRest(
            "dealerOrders",
            "dealerId",
            user.uid,
            user.idToken
          ),
          firestoreRunEqualsQueryRest(
            "bulkOrders",
            "dealerId",
            user.uid,
            user.idToken
          ),
        ]);

        const mergedMap = new Map<string, { ms: number; order: BulkWholesaleOrder }>();
        for (const row of [...dealerOrderRows, ...bulkOrderRows]) {
          const d = row.data;
          const rawItems = Array.isArray(d.items) ? d.items : [];
          const mappedItems: BulkWholesaleOrderItem[] = rawItems.map((entry) => {
            const itemObj = (entry && typeof entry === "object" ? entry : {}) as Record<
              string,
              unknown
            >;
            const unitPrice = Number(
              itemObj.wholesaleUnitPrice ?? itemObj.wholesalePrice ?? 0
            );
            const qty = Number(itemObj.quantity ?? 1);
            return {
              productId: String(itemObj.productId ?? ""),
              productName: String(itemObj.productName ?? "Wholesale Product"),
              category: String(
                itemObj.category ?? "RO Water Purifiers"
              ) as ProductCategoryName,
              wholesaleUnitPrice: Number.isFinite(unitPrice) ? unitPrice : 0,
              quantity: Number.isFinite(qty) ? qty : 1,
              lineTotal: Number(itemObj.lineTotal ?? unitPrice * qty),
              imageUrl: String(itemObj.imageUrl ?? ""),
            };
          });

          const totalUnits = Number(
            d.totalUnits ?? mappedItems.reduce((sum, i) => sum + i.quantity, 0)
          );
          const totalAmount = Number(
            d.totalAmount ?? mappedItems.reduce((sum, i) => sum + i.lineTotal, 0)
          );

          mergedMap.set(row.id, {
            ms: row.createTimeMs,
            order: {
              id: row.id,
              orderNumber: String(d.orderCode ?? d.orderNumber ?? row.id.slice(0, 8)),
              createdAtLabel: formatDateFromMs(row.createTimeMs),
              dealerName: String(d.dealerName ?? user.fullName),
              businessName: String(d.businessName ?? user.businessName ?? user.fullName),
              deliveryAddress: String(
                d.businessAddress ?? d.deliveryAddress ?? user.businessAddress ?? ""
              ),
              status: normalizeBulkOrderStatus(d.status),
              paymentMethod:
                d.paymentMethod === "razorpay_pending" ? "razorpay_pending" : "cod",
              paymentStatus: d.paymentStatus === "Paid" ? "Paid" : "Pending",
              razorpayOrderId: d.razorpayOrderId ? String(d.razorpayOrderId) : undefined,
              razorpayPaymentId: d.razorpayPaymentId
                ? String(d.razorpayPaymentId)
                : undefined,
              totalUnits: Number.isFinite(totalUnits) ? totalUnits : 0,
              totalAmount: Number.isFinite(totalAmount) ? totalAmount : 0,
              items: mappedItems,
            },
          });
        }

        const loadedBulk = Array.from(mergedMap.values())
          .sort((a, b) => b.ms - a.ms)
          .map((x) => x.order);

        setBulkOrders(loadedBulk);
        setOrders([]);
        setSavedAddresses([]);
        return;
      }

      const customerOrderRows = await firestoreRunEqualsQueryRest(
        "orders",
        "userId",
        user.uid,
        user.idToken
      );

      const loadedOrders: MobileCustomerOrder[] = customerOrderRows.map((row) => {
        const d = row.data;
        const rawItems = Array.isArray(d.items) ? d.items : [];
        const mappedItems: MobileOrderItem[] = rawItems.map((entry) => {
          const itemObj = (entry && typeof entry === "object" ? entry : {}) as Record<
            string,
            unknown
          >;
          const productName = String(itemObj.productName ?? "AquaPure Product");
          const category = String(
            itemObj.category ?? "RO Water Purifiers"
          ) as ProductCategoryName;
          const unitPrice = Number(itemObj.unitPrice ?? itemObj.price ?? 0);
          const quantity = Number(itemObj.quantity ?? 1);
          const lineTotal = Number(itemObj.lineTotal ?? unitPrice * quantity);
          return {
            productId: String(itemObj.productId ?? ""),
            productName,
            category,
            unitPrice: Number.isFinite(unitPrice) ? unitPrice : 0,
            quantity: Number.isFinite(quantity) ? quantity : 1,
            lineTotal: Number.isFinite(lineTotal) ? lineTotal : 0,
            imageUrl: String(itemObj.imageUrl ?? ""),
            imageKey: resolveProductImageKey(productName, category),
          };
        });

        const addrObj = (
          d.shippingAddress && typeof d.shippingAddress === "object"
            ? d.shippingAddress
            : {}
        ) as Record<string, unknown>;

        const subtotal = Number(
          d.subtotal ?? mappedItems.reduce((sum, i) => sum + i.lineTotal, 0)
        );
        const deliveryFee = Number(
          d.deliveryFee ?? calculateOrderDeliveryFee(subtotal)
        );
        const totalAmount = Number(d.totalAmount ?? subtotal + deliveryFee);

        return {
          id: row.id,
          orderNumber: String(d.orderNumber ?? row.id.slice(0, 8)),
          createdAtLabel: formatDateFromMs(row.createTimeMs),
          status: normalizeOrderStatus(d.status),
          paymentMethod:
            d.paymentMethod === "razorpay_pending" ? "razorpay_pending" : "cod",
          paymentStatus:
            d.paymentStatus === "Paid"
              ? "Paid"
              : d.paymentStatus === "Failed"
                ? "Failed"
                : "Pending",
          razorpayOrderId: d.razorpayOrderId ? String(d.razorpayOrderId) : undefined,
          razorpayPaymentId: d.razorpayPaymentId
            ? String(d.razorpayPaymentId)
            : undefined,
          items: mappedItems,
          subtotal: Number.isFinite(subtotal) ? subtotal : 0,
          deliveryFee: Number.isFinite(deliveryFee) ? deliveryFee : 0,
          totalAmount: Number.isFinite(totalAmount) ? totalAmount : 0,
          shippingAddress: {
            fullName: String(addrObj.fullName ?? user.fullName ?? ""),
            phone: String(addrObj.phone ?? user.phone ?? ""),
            addressLine: String(addrObj.addressLine ?? ""),
            city: String(addrObj.city ?? ""),
            state: String(addrObj.state ?? ""),
            pincode: String(addrObj.pincode ?? ""),
          },
        };
      });

      setOrders(loadedOrders);
      setBulkOrders([]);

      const nextAddresses: SavedDeliveryAddress[] = [];
      const seenKeys = new Set<string>();
      const pushUniqueAddress = (addr: DeliveryAddress, idPrefix: string) => {
        const line = addr.addressLine.trim();
        if (!line) return;
        const key = `${line.toLowerCase()}::${addr.pincode.trim()}`;
        if (seenKeys.has(key)) return;
        seenKeys.add(key);
        nextAddresses.push({
          ...addr,
          id: `${idPrefix}-${seenKeys.size}`,
          label: addr.city || "Saved Address",
        });
      };

      if (user.addressLine) {
        pushUniqueAddress(
          {
            fullName: user.fullName || "",
            phone: user.phone || "",
            addressLine: user.addressLine,
            city: user.city || "",
            state: user.state || "",
            pincode: user.pincode || "",
          },
          "profile"
        );
      }
      for (const ord of loadedOrders) {
        pushUniqueAddress(ord.shippingAddress, "order");
      }

      setSavedAddresses(nextAddresses);
    } finally {
      setIsLoadingOrders(false);
    }
  }, [
    isAuthenticated,
    user?.uid,
    user?.idToken,
    user?.role,
    user?.fullName,
    user?.phone,
    user?.businessName,
    user?.businessAddress,
    user?.addressLine,
    user?.city,
    user?.state,
    user?.pincode,
  ]);

  useEffect(() => {
    refreshOrders();
  }, [refreshOrders]);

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
    const orderNumber = `DL-${now.getFullYear()}-${randomSuffix}`;
    const orderId = `bulk-${Date.now().toString(36)}-${randomSuffix}`;

    const created: BulkWholesaleOrder = {
      id: orderId,
      orderNumber,
      createdAtLabel: formatDateFromMs(now.getTime()),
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

    if (user?.uid && user.idToken) {
      firestoreSetDocRest(
        "dealerOrders",
        orderId,
        {
          orderCode: orderNumber,
          dealerId: user.uid,
          dealerName: input.dealerName,
          businessName: input.businessName,
          businessAddress: input.deliveryAddress,
          dealerPhone: user.phone ?? "",
          dealerEmail: user.email ?? "",
          items: mapped.map((m) => ({
            productId: m.productId,
            productName: m.productName,
            category: m.category,
            wholesalePrice: m.wholesaleUnitPrice,
            quantity: m.quantity,
            lineTotal: m.lineTotal,
          })),
          totalUnits,
          totalAmount,
          status: "Pending",
          paymentMethod: input.paymentMethod ?? "cod",
          paymentStatus: "Pending",
          createdAt: now,
          updatedAt: now,
        },
        user.idToken
      ).catch(() => {});
    }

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
    if (user?.idToken) {
      firestorePatchFieldsRest(
        "dealerOrders",
        orderId,
        { status: "Cancelled", updatedAt: new Date() },
        user.idToken
      ).catch(() => {});
    }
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
    const orderNumber = `AQP-${now.getFullYear()}-${randomSuffix}`;

    const newOrder: MobileCustomerOrder = {
      id: orderId,
      orderNumber,
      createdAtLabel: formatDateFromMs(now.getTime()),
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

    if (user?.uid && user.idToken) {
      firestoreSetDocRest(
        "orders",
        orderId,
        {
          userId: user.uid,
          customerEmail: user.email,
          orderNumber,
          items: mappedItems,
          subtotal,
          deliveryFee,
          totalAmount,
          shippingAddress: input.shippingAddress,
          paymentMethod: input.paymentMethod,
          paymentStatus: "Pending",
          status: "Pending",
          createdAt: now,
          updatedAt: now,
        },
        user.idToken
      ).catch(() => {});

      if (input.saveAddress) {
        firestorePatchFieldsRest(
          "users",
          user.uid,
          {
            phone: input.shippingAddress.phone,
            addressLine: input.shippingAddress.addressLine,
            city: input.shippingAddress.city,
            state: input.shippingAddress.state,
            pincode: input.shippingAddress.pincode,
            updatedAt: now,
          },
          user.idToken
        ).catch(() => {});
      }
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
    if (user?.idToken) {
      firestorePatchFieldsRest(
        "orders",
        orderId,
        { status: "Cancelled" },
        user.idToken
      ).catch(() => {});
    }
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
        isLoadingOrders,
        refreshOrders,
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
