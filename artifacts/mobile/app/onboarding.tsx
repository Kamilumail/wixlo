import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTasteProfile } from "@/context/TasteProfileContext";
import { useColors } from "@/hooks/useColors";

const TROPES = [
  { label: "Forbidden", emoji: "🔒" },
  { label: "Enemies to Lovers", emoji: "⚔️" },
  { label: "Power Imbalance", emoji: "👑" },
  { label: "Second Chance", emoji: "🔄" },
  { label: "Dark Romance", emoji: "🌑" },
  { label: "Slow Burn", emoji: "🕯️" },
  { label: "Instant Heat", emoji: "🔥" },
  { label: "Taboo", emoji: "⛔" },
  { label: "Office Romance", emoji: "💼" },
  { label: "Royal / Noble", emoji: "⚜️" },
];

const INTENSITIES = [
  { value: 10, label: "Steamy", desc: "Suggestive and tension-filled, fade-to-black" },
  { value: 35, label: "Heated", desc: "Bold and passionate, some explicit content" },
  { value: 60, label: "Sensual", desc: "Explicitly sensual, detailed scenes" },
  { value: 80, label: "Explicit", desc: "Very graphic, nothing left to imagination" },
  { value: 100, label: "Unfiltered", desc: "Maximum intensity, no limits" },
];

const STYLES = [
  { key: "Literary" as const, emoji: "📖", desc: "Layered prose, introspective — like Anaïs Nin" },
  { key: "Pulpy" as const, emoji: "⚡", desc: "Fast, visceral, immediate — pure heat" },
  { key: "Cinematic" as const, emoji: "🎬", desc: "Scene-driven, visual, dialogue-rich" },
];

