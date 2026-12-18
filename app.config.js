/**
 * Dynamic Expo Configuration (mobile-app)
 *
 * Exposes public EXPO_PUBLIC_FIREBASE_* values loaded from mobile-app/.env or
 * eas.json build env into expoConfig.extra.firebase so standalone Android APKs
 * and Expo Go always have Firebase Web config available at runtime.
 */

module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...(config.extra || {}),
    firebase: {
      apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim() || "",
      authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || "",
      projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() || "",
      storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || "",
      messagingSenderId:
        process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || "",
      appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim() || "",
    },
  },
});
