/**
 * Authentication Context (mobile-app)
 *
 * Manages strictly separated Customer and Dealer authentication flows across
 * Expo Go, Android APKs, and Web, enforcing role isolation so Customer and
 * Dealer accounts never merge or cross into the wrong portal.
 */

import React, { createContext, useContext, useState } from "react";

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

interface AuthContextValue {
  user: MobileAuthUser | null;
  isAuthenticated: boolean;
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
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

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
): Promise<Partial<MobileAuthUser> | null> {
  if (!idToken) return null;
  const projectId =
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    DEFAULT_FIREBASE_PROJECT_ID;
  try {
    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        projectId
      )}/databases/(default)/documents/users/${encodeURIComponent(uid)}`,
      {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${idToken}`,
        },
      }
    );
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      fields?: Record<string, { stringValue?: string }>;
    };
    const f = payload.fields;
    if (!f) return null;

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
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<MobileAuthUser | null>(null);
  const [registeredDirectory, setRegisteredDirectory] = useState<
    Record<string, MobileAuthUser>
  >({});

  const firebaseApiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim() || "";

  async function signIn(
    email: string,
    password: string,
    expectedRole: UserRole = "customer"
  ): Promise<MobileAuthUser> {
    const normalizedEmail = email.trim().toLowerCase();

    if (firebaseApiKey) {
      const response = await fetch(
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
        email?: string;
        displayName?: string;
        error?: { message?: string };
      };

      if (!response.ok || !data.localId) {
        const code = data.error?.message || "INVALID_LOGIN_CREDENTIALS";
        if (
          code.includes("INVALID_LOGIN_CREDENTIALS") ||
          code.includes("INVALID_PASSWORD")
        ) {
          throw new Error("Invalid email or password. Please try again.");
        }
        if (code.includes("EMAIL_NOT_FOUND")) {
          throw new Error("No account found for this email address.");
        }
        throw new Error(data.error?.message || "Sign in failed. Please try again.");
      }

      const firestoreMeta = await fetchUserMetaFromFirestoreRest(
        data.localId,
        data.idToken
      );
      const cached = registeredDirectory[normalizedEmail];
      const resolvedRole: UserRole =
        firestoreMeta?.role ?? cached?.role ?? expectedRole;

      if (resolvedRole !== expectedRole) {
        throw new Error(
          resolvedRole === "dealer"
            ? "This account is registered as a Dealer. Please use Dealer Login."
            : "This account is a Customer account. Please use Customer Login."
        );
      }

      const signedInUser: MobileAuthUser = {
        uid: data.localId,
        idToken: data.idToken,
        email: data.email || normalizedEmail,
        fullName:
          firestoreMeta?.fullName ||
          data.displayName ||
          cached?.fullName ||
          deriveDisplayNameFromEmail(normalizedEmail),
        phone: firestoreMeta?.phone || cached?.phone,
        role: resolvedRole,
        dealerStatus:
          resolvedRole === "dealer"
            ? firestoreMeta?.dealerStatus ?? cached?.dealerStatus ?? "approved"
            : null,
        businessName: firestoreMeta?.businessName || cached?.businessName,
        gstNumber: cached?.gstNumber,
        businessAddress: firestoreMeta?.businessAddress || cached?.businessAddress,
        addressLine: firestoreMeta?.addressLine || cached?.addressLine,
        city: firestoreMeta?.city || cached?.city,
        state: firestoreMeta?.state || cached?.state,
        pincode: firestoreMeta?.pincode || cached?.pincode,
      };
      setUser(signedInUser);
      return signedInUser;
    }

    const existing = registeredDirectory[normalizedEmail];
    if (existing && existing.role !== expectedRole) {
      throw new Error(
        existing.role === "dealer"
          ? "This email is registered as a Dealer. Please sign in under Dealer Login."
          : "This email is registered as a Customer. Please sign in under Customer Login."
      );
    }

    const signedInUser: MobileAuthUser = existing ?? {
      uid: `${expectedRole}-${Date.now().toString(36)}`,
      fullName: deriveDisplayNameFromEmail(normalizedEmail),
      email: normalizedEmail,
      role: expectedRole,
      dealerStatus: expectedRole === "dealer" ? "approved" : null,
      businessName:
        expectedRole === "dealer" ? "AquaPure Partner Dealership" : undefined,
    };

    setRegisteredDirectory((prev) => ({
      ...prev,
      [normalizedEmail]: signedInUser,
    }));
    setUser(signedInUser);
    return signedInUser;
  }

  async function register(
    input: RegisterMobileUserInput
  ): Promise<MobileAuthUser> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const trimmedName = input.fullName.trim();
    const trimmedPhone = input.phone.trim();

    if (registeredDirectory[normalizedEmail]?.role === "dealer") {
      throw new Error(
        "This email is already registered as a Dealer. Please use Dealer Login or a different email for Customer registration."
      );
    }

    if (firebaseApiKey) {
      const response = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(
          firebaseApiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: normalizedEmail,
            password: input.password,
            returnSecureToken: true,
          }),
        }
      );

      const data = (await response.json()) as {
        localId?: string;
        idToken?: string;
        email?: string;
        error?: { message?: string };
      };

      if (!response.ok || !data.localId) {
        const code = data.error?.message || "";
        if (code.includes("EMAIL_EXISTS")) {
          throw new Error("An account with this email already exists.");
        }
        throw new Error(code || "Unable to create account right now.");
      }

      const createdUser: MobileAuthUser = {
        uid: data.localId,
        idToken: data.idToken,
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
      return createdUser;
    }

    const createdUser: MobileAuthUser = {
      uid: `cust-${Date.now().toString(36)}`,
      fullName: trimmedName,
      email: normalizedEmail,
      phone: trimmedPhone,
      role: "customer",
      dealerStatus: null,
    };
    setRegisteredDirectory((prev) => ({
      ...prev,
      [normalizedEmail]: createdUser,
    }));
    setUser(createdUser);
    return createdUser;
  }

  async function sendPasswordReset(email: string): Promise<void> {
    const normalizedEmail = email.trim().toLowerCase();
    if (!firebaseApiKey) {
      return;
    }

    const response = await fetch(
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
      const code = data.error?.message || "";
      if (code.includes("EMAIL_NOT_FOUND")) {
        throw new Error("No registered account matches this email address.");
      }
      throw new Error(code || "Unable to send password reset email.");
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
      fullName: input.fullName.trim(),
      phone: input.phone.trim(),
      addressLine: input.addressLine.trim(),
      city: input.city.trim(),
      state: input.state.trim(),
      pincode: input.pincode.trim(),
    };

    setUser(nextUser);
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
    if (registeredDirectory[normalizedEmail]?.role === "customer") {
      throw new Error(
        "This email is already used for a Customer account. Please apply with a separate business email for your Dealer login."
      );
    }

    let uid = `dealer-${Date.now().toString(36)}`;
    let idToken: string | undefined;

    if (firebaseApiKey) {
      const response = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(
          firebaseApiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: normalizedEmail,
            password: input.password,
            returnSecureToken: true,
          }),
        }
      );

      const data = (await response.json()) as {
        localId?: string;
        idToken?: string;
        error?: { message?: string };
      };

      if (!response.ok || !data.localId) {
        const code = data.error?.message || "";
        if (code.includes("EMAIL_EXISTS")) {
          throw new Error("An account with this dealer email already exists.");
        }
        throw new Error(code || "Unable to submit dealer application.");
      }

      uid = data.localId;
      idToken = data.idToken;
    }

    const dealerUser: MobileAuthUser = {
      uid,
      idToken,
      fullName: input.fullName.trim(),
      email: normalizedEmail,
      phone: input.phone.trim(),
      role: "dealer",
      dealerStatus: "approved",
      businessName: input.businessName.trim(),
      gstNumber: input.gstNumber.trim().toUpperCase(),
      businessAddress: input.businessAddress.trim(),
    };

    setRegisteredDirectory((prev) => ({
      ...prev,
      [normalizedEmail]: dealerUser,
    }));
    setUser(dealerUser);
    return dealerUser;
  }

  function updateDealerStatusLocal(status: DealerApprovalStatus) {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, dealerStatus: status };
      setRegisteredDirectory((dir) => ({
        ...dir,
        [updated.email.toLowerCase()]: updated,
      }));
      return updated;
    });
  }

  function logout() {
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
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
