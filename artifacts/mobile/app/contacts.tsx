import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CHAR_COLORS, ChatCharacter, useChat } from "@/context/ChatContext";
import { useStory } from "@/context/StoryContext";
import { useColors } from "@/hooks/useColors";

export default function ContactsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { stories } = useStory();
  const { setPendingConfig } = useChat();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ChatCharacter[]>([]);

  const allCharacters = useMemo<ChatCharacter[]>(() => {
    const chars: ChatCharacter[] = [];
    let colorIdx = 0;
    stories.forEach((story) => {
      (story.outline?.characters ?? []).forEach((c: any) => {
        chars.push({
          name: c.name ?? "Unknown",
          role: c.role ?? "Character",
          description: c.description ?? "",
          desire: c.desire,
          age: c.age,
          profession: c.profession,
          maritalStatus: c.maritalStatus,
          color: CHAR_COLORS[colorIdx % CHAR_COLORS.length],
          avatar: ((c.name ?? "?")[0]).toUpperCase(),
          storyTitle: story.outline?.title ?? "Untitled",
          storyId: story.id,
          tones: [],
          style: "Conversational",
        });
        colorIdx++;
      });
    });
    return chars;
  }, [stories]);

  const filtered = useMemo(() => {
    if (!search.trim()) return allCharacters;
    const q = search.toLowerCase();
    return allCharacters.filter(
      (c) => c.name.toLowerCase().includes(q) || c.storyTitle.toLowerCase().includes(q)
    );
  }, [allCharacters, search]);

  const grouped = useMemo(() => {
    const map: Record<string, ChatCharacter[]> = {};
    filtered.forEach((c) => {
      const key = c.name[0]?.toUpperCase() ?? "#";
      if (!map[key]) map[key] = [];
      map[key].push(c);
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  const toggleSelect = (c: ChatCharacter) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelected((prev) => {
      const already = prev.find((x) => x.name === c.name && x.storyId === c.storyId);
      if (already) return prev.filter((x) => !(x.name === c.name && x.storyId === c.storyId));
      return [...prev, c];
    });
  };

  const isSelected = (c: ChatCharacter) =>
    !!selected.find((x) => x.name === c.name && x.storyId === c.storyId);

  const openSetup = () => {
    if (selected.length === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPendingConfig({
      id: Date.now().toString(),
      characters: selected,
      userRole: "Observer",
      location: { category: "Home", place: "Living Room", emoji: "🏠" },
      premise: "",
      heatLevel: 50,
      createdAt: new Date().toISOString(),
    });
    router.push("/chat-setup");
  };

  return (
    <View style={[s.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[s.header, { paddingTop: topPad + 10, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={s.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[s.headerTitle, { color: colors.gold }]}>Characters</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Search */}
      <View style={[s.searchRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
        <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
        <TextInput
          style={[s.searchInput, { color: colors.foreground }]}
          placeholder="Search characters or stories…"
          placeholderTextColor={colors.mutedForeground}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={16} color={colors.mutedForeground} />
          </Pressable>
        )}
      </View>

      {/* Selection bar */}
      {selected.length > 0 && (
        <View style={[s.selectionBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.selectionScroll}>
            {selected.map((c, i) => (
              <Pressable
                key={i}
                onPress={() => toggleSelect(c)}
                style={[s.selChip, { backgroundColor: c.color + "22", borderColor: c.color + "55" }]}
              >
                <View style={[s.selAvatar, { backgroundColor: c.color }]}>
                  <Text style={s.selAvatarTxt}>{c.avatar}</Text>
                </View>
                <Text style={[s.selName, { color: c.color }]}>{c.name}</Text>
                <Ionicons name="close" size={12} color={c.color} />
              </Pressable>
            ))}
          </ScrollView>
          <Pressable onPress={openSetup} style={[s.startBtn, { backgroundColor: colors.primary }]}>
            <Text style={[s.startBtnTxt, { color: colors.primaryForeground }]}>
              Chat →
            </Text>
          </Pressable>
        </View>
      )}

      {allCharacters.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyIcon}>🎭</Text>
          <Text style={[s.emptyTitle, { color: colors.foreground }]}>No characters yet</Text>
          <Text style={[s.emptyBody, { color: colors.mutedForeground }]}>
            Write a story first — your characters will appear here as contacts.
          </Text>
          <Pressable
            onPress={() => router.replace("/")}
            style={[s.emptyBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={[s.emptyBtnTxt, { color: colors.primaryForeground }]}>Write a Story</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
          <Text style={[s.hint, { color: colors.mutedForeground }]}>
            Tap to select one or more characters, then start a live scene together.
          </Text>
          {grouped.map(([letter, chars]) => (
            <View key={letter}>
              <View style={[s.sectionHeader, { backgroundColor: colors.surface }]}>
                <Text style={[s.sectionLetter, { color: colors.gold }]}>{letter}</Text>
              </View>
              {chars.map((c, i) => {
                const sel = isSelected(c);
                return (
                  <Pressable
                    key={i}
                    onPress={() => toggleSelect(c)}
                    style={({ pressed }) => [
                      s.row,
                      {
                        borderBottomColor: colors.border,
                        backgroundColor: sel ? c.color + "12" : "transparent",
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <View style={[s.avatar, { backgroundColor: c.color }]}>
                      <Text style={s.avatarTxt}>{c.avatar}</Text>
                    </View>
                    <View style={s.rowBody}>
                      <Text style={[s.rowName, { color: colors.foreground }]}>{c.name}</Text>
                      <Text style={[s.rowSub, { color: colors.mutedForeground }]} numberOfLines={1}>
                        {c.role}{c.profession ? ` · ${c.profession}` : ""} · {c.storyTitle}
                      </Text>
                    </View>
                    {sel && (
                      <View style={[s.check, { backgroundColor: c.color }]}>
                        <Ionicons name="checkmark" size={14} color="#fff" />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { width: 40, alignItems: "flex-start" },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  searchRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginHorizontal: 16, marginVertical: 12,
    paddingHorizontal: 12, paddingVertical: 10,
    borderRadius: 14, borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", padding: 0 },
  selectionBar: {
    flexDirection: "row", alignItems: "center",
    paddingLeft: 12, paddingRight: 8, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, gap: 10,
  },
  selectionScroll: { gap: 8, alignItems: "center" },
  selChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1,
  },
  selAvatar: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  selAvatarTxt: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#fff" },
  selName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  startBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
  startBtnTxt: { fontSize: 14, fontFamily: "Inter_700Bold" },
  hint: { fontSize: 12, fontFamily: "Inter_400Regular", marginHorizontal: 16, marginBottom: 8, marginTop: 4 },
  sectionHeader: { paddingHorizontal: 16, paddingVertical: 5 },
  sectionLetter: { fontSize: 12, fontFamily: "Inter_700Bold", letterSpacing: 1 },
  row: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", marginRight: 14 },
  avatarTxt: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#fff" },
  rowBody: { flex: 1 },
  rowName: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  rowSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  check: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40, gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_700Bold", textAlign: "center" },
  emptyBody: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  emptyBtn: { marginTop: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 16 },
  emptyBtnTxt: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
