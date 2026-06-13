import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useDiscreetMode } from "@/hooks/useDiscreetMode";

export default function SettingsScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDiscreet, toggle: toggleDiscreet } = useDiscreetMode();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 10, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.headerSide}>
          <Ionicons name="chevron-back" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Settings</Text>
        <View style={styles.headerSide} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: botPad + 60 }}>

        <Text style={[styles.section, { color: colors.mutedForeground, borderBottomColor: colors.border }]}>PRIVACY</Text>

        <Pressable
          onPress={toggleDiscreet}
          style={({ pressed }) => [styles.row, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
        >
          <View style={[styles.iconBox, { backgroundColor: colors.surface }]}>
            <Ionicons name="eye-off-outline" size={18} color={colors.foreground} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>Discreet Mode</Text>
            <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>
              Shows "Reading" as the app title and hides explicit labels
            </Text>
          </View>
          <View style={[styles.pill, { backgroundColor: isDiscreet ? colors.primary + "22" : colors.muted }]}>
            <Text style={[styles.pillText, { color: isDiscreet ? colors.primary : colors.mutedForeground }]}>
              {isDiscreet ? "On" : "Off"}
            </Text>
          </View>
        </Pressable>

        <Text style={[styles.section, { color: colors.mutedForeground, borderBottomColor: colors.border, marginTop: 24 }]}>READING</Text>

        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <View style={[styles.iconBox, { backgroundColor: colors.surface }]}>
            <Ionicons name="flame-outline" size={18} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>Heat Dial</Text>
            <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>
              Adjust story intensity from the side dial while reading
            </Text>
          </View>
        </View>

        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <View style={[styles.iconBox, { backgroundColor: colors.surface }]}>
            <Ionicons name="mic-outline" size={18} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>Narrator Voice</Text>
            <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>
              Choose your narrator (Aria, Dante, Clara or James) from the reader
            </Text>
          </View>
        </View>

        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <View style={[styles.iconBox, { backgroundColor: colors.surface }]}>
            <Ionicons name="chatbubbles-outline" size={18} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]}>Character Chats</Text>
            <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>
              Tap Characters from the reader or the bottom bar to start a roleplay
            </Text>
          </View>
        </View>

        <Text style={[styles.section, { color: colors.mutedForeground, borderBottomColor: colors.border, marginTop: 24 }]}>ABOUT</Text>

        <View style={[styles.aboutCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.aboutLogo, { color: colors.gold }]}>✦ Litero</Text>
          <Text style={[styles.aboutTagline, { color: colors.mutedForeground }]}>
            AI-powered literary erotica
          </Text>
          <View style={[styles.aboutDivider, { backgroundColor: colors.border }]} />
          <Text style={[styles.aboutItem, { color: colors.mutedForeground }]}>
            <Text style={{ color: colors.foreground }}>AI Engine: </Text>Gemini 2.5 Flash
          </Text>
          <Text style={[styles.aboutItem, { color: colors.mutedForeground }]}>
            <Text style={{ color: colors.foreground }}>Narration: </Text>Google Cloud TTS
          </Text>
          <Text style={[styles.version, { color: colors.mutedForeground + "66" }]}>Version 1.0.0</Text>
        </View>

      </ScrollView>
    </View>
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
  headerSide: { width: 36, alignItems: "flex-start" },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  section: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.5,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  rowTitle: { fontSize: 15, fontFamily: "Inter_500Medium", marginBottom: 2 },
  rowSub: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  pillText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  aboutCard: {
    margin: 16,
    padding: 20,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    gap: 6,
  },
  aboutLogo: { fontSize: 22, fontFamily: "Inter_700Bold" },
  aboutTagline: { fontSize: 13, fontFamily: "Inter_400Regular" },
  aboutDivider: { height: StyleSheet.hairlineWidth, alignSelf: "stretch", marginVertical: 12 },
  aboutItem: { fontSize: 13, fontFamily: "Inter_400Regular" },
  version: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 8 },
});
