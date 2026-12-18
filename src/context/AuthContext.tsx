/**
 * Authentication Context (mobile-app)
 *
 * Manages strictly separated Customer and Dealer authentication flows across
 * Expo Go, Android APKs, and Web, enforcing role isolation so Customer and
 * Dealer accounts never merge or cross into the wrong portal.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export type UserRole = "customer" | "dealer";
export type DealerApprovalStatus = "pending" | "approved" | "rejected" | null;

export interface MobileAuthUser {
  uid: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  dealerStatus: DealerApprovalStatus;
  businessName?: string;
  gstNumber?: string;
  businessAddress?: string;
  addressLine?: string;
  city?: string;
  state?: string;
  pincode?: string;
  idToken?: string;
  refreshToken?: string;
}

export interface RegisterMobileUserInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface ApplyDealerInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  businessName: string;
  gstNumber: string;
  businessAddress: string;
}

export interface UpdateProfileInput {
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  businessName?: string;
  gstNumber?: string;
  businessAddress?: string;
}

export interface AuthFeedbackState {
  title: string;
  message: string;
  variant: "success" | "info";
}

interface AuthContextValue {
  user: MobileAuthUser | null;
  isAuthenticated: boolean;
  authFeedback: AuthFeedbackState | null;
  clearAuthFeedback: () => void;
  showPaymentSuccessToast: () => void;
  signIn: (
    email: string,
    password: string,
    expectedRole?: UserRole
  ) => Promise<MobileAuthUser>;
  register: (input: RegisterMobileUserInput) => Promise<MobileAuthUser>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateProfileAndAddress: (input: UpdateProfileInput) => MobileAuthUser | null;
  applyAsDealer: (input: ApplyDealerInput) => Promise<MobileAuthUser>;
  updateDealerStatusLocal: (status: DealerApprovalStatus) => void;
  logout: () => void;
}

const DEFAULT_FIREBASE_PROJECT_ID = "waterpurifierapp-8af26";
const AUTH_SESSION_STORAGE_KEY = "aquapure_mobile_auth_session_v1";
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function persistMobileAuthUser(user: MobileAuthUser | null): Promise<void> {
  try {
    if (!user) {
      await AsyncStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    } else {
      await AsyncStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(user));
    }
  } catch {
    // Ignore storage write errors on constrained devices.
  }
}

function getRuntimeFirebaseConfig(): { apiKey: string; projectId: string } {
  const extraFirebase =
    (
      Constants.expoConfig?.extra as
        | { firebase?: Record<string, string | undefined> }
        | undefined
    )?.firebase ?? {};
  return {
    apiKey:
      process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim() ||
      extraFirebase.apiKey?.trim() ||
      "",
    projectId:
      process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
      extraFirebase.projectId?.trim() ||
      DEFAULT_FIREBASE_PROJECT_ID,
  };
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 15000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(
        "Request timed out while connecting to Firebase. Check your internet connection and try again."
      );
    }
    throw new Error(
      "Network error: Unable to reach Firebase Authentication. Please check your phone's internet connection."
    );
  } finally {
    clearTimeout(timer);
  }
}

function mapFirebaseAuthRestError(rawCode: string, fallback: string): string {
  const code = String(rawCode || "").toUpperCase();
  if (
    code.includes("INVALID_LOGIN_CREDENTIALS") ||
    code.includes("INVALID_PASSWORD") ||
    code.includes("EMAIL_NOT_FOUND")
  ) {
    return "Incorrect email or password. Please check your credentials and try again.";
  }
  if (code.includes("INVALID_EMAIL")) {
    return "Please enter a valid email address.";
  }
  if (code.includes("USER_DISABLED")) {
    return "This account has been disabled. Please contact AquaPure support.";
  }
  if (code.includes("TOO_MANY_ATTEMPTS_TRY_LATER")) {
    return "Too many failed login attempts. Please wait a few minutes and try again.";
  }
  if (code.includes("OPERATION_NOT_ALLOWED")) {
    return "Email/Password sign-in is not enabled for this Firebase project.";
  }
  if (
    code.includes("API_KEY_INVALID") ||
    code.includes("API_KEY_ANDROID_APP_RESTRICTED") ||
    code.includes("API_KEY_HTTP_REFERRER_BLOCKED")
  ) {
    return "Firebase API key configuration rejected this app. Verify Firebase key settings.";
  }
  if (code.includes("EMAIL_EXISTS")) {
    return "An account with this email already exists.";
  }
  if (code.includes("WEAK_PASSWORD")) {
    return "Password must be at least 6 characters.";
  }
  return rawCode || fallback;
}

function deriveDisplayNameFromEmail(email: string): string {
  const localPart = email.split("@")[0]?.trim() || "AquaPure Customer";
  const cleaned = localPart.replace(/[._-]+/g, " ").trim();
  if (!cleaned) return "AquaPure Customer";
  return cleaned
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

async function fetchUserMetaFromFirestoreRest(
  uid: string,
  idToken?: string
): Promise<(Partial<MobileAuthUser> & { rawRole?: string }) | null> {
  if (!idToken) return null;
  const { projectId } = getRuntimeFirebaseConfig();
  try {
    const response = await fetchWithTimeout(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        projectId
      )}/databases/(default)/documents/users/${encodeURIComponent(uid)}`,
      {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${idToken}`,
        },
      },
      10000
    );
    if (response.ok) {
      const payload = (await response.json()) as {
        fields?: Record<string, { stringValue?: string }>;
      };
      const f = payload.fields;
      if (f) {
        const rawRole = f.role?.stringValue?.trim().toLowerCase();
        const role: UserRole = rawRole === "dealer" ? "dealer" : "customer";
        const rawDealerStatus = f.dealerStatus?.stringValue?.trim().toLowerCase();
        const dealerStatus: DealerApprovalStatus =
          role === "dealer"
            ? rawDealerStatus === "approved" || rawDealerStatus === "rejected"
              ? rawDealerStatus
              : "pending"
            : null;

        return {
          rawRole,
          fullName:
            f.fullName?.stringValue ||
            f.fullname?.stringValue ||
            f.name?.stringValue ||
            f.dealerName?.stringValue,
          phone: f.phone?.stringValue,
          role,
          dealerStatus,
          businessName: f.businessName?.stringValue,
          gstNumber: f.gstNumber?.stringValue,
          businessAddress: f.businessAddress?.stringValue,
          addressLine: f.addressLine?.stringValue,
          city: f.city?.stringValue,
          state: f.state?.stringValue,
          pincode: f.pincode?.stringValue,
        };
      }
    }

    const appResponse = await fetchWithTimeout(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        projectId
      )}/databases/(default)/documents/dealerApplications/${encodeURIComponent(uid)}`,
      {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${idToken}`,
        },
      },
      8000
    );
    if (appResponse.ok) {
      const appPayload = (await appResponse.json()) as {
        fields?: Record<string, { stringValue?: string }>;
      };
      const af = appPayload.fields;
      if (af) {
        const appStatusRaw = af.status?.stringValue?.trim().toLowerCase();
        const dealerStatus: DealerApprovalStatus =
          appStatusRaw === "approved" || appStatusRaw === "rejected"
            ? appStatusRaw
            : "pending";
        return {
          rawRole: "dealer",
          fullName: af.dealerName?.stringValue,
          phone: af.phone?.stringValue,
          role: "dealer",
          dealerStatus,
          businessName: af.businessName?.stringValue,
          gstNumber: af.gstNumber?.stringValue,
          businessAddress: af.businessAddress?.stringValue,
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function createFirestoreDocRest(
  collectionPath: string,
  docId: string,
  idToken: string,
  fields: Record<string, { stringValue: string } | { nullValue: null }>
): Promise<void> {
  const { projectId } = getRuntimeFirebaseConfig();
  const updateMask = Object.keys(fields)
    .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
    .join("&");
  await fetchWithTimeout(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/(default)/documents/${collectionPath}/${encodeURIComponent(
      docId
    )}?${updateMask}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ fields }),
    },
    10000
  ).catch(() => {});
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<MobileAuthUser | null>(null);
  const userRef = useRef<MobileAuthUser | null>(null);
  userRef.current = user;
  const [authFeedback, setAuthFeedback] = useState<AuthFeedbackState | null>(
    null
  );
  const [registeredDirectory, setRegisteredDirectory] = useState<
    Record<string, MobileAuthUser>
  >({});

  function clearAuthFeedback() {
    setAuthFeedback(null);
  }

  function showPaymentSuccessToast() {
    setAuthFeedback({
      title: "Payment Successful",
      message: "",
      variant: "success",
    });
  }

  const { apiKey: firebaseApiKey } = getRuntimeFirebaseConfig();

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const raw = await AsyncStorage.getItem(AUTH_SESSION_STORAGE_KEY);
        if (!raw || cancelled || userRef.current) return;
        const saved = JSON.parse(raw) as MobileAuthUser;
        if (!saved?.uid || !saved?.email) return;

        setUser(saved);

        if (saved.refreshToken && firebaseApiKey) {
          const refreshResp = await fetchWithTimeout(
            `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(
              firebaseApiKey
            )}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(
                saved.refreshToken
              )}`,
            },
            8000
          ).catch(() => null);

          if (!refreshResp || !refreshResp.ok || cancelled) return;
          const tokenData = (await refreshResp.json()) as {
            id_token?: string;
            refresh_token?: string;
          };
          if (!tokenData.id_token || cancelled) return;

          const meta = await fetchUserMetaFromFirestoreRest(
            saved.uid,
            tokenData.id_token
          ).catch(() => null);
          if (cancelled) return;

          const refreshedUser: MobileAuthUser = {
            ...saved,
            idToken: tokenData.id_token,
            refreshToken: tokenData.refresh_token || saved.refreshToken,
            fullName: meta?.fullName || saved.fullName,
            phone: meta?.phone || saved.phone,
            role: meta?.role || saved.role,
            dealerStatus:
              (meta?.role || saved.role) === "dealer"
                ? meta?.dealerStatus ?? saved.dealerStatus ?? "pending"
                : null,
            businessName: meta?.businessName || saved.businessName,
            gstNumber: meta?.gstNumber || saved.gstNumber,
            businessAddress: meta?.businessAddress || saved.businessAddress,
            addressLine: meta?.addressLine || saved.addressLine,
            city: meta?.city || saved.city,
            state: meta?.state || saved.state,
            pincode: meta?.pincode || saved.pincode,
          };
          setUser(refreshedUser);
          persistMobileAuthUser(refreshedUser);
        }
      } catch {
        // Keep current state intact if storage fails.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [firebaseApiKey]);

  async function signIn(
    email: string,
    password: string,
    expectedRole: UserRole = "customer"
  ): Promise<MobileAuthUser> {
    const normalizedEmail = email.trim().toLowerCase();

    if (!firebaseApiKey) {
      throw new Error(
        "Firebase Authentication is not configured in this APK build (missing EXPO_PUBLIC_FIREBASE_API_KEY)."
      );
    }

    const response = await fetchWithTimeout(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(
        firebaseApiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalizedEmail,
          password,
          returnSecureToken: true,
        }),
      }
    );

    const data = (await response.json()) as {
      localId?: string;
      idToken?: string;
      refreshToken?: string;
      email?: string;
      displayName?: string;
      error?: { message?: string };
    };

    if (!response.ok || !data.localId || !data.idToken) {
      throw new Error(
        mapFirebaseAuthRestError(
          data.error?.message || "INVALID_LOGIN_CREDENTIALS",
          "Sign in failed. Please try again."
        )
      );
    }

    const firestoreMeta = await fetchUserMetaFromFirestoreRest(
      data.localId,
      data.idToken
    );

    if (firestoreMeta?.rawRole === "admin") {
      throw new Error(
        "Admin accounts must sign in through the AquaPure Admin Web Dashboard."
      );
    }

    const cached = registeredDirectory[normalizedEmail];
    const resolvedRole: UserRole =
      firestoreMeta?.role ?? cached?.role ?? expectedRole;

    if (resolvedRole !== expectedRole) {
      throw new Error(
        resolvedRole === "dealer"
          ? "This account is registered as a Dealer. Please switch to Dealer Login."
          : "This account is registered as a Customer. Please switch to Customer Login."
      );
    }

    const resolvedFullName =
      firestoreMeta?.fullName ||
      data.displayName ||
      cached?.fullName ||
      deriveDisplayNameFromEmail(normalizedEmail);

    if (!firestoreMeta && expectedRole === "customer") {
      await createFirestoreDocRest("users", data.localId, data.idToken, {
        uid: { stringValue: data.localId },
        name: { stringValue: resolvedFullName },
        fullName: { stringValue: resolvedFullName },
        email: { stringValue: data.email || normalizedEmail },
        role: { stringValue: "customer" },
        dealerStatus: { nullValue: null },
      });
    }

    const signedInUser: MobileAuthUser = {
      uid: data.localId,
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      email: data.email || normalizedEmail,
      fullName: resolvedFullName,
      phone: firestoreMeta?.phone || cached?.phone,
      role: resolvedRole,
      dealerStatus:
        resolvedRole === "dealer"
          ? firestoreMeta?.dealerStatus ?? cached?.dealerStatus ?? "pending"
          : null,
      businessName: firestoreMeta?.businessName || cached?.businessName,
      gstNumber: firestoreMeta?.gstNumber || cached?.gstNumber,
      businessAddress: firestoreMeta?.businessAddress || cached?.businessAddress,
      addressLine: firestoreMeta?.addressLine || cached?.addressLine,
      city: firestoreMeta?.city || cached?.city,
      state: firestoreMeta?.state || cached?.state,
      pincode: firestoreMeta?.pincode || cached?.pincode,
    };
    setRegisteredDirectory((prev) => ({
      ...prev,
      [normalizedEmail]: signedInUser,
    }));
    setUser(signedInUser);
    persistMobileAuthUser(signedInUser);
    return signedInUser;
  }

  async function register(
    input: RegisterMobileUserInput
  ): Promise<MobileAuthUser> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const trimmedName = input.fullName.trim();
    const trimmedPhone = input.phone.trim();

    if (!firebaseApiKey) {
      throw new Error(
        "Firebase Authentication is not configured in this APK build (missing EXPO_PUBLIC_FIREBASE_API_KEY)."
      );
    }

    const response = await fetchWithTimeout(
      `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(
        firebaseApiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalizedEmail,
          password: input.password,
          displayName: trimmedName,
          returnSecureToken: true,
        }),
      }
    );

    const data = (await response.json()) as {
      localId?: string;
      idToken?: string;
      refreshToken?: string;
      email?: string;
      error?: { message?: string };
    };

    if (!response.ok || !data.localId || !data.idToken) {
      throw new Error(
        mapFirebaseAuthRestError(
          data.error?.message || "",
          "Unable to create account right now."
        )
      );
    }

    await createFirestoreDocRest("users", data.localId, data.idToken, {
      uid: { stringValue: data.localId },
      name: { stringValue: trimmedName },
      fullName: { stringValue: trimmedName },
      email: { stringValue: data.email || normalizedEmail },
      phone: { stringValue: trimmedPhone },
      role: { stringValue: "customer" },
      dealerStatus: { nullValue: null },
    });

    const createdUser: MobileAuthUser = {
      uid: data.localId,
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      fullName: trimmedName,
      email: data.email || normalizedEmail,
      phone: trimmedPhone,
      role: "customer",
      dealerStatus: null,
    };
    setRegisteredDirectory((prev) => ({
      ...prev,
      [normalizedEmail]: createdUser,
    }));
    setUser(createdUser);
    persistMobileAuthUser(createdUser);
    return createdUser;
  }

  async function sendPasswordReset(email: string): Promise<void> {
    const normalizedEmail = email.trim().toLowerCase();
    if (!firebaseApiKey) {
      throw new Error(
        "Firebase Authentication is not configured in this APK build."
      );
    }

    const response = await fetchWithTimeout(
      `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${encodeURIComponent(
        firebaseApiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestType: "PASSWORD_RESET",
          email: normalizedEmail,
        }),
      }
    );

    if (!response.ok) {
      const data = (await response.json()) as { error?: { message?: string } };
      throw new Error(
        mapFirebaseAuthRestError(
          data.error?.message || "",
          "Unable to send password reset email."
        )
      );
    }
  }

  function updateProfileAndAddress(
    input: UpdateProfileInput
  ): MobileAuthUser | null {
    const nextBusinessName =
      input.businessName !== undefined
        ? input.businessName.trim()
        : user?.businessName;
    const nextGstNumber =
      input.gstNumber !== undefined ? input.gstNumber.trim() : user?.gstNumber;
    const nextBusinessAddress =
      input.businessAddress !== undefined
        ? input.businessAddress.trim()
        : user?.businessAddress;

    const nextUser: MobileAuthUser = {
      uid: user?.uid ?? `cust-${Date.now().toString(36)}`,
      email: user?.email ?? "customer@aquapure.in",
      role: user?.role ?? "customer",
      dealerStatus: user?.dealerStatus ?? null,
      businessName: nextBusinessName,
      gstNumber: nextGstNumber,
      businessAddress: nextBusinessAddress,
      idToken: user?.idToken,
      refreshToken: user?.refreshToken,
      fullName: input.fullName.trim(),
      phone: input.phone.trim(),
      addressLine: input.addressLine.trim(),
      city: input.city.trim(),
      state: input.state.trim(),
      pincode: input.pincode.trim(),
    };

    setUser(nextUser);
    persistMobileAuthUser(nextUser);
    setRegisteredDirectory((prev) => ({
      ...prev,
      [nextUser.email.toLowerCase()]: nextUser,
    }));

    if (nextUser.idToken && nextUser.uid) {
      const projectId =
        process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
        DEFAULT_FIREBASE_PROJECT_ID;
      const fields: Record<string, { stringValue: string }> = {
        name: { stringValue: nextUser.fullName },
        fullName: { stringValue: nextUser.fullName },
        phone: { stringValue: nextUser.phone ?? "" },
        addressLine: { stringValue: nextUser.addressLine ?? "" },
        city: { stringValue: nextUser.city ?? "" },
        state: { stringValue: nextUser.state ?? "" },
        pincode: { stringValue: nextUser.pincode ?? "" },
      };
      if (nextUser.role === "dealer") {
        fields.businessName = { stringValue: nextBusinessName ?? "" };
        fields.businessAddress = { stringValue: nextBusinessAddress ?? "" };
        if (nextGstNumber !== undefined) {
          fields.gstNumber = { stringValue: nextGstNumber };
        }
      }
      const updateMask = Object.keys(fields)
        .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
        .join("&");
      fetch(
        `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
          projectId
        )}/databases/(default)/documents/users/${encodeURIComponent(
          nextUser.uid
        )}?${updateMask}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${nextUser.idToken}`,
          },
          body: JSON.stringify({ fields }),
        }
      ).catch(() => {});
    }

    return nextUser;
  }

  async function applyAsDealer(input: ApplyDealerInput): Promise<MobileAuthUser> {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (!firebaseApiKey) {
      throw new Error(
        "Firebase Authentication is not configured in this APK build (missing EXPO_PUBLIC_FIREBASE_API_KEY)."
      );
    }

    const response = await fetchWithTimeout(
      `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(
        firebaseApiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalizedEmail,
          password: input.password,
          displayName: input.fullName.trim(),
          returnSecureToken: true,
        }),
      }
    );

    const data = (await response.json()) as {
      localId?: string;
      idToken?: string;
      refreshToken?: string;
      error?: { message?: string };
    };

    if (!response.ok || !data.localId || !data.idToken) {
      throw new Error(
        mapFirebaseAuthRestError(
          data.error?.message || "",
          "Unable to submit dealer application."
        )
      );
    }

    const uid = data.localId;
    const idToken = data.idToken;
    const cleanName = input.fullName.trim();
    const cleanPhone = input.phone.trim();
    const cleanBusinessName = input.businessName.trim();
    const cleanBusinessAddress = input.businessAddress.trim();

    await createFirestoreDocRest("users", uid, idToken, {
      uid: { stringValue: uid },
      name: { stringValue: cleanName },
      fullName: { stringValue: cleanName },
      email: { stringValue: normalizedEmail },
      phone: { stringValue: cleanPhone },
      businessName: { stringValue: cleanBusinessName },
      businessAddress: { stringValue: cleanBusinessAddress },
      role: { stringValue: "dealer" },
      dealerStatus: { stringValue: "pending" },
    });

    await createFirestoreDocRest("dealerApplications", uid, idToken, {
      uid: { stringValue: uid },
      dealerName: { stringValue: cleanName },
      email: { stringValue: normalizedEmail },
      phone: { stringValue: cleanPhone },
      businessName: { stringValue: cleanBusinessName },
      businessAddress: { stringValue: cleanBusinessAddress },
      status: { stringValue: "pending" },
    });

    const dealerUser: MobileAuthUser = {
      uid,
      idToken,
      refreshToken: data.refreshToken,
      fullName: cleanName,
      email: normalizedEmail,
      phone: cleanPhone,
      role: "dealer",
      dealerStatus: "pending",
      businessName: cleanBusinessName,
      gstNumber: input.gstNumber.trim().toUpperCase(),
      businessAddress: cleanBusinessAddress,
    };

    setRegisteredDirectory((prev) => ({
      ...prev,
      [normalizedEmail]: dealerUser,
    }));
    setUser(dealerUser);
    persistMobileAuthUser(dealerUser);
    return dealerUser;
  }

  function updateDealerStatusLocal(status: DealerApprovalStatus) {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, dealerStatus: status };
      persistMobileAuthUser(updated);
      setRegisteredDirectory((dir) => ({
        ...dir,
        [updated.email.toLowerCase()]: updated,
      }));
      return updated;
    });
  }

  function logout() {
    setAuthFeedback(null);
    persistMobileAuthUser(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        authFeedback,
        clearAuthFeedback,
        showPaymentSuccessToast,
        signIn,
        register,
        sendPasswordReset,
        updateProfileAndAddress,
        applyAsDealer,
        updateDealerStatusLocal,
        logout,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
