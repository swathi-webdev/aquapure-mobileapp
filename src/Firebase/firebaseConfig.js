/**
 * Firebase Runtime Configuration Helper (mobile-app)
 *
 * Reads public EXPO_PUBLIC_FIREBASE_* values from process.env (inlined by Expo/EAS)
 * with fallback to Constants.expoConfig.extra.firebase from app.config.js.
 */

import Constants from "expo-constants";

const extraFirebase =
  Constants.expoConfig &&
  Constants.expoConfig.extra &&
  Constants.expoConfig.extra.firebase
    ? Constants.expoConfig.extra.firebase
    : {};

export const firebaseConfig = {
  apiKey:
    (process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "").trim() ||
    String(extraFirebase.apiKey || "").trim(),
  authDomain:
    (process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "").trim() ||
    String(extraFirebase.authDomain || "").trim(),
  projectId:
    (process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "").trim() ||
    String(extraFirebase.projectId || "").trim(),
  storageBucket:
    (process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "").trim() ||
    String(extraFirebase.storageBucket || "").trim(),
  messagingSenderId:
    (process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "").trim() ||
    String(extraFirebase.messagingSenderId || "").trim(),
  appId:
    (process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "").trim() ||
    String(extraFirebase.appId || "").trim(),
};

export const missingFirebaseEnvKeys = Object.entries(firebaseConfig)
  .filter(([, value]) => !value || value.startsWith("YOUR_") || value.startsWith("your_"))
  .map(([key]) => key);

export const isFirebaseConfigured = missingFirebaseEnvKeys.length === 0;

export const firebaseConfigError = isFirebaseConfigured
  ? null
  : `Missing Firebase configuration keys (${missingFirebaseEnvKeys.join(", ")}). Rebuild the app with EXPO_PUBLIC_FIREBASE_* configured.`;

export const auth = null;
export const db = null;
