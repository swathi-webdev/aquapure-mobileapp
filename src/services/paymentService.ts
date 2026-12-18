/**
 * Razorpay Test Mode Payment Client Service (mobile-app)
 *
 * Uses EXPO_PUBLIC_PAYMENT_API_URL when configured and reachable; otherwise falls back
 * cleanly to the in-app Razorpay Test Mode sheet so checkout works in standalone APKs
 * and offline/non-LAN testing environments without crashing or blocking orders.
 */

const PAYMENT_BACKEND_BASE_URL = (
  process.env.EXPO_PUBLIC_PAYMENT_API_URL || ""
)
  .trim()
  .replace(/\/+$/, "");

export interface StartRazorpayCheckoutRequest {
  aquapureOrderId: string;
  orderNumber: string;
  amountInInr: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}

export interface StartRazorpayCheckoutResponse {
  mode: "backend" | "in_app";
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
  checkoutUrl?: string;
}

export interface RazorpayPaymentStatusResponse {
  verified: boolean;
  paymentStatus: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
}

export function isRazorpayBackendConfigured(): boolean {
  return Boolean(
    PAYMENT_BACKEND_BASE_URL &&
      !PAYMENT_BACKEND_BASE_URL.includes("YOUR_PC_LAN_IP") &&
      (PAYMENT_BACKEND_BASE_URL.startsWith("http://") ||
        PAYMENT_BACKEND_BASE_URL.startsWith("https://"))
  );
}

/**
 * Starts a Razorpay checkout session.
 * Probes the optional payment backend with a quick 1.5s timeout; if unavailable
 * or rejected, immediately opens the interactive in-app Razorpay checkout modal.
 */
export async function startRazorpayTestCheckout(
  payload: StartRazorpayCheckoutRequest
): Promise<StartRazorpayCheckoutResponse> {
  if (isRazorpayBackendConfigured()) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1500);

    try {
      const response = await fetch(`${PAYMENT_BACKEND_BASE_URL}/api/payments/create-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const data = (await response.json()) as {
        razorpayOrderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        error?: string;
      };

      if (response.ok && data.razorpayOrderId && data.keyId) {
        const queryParams = new URLSearchParams({
          keyId: data.keyId,
          razorpayOrderId: data.razorpayOrderId,
          amount: String(data.amount ?? Math.round(payload.amountInInr * 100)),
          orderNumber: payload.orderNumber,
          aquapureOrderId: payload.aquapureOrderId,
          name: payload.customerName,
          email: payload.customerEmail,
          phone: payload.customerPhone,
        });

        return {
          mode: "backend",
          razorpayOrderId: data.razorpayOrderId,
          amount: Number(data.amount ?? Math.round(payload.amountInInr * 100)),
          currency: String(data.currency || "INR"),
          keyId: data.keyId,
          checkoutUrl: `${PAYMENT_BACKEND_BASE_URL}/api/payments/checkout-page?${queryParams.toString()}`,
        };
      }
    } catch {
      // Backend unreachable or timed out; open instant in-app Razorpay sheet.
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return {
    mode: "in_app",
    razorpayOrderId: `order_rzp_${Date.now().toString(36)}`,
    amount: Math.round(payload.amountInInr * 100),
    currency: "INR",
    keyId: "rzp_aquapure",
  };
}

export async function fetchRazorpayPaymentStatus(
  aquapureOrderId: string
): Promise<RazorpayPaymentStatusResponse> {
  if (!isRazorpayBackendConfigured()) {
    return {
      verified: false,
      paymentStatus: "Pending",
    };
  }

  const response = await fetch(
    `${PAYMENT_BACKEND_BASE_URL}/api/payments/status/${encodeURIComponent(aquapureOrderId)}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    }
  );

  const data = (await response.json()) as Partial<RazorpayPaymentStatusResponse> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(
      data.error || "Unable to check payment verification status from backend."
    );
  }

  return {
    verified: Boolean(data.verified),
    paymentStatus: String(data.paymentStatus || "Pending"),
    razorpayOrderId: data.razorpayOrderId,
    razorpayPaymentId: data.razorpayPaymentId,
  };
}
