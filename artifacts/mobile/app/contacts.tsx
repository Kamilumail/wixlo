import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Modal,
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
import { useHeat } from "@/context/HeatContext";
import { useStory } from "@/context/StoryContext";
import { useColors } from "@/hooks/useColors";

export default function ContactsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { storyId } = useLocalSearchParams<{ storyId?: string }>();
  const { stories } = useStory();
  const { setPendingConfig, sessions, setActiveSession } = useChat();
  const { heat } = useHeat();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ChatCharacter[]>([]);
  const [profileChar, setProfileChar] = useState<ChatCharacter | null>(null);
  const profileAnim = useRef(new Animated.Value(300)).current;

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
          personality: c.personality,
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

  useEffect(() => {
    if (!storyId || allCharacters.length === 0) return;
    const storyChars = allCharacters.filter((c) => c.storyId === storyId);
    if (storyChars.length > 0) setSelected(storyChars);
  }, [storyId, allCharacters]);

  const lastMessages = useMemo(() => {
    const map: Record<string, { text: string; time: string }> = {};
    Object.values(sessions)
      .sort((a, b) => b.lastActive.localeCompare(a.lastActive))
      .forEach((session) => {
        session.config.characters.forEach((char) => {
          const key = `${char.name}::${char.storyId}`;
          if (map[key]) return;
          const charMsgs = session.messages.filter(
            (m) => m.speaker === "character" || m.speaker === "user"
          );
          const last = charMsgs[charMsgs.length - 1];
          if (last) {
            const raw = last.content.replace(/^["""]|["""]$/g, "");
            map[key] = {
              text: raw.slice(0, 55) + (raw.length > 55 ? "…" : ""),
              time: new Date(last.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            };
          }
        });
      });
    return map;
  }, [sessions]);

  const filtered = useMemo(() => {
    if (!search.trim()) return allCharacters;
    const q = search.toLowerCase();
    return allCharacters.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.storyTitle.toLowerCase().includes(q) ||
        (c.profession ?? "").toLowerCase().includes(q)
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

  const openProfile = (c: ChatCharacter) => {
    setProfileChar(c);
    profileAnim.setValue(500);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.spring(profileAnim, {
      toValue: 0,
      tension: 65,
      friction: 11,
      useNativeDriver: true,
    }).start();
  };

  const closeProfile = () => {
    Animated.timing(profileAnim, {
      toValue: 500,
      duration: 220,
      useNativeDriver: true,
    }).start(() => setProfileChar(null));
  };

  const recentSessions = useMemo(() => {
    return Object.entries(sessions)
      .map(([id, s]) => ({ id, ...s }))
      .sort((a, b) => b.lastActive.localeCompare(a.lastActive))
      .slice(0, 5);
  }, [sessions]);

  const resumeSession = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActiveSession(id);
    router.push("/chat");
  };

  const openSetup = () => {
    if (selected.length === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const storyId = selected[0]?.storyId;
    const story = stories.find((s) => s.id === storyId);
    const storyContext = story?.outline?.chapters
      ?.map((ch: any, i: number) => `Ch.${i + 1} "${ch.title}": ${ch.summary}`)
      .join(" | ");
    setPendingConfig({
      id: Date.now().toString(),
      characters: selected,
      userRole: "Observer",
      location: { category: "Home", place: "Living Room", emoji: "🏠" },
      premise: "",
      heatLevel: heat,
      storyContext: storyContext ?? undefined,
      createdAt: new Date().toISOString(),
    });
    router.push("/chat-setup");
  };

  return (
    <View style={[s.root, { backgroundColor: colors.background }]}>
      <View style={[s.header, { paddingTop: topPad + 10, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={s.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[s.headerTitle, { color: colors.gold }]}>Characters</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={[s.searchRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
        <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
        <TextInput
          style={[s.searchInput, { color: colors.foreground }]}
          placeholder="Search by name, story, or profession…"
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
            <Text style={[s.startBtnTxt, { color: colors.primaryForeground }]}>Chat →</Text>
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
            onPress={() => router.push("/desire")}
            style={[s.emptyBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={[s.emptyBtnTxt, { color: colors.primaryForeground }]}>Write a Story</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

          {/* ── Recent Chats ── */}
          {recentSessions.length > 0 && (
            <View>
              <View style={[s.sectionHeader, { backgroundColor: colors.surface }]}>
                <Text style={[s.sectionLetter, { color: colors.gold }]}>RECENT CHATS</Text>
              </View>
              {recentSessions.map((session) => {
                const chars = session.config.characters;
                const castName = chars.map((c) => c.name).join(" & ");
                const lastMsg = session.messages[session.messages.length - 1];
                const lastText = lastMsg
                  ? lastMsg.content.replace(/^["""]|["""]$/g, "").slice(0, 60) + (lastMsg.content.length > 60 ? "…" : "")
                  : "Tap to continue this scene";
                const timeStr = new Date(session.lastActive).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                return (
                  <Pressable
                    key={session.id}
                    onPress={() => resumeSession(session.id)}
                    style={({ pressed }) => [
                      s.row,
                      { borderBottomColor: colors.border, opacity: pressed ? 0.75 : 1 },
                    ]}
                  >
                    <View style={s.sessionAvatarCluster}>
                      {chars.slice(0, 2).map((c, i) => (
                        <View
                          key={i}
                          style={[
                            s.sessionAvatar,
                            { backgroundColor: c.color, marginLeft: i > 0 ? -12 : 0, zIndex: 2 - i },
                          ]}
                        >
                          <Text style={s.avatarTxt}>{c.avatar}</Text>
                        </View>
                      ))}
                    </View>
                    <View style={s.rowBody}>
                      <View style={s.rowTop}>
                        <Text style={[s.rowName, { color: colors.foreground }]} numberOfLines={1}>{castName}</Text>
                        <Text style={[s.rowTime, { color: colors.mutedForeground }]}>{timeStr}</Text>
                      </View>
                      <Text style={[s.rowSub, { color: colors.mutedForeground }]} numberOfLines={1}>{lastText}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} style={{ marginLeft: 4 }} />
                  </Pressable>
                );
              })}
            </View>
          )}

          <Text style={[s.hint, { color: colors.mutedForeground }]}>
            Tap row to select for scene · Tap ⓘ for full profile
          </Text>
          {grouped.map(([letter, chars]) => (
            <View key={letter}>
              <View style={[s.sectionHeader, { backgroundColor: colors.surface }]}>
                <Text style={[s.sectionLetter, { color: colors.gold }]}>{letter}</Text>
              </View>
              {chars.map((c, i) => {
                const sel = isSelected(c);
                const lastMsg = lastMessages[`${c.name}::${c.storyId}`];
                return (
                  <Pressable
                    key={i}
                    onPress={() => toggleSelect(c)}
                    style={({ pressed }) => [
                      s.row,
                      {
                        borderBottomColor: colors.border,
                        backgroundColor: sel ? c.color + "14" : "transparent",
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <View style={s.avatarWrap}>
                      <View style={[s.avatar, { backgroundColor: c.color }]}>
                        <Text style={s.avatarTxt}>{c.avatar}</Text>
                      </View>
                      <View style={[s.onlineDot, { borderColor: colors.background }]} />
                    </View>

                    <View style={s.rowBody}>
                      <View style={s.rowTop}>
                        <Text style={[s.rowName, { color: colors.foreground }]} numberOfLines={1}>
                          {c.name}
                        </Text>
                        {lastMsg && (
                          <Text style={[s.rowTime, { color: colors.mutedForeground }]}>{lastMsg.time}</Text>
                        )}
                      </View>
                      <Text style={[s.rowSub, { color: colors.mutedForeground }]} numberOfLines={1}>
                        {lastMsg
                          ? lastMsg.text
                          : [c.profession, c.maritalStatus, c.age ? `${c.age}y` : null]
                              .filter(Boolean)
                              .join(" · ") || c.role}
                      </Text>
                    </View>

                    <View style={s.rowRight}>
                      <Pressable
                        onPress={() => openProfile(c)}
                        hitSlop={10}
                        style={[s.infoBtn, { borderColor: colors.border }]}
                      >
                        <Text style={[s.infoBtnTxt, { color: colors.mutedForeground }]}>ⓘ</Text>
                      </Pressable>
                      {sel && (
                        <View style={[s.check, { backgroundColor: c.color }]}>
                          <Ionicons name="checkmark" size={14} color="#fff" />
                        </View>
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>
      )}

      {profileChar && (
        <Modal transparent animationType="none" onRequestClose={closeProfile}>
          <Pressable style={s.backdrop} onPress={closeProfile} />
          <Animated.View
            style={[
              s.profileSheet,
              {
                backgroundColor: colors.surface,
                paddingBottom: insets.bottom + 8,
                transform: [{ translateY: profileAnim }],
              },
            ]}
          >
            <View style={[s.sheetHandle, { backgroundColor: colors.border }]} />

            <View style={s.profileHeader}>
              <View style={[s.profileAvatar, { backgroundColor: profileChar.color }]}>
                <Text style={s.profileAvatarTxt}>{profileChar.avatar}</Text>
              </View>
              <View style={[s.profileOnlineBadge]}>
                <View style={s.profileOnlineDot} />
                <Text style={s.profileOnlineTxt}>Online</Text>
              </View>
              <Text style={[s.profileName, { color: colors.foreground }]}>{profileChar.name}</Text>
              <Text style={[s.profileRole, { color: colors.mutedForeground }]}>{profileChar.role}</Text>
            </View>

            <View style={s.pillRow}>
              {profileChar.age && (
                <View style={[s.pill, { backgroundColor: colors.muted }]}>
                  <Text style={[s.pillTxt, { color: colors.foreground }]}>🎂 {profileChar.age} yrs</Text>
                </View>
              )}
              {profileChar.profession && (
                <View style={[s.pill, { backgroundColor: colors.muted }]}>
                  <Text style={[s.pillTxt, { color: colors.foreground }]}>💼 {profileChar.profession}</Text>
                </View>
              )}
              {profileChar.maritalStatus && (
                <View style={[s.pill, { backgroundColor: colors.muted }]}>
                  <Text style={[s.pillTxt, { color: colors.foreground }]}>💍 {profileChar.maritalStatus}</Text>
                </View>
              )}
            </View>

            <ScrollView style={s.profileScroll} showsVerticalScrollIndicator={false}>
              {profileChar.personality && (
                <View style={[s.profileSection, { borderTopColor: colors.border }]}>
                  <Text style={[s.profileLabel, { color: colors.gold }]}>PERSONALITY</Text>
                  <Text style={[s.profileTxt, { color: colors.foreground }]}>{profileChar.personality}</Text>
                </View>
              )}
              {profileChar.description && (
                <View style={[s.profileSection, { borderTopColor: colors.border }]}>
                  <Text style={[s.profileLabel, { color: colors.gold }]}>ABOUT</Text>
                  <Text style={[s.profileTxt, { color: colors.foreground }]}>{profileChar.description}</Text>
                </View>
              )}
              {profileChar.desire && (
                <View style={[s.profileSection, { borderTopColor: colors.border }]}>
                  <Text style={[s.profileLabel, { color: colors.gold }]}>HIDDEN DESIRE</Text>
                  <Text style={[s.profileDesire, { color: colors.mutedForeground }]}>"{profileChar.desire}"</Text>
                </View>
              )}
              <View style={[s.profileSection, { borderTopColor: colors.border }]}>
                <Text style={[s.profileLabel, { color: colors.gold }]}>FROM</Text>
                <Text style={[s.profileTxt, { color: colors.mutedForeground }]}>{profileChar.storyTitle}</Text>
              </View>
            </ScrollView>

            <View style={[s.profileActions, { borderTopColor: colors.border }]}>
              <Pressable
                onPress={closeProfile}
                style={[s.profileBtn, { backgroundColor: colors.muted, flex: 1 }]}
              >
                <Text style={[s.profileBtnTxt, { color: colors.foreground }]}>Close</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  closeProfile();
                  setTimeout(() => toggleSelect(profileChar), 100);
                }}
                style={[
                  s.profileBtn,
                  {
                    backgroundColor: isSelected(profileChar) ? colors.border : profileChar.color,
                    flex: 1.4,
                  },
                ]}
              >
                <Text style={[s.profileBtnTxt, { color: isSelected(profileChar) ? colors.foreground : "#fff" }]}>
                  {isSelected(profileChar) ? "Remove from Scene" : "Add to Scene"}
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </Modal>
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
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sessionAvatarCluster: { flexDirection: "row", alignItems: "center", marginRight: 14, width: 60 },
  sessionAvatar: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#060106" },
  avatarWrap: { position: "relative", marginRight: 14 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  avatarTxt: { fontSize: 19, fontFamily: "Inter_700Bold", color: "#fff" },
  onlineDot: {
    position: "absolute", bottom: 1, right: 1,
    width: 12, height: 12, borderRadius: 6,
    backgroundColor: "#22c55e", borderWidth: 2,
  },
  rowBody: { flex: 1 },
  rowTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 3 },
  rowName: { fontSize: 16, fontFamily: "Inter_600SemiBold", flex: 1 },
  rowTime: { fontSize: 11, fontFamily: "Inter_400Regular", marginLeft: 8 },
  rowSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  rowRight: { flexDirection: "row", alignItems: "center", gap: 8, marginLeft: 8 },
  infoBtn: {
    width: 26, height: 26, borderRadius: 13,
    alignItems: "center", justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  infoBtnTxt: { fontSize: 15, lineHeight: 18 },
  check: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40, gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_700Bold", textAlign: "center" },
  emptyBody: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  emptyBtn: { marginTop: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 16 },
  emptyBtnTxt: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.55)" },
  profileSheet: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    maxHeight: "85%",
  },
  sheetHandle: {
    width: 36, height: 4, borderRadius: 2,
    alignSelf: "center", marginTop: 10, marginBottom: 4,
  },
  profileHeader: { alignItems: "center", paddingTop: 8, paddingBottom: 16, paddingHorizontal: 24 },
  profileAvatar: {
    width: 80, height: 80, borderRadius: 40,
    alignItems: "center", justifyContent: "center", marginBottom: 8,
  },
  profileAvatarTxt: { fontSize: 32, fontFamily: "Inter_700Bold", color: "#fff" },
  profileOnlineBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 3,
    backgroundColor: "#16a34a22", borderRadius: 12, marginBottom: 8,
  },
  profileOnlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#22c55e" },
  profileOnlineTxt: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#22c55e" },
  profileName: { fontSize: 22, fontFamily: "Inter_700Bold", marginBottom: 4 },
  profileRole: { fontSize: 14, fontFamily: "Inter_400Regular" },
  pillRow: {
    flexDirection: "row", flexWrap: "wrap", gap: 8,
    paddingHorizontal: 20, paddingBottom: 12, justifyContent: "center",
  },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  pillTxt: { fontSize: 13, fontFamily: "Inter_500Medium" },
  profileScroll: { maxHeight: 260 },
  profileSection: { paddingHorizontal: 24, paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth },
  profileLabel: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 1.2, marginBottom: 6 },
  profileTxt: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  profileDesire: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22, fontStyle: "italic" },
  profileActions: {
    flexDirection: "row", gap: 10,
    paddingHorizontal: 20, paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  profileBtn: { paddingVertical: 13, borderRadius: 14, alignItems: "center" },
  profileBtnTxt: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
