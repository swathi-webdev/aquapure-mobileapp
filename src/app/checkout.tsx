/**
 * Customer Checkout Screen (mobile-app)
 *
 * Collects or selects a delivery address (saved addresses + OpenStreetMap search/GPS),
 * validates form inputs and cart stock, summarizes cart items/quantities/totals,
 * creates an order in OrdersContext, and supports COD and Razorpay Test Mode checkout.
 */

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { AddressSearchPicker } from "@/components/aquapure/AddressSearchPicker";
import { ProductImage } from "@/components/aquapure/ProductImage";
import { RazorpayTestModal } from "@/components/aquapure/RazorpayTestModal";
import { EmptyState } from "@/components/aquapure/SectionAndEmpty";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import {
  calculateOrderDeliveryFee,
  useOrders,
  type MobileCustomerOrder,
  type PaymentMethod,
  type SavedDeliveryAddress,
} from "@/context/OrdersContext";
import { useServicesAndNotifications } from "@/context/ServiceContext";
import {
  isRazorpayBackendConfigured,
  startRazorpayTestCheckout,
} from "@/services/paymentService";
import {
  sanitizeNameInput,
  sanitizePhoneInput,
  sanitizePincodeInput,
  validatePersonName,
  validatePhoneNumber,
  validatePincode,
} from "@/services/validationHelper";

type CheckoutFieldKey =
  | "fullName"
  | "phone"
  | "address"
  | "pincode"
  | "city"
  | "state";

