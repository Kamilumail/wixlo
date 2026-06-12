import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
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

import { usePerform } from "@/context/PerformContext";
import { useColors } from "@/hooks/useColors";

const BASE_URL = () => {
  const d = process.env.EXPO_PUBLIC_DOMAIN;
  return d ? `https://${d}` : "";
};

const QUICK_ACTIONS = [
  { emoji: "🔥", label: "Escalate",  note: "Escalate the intensity and desire between them" },
  { emoji: "⏳", label: "Slow Burn", note: "Slow the pace — let the tension simmer without release" },
  { emoji: "✨", label: "Touch",     note: "One character makes deliberate physical contact with the other" },
  { emoji: "💥", label: "Argue",    note: "They get into real conflict — something genuine is at stake" },
  { emoji: "💌", label: "Confess",  note: "One of them admits what they truly feel or want" },
  { emoji: "💔", label: "Pull Away", note: "One of them tries to create emotional or physical distance" },
  { emoji: "😈", label: "Push It",  note: "Push the scene toward something more transgressive and explicit" },
  { emoji: "🎲", label: "Surprise", note: "Something unexpected happens that changes the dynamic" },
];

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

// ─── Message types ──────────────────────────────────────────────────────────────

type PerformMsg =
  | { id: string; type: "scene_start"; premise: string }
  | { id: string; type: "character"; character: string; content: string; color: string; avatar: string }
  | { id: string; type: "director"; content: string }
  | { id: string; type: "act_break"; actNumber: number; mood: string };

type TypingChar = { name: string; color: string; avatar: string };

// ─── SceneStartCard ─────────────────────────────────────────────────────────────

function SceneStartCard({ premise, colors }: { premise: string; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={[sc.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[sc.label, { color: colors.mutedForeground }]}>THE SCENE</Text>
      <Text style={[sc.premise, { color: colors.foreground }]}>{premise}</Text>
    </View>
  );
}

const sc = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    marginHorizontal: 20,
    marginVertical: 16,
    alignItems: "center",
  },
  label: {
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    letterSpacing: 2,
    marginBottom: 10,
  },
  premise: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
    lineHeight: 25,
    fontStyle: "italic",
  },
});

// ─── CharBubble ──────────────────────────────────────────────────────────────────

function CharBubble({
  character, content, color, avatar, colors,
}: {
  character: string; content: string; color: string; avatar: string; colors: ReturnType<typeof useColors>;
}) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 12 }).start();
  }, []);

  return (
    <Animated.View
      style={[
        chb.row,
        {
          opacity: anim,
          transform: [{ translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }],
        },
      ]}
    >
      <View style={[chb.avatar, { backgroundColor: color + "22" }]}>
        <Text style={[chb.avatarText, { color }]}>{avatar}</Text>
      </View>
      <View style={chb.wrap}>
        <Text style={[chb.name, { color }]}>{character}</Text>
        <View style={[chb.bubble, { backgroundColor: colors.surface, borderColor: color + "28" }]}>
          <Text style={[chb.text, { color: colors.foreground }]}>{content}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

const chb = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: 10, marginHorizontal: 16, marginVertical: 5 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  avatarText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  wrap: { flex: 1, maxWidth: "82%", gap: 3 },
  name: { fontSize: 10, fontFamily: "Inter_600SemiBold", marginLeft: 6 },
  bubble: {
    borderRadius: 18,
    borderTopLeftRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  text: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 23 },
});

// ─── DirectorCard ────────────────────────────────────────────────────────────────

function DirectorCard({ content }: { content: string }) {
  return (
    <View style={dc.outer}>
      <View style={dc.card}>
        <Text style={dc.eyebrow}>🎬  DIRECTOR</Text>
        <Text style={dc.content}>{content}</Text>
      </View>
    </View>
  );
}

const GOLD = "#c9973a";
const dc = StyleSheet.create({
  outer: { marginHorizontal: 36, marginVertical: 12 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: GOLD + "50",
    backgroundColor: GOLD + "10",
    paddingHorizontal: 18,
    paddingVertical: 14,
    alignItems: "center",
    gap: 6,
  },
  eyebrow: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 2, color: GOLD, opacity: 0.75 },
  content: { fontSize: 14, fontFamily: "Inter_500Medium", fontStyle: "italic", textAlign: "center", lineHeight: 21, color: GOLD },
});

// ─── ActBreak ────────────────────────────────────────────────────────────────────

function ActBreak({ actNumber, mood, colors }: { actNumber: number; mood: string; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={abr.row}>
      <View style={[abr.line, { backgroundColor: colors.border }]} />
      <Text style={[abr.text, { color: colors.mutedForeground }]}>
        Act {actNumber} · {mood}
      </Text>
      <View style={[abr.line, { backgroundColor: colors.border }]} />
    </View>
  );
}

const abr = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", marginHorizontal: 16, marginVertical: 18, gap: 12 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  text: { fontSize: 10, fontFamily: "Inter_500Medium", letterSpacing: 0.5 },
});

// ─── TypingBubble ────────────────────────────────────────────────────────────────

