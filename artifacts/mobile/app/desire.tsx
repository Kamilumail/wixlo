import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Keyboard,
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

import { useDesire } from "@/context/DesireContext";
import { useHeat } from "@/context/HeatContext";
import type { ConceptCard } from "@/context/StoryContext";
import { useStory } from "@/context/StoryContext";
import { useTasteProfile } from "@/context/TasteProfileContext";
import { useColors } from "@/hooks/useColors";

const BASE_URL = () => {
  const d = process.env.EXPO_PUBLIC_DOMAIN;
  return d ? `https://${d}` : "";
};

type Phase = "input" | "loading" | "cards" | "outline-loading" | "outline";

type ChatMsg =
  | { id: string; type: "user"; text: string }
  | { id: string; type: "typing"; label: string }
  | { id: string; type: "cards"; cards: ConceptCard[]; selectedId?: string }
  | { id: string; type: "outline"; outline: any }
  | { id: string; type: "error"; text: string };

const CHAR_COLORS = ["#c8102e", "#c9973a", "#6b3a8c", "#1e88e5"];

// ─── Author Avatar ────────────────────────────────────────────────────────────

function AuthorAvatar({ colors }: { colors: any }) {
  return (
    <View style={[avatarStyles.wrap, { backgroundColor: colors.gold + "20" }]}>
      <Text style={[avatarStyles.text, { color: colors.gold }]}>✦</Text>
    </View>
  );
}

const avatarStyles = StyleSheet.create({
  wrap: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  text: { fontSize: 13, fontFamily: "Inter_700Bold" },
});

// ─── Typing Bubble ────────────────────────────────────────────────────────────

function TypingBubble({ label, colors }: { label: string; colors: any }) {
  const d1 = useRef(new Animated.Value(0.3)).current;
  const d2 = useRef(new Animated.Value(0.3)).current;
  const d3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const run = (d: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(d, { toValue: 1, duration: 340, useNativeDriver: true }),
          Animated.timing(d, { toValue: 0.3, duration: 340, useNativeDriver: true }),
        ])
      ).start();
    run(d1, 0); run(d2, 170); run(d3, 340);
    return () => { d1.stopAnimation(); d2.stopAnimation(); d3.stopAnimation(); };
  }, []);

  return (
    <View style={tbStyles.row}>
      <AuthorAvatar colors={colors} />
      <View style={[tbStyles.bubble, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[tbStyles.label, { color: colors.mutedForeground }]}>{label}</Text>
        <View style={tbStyles.dots}>
          {[d1, d2, d3].map((d, i) => (
            <Animated.View key={i} style={[tbStyles.dot, { backgroundColor: colors.gold, opacity: d }]} />
          ))}
        </View>
      </View>
    </View>
  );
}

const tbStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: 8, maxWidth: "85%" },
  bubble: {
    borderRadius: 18, borderTopLeftRadius: 4, borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14, paddingVertical: 10, gap: 6,
  },
  label: { fontSize: 13, fontFamily: "Inter_400Regular" },
  dots: { flexDirection: "row", gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});

// ─── Concept Card (in horizontal scroll) ─────────────────────────────────────

function ConceptCardItem({
  card, selected, disabled, onPress, colors,
}: {
  card: ConceptCard; selected: boolean; disabled: boolean; onPress: () => void; colors: any;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        ccStyles.card,
        {
          backgroundColor: selected ? colors.primary + "18" : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
        },
      ]}
    >
      <View style={ccStyles.tagsRow}>
        {card.tags.slice(0, 2).map((t) => (
          <View key={t} style={[ccStyles.tag, { backgroundColor: selected ? colors.primary + "22" : colors.muted }]}>
            <Text style={[ccStyles.tagText, { color: selected ? colors.primary : colors.gold }]}>{t}</Text>
          </View>
        ))}
      </View>
      <Text style={[ccStyles.title, { color: selected ? colors.primary : colors.foreground }]} numberOfLines={2}>
        {card.title}
      </Text>
      <Text style={[ccStyles.hook, { color: colors.mutedForeground }]} numberOfLines={3}>
        {card.hook}
      </Text>
      {selected && (
        <View style={[ccStyles.check, { backgroundColor: colors.primary }]}>
          <Ionicons name="checkmark" size={11} color={colors.primaryForeground} />
        </View>
      )}
    </Pressable>
  );
}

