/**
 * Notifications Screen (mobile-app)
 *
 * Displays live AquaPure order confirmations, order status updates,
 * service booking notifications, and promotional alerts with read tracking.
 */

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { EmptyState } from "@/components/aquapure/SectionAndEmpty";
import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";
import { useServicesAndNotifications } from "@/context/ServiceContext";
import type { SampleNotification } from "@/data/catalogData";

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
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useServicesAndNotifications();

  return (
    <View style={styles.screen}>
      {unreadCount > 0 ? (
        <View style={styles.headerActionBar}>
          <Text style={styles.unreadSummary}>{unreadCount} unread alert(s)</Text>
          <Pressable onPress={markAllNotificationsRead} style={styles.markAllBtn}>
            <Text style={styles.markAllText}>Mark All Read</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <EmptyState
            iconName="notifications-off-outline"
            title="No Notifications Yet"
            message="Order confirmations and service technician updates will appear here."
          />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => markNotificationRead(item.id)}
            style={[styles.card, !item.isRead && styles.unreadCard]}>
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
          </Pressable>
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
  headerActionBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: AQUAPURE_SPACING.lg,
    paddingTop: AQUAPURE_SPACING.md,
  },
  unreadSummary: {
    fontSize: 12,
    fontWeight: "600",
    color: AQUAPURE_COLORS.textMuted,
  },
  markAllBtn: {
    backgroundColor: AQUAPURE_COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: AQUAPURE_RADIUS.full,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: "700",
    color: AQUAPURE_COLORS.primary,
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
    alignItems: "center",
    marginBottom: 4,
  },
  typeLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: AQUAPURE_COLORS.primary,
    textTransform: "uppercase",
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
    marginTop: 3,
    lineHeight: 17,
  },
});