export default function CheckoutScreen() {
  const router = useRouter();
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const insets = useSafeAreaInsets();
  const { user, showPaymentSuccessToast } = useAuth();
  const { cartItems, cartSubtotal, clearCart, validateCartStock } = useCart();
  const { savedAddresses, placeOrder, markOrderPaid } = useOrders();
  const { addNotification } = useServicesAndNotifications();

  const initialAddress = savedAddresses[0];
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    initialAddress?.id ?? null
  );
  const [customerFullName, setCustomerFullName] = useState(
    user?.fullName || initialAddress?.fullName || ""
  );
  const [customerPhone, setCustomerPhone] = useState(
    user?.phone || initialAddress?.phone || ""
  );
  const [deliveryAddress, setDeliveryAddress] = useState(
    user?.addressLine || initialAddress?.addressLine || ""
  );
  const [deliveryPincode, setDeliveryPincode] = useState(
    user?.pincode || initialAddress?.pincode || ""
  );
  const [deliveryCity, setDeliveryCity] = useState(
    user?.city || initialAddress?.city || ""
  );
  const [deliveryState, setDeliveryState] = useState(
    user?.state || initialAddress?.state || ""
  );
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<PaymentMethod>("cod");
  const [shouldSaveAddress, setShouldSaveAddress] = useState(true);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<CheckoutFieldKey, string>>
  >({});

  const [inAppRazorpaySession, setInAppRazorpaySession] = useState<{
    order: MobileCustomerOrder;
    razorpayOrderId: string;
  } | null>(null);

  function clearFieldError(field: CheckoutFieldKey) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function applySavedAddress(address: SavedDeliveryAddress) {
    setSelectedAddressId(address.id);
    setCustomerFullName(sanitizeNameInput(address.fullName));
    setCustomerPhone(sanitizePhoneInput(address.phone));
    setDeliveryAddress(address.addressLine);
    setDeliveryPincode(sanitizePincodeInput(address.pincode));
    setDeliveryCity(sanitizeNameInput(address.city));
    setDeliveryState(sanitizeNameInput(address.state));
    setFieldErrors({});
    setErrorMessage(null);
  }

  const deliveryFee = calculateOrderDeliveryFee(cartSubtotal);
  const orderTotalAmount = cartSubtotal + deliveryFee;

  async function handlePlaceOrder() {
    setErrorMessage(null);

    const stockCheck = validateCartStock();
    if (!stockCheck.isValid) {
      setErrorMessage(stockCheck.message ?? "Please review cart stock.");
      return;
    }

    const nextFieldErrors: Partial<Record<CheckoutFieldKey, string>> = {};

    const nameErr = validatePersonName(customerFullName, "Full name");
    if (nameErr) nextFieldErrors.fullName = nameErr;

    const phoneErr = validatePhoneNumber(customerPhone);
    if (phoneErr) nextFieldErrors.phone = phoneErr;

    if (deliveryAddress.trim().length < 6) {
      nextFieldErrors.address = "Complete delivery address is required.";
    }

    const pincodeErr = validatePincode(deliveryPincode, true);
    if (pincodeErr) nextFieldErrors.pincode = pincodeErr;

    const cityErr = validatePersonName(deliveryCity, "City");
    if (cityErr) nextFieldErrors.city = cityErr;

    const stateErr = validatePersonName(deliveryState, "State");
    if (stateErr) nextFieldErrors.state = stateErr;

    const normalizedPhone = sanitizePhoneInput(customerPhone);
    const normalizedPincode = sanitizePincodeInput(deliveryPincode);

    setFieldErrors(nextFieldErrors);

    if (Object.keys(nextFieldErrors).length > 0) {
      const msg = "Please complete the highlighted required delivery fields.";
      setErrorMessage(msg);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }

    setIsPlacingOrder(true);
    try {
      const createdOrder = placeOrder({
        items: cartItems,
        shippingAddress: {
          fullName: customerFullName.trim(),
          phone: normalizedPhone,
          addressLine: deliveryAddress.trim(),
          pincode: normalizedPincode,
          city: deliveryCity.trim(),
          state: deliveryState.trim(),
        },
        paymentMethod: selectedPaymentMethod,
        saveAddress: shouldSaveAddress,
      });

      addNotification({
        type: "Order confirmation",
        title: `Order ${createdOrder.orderNumber} Placed`,
        message: `Order for ₹${createdOrder.totalAmount.toLocaleString("en-IN")} (${selectedPaymentMethod === "razorpay_pending" ? "Razorpay" : "Cash on Delivery"}) saved.`,
      });

      if (selectedPaymentMethod === "razorpay_pending") {
        const session = await startRazorpayTestCheckout({
          aquapureOrderId: createdOrder.id,
          orderNumber: createdOrder.orderNumber,
          amountInInr: createdOrder.totalAmount,
          customerName: customerFullName.trim(),
          customerEmail: user?.email || "customer@aquapure.in",
          customerPhone: normalizedPhone,
        });

        clearCart();

        if (session.mode === "backend" && session.checkoutUrl) {
          await Linking.openURL(session.checkoutUrl);
          router.replace({
            pathname: "/order/[id]",
            params: { id: createdOrder.id },
          });
          return;
        }

        setInAppRazorpaySession({
          order: createdOrder,
          razorpayOrderId: session.razorpayOrderId,
        });
        return;
      }

      clearCart();
      if (Platform.OS === "web") {
        router.replace({
          pathname: "/order/[id]",
          params: { id: createdOrder.id },
        });
        return;
      }

      Alert.alert(
        "Order Placed!",
        `Order ${createdOrder.orderNumber} has been placed (${createdOrder.status}).`,
        [
          {
            text: "Track Order",
            onPress: () =>
              router.replace({
                pathname: "/order/[id]",
                params: { id: createdOrder.id },
              }),
          },
        ]
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not place your order right now.";
      setErrorMessage(message);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    } finally {
      setIsPlacingOrder(false);
    }
  }

  const razorpayModal = (
    <RazorpayTestModal
      visible={Boolean(inAppRazorpaySession)}
      orderNumber={inAppRazorpaySession?.order.orderNumber ?? ""}
      amountInInr={inAppRazorpaySession?.order.totalAmount ?? 0}
      razorpayOrderId={inAppRazorpaySession?.razorpayOrderId ?? ""}
      customerName={
        inAppRazorpaySession?.order.shippingAddress.fullName ?? customerFullName
      }
      customerPhone={
        inAppRazorpaySession?.order.shippingAddress.phone ?? customerPhone
      }
      onSuccess={(razorpayPaymentId) => {
        if (!inAppRazorpaySession) return;
        const targetId = inAppRazorpaySession.order.id;
        markOrderPaid(targetId, {
          razorpayOrderId: inAppRazorpaySession.razorpayOrderId,
          razorpayPaymentId,
        });
        addNotification({
          type: "Order updates",
          title: `Payment Verified for ${inAppRazorpaySession.order.orderNumber}`,
          message: `Razorpay Payment ${razorpayPaymentId} completed.`,
        });
        setInAppRazorpaySession(null);
        showPaymentSuccessToast();
        router.replace({
          pathname: "/order/[id]",
          params: { id: targetId },
        });
      }}
      onDismiss={() => {
        if (!inAppRazorpaySession) return;
        const targetId = inAppRazorpaySession.order.id;
        setInAppRazorpaySession(null);
        showPaymentSuccessToast();
        router.replace({
          pathname: "/order/[id]",
          params: { id: targetId },
        });
      }}
    />
  );

  if (cartItems.length === 0 && !inAppRazorpaySession) {
    return (
      <SafeAreaView style={styles.emptySafeArea} edges={["bottom"]}>
        <EmptyState
          iconName="cart-outline"
          title="No Items for Checkout"
          message="Add water purifiers, filters, or spares to your cart first."
          buttonLabel="Browse Catalog"
          onPressButton={() => router.replace("/(tabs)/categories")}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flexOne}>
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={18} color={AQUAPURE_COLORS.danger} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Saved Delivery Addresses */}
          {savedAddresses.length > 0 ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Select Saved Address</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.savedAddressRow}>
                {savedAddresses.map((addr) => {
                  const active = selectedAddressId === addr.id;
                  return (
                    <Pressable
                      key={addr.id}
                      onPress={() => applySavedAddress(addr)}
                      style={[
                        styles.savedAddressChip,
                        active && styles.savedAddressChipActive,
                      ]}>
                      <View style={styles.savedAddressHeader}>
                        <Ionicons
                          name={active ? "checkmark-circle" : "location-outline"}
                          size={16}
                          color={active ? AQUAPURE_COLORS.primary : AQUAPURE_COLORS.textMuted}
                        />
                        <Text
                          style={[
                            styles.savedAddressLabel,
                            active && styles.savedAddressLabelActive,
                          ]}>
                          {addr.label}
                        </Text>
                      </View>
                      <Text numberOfLines={2} style={styles.savedAddressText}>
                        {addr.addressLine}, {addr.city} - {addr.pincode}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          {/* Delivery Address Form */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Delivery Details</Text>

            <AddressSearchPicker
              onSelectAddress={(selectedLocation) => {
                setSelectedAddressId(null);
                setDeliveryAddress(selectedLocation.addressLine);
                clearFieldError("address");
                if (selectedLocation.city) {
                  setDeliveryCity(sanitizeNameInput(selectedLocation.city));
                  clearFieldError("city");
                }
                if (selectedLocation.state) {
                  setDeliveryState(sanitizeNameInput(selectedLocation.state));
                  clearFieldError("state");
                }
                if (selectedLocation.pincode) {
                  setDeliveryPincode(sanitizePincodeInput(selectedLocation.pincode));
                  clearFieldError("pincode");
                }
              }}
            />

            <Text
              style={[
                styles.fieldLabel,
                fieldErrors.fullName && styles.fieldLabelError,
              ]}>
              Full Name *
            </Text>
            <TextInput
              value={customerFullName}
              onChangeText={(text) => {
                setSelectedAddressId(null);
                setCustomerFullName(sanitizeNameInput(text));
                clearFieldError("fullName");
              }}
              placeholder="Recipient full name (letters only)"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={[styles.input, fieldErrors.fullName && styles.inputError]}
            />
            {fieldErrors.fullName ? (
              <Text style={styles.fieldErrorText}>{fieldErrors.fullName}</Text>
            ) : null}

            <Text
              style={[
                styles.fieldLabel,
                fieldErrors.phone && styles.fieldLabelError,
              ]}>
              Phone Number *
            </Text>
            <TextInput
              value={customerPhone}
              onChangeText={(text) => {
                setSelectedAddressId(null);
                setCustomerPhone(sanitizePhoneInput(text));
                clearFieldError("phone");
              }}
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="10-digit mobile number"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={[styles.input, fieldErrors.phone && styles.inputError]}
            />
            {fieldErrors.phone ? (
              <Text style={styles.fieldErrorText}>{fieldErrors.phone}</Text>
            ) : null}

            <Text
              style={[
                styles.fieldLabel,
                fieldErrors.address && styles.fieldLabelError,
              ]}>
              Delivery Address *
            </Text>
            <TextInput
              value={deliveryAddress}
              onChangeText={(text) => {
                setSelectedAddressId(null);
                setDeliveryAddress(text);
                clearFieldError("address");
              }}
              multiline
              placeholder="House/Flat No., Street, Area, Landmark"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={[
                styles.input,
                styles.multilineInput,
                fieldErrors.address && styles.inputError,
              ]}
            />
            {fieldErrors.address ? (
              <Text style={styles.fieldErrorText}>{fieldErrors.address}</Text>
            ) : null}

            <View style={styles.twoColRow}>
              <View style={styles.halfCol}>
                <Text
                  style={[
                    styles.fieldLabel,
                    fieldErrors.pincode && styles.fieldLabelError,
                  ]}>
                  Pincode *
                </Text>
                <TextInput
                  value={deliveryPincode}
                  onChangeText={(text) => {
                    setSelectedAddressId(null);
                    setDeliveryPincode(sanitizePincodeInput(text));
                    clearFieldError("pincode");
                  }}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="600001"
                  placeholderTextColor={AQUAPURE_COLORS.textLight}
                  style={[styles.input, fieldErrors.pincode && styles.inputError]}
                />
                {fieldErrors.pincode ? (
                  <Text style={styles.fieldErrorText}>{fieldErrors.pincode}</Text>
                ) : null}
              </View>

              <View style={styles.halfCol}>
                <Text
                  style={[
                    styles.fieldLabel,
                    fieldErrors.city && styles.fieldLabelError,
                  ]}>
                  City *
                </Text>
                <TextInput
                  value={deliveryCity}
                  onChangeText={(text) => {
                    setSelectedAddressId(null);
                    setDeliveryCity(sanitizeNameInput(text));
                    clearFieldError("city");
                  }}
                  placeholder="City"
                  placeholderTextColor={AQUAPURE_COLORS.textLight}
                  style={[styles.input, fieldErrors.city && styles.inputError]}
                />
                {fieldErrors.city ? (
                  <Text style={styles.fieldErrorText}>{fieldErrors.city}</Text>
                ) : null}
              </View>
            </View>

            <Text
              style={[
                styles.fieldLabel,
                fieldErrors.state && styles.fieldLabelError,
              ]}>
              State *
            </Text>
            <TextInput
              value={deliveryState}
              onChangeText={(text) => {
                setSelectedAddressId(null);
                setDeliveryState(sanitizeNameInput(text));
                clearFieldError("state");
              }}
              placeholder="State (e.g. Tamil Nadu)"
              placeholderTextColor={AQUAPURE_COLORS.textLight}
              style={[styles.input, fieldErrors.state && styles.inputError]}
            />
            {fieldErrors.state ? (
              <Text style={styles.fieldErrorText}>{fieldErrors.state}</Text>
            ) : null}

            <Pressable
              onPress={() => setShouldSaveAddress((prev) => !prev)}
              style={styles.checkboxRow}>
              <Ionicons
                name={shouldSaveAddress ? "checkbox" : "square-outline"}
                size={20}
                color={AQUAPURE_COLORS.primary}
              />
              <Text style={styles.checkboxLabel}>
                Save this delivery address for future orders
              </Text>
            </Pressable>
          </View>

          {/* Payment Method Selection */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Payment Method</Text>

            <Pressable
              onPress={() => setSelectedPaymentMethod("cod")}
              style={[
                styles.paymentOption,
                selectedPaymentMethod === "cod" && styles.paymentOptionActive,
              ]}>
              <Ionicons
                name={
                  selectedPaymentMethod === "cod" ? "radio-button-on" : "radio-button-off"
                }
                size={20}
                color={AQUAPURE_COLORS.primary}
              />
              <View style={styles.paymentTextCol}>
                <Text style={styles.paymentTitle}>Cash on Delivery (COD)</Text>
                <Text style={styles.paymentSubtitle}>
                  Pay by cash or UPI when your AquaPure product arrives.
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => setSelectedPaymentMethod("razorpay_pending")}
              style={[
                styles.paymentOption,
                selectedPaymentMethod === "razorpay_pending" &&
                  styles.paymentOptionActive,
              ]}>
              <Ionicons
                name={
                  selectedPaymentMethod === "razorpay_pending"
                    ? "radio-button-on"
                    : "radio-button-off"
                }
                size={20}
                color={AQUAPURE_COLORS.primary}
              />
              <View style={styles.paymentTextCol}>
                <Text style={styles.paymentTitle}>
                  Razorpay Online Payment
                </Text>
                <Text style={styles.paymentSubtitle}>
                  Pay securely via UPI, Cards, or Netbanking.
                </Text>
              </View>
            </Pressable>
          </View>

          {/* Order Summary Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Order Summary</Text>

            {cartItems.map((item) => (
              <View key={item.product.id} style={styles.summaryItemRow}>
                <ProductImage
                  imageUrl={item.product.imageUrl}
                  localImage={item.product.localImage}
                  productName={item.product.name}
                  category={item.product.category}
                  style={styles.summaryThumb}
                  iconSize={18}
                  showCategoryBadge={false}
                />
                <View style={styles.summaryItemInfo}>
                  <Text numberOfLines={1} style={styles.summaryItemName}>
                    {item.product.name}
                  </Text>
                  <Text style={styles.summaryItemQty}>
                    Qty: {item.quantity} × ₹{item.product.price.toLocaleString("en-IN")}
                  </Text>
                </View>
                <Text style={styles.summaryItemPrice}>
                  ₹{(item.product.price * item.quantity).toLocaleString("en-IN")}
                </Text>
              </View>
            ))}

            <View style={styles.divider} />

            <View style={styles.summaryLine}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>
                ₹{cartSubtotal.toLocaleString("en-IN")}
              </Text>
            </View>
            <View style={styles.summaryLine}>
              <Text style={styles.summaryLabel}>Delivery Fee</Text>
              <Text style={styles.summaryValue}>
                {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
              </Text>
            </View>
            <View style={[styles.summaryLine, styles.totalLine]}>
              <Text style={styles.totalLabel}>Total Payable</Text>
              <Text style={styles.totalValue}>
                ₹{orderTotalAmount.toLocaleString("en-IN")}
              </Text>
            </View>
          </View>
        </ScrollView>

        <View
          style={[
            styles.footerBar,
            { paddingBottom: Math.max(insets.bottom, 12) + 4 },
          ]}>
          <Pressable
            onPress={handlePlaceOrder}
            disabled={isPlacingOrder}
            style={[styles.placeOrderBtn, isPlacingOrder && styles.disabledBtn]}>
            {isPlacingOrder ? (
              <ActivityIndicator size="small" color={AQUAPURE_COLORS.secondary} />
            ) : (
              <Text style={styles.placeOrderBtnText}>
                {selectedPaymentMethod === "razorpay_pending"
                  ? `Pay with Razorpay • ₹${orderTotalAmount.toLocaleString("en-IN")}`
                  : `Place Order • ₹${orderTotalAmount.toLocaleString("en-IN")}`}
              </Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {razorpayModal}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
  },
  emptySafeArea: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
    justifyContent: "center",
    padding: AQUAPURE_SPACING.lg,
  },
  scrollContent: {
    padding: AQUAPURE_SPACING.lg,
    paddingBottom: AQUAPURE_SPACING.xxl,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: AQUAPURE_COLORS.dangerBackground,
    borderRadius: AQUAPURE_RADIUS.md,
    padding: AQUAPURE_SPACING.md,
    marginBottom: AQUAPURE_SPACING.md,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.danger,
  },
  card: {
    backgroundColor: AQUAPURE_COLORS.cardBackground,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.md,
    marginBottom: AQUAPURE_SPACING.md,
    ...AQUAPURE_SHADOW,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    marginBottom: AQUAPURE_SPACING.sm,
  },
  savedAddressRow: {
    gap: 10,
    paddingVertical: 2,
  },
  savedAddressChip: {
    width: 220,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    borderRadius: AQUAPURE_RADIUS.md,
    padding: AQUAPURE_SPACING.sm,
    backgroundColor: AQUAPURE_COLORS.secondary,
  },
  savedAddressChipActive: {
    borderColor: AQUAPURE_COLORS.primary,
    backgroundColor: AQUAPURE_COLORS.primaryLight,
  },
  savedAddressHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  savedAddressLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  savedAddressLabelActive: {
    color: AQUAPURE_COLORS.primaryDark,
  },
  savedAddressText: {
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
    lineHeight: 16,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    marginTop: 10,
    marginBottom: 4,
  },
  fieldLabelError: {
    color: AQUAPURE_COLORS.danger,
  },
  input: {
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    borderRadius: AQUAPURE_RADIUS.sm,
    backgroundColor: AQUAPURE_COLORS.secondary,
    paddingHorizontal: AQUAPURE_SPACING.sm,
    paddingVertical: 10,
    fontSize: 14,
    color: AQUAPURE_COLORS.text,
  },
  multilineInput: {
    minHeight: 68,
    textAlignVertical: "top",
  },
  inputError: {
    borderColor: AQUAPURE_COLORS.danger,
    backgroundColor: AQUAPURE_COLORS.dangerBackground,
  },
  fieldErrorText: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: "600",
    color: AQUAPURE_COLORS.danger,
  },
  twoColRow: {
    flexDirection: "row",
    gap: 10,
  },
  halfCol: {
    flex: 1,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: AQUAPURE_SPACING.md,
  },
  checkboxLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.text,
  },
  paymentOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: AQUAPURE_SPACING.sm,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    borderRadius: AQUAPURE_RADIUS.md,
    marginBottom: 10,
  },
  paymentOptionActive: {
    borderColor: AQUAPURE_COLORS.primary,
    backgroundColor: AQUAPURE_COLORS.primaryLight,
  },
  paymentTextCol: {
    flex: 1,
  },
  paymentTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  paymentSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
  },
  summaryItemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  summaryThumb: {
    width: 44,
    height: 44,
    borderRadius: AQUAPURE_RADIUS.sm,
  },
  summaryItemInfo: {
    flex: 1,
  },
  summaryItemName: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.text,
  },
  summaryItemQty: {
    marginTop: 2,
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
  },
  summaryItemPrice: {
    fontSize: 13,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  divider: {
    height: 1,
    backgroundColor: AQUAPURE_COLORS.border,
    marginVertical: AQUAPURE_SPACING.sm,
  },
  summaryLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 13,
    color: AQUAPURE_COLORS.textMuted,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: "600",
    color: AQUAPURE_COLORS.text,
  },
  totalLine: {
    marginTop: 4,
    marginBottom: 0,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  totalValue: {
    fontSize: 17,
    fontWeight: "800",
    color: AQUAPURE_COLORS.primary,
  },
  footerBar: {
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderTopWidth: 1,
    borderTopColor: AQUAPURE_COLORS.border,
    paddingHorizontal: AQUAPURE_SPACING.lg,
    paddingTop: AQUAPURE_SPACING.md,
  },
  placeOrderBtn: {
    height: 50,
    borderRadius: AQUAPURE_RADIUS.md,
    backgroundColor: AQUAPURE_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  placeOrderBtnText: {
    fontSize: 15,
    fontWeight: "700",
    color: AQUAPURE_COLORS.secondary,
  },
  disabledBtn: {
    opacity: 0.7,
  },
});