const ccStyles = StyleSheet.create({
  card: { width: 200, borderRadius: 16, padding: 14, gap: 8, position: "relative" },
  tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  tagText: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 0.3 },
  title: { fontSize: 15, fontFamily: "Inter_700Bold", lineHeight: 22 },
  hook: { fontSize: 12, lineHeight: 18, fontFamily: "Inter_400Regular" },
  check: {
    position: "absolute", top: 10, right: 10,
    width: 20, height: 20, borderRadius: 10,
    alignItems: "center", justifyContent: "center",
  },
});

// ─── Blueprint Message (outline inline) ──────────────────────────────────────

function BlueprintMsg({
  outline, colors, onStart, onEdit,
}: {
  outline: any; colors: any; onStart: () => void; onEdit: () => void;
}) {
  const chars: any[] = outline?.characters ?? [];
  const chs: any[] = outline?.chapters ?? [];
  const setting = typeof outline?.setting === "object" ? outline.setting?.primary : outline?.setting;

  return (
    <View style={[bpStyles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[bpStyles.badge, { backgroundColor: colors.primary + "18" }]}>
        <Text style={[bpStyles.badgeText, { color: colors.primary }]}>✦ Your Story Blueprint</Text>
      </View>

      <Text style={[bpStyles.title, { color: colors.foreground }]}>{outline?.title}</Text>

      <View style={bpStyles.metaRow}>
        <Text style={[bpStyles.metaText, { color: colors.gold }]}>{outline?.genre}</Text>
        {outline?.tone ? (
          <>
            <Text style={[bpStyles.metaDot, { color: colors.mutedForeground }]}>·</Text>
            <Text style={[bpStyles.metaText, { color: colors.mutedForeground }]}>{outline?.tone}</Text>
          </>
        ) : null}
      </View>

      {setting ? (
        <Text style={[bpStyles.setting, { color: colors.mutedForeground }]} numberOfLines={2}>
          📍 {setting}
        </Text>
      ) : null}

      {chars.length > 0 && (
        <View style={bpStyles.charRow}>
          {chars.slice(0, 4).map((c: any, i: number) => (
            <View key={i} style={[bpStyles.charChip, { backgroundColor: CHAR_COLORS[i % CHAR_COLORS.length] + "18", borderColor: CHAR_COLORS[i % CHAR_COLORS.length] + "40" }]}>
              <Text style={[bpStyles.charText, { color: CHAR_COLORS[i % CHAR_COLORS.length] }]}>{c.name}</Text>
            </View>
          ))}
        </View>
      )}

      {chs.length > 0 && (
        <View style={bpStyles.chaptersBlock}>
          <Text style={[bpStyles.chaptersLabel, { color: colors.mutedForeground }]}>
            {chs.length} CHAPTERS
          </Text>
          {chs.slice(0, 3).map((ch: any, i: number) => (
            <View key={i} style={bpStyles.chapRow}>
              <Text style={[bpStyles.chapNum, { color: colors.primary }]}>{i + 1}</Text>
              <Text style={[bpStyles.chapTitle, { color: colors.foreground }]} numberOfLines={1}>{ch.title}</Text>
            </View>
          ))}
          {chs.length > 3 && (
            <Text style={[bpStyles.chapMore, { color: colors.mutedForeground }]}>+{chs.length - 3} more…</Text>
          )}
        </View>
      )}

      <View style={bpStyles.actions}>
        <Pressable style={[bpStyles.startBtn, { backgroundColor: colors.primary }]} onPress={onStart}>
          <Text style={[bpStyles.startText, { color: colors.primaryForeground }]}>Start Writing</Text>
          <Ionicons name="arrow-forward" size={14} color={colors.primaryForeground} />
        </Pressable>
        <Pressable style={[bpStyles.editBtn, { borderColor: colors.border }]} onPress={onEdit}>
          <Ionicons name="create-outline" size={13} color={colors.mutedForeground} />
          <Text style={[bpStyles.editText, { color: colors.mutedForeground }]}>Customize</Text>
        </Pressable>
      </View>
    </View>
  );
}

const bpStyles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 10 },
  badge: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  title: { fontSize: 20, fontFamily: "Inter_700Bold", lineHeight: 28 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  metaDot: { fontSize: 12 },
  setting: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  charRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  charChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  charText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  chaptersBlock: { gap: 4 },
  chaptersLabel: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 1.5, marginBottom: 2 },
  chapRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  chapNum: { width: 16, fontSize: 11, fontFamily: "Inter_700Bold", textAlign: "right" },
  chapTitle: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },
  chapMore: { fontSize: 12, fontStyle: "italic", marginTop: 2 },
  actions: { flexDirection: "row", gap: 8, marginTop: 4 },
  startBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 13, borderRadius: 14,
  },
  startText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  editBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 14, paddingVertical: 13, borderRadius: 14, borderWidth: 1,
  },
  editText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function DesireScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { rawInput, setRawInput, cards, setCards, setSelectedConcept, addRefinement, seriesContext, setGeneratedOutline, reset } = useDesire();
  const { saveStory, setCurrentStory } = useStory();
  const { heat } = useHeat();
  const { profile } = useTasteProfile();

  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [phase, setPhase] = useState<Phase>("input");
  const [inputText, setInputText] = useState(rawInput || "");
  const [refineText, setRefineText] = useState("");
  const [pendingCard, setPendingCard] = useState<ConceptCard | null>(null);
  const [pendingOutline, setPendingOutline] = useState<any | null>(null);

  const scrollRef = useRef<ScrollView>(null);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const scrollToBottom = useCallback(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  }, []);

  const pushMsg = useCallback((msg: Omit<ChatMsg, "id">) => {
    const full = { ...msg, id: uid() } as ChatMsg;
    setMessages((prev) => [...prev, full]);
    scrollToBottom();
  }, [scrollToBottom]);

  const replaceTyping = useCallback((replacement: Omit<ChatMsg, "id">) => {
    setMessages((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i >= 0; i--) {
        if (copy[i].type === "typing") {
          copy[i] = { ...replacement, id: copy[i].id } as ChatMsg;
          return copy;
        }
      }
      return [...copy, { ...replacement, id: uid() } as ChatMsg];
    });
    scrollToBottom();
  }, [scrollToBottom]);

  const updateCardsMsg = useCallback((selectedId: string) => {
    setMessages((prev) => prev.map((m) =>
      m.type === "cards" && !m.selectedId ? { ...m, selectedId } : m
    ));
  }, []);

  const generateCards = async () => {
    const text = inputText.trim();
    if (!text || phase === "loading") return;
    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRawInput(text);
    pushMsg({ type: "user", text });
    pushMsg({ type: "typing", label: "Crafting your concepts…" });
    setPhase("loading");

    try {
      const res = await fetch(`${BASE_URL()}/api/story/desire/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: text, tasteProfile: profile ?? undefined }),
      });
      if (!res.ok) throw new Error("Server error");
      const data = await res.json();
      const result: ConceptCard[] = Array.isArray(data.cards) ? data.cards : [];
      if (result.length === 0) throw new Error("No concepts returned");
      setCards(result);
      replaceTyping({ type: "cards", cards: result });
      setPhase("cards");
      setInputText("");
    } catch (err: any) {
      replaceTyping({ type: "error", text: err.message || "Generation failed. Try again." });
      setPhase("input");
    }
  };

  const refineCards = async () => {
    const text = refineText.trim();
    if (!text || phase === "loading") return;
    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    addRefinement(text);
    pushMsg({ type: "user", text });
    pushMsg({ type: "typing", label: "Refining your story…" });
    setRefineText("");
    setPhase("loading");

    try {
      const res = await fetch(`${BASE_URL()}/api/story/desire/refine`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cards, refinement: text }),
      });
      if (!res.ok) throw new Error("Server error");
      const data = await res.json();
      const result: ConceptCard[] = Array.isArray(data.cards) ? data.cards : [];
      setCards(result);
      replaceTyping({ type: "cards", cards: result });
      setPhase("cards");
    } catch (err: any) {
      replaceTyping({ type: "error", text: err.message || "Refinement failed." });
      setPhase("cards");
    }
  };

  const selectCard = async (card: ConceptCard) => {
    if (phase !== "cards") return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPendingCard(card);
    setSelectedConcept(card);
    updateCardsMsg(card.id ?? card.title);
    pushMsg({ type: "user", text: `I choose: ${card.title}` });
    pushMsg({ type: "typing", label: "Crafting your story blueprint…" });
    setPhase("outline-loading");

    try {
      const res = await fetch(`${BASE_URL()}/api/story/outline/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          concept: card,
          chapterCount: 3,
          seriesContext: seriesContext ?? undefined,
        }),
      });
      if (!res.ok) throw new Error("Outline failed");
      const data = await res.json();
      const outline = data.outline ?? data;
      setPendingOutline(outline);
      setGeneratedOutline(outline);
      replaceTyping({ type: "outline", outline });
      setPhase("outline");
    } catch (err: any) {
      replaceTyping({ type: "error", text: "Blueprint failed — try choosing another concept." });
      setPhase("cards");
    }
  };

  const startWriting = () => {
    if (!pendingOutline) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const story = {
      id: Date.now().toString(),
      outline: pendingOutline,
      chapters: {} as Record<number, string>,
      generatedCount: 0,
      heat,
      conceptCard: pendingCard ?? undefined,
      createdAt: new Date().toISOString(),
      status: "active" as const,
      ...(seriesContext?.parentId ? { seriesParentId: seriesContext.parentId } : {}),
    };
    saveStory(story);
    setCurrentStory(story);
    reset();
    router.push("/reader");
  };

  const goCustomize = () => {
    router.push("/outline");
  };

  const renderMsg = (msg: ChatMsg) => {
    if (msg.type === "user") {
      return (
        <View key={msg.id} style={msgStyles.userRow}>
          <View style={[msgStyles.userBubble, { backgroundColor: colors.primary }]}>
            <Text style={[msgStyles.userText, { color: colors.primaryForeground }]}>{msg.text}</Text>
          </View>
        </View>
      );
    }

    if (msg.type === "typing") {
      return (
        <View key={msg.id} style={msgStyles.assistRow}>
          <TypingBubble label={msg.label} colors={colors} />
        </View>
      );
    }

    if (msg.type === "cards") {
      return (
        <View key={msg.id} style={msgStyles.assistRow}>
          <View style={{ flex: 1 }}>
            <View style={[msgStyles.assistLabelRow, { gap: 8, flexDirection: "row", alignItems: "center", marginBottom: 8 }]}>
              <AuthorAvatar colors={colors} />
              <Text style={[msgStyles.assistLabel, { color: colors.mutedForeground }]}>
                {msg.selectedId ? "You chose your concept" : "Pick a concept to build from"}
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={msgStyles.cardsScroll}
            >
              {msg.cards.map((card, i) => {
                const cardId = card.id ?? card.title;
                return (
                  <ConceptCardItem
                    key={i}
                    card={card}
                    selected={msg.selectedId === cardId}
                    disabled={!!msg.selectedId}
                    onPress={() => selectCard(card)}
                    colors={colors}
                  />
                );
              })}
            </ScrollView>
          </View>
        </View>
      );
    }

    if (msg.type === "outline") {
      return (
        <View key={msg.id} style={msgStyles.assistRow}>
          <View style={{ flex: 1 }}>
            <View style={[{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }]}>
              <AuthorAvatar colors={colors} />
              <Text style={[msgStyles.assistLabel, { color: colors.mutedForeground }]}>
                Here's your story blueprint
              </Text>
            </View>
            <BlueprintMsg
              outline={msg.outline}
              colors={colors}
              onStart={startWriting}
              onEdit={goCustomize}
            />
          </View>
        </View>
      );
    }

    if (msg.type === "error") {
      return (
        <View key={msg.id} style={msgStyles.assistRow}>
          <AuthorAvatar colors={colors} />
          <View style={[msgStyles.errorBubble, { backgroundColor: colors.rose + "18", borderColor: colors.rose + "40" }]}>
            <Ionicons name="alert-circle-outline" size={14} color={colors.rose} />
            <Text style={[msgStyles.errorText, { color: colors.rose }]}>{msg.text}</Text>
          </View>
        </View>
      );
    }

    return null;
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 10, borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => { reset(); router.back(); }}
          hitSlop={14}
          style={styles.headerBtn}
        >
          <Ionicons name="chevron-back" size={22} color={colors.foreground} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>New Story</Text>
          {seriesContext && (
            <Text style={[styles.headerSub, { color: colors.gold }]}>✦ Saga Continuation</Text>
          )}
        </View>
        <View style={styles.headerBtn} />
      </View>

      {/* Chat thread */}
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: botPad + 120 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {messages.length === 0 && (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.primary + "18" }]}>
              <Text style={{ fontSize: 32 }}>✦</Text>
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>What's your desire?</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              A feeling, a fantasy, a scenario.{"\n"}Your AI author shapes it into a story.
            </Text>
            {profile && (
              <View style={[styles.profileChip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.profileChipText, { color: colors.gold }]}>
                  ✦ {profile.tropes.slice(0, 2).join(" · ")} · {profile.style}
                </Text>
              </View>
            )}
          </View>
        )}

        {messages.map((msg) => renderMsg(msg))}
      </ScrollView>

      {/* Footer */}
      <View style={[styles.footer, { borderTopColor: colors.border, paddingBottom: botPad + 8, backgroundColor: colors.background }]}>
        {phase === "input" ? (
          <View style={[styles.inputRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder="A forbidden affair, two strangers stranded together…"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.input, { color: colors.foreground }]}
              multiline
              maxLength={500}
              autoFocus={!rawInput}
              returnKeyType="send"
              blurOnSubmit
              onSubmitEditing={generateCards}
            />
            <Pressable
              onPress={generateCards}
              disabled={!inputText.trim()}
              style={[styles.sendBtn, { backgroundColor: inputText.trim() ? colors.primary : colors.muted }]}
            >
              <Ionicons name="arrow-up" size={16} color={inputText.trim() ? colors.primaryForeground : colors.mutedForeground} />
            </Pressable>
          </View>
        ) : phase === "cards" ? (
          <View style={[styles.inputRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TextInput
              value={refineText}
              onChangeText={setRefineText}
              placeholder="Refine: darker, slow burn, different setting…"
              placeholderTextColor={colors.mutedForeground}
              style={[styles.input, { color: colors.foreground }]}
              returnKeyType="send"
              onSubmitEditing={refineCards}
            />
            <Pressable
              onPress={refineCards}
              disabled={!refineText.trim()}
              style={[styles.sendBtn, { backgroundColor: refineText.trim() ? colors.gold : colors.muted }]}
            >
              <Ionicons name="arrow-up" size={16} color={refineText.trim() ? colors.background : colors.mutedForeground} />
            </Pressable>
          </View>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

const msgStyles = StyleSheet.create({
  userRow: { alignItems: "flex-end", marginBottom: 10 },
  userBubble: { maxWidth: "78%", borderRadius: 18, borderBottomRightRadius: 4, paddingHorizontal: 16, paddingVertical: 10 },
  userText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  assistRow: { marginBottom: 10, gap: 0 },
  assistLabelRow: {},
  assistLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cardsScroll: { paddingLeft: 38, paddingRight: 8, gap: 10 },
  errorBubble: {
    flexDirection: "row", alignItems: "center", gap: 8,
    maxWidth: "78%", borderRadius: 14, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
});

const styles = StyleSheet.create({
  root: { flex: 1 },

  header: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 16, paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  headerSub: { fontSize: 11, fontFamily: "Inter_500Medium", marginTop: 1 },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 14, paddingTop: 20, gap: 0 },

  emptyState: { alignItems: "center", paddingTop: 48, paddingHorizontal: 32, gap: 12 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  emptyTitle: { fontSize: 24, fontFamily: "Inter_700Bold", textAlign: "center" },
  emptySub: { fontSize: 15, textAlign: "center", lineHeight: 24 },
  profileChip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, marginTop: 4 },
  profileChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  footer: {
    paddingHorizontal: 12, paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  inputRow: {
    flexDirection: "row", alignItems: "flex-end",
    borderRadius: 28, borderWidth: 1,
    paddingLeft: 16, paddingRight: 6, paddingVertical: 6, gap: 8,
  },
  input: {
    flex: 1, fontSize: 15, fontFamily: "Inter_400Regular",
    maxHeight: 100, paddingVertical: 6,
  },
  sendBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", flexShrink: 0 },
});
