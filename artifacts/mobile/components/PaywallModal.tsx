import * as Haptics from "expo-haptics";
import React from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { usePremium } from "@/hooks/usePremium";
import { useColors } from "@/hooks/useColors";

interface PaywallModalProps {
  visible: boolean;
  onClose: () => void;
}

const PERKS = [
  { icon: "∞", label: "Unlimited stories & chapters" },
  { icon: "✦", label: "Saga mode — link stories into series" },
  { icon: "♥", label: "Highlights & favorites across all stories" },
  { icon: "🎙", label: "Live narrator & audio playback" },
];

export function PaywallModal({ visible, onClose }: PaywallModalProps) {
  const colors = useColors();
  const { unlock } = usePremium();

  const handleUnlock = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await unlock();
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>

          <View style={[styles.badge, { backgroundColor: colors.gold + "22", borderColor: colors.goldDim }]}>
            <Text style={[styles.badgeText, { color: colors.gold }]}>✦ LITERO PREMIUM</Text>
          </View>

          <Text style={[styles.headline, { color: colors.foreground }]}>
            Your story doesn't end here.
          </Text>
          <Text style={[styles.sub, { color: colors.mutedForeground }]}>
            Unlock the full experience — unlimited creation, no limits on heat, no cliffhangers.
          </Text>

          <View style={styles.perks}>
            {PERKS.map((p) => (
              <View key={p.label} style={[styles.perk, { borderBottomColor: colors.border }]}>
                <Text style={[styles.perkIcon, { color: colors.gold }]}>{p.icon}</Text>
                <Text style={[styles.perkLabel, { color: colors.foreground }]}>{p.label}</Text>
              </View>
            ))}
          </View>

          <View style={[styles.priceRow, { backgroundColor: colors.muted, borderRadius: 12 }]}>
            <Text style={[styles.price, { color: colors.foreground }]}>$9.99</Text>
            <Text style={[styles.pricePer, { color: colors.mutedForeground }]}> / month</Text>
          </View>

          <Pressable
            onPress={handleUnlock}
            style={({ pressed }) => [
              styles.cta,
              { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 },
            ]}
          >
            <Text style={[styles.ctaText, { color: colors.primaryForeground }]}>
              Unlock Litero Premium
            </Text>
          </Pressable>

          <Pressable onPress={onClose} style={styles.dismiss}>
            <Text style={[styles.dismissText, { color: colors.mutedForeground }]}>
              Maybe later
            </Text>
          </Pressable>

        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.75)",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 28,
    paddingBottom: 40,
    gap: 16,
    alignItems: "center",
  },
  badge: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  badgeText: { fontSize: 11, letterSpacing: 2, fontFamily: "Inter_600SemiBold" },
  headline: { fontSize: 26, fontFamily: "Inter_700Bold", textAlign: "center", lineHeight: 34 },
  sub: { fontSize: 14, lineHeight: 22, textAlign: "center" },

  perks: { alignSelf: "stretch", gap: 0 },
  perk: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  perkIcon: { fontSize: 18, width: 26, textAlign: "center" },
  perkLabel: { fontSize: 15, fontFamily: "Inter_500Medium", flex: 1 },

  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    paddingHorizontal: 24,
    paddingVertical: 14,
    alignSelf: "center",
  },
  price: { fontSize: 32, fontFamily: "Inter_700Bold" },
  pricePer: { fontSize: 15 },

  cta: {
    alignSelf: "stretch",
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
  },
  ctaText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },

  dismiss: { paddingVertical: 8 },
  dismissText: { fontSize: 14 },
});
