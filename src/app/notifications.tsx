/**
 * Notifications Screen (Stage 1 UI Preview)
 *
 * Displays customer notifications grouped by Order confirmation,
 * Order updates, Service updates, and Promotional notifications.
 * Live Firestore & FCM push notifications will be wired in Stage 4.
 */

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";

import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import {
  SAMPLE_NOTIFICATIONS,
  type SampleNotification,
} from "@/data/catalogData";

const NOTIFICATION_ICONS: Record<
  SampleNotification["type"],
  keyof typeof Ionicons.glyphMap
> = {
  "Order confirmation": "checkmark-circle-outline",
  "Order updates": "cube-outline",
  "Service updates": "build-outline",
  "Promotional notifications": "pricetag-outline",
};

export default function NotificationsScreen() {
  return (
    <View style={styles.screen}>
      <FlatList
        data={SAMPLE_NOTIFICATIONS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={[styles.card, !item.isRead && styles.unreadCard]}>
            <View style={styles.iconCircle}>
              <Ionicons
                name={NOTIFICATION_ICONS[item.type]}
                size={20}
                color={AQUAPURE_COLORS.primary}
              />
            </View>
            <View style={styles.textCol}>
              <View style={styles.topRow}>
                <Text style={styles.typeLabel}>{item.type}</Text>
                <Text style={styles.timeText}>{item.timestamp}</Text>
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.message}>{item.message}</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AQUAPURE_COLORS.background,
  },
  listContent: {
    padding: AQUAPURE_SPACING.lg,
  },
  card: {
    flexDirection: "row",
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.md,
    marginBottom: AQUAPURE_SPACING.md,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    ...AQUAPURE_SHADOW,
  },
  unreadCard: {
    borderColor: AQUAPURE_COLORS.accent,
    backgroundColor: "#F7FCFC",
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: AQUAPURE_COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: AQUAPURE_SPACING.md,
  },
  textCol: {
    flex: 1,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  typeLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: AQUAPURE_COLORS.accent,
  },
  timeText: {
    fontSize: 11,
    color: AQUAPURE_COLORS.textLight,
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
  },
  message: {
    fontSize: 12,
    color: AQUAPURE_COLORS.textMuted,
    marginTop: 4,
    lineHeight: 17,
  },
});
