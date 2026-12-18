/**
 * Reusable Cross-Platform Status & Confirmation Popup Modal (mobile-app)
 *
 * Renders AquaPure-themed success, error, info, and confirmation popups cleanly
 * across Android APK, Expo Go, iOS, and Web.
 */

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import {
  AQUAPURE_COLORS,
  AQUAPURE_RADIUS,
  AQUAPURE_SHADOW,
  AQUAPURE_SPACING,
} from "@/constants/aquapureTheme";

interface StatusPopupModalProps {
  visible: boolean;
  title: string;
  message: string;
  variant?: "success" | "error" | "info";
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

export function StatusPopupModal({
  visible,
  title,
  message,
  variant = "info",
  confirmLabel = "OK",
  cancelLabel,
  onConfirm,
  onCancel,
}: StatusPopupModalProps) {
  const iconConfig =
    variant === "success"
      ? {
          name: "checkmark-circle" as const,
          color: AQUAPURE_COLORS.success,
          bg: AQUAPURE_COLORS.successBackground,
        }
      : variant === "error"
        ? {
            name: "alert-circle" as const,
            color: AQUAPURE_COLORS.danger,
            bg: AQUAPURE_COLORS.dangerBackground,
          }
        : {
            name: "information-circle" as const,
            color: AQUAPURE_COLORS.primary,
            bg: AQUAPURE_COLORS.primaryLight,
          };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel ?? onConfirm}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.iconWrap, { backgroundColor: iconConfig.bg }]}>
            <Ionicons name={iconConfig.name} size={32} color={iconConfig.color} />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.actionsRow}>
            {cancelLabel && onCancel ? (
              <Pressable onPress={onCancel} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>{cancelLabel}</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={onConfirm}
              style={[
                styles.confirmBtn,
                variant === "error" && styles.confirmBtnDanger,
              ]}>
              <Text style={styles.confirmText}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: AQUAPURE_SPACING.xl,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: AQUAPURE_COLORS.secondary,
    borderRadius: AQUAPURE_RADIUS.lg,
    padding: AQUAPURE_SPACING.xl,
    alignItems: "center",
    ...AQUAPURE_SHADOW,
  },
  iconWrap: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: AQUAPURE_SPACING.md,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: AQUAPURE_COLORS.text,
    textAlign: "center",
  },
  message: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    color: AQUAPURE_COLORS.textMuted,
    textAlign: "center",
    marginBottom: AQUAPURE_SPACING.lg,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: AQUAPURE_RADIUS.md,
    borderWidth: 1,
    borderColor: AQUAPURE_COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "600",
    color: AQUAPURE_COLORS.text,
  },
  confirmBtn: {
    flex: 1,
    height: 44,
    borderRadius: AQUAPURE_RADIUS.md,
    backgroundColor: AQUAPURE_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmBtnDanger: {
    backgroundColor: AQUAPURE_COLORS.danger,
  },
  confirmText: {
    fontSize: 14,
    fontWeight: "700",
    color: AQUAPURE_COLORS.secondary,
  },
});
