import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useDiscreetMode } from "@/hooks/useDiscreetMode";

const BASE_URL = () => {
  const d = process.env.EXPO_PUBLIC_DOMAIN;
  return d ? `https://${d}` : "";
};

const KEYS = [
  {
    key: "GEMINI_API_KEY",
    label: "Gemini API Key",
    hint: "Powers story generation. Get yours free at aistudio.google.com",
    placeholder: "AIza...",
  },
  {
    key: "GOOGLE_TTS_API_KEY",
    label: "Google TTS Key",
    hint: "Powers the narrator voice. Uses Google Cloud Text-to-Speech.",
    placeholder: "AIza...",
  },
];

type SettingStatus = { key: string; isSet: boolean };

export default function SettingsScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDiscreet, toggle: toggleDiscreet } = useDiscreetMode();

  const [statuses, setStatuses] = useState<SettingStatus[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${BASE_URL()}/api/settings`)
      .then((r) => r.json())
      .then((data: SettingStatus[]) => {
        setStatuses(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSave = async (key: string) => {
    const val = values[key] ?? "";
    setSaving((p) => ({ ...p, [key]: true }));
    try {
      const res = await fetch(`${BASE_URL()}/api/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value: val }),
      });
      if (!res.ok) throw new Error();
      setStatuses((prev) =>
        prev.map((s) => (s.key === key ? { ...s, isSet: val !== "" } : s))
      );
      setValues((p) => ({ ...p, [key]: "" }));
      Alert.alert("Saved", `${key === "GEMINI_API_KEY" ? "Gemini" : "TTS"} key saved.`);
    } catch {
      Alert.alert("Error", "Could not save key. Please try again.");
    } finally {
      setSaving((p) => ({ ...p, [key]: false }));
    }
  };

  const handleClear = (key: string) => {
    Alert.alert(
      "Remove key?",
      "The app won't be able to generate stories until you add a new key.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            setSaving((p) => ({ ...p, [key]: true }));
            try {
              await fetch(`${BASE_URL()}/api/settings`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ key, value: "" }),
              });
              setStatuses((prev) =>
                prev.map((s) => (s.key === key ? { ...s, isSet: false } : s))
              );
            } finally {
              setSaving((p) => ({ ...p, [key]: false }));
            }
          },
        },
      ]
    );
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 10, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Settings</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: botPad + 40 }}
      >
        {/* Intro */}
        <View style={[styles.intro, { borderBottomColor: colors.border }]}>
          <Ionicons name="key-outline" size={28} color={colors.gold} style={{ marginBottom: 8 }} />
          <Text style={[styles.introTitle, { color: colors.foreground }]}>API Configuration</Text>
          <Text style={[styles.introBody, { color: colors.mutedForeground }]}>
            Your keys are stored privately in your own database — never shared or sent anywhere else.
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.gold} style={{ marginTop: 40 }} />
        ) : (
          KEYS.map((item) => {
            const status = statuses.find((s) => s.key === item.key);
            const isSet = status?.isSet ?? false;
            const currentVal = values[item.key] ?? "";
            const isSaving = saving[item.key] ?? false;

            return (
              <View key={item.key} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {/* Card Header */}
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleRow}>
                    <Text style={[styles.cardLabel, { color: colors.foreground }]}>{item.label}</Text>
                    <View style={[
                      styles.badge,
                      { backgroundColor: isSet ? colors.gold + "22" : colors.muted }
                    ]}>
                      <Ionicons
                        name={isSet ? "checkmark-circle" : "ellipse-outline"}
                        size={12}
                        color={isSet ? colors.gold : colors.mutedForeground}
                      />
                      <Text style={[styles.badgeText, { color: isSet ? colors.gold : colors.mutedForeground }]}>
                        {isSet ? "Configured" : "Not set"}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.cardHint, { color: colors.mutedForeground }]}>{item.hint}</Text>
                </View>

                {/* Input */}
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.input,
                      borderColor: currentVal ? colors.gold + "66" : colors.border,
                      color: colors.foreground,
                    },
                  ]}
                  placeholder={isSet ? "••••••••••••  (replace existing)" : item.placeholder}
                  placeholderTextColor={colors.mutedForeground}
                  value={currentVal}
                  onChangeText={(t) => setValues((p) => ({ ...p, [item.key]: t }))}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                {/* Actions */}
                <View style={styles.cardActions}>
                  <Pressable
                    onPress={() => handleSave(item.key)}
                    disabled={!currentVal || isSaving}
                    style={({ pressed }) => [
                      styles.saveBtn,
                      {
                        backgroundColor: currentVal ? colors.primary : colors.muted,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    {isSaving ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={[styles.saveBtnText, { color: currentVal ? "#fff" : colors.mutedForeground }]}>
                        Save Key
                      </Text>
                    )}
                  </Pressable>

                  {isSet && (
                    <Pressable
                      onPress={() => handleClear(item.key)}
                      style={({ pressed }) => [styles.clearBtn, { opacity: pressed ? 0.7 : 1 }]}
                    >
                      <Ionicons name="trash-outline" size={14} color={colors.mutedForeground} />
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        )}

        {/* Discreet Mode */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, marginTop: 24 }]}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Text style={[styles.cardLabel, { color: colors.foreground }]}>Discreet Mode</Text>
              <View style={[styles.badge, { backgroundColor: isDiscreet ? colors.primary + "22" : colors.muted }]}>
                <Text style={[styles.badgeText, { color: isDiscreet ? colors.primary : colors.mutedForeground }]}>
                  {isDiscreet ? "On" : "Off"}
                </Text>
              </View>
            </View>
            <Text style={[styles.cardHint, { color: colors.mutedForeground }]}>
              Changes the app title to "Reading" and removes explicit labels. For reading on the go.
            </Text>
          </View>
          <Pressable
            onPress={toggleDiscreet}
            style={({ pressed }) => [
              styles.saveBtn,
              {
                backgroundColor: isDiscreet ? colors.muted : colors.primary,
                margin: 16,
                marginTop: 0,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text style={[styles.saveBtnText, { color: isDiscreet ? colors.mutedForeground : "#fff" }]}>
              {isDiscreet ? "Turn Off Discreet Mode" : "Turn On Discreet Mode"}
            </Text>
          </Pressable>
        </View>

        {/* Where to get keys */}
        <View style={[styles.help, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text style={[styles.helpTitle, { color: colors.gold }]}>✦ Where to get your keys</Text>
          <Text style={[styles.helpItem, { color: colors.mutedForeground }]}>
            <Text style={{ color: colors.foreground }}>Gemini: </Text>
            aistudio.google.com/apikey — free tier available
          </Text>
          <Text style={[styles.helpItem, { color: colors.mutedForeground }]}>
            <Text style={{ color: colors.foreground }}>TTS: </Text>
            console.cloud.google.com — enable Text-to-Speech API
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { width: 36, alignItems: "flex-start" },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  intro: {
    alignItems: "center",
    paddingVertical: 28,
    paddingHorizontal: 24,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  introTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", marginBottom: 6 },
  introBody: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  card: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  cardHeader: { padding: 16, paddingBottom: 12 },
  cardTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  cardLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  badgeText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  cardHint: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  input: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  cardActions: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingBottom: 16 },
  saveBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  clearBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  help: {
    margin: 16,
    marginTop: 24,
    padding: 16,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  helpTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 10 },
  helpItem: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 19, marginBottom: 4 },
});