function TypingBubble({ char, colors }: { char: TypingChar; colors: ReturnType<typeof useColors> }) {
  const d1 = useRef(new Animated.Value(0.3)).current;
  const d2 = useRef(new Animated.Value(0.3)).current;
  const d3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const dot = (val: Animated.Value, del: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(del),
          Animated.timing(val, { toValue: 1, duration: 280, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.3, duration: 280, useNativeDriver: true }),
        ]),
      );
    const a1 = dot(d1, 0);
    const a2 = dot(d2, 180);
    const a3 = dot(d3, 360);
    a1.start(); a2.start(); a3.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, []);

  return (
    <View style={[chb.row, { marginBottom: 4 }]}>
      <View style={[chb.avatar, { backgroundColor: char.color + "22" }]}>
        <Text style={[chb.avatarText, { color: char.color }]}>{char.avatar}</Text>
      </View>
      <View style={[chb.bubble, {
        backgroundColor: colors.surface,
        borderColor: char.color + "28",
        paddingVertical: 16,
        paddingHorizontal: 20,
      }]}>
        <View style={{ flexDirection: "row", gap: 5, alignItems: "center" }}>
          {[d1, d2, d3].map((dot, i) => (
            <Animated.View
              key={i}
              style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: char.color, opacity: dot }}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

// ─── PerformScreen ───────────────────────────────────────────────────────────────

export default function PerformScreen() {
  const router = useRouter();
  const { scene, clearScene } = usePerform();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 16 : insets.bottom;

  const [messages, setMessages] = useState<PerformMsg[]>([]);
  const [typingChar, setTypingChar] = useState<TypingChar | null>(null);
  const [isPerforming, setIsPerforming] = useState(false);
  const [actNumber, setActNumber] = useState(1);
  const [directorInput, setDirectorInput] = useState("");

  const scrollRef = useRef<ScrollView>(null);
  const mountedRef = useRef(true);
  const isPerformingRef = useRef(false);
  const actNumberRef = useRef(1);
  const historyRef = useRef<Array<{ character: string; content: string }>>([]);

  useEffect(() => {
    return () => { mountedRef.current = false; };
  }, []);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  }, []);

  const addMsg = useCallback((msg: Omit<PerformMsg, "id">) => {
    const full = { ...msg, id: uid() } as PerformMsg;
    setMessages((prev) => [...prev, full]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  }, []);

  const performAct = useCallback(
    async (directorNote?: string) => {
      if (!scene || isPerformingRef.current) return;
      isPerformingRef.current = true;
      setIsPerforming(true);

      try {
        const res = await fetch(`${BASE_URL()}/api/story/perform`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            characters: scene.characters,
            scenePremise: scene.premise,
            heatLevel: scene.heatLevel,
            history: historyRef.current.slice(-8),
            directorNote,
            actNumber: actNumberRef.current,
          }),
        });
        if (!res.ok) throw new Error("Perform failed");
        const data = await res.json();
        const act: Array<{ character: string; content: string }> = data.act ?? [];
        const mood: string = data.mood ?? "charged";

        if (!mountedRef.current) return;

        if (actNumberRef.current > 1) {
          addMsg({ type: "act_break", actNumber: actNumberRef.current, mood });
          await delay(500);
        }

        for (let i = 0; i < act.length; i++) {
          if (!mountedRef.current) return;
          const exchange = act[i];
          const char = scene.characters.find((c) => c.name === exchange.character);
          const color = char?.color ?? "#c8102e";
          const avatar = (exchange.character[0] ?? "?").toUpperCase();

          setTypingChar({ name: exchange.character, color, avatar });
          scrollToBottom();
          await delay(700 + Math.random() * 500);
          if (!mountedRef.current) return;

          setTypingChar(null);
          addMsg({ type: "character", character: exchange.character, content: exchange.content, color, avatar });
          historyRef.current = [
            ...historyRef.current,
            { character: exchange.character, content: exchange.content },
          ];

          if (i < act.length - 1) {
            await delay(280 + Math.random() * 320);
          }
        }

        if (!mountedRef.current) return;
        actNumberRef.current++;
        setActNumber((prev) => prev + 1);
      } catch (err) {
        console.error("performAct error:", err);
      } finally {
        if (mountedRef.current) {
          isPerformingRef.current = false;
          setIsPerforming(false);
        }
      }
    },
    [scene, addMsg, scrollToBottom],
  );

  useEffect(() => {
    if (!scene) { router.replace("/"); return; }
    addMsg({ type: "scene_start", premise: scene.premise });
    const t = setTimeout(() => performAct(), 1000);
    return () => clearTimeout(t);
  }, []);

  const sendDirection = useCallback(async () => {
    const note = directorInput.trim();
    if (!note || isPerformingRef.current) return;
    addMsg({ type: "director", content: note });
    setDirectorInput("");
    await delay(350);
    performAct(note);
  }, [directorInput, addMsg, performAct]);

  const quickDirect = useCallback(
    async (note: string) => {
      if (isPerformingRef.current) return;
      addMsg({ type: "director", content: note });
      await delay(300);
      performAct(note);
    },
    [addMsg, performAct],
  );

  const handleBack = () => {
    clearScene();
    router.back();
  };

  if (!scene) return null;

  return (
    <KeyboardAvoidingView
      style={[s.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* ── Header ── */}
      <View style={[s.header, { paddingTop: topPad, borderBottomColor: colors.border }]}>
        <Pressable onPress={handleBack} hitSlop={14} style={s.backBtn}>
          <Text style={[s.backArrow, { color: colors.mutedForeground }]}>←</Text>
        </Pressable>

        <View style={s.headerCenter}>
          <Text style={[s.title, { color: colors.foreground }]}>The Stage</Text>
          <View style={s.charDots}>
            {scene.characters.map((c, i) => (
              <View key={i} style={[s.dot, { backgroundColor: c.color }]}>
                <Text style={s.dotText}>{c.avatar}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={s.actWrap}>
          <Text style={[s.actText, { color: colors.mutedForeground }]}>Act {actNumber}</Text>
        </View>
      </View>

      {/* ── Chat ── */}
      <ScrollView
        ref={scrollRef}
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((msg) => {
          if (msg.type === "scene_start") {
            return <SceneStartCard key={msg.id} premise={msg.premise} colors={colors} />;
          }
          if (msg.type === "character") {
            return (
              <CharBubble
                key={msg.id}
                character={msg.character}
                content={msg.content}
                color={msg.color}
                avatar={msg.avatar}
                colors={colors}
              />
            );
          }
          if (msg.type === "director") {
            return <DirectorCard key={msg.id} content={msg.content} />;
          }
          if (msg.type === "act_break") {
            return (
              <ActBreak key={msg.id} actNumber={msg.actNumber} mood={msg.mood} colors={colors} />
            );
          }
          return null;
        })}

        {typingChar && <TypingBubble char={typingChar} colors={colors} />}
        <View style={{ height: 12 }} />
      </ScrollView>

      {/* ── Director controls ── */}
      <View style={[s.footer, { borderTopColor: colors.border, paddingBottom: botPad + 8 }]}>
        {/* Quick actions */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={s.quickRow}
          contentContainerStyle={s.quickContent}
        >
          {QUICK_ACTIONS.map((qa, i) => (
            <Pressable
              key={i}
              onPress={() => quickDirect(qa.note)}
              disabled={isPerforming}
              style={[
                s.quickBtn,
                { backgroundColor: colors.surface, borderColor: colors.border, opacity: isPerforming ? 0.45 : 1 },
              ]}
            >
              <Text style={[s.quickText, { color: colors.foreground }]}>
                {qa.emoji} {qa.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Director input */}
        <View style={[s.inputRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={s.inputEmoji}>🎬</Text>
          <TextInput
            style={[s.input, { color: colors.foreground }]}
            placeholder="Direct the scene…"
            placeholderTextColor={colors.mutedForeground}
            value={directorInput}
            onChangeText={setDirectorInput}
            onSubmitEditing={sendDirection}
            returnKeyType="send"
          />
          {directorInput.trim().length > 0 && (
            <Pressable
              onPress={sendDirection}
              disabled={isPerforming}
              style={[s.sendBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={s.sendText}>↑</Text>
            </Pressable>
          )}
        </View>

        {/* Continue / Performing */}
        <View style={s.continueRow}>
          {isPerforming ? (
            <View style={s.performingRow}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[s.performingText, { color: colors.mutedForeground }]}>Performing…</Text>
            </View>
          ) : (
            <Pressable onPress={() => performAct()} style={[s.continueBtn, { borderColor: colors.border }]}>
              <Text style={[s.continueText, { color: colors.primary }]}>▶  Continue</Text>
            </Pressable>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  backArrow: { fontSize: 22 },
  headerCenter: { flex: 1, alignItems: "center", gap: 5 },
  title: { fontSize: 15, fontFamily: "Inter_700Bold", letterSpacing: 0.4 },
  charDots: { flexDirection: "row", gap: 4 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  dotText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#fff" },
  actWrap: { width: 48, alignItems: "flex-end" },
  actText: { fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 0.2 },

  scroll: { flex: 1 },
  scrollContent: { paddingTop: 8, paddingBottom: 8 },

  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    paddingHorizontal: 12,
    gap: 10,
  },

  quickRow: { flexGrow: 0 },
  quickContent: { gap: 6 },
  quickBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  quickText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 14,
    gap: 8,
  },
  inputEmoji: { fontSize: 15 },
  input: { flex: 1, height: 44, fontSize: 15, fontFamily: "Inter_400Regular" },
  sendBtn: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  sendText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },

  continueRow: { alignItems: "center", paddingBottom: 2 },
  performingRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8 },
  performingText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  continueBtn: { paddingHorizontal: 28, paddingVertical: 10, borderRadius: 20, borderWidth: 1 },
  continueText: { fontSize: 14, fontFamily: "Inter_600SemiBold", letterSpacing: 0.3 },
});