const STEPS = [
  { title: "What draws you in?", sub: "Pick exactly 3 tropes that excite you most" },
  { title: "How intense?", sub: "Set the heat level for your stories" },
  { title: "Writing style", sub: "How should your stories feel on the page?" },
];

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { saveProfile, hasOnboarded } = useTasteProfile();

  const [step, setStep] = useState(0);
  const [selectedTropes, setSelectedTropes] = useState<string[]>([]);
  const [intensity, setIntensity] = useState(35);
  const [style, setStyle] = useState<"Literary" | "Pulpy" | "Cinematic" | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const toggleTrope = (t: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTropes((prev) => {
      if (prev.includes(t)) return prev.filter((x) => x !== t);
      if (prev.length >= 3) return [...prev.slice(1), t];
      return [...prev, t];
    });
  };

  const canAdvance =
    step === 0 ? selectedTropes.length === 3 :
    step === 1 ? true :
    style !== null;

  const advance = async () => {
    if (!canAdvance) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (step < 2) {
      setStep(step + 1);
    } else {
      await saveProfile({ tropes: selectedTropes, intensity, style: style! });
      router.replace("/");
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>

      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: topPad + 10, borderBottomColor: colors.border }]}>
        {hasOnboarded ? (
          <Pressable onPress={() => router.back()} hitSlop={14} style={styles.headerBack}>
            <Text style={{ fontSize: 22, color: colors.foreground }}>‹</Text>
          </Pressable>
        ) : (
          <View style={styles.headerBack} />
        )}
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>{STEPS[step].title}</Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>{STEPS[step].sub}</Text>
        </View>
        <View style={styles.headerBack} />
      </View>

      {/* Progress bar */}
      <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
        <View style={[styles.progressFill, { width: `${((step + 1) / 3) * 100}%` as any, backgroundColor: colors.gold }]} />
      </View>

      {/* ── Content ── */}
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: botPad + 100 }}
      >

        {/* Step 0 — Tropes */}
        {step === 0 && TROPES.map((t) => {
          const sel = selectedTropes.includes(t.label);
          const disabled = !sel && selectedTropes.length >= 3;
          return (
            <Pressable
              key={t.label}
              onPress={() => toggleTrope(t.label)}
              style={({ pressed }) => [
                styles.listRow,
                {
                  borderBottomColor: colors.border,
                  backgroundColor: sel ? colors.primary + "12" : "transparent",
                  opacity: pressed ? 0.75 : disabled ? 0.4 : 1,
                },
              ]}
            >
              <Text style={styles.rowEmoji}>{t.emoji}</Text>
              <Text style={[styles.rowLabel, { color: sel ? colors.primary : colors.foreground, flex: 1 }]}>
                {t.label}
              </Text>
              <View style={[
                styles.radio,
                sel
                  ? { backgroundColor: colors.primary, borderColor: colors.primary }
                  : { borderColor: colors.border },
              ]}>
                {sel && <Text style={{ color: colors.primaryForeground, fontSize: 12 }}>✓</Text>}
              </View>
            </Pressable>
          );
        })}

        {/* Step 1 — Intensity */}
        {step === 1 && INTENSITIES.map((item) => {
          const sel = intensity === item.value;
          return (
            <Pressable
              key={item.value}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setIntensity(item.value); }}
              style={({ pressed }) => [
                styles.listRow,
                {
                  borderBottomColor: colors.border,
                  backgroundColor: sel ? colors.primary + "12" : "transparent",
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <View style={styles.rowContent}>
                <Text style={[styles.rowLabel, { color: sel ? colors.primary : colors.foreground }]}>{item.label}</Text>
                <Text style={[styles.rowDesc, { color: colors.mutedForeground }]}>{item.desc}</Text>
              </View>
              <View style={[
                styles.radio,
                sel
                  ? { backgroundColor: colors.primary, borderColor: colors.primary }
                  : { borderColor: colors.border },
              ]}>
                {sel && <Text style={{ color: colors.primaryForeground, fontSize: 12 }}>✓</Text>}
              </View>
            </Pressable>
          );
        })}

        {/* Step 2 — Style */}
        {step === 2 && STYLES.map((s) => {
          const sel = style === s.key;
          return (
            <Pressable
              key={s.key}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setStyle(s.key); }}
              style={({ pressed }) => [
                styles.listRow,
                {
                  borderBottomColor: colors.border,
                  backgroundColor: sel ? colors.primary + "12" : "transparent",
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={styles.rowEmoji}>{s.emoji}</Text>
              <View style={styles.rowContent}>
                <Text style={[styles.rowLabel, { color: sel ? colors.primary : colors.foreground }]}>{s.key}</Text>
                <Text style={[styles.rowDesc, { color: colors.mutedForeground }]}>{s.desc}</Text>
              </View>
              <View style={[
                styles.radio,
                sel
                  ? { backgroundColor: colors.primary, borderColor: colors.primary }
                  : { borderColor: colors.border },
              ]}>
                {sel && <Text style={{ color: colors.primaryForeground, fontSize: 12 }}>✓</Text>}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* ── Footer ── */}
      <View style={[styles.footer, { borderTopColor: colors.border, paddingBottom: botPad + 12 }]}>
        {step === 0 && (
          <Text style={[styles.selCount, { color: colors.mutedForeground }]}>
            {selectedTropes.length} / 3 selected
          </Text>
        )}
        <Pressable
          onPress={advance}
          disabled={!canAdvance}
          style={({ pressed }) => [
            styles.cta,
            { backgroundColor: canAdvance ? colors.primary : colors.muted, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Text style={[styles.ctaText, { color: canAdvance ? colors.primaryForeground : colors.mutedForeground }]}>
            {step < 2 ? "Continue" : "Enter Litero"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerBack: { width: 36, alignItems: "center", justifyContent: "center" },
  headerCenter: { flex: 1, alignItems: "center", gap: 3 },
  headerTitle: { fontSize: 20, fontFamily: "Inter_700Bold", textAlign: "center" },
  headerSub: { fontSize: 13, textAlign: "center" },

  progressTrack: { height: 3 },
  progressFill: { height: 3 },

  listRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 18,
    gap: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowEmoji: { fontSize: 24, width: 32, textAlign: "center" },
  rowContent: { flex: 1, gap: 3 },
  rowLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  rowDesc: { fontSize: 13, lineHeight: 18 },
  radio: {
    width: 26, height: 26, borderRadius: 13, borderWidth: 2,
    alignItems: "center", justifyContent: "center", flexShrink: 0,
  },

  footer: {
    paddingHorizontal: 16,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  selCount: { fontSize: 13, textAlign: "center", fontFamily: "Inter_500Medium" },
  cta: {
    alignItems: "center", justifyContent: "center",
    paddingVertical: 17, borderRadius: 14,
  },
  ctaText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
