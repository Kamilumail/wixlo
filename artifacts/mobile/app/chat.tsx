import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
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

import { ChatMessage, useChat } from "@/context/ChatContext";
import { useColors } from "@/hooks/useColors";

const BASE_URL = () => {
  const d = process.env.EXPO_PUBLIC_DOMAIN;
  return d ? `https://${d}` : "";
};

const DIRECTOR_CHIPS = [
  { label: "▶  Continue", action: "continue" },
  { label: "🔥  Intensify", action: "intensify" },
  { label: "📍  Change location", action: "location" },
  { label: "⏸  Slow down", action: "slow" },
  { label: "🎭  New act", action: "new_act" },
];

function TypingDots({ color }: { color: string }) {
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const anim = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0.3, duration: 300, useNativeDriver: true }),
          Animated.delay(600 - delay),
        ])
      );
    const a1 = anim(dot1, 0);
    const a2 = anim(dot2, 200);
    const a3 = anim(dot3, 400);
    a1.start(); a2.start(); a3.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, []);

  return (
    <View style={{ flexDirection: "row", gap: 4, paddingVertical: 4 }}>
      {[dot1, dot2, dot3].map((d, i) => (
        <Animated.View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color, opacity: d }} />
      ))}
    </View>
  );
}

function CharBubble({ msg, colors }: { msg: ChatMessage; colors: any }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(anim, { toValue: 1, tension: 60, friction: 10, useNativeDriver: true }).start();
  }, []);
  return (
    <Animated.View style={[cs.charRow, { opacity: anim, transform: [{ translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }] }]}>
      <View style={[cs.charAvatar, { backgroundColor: msg.characterColor ?? "#666" }]}>
        <Text style={cs.charAvatarTxt}>{(msg.characterName ?? "?")[0].toUpperCase()}</Text>
      </View>
      <View style={{ maxWidth: "75%" }}>
        <Text style={[cs.charName, { color: msg.characterColor ?? colors.mutedForeground }]}>{msg.characterName}</Text>
        <View style={[cs.charBubble, { backgroundColor: colors.surface, borderColor: (msg.characterColor ?? "#666") + "33" }]}>
          <Text style={[cs.bubbleTxt, { color: colors.foreground }]}>{msg.content}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

function UserBubble({ msg, colors }: { msg: ChatMessage; colors: any }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(anim, { toValue: 1, tension: 60, friction: 10, useNativeDriver: true }).start();
  }, []);
  return (
    <Animated.View style={[cs.userRow, { opacity: anim, transform: [{ translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
      <View style={[cs.userBubble, { backgroundColor: colors.primary }]}>
        <Text style={[cs.bubbleTxt, { color: colors.primaryForeground }]}>{msg.content}</Text>
      </View>
    </Animated.View>
  );
}

function SystemCard({ msg, colors }: { msg: ChatMessage; colors: any }) {
  return (
    <View style={cs.systemRow}>
      <View style={[cs.systemCard, { backgroundColor: colors.muted, borderColor: colors.border }]}>
        <Text style={[cs.systemTxt, { color: colors.mutedForeground }]}>{msg.content}</Text>
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { sessions, activeSessionId, appendMessage } = useChat();
  const session = activeSessionId ? sessions[activeSessionId] : null;
  const config = session?.config;
  const scrollRef = useRef<ScrollView>(null);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [userText, setUserText] = useState("");
  const [typing, setTyping] = useState<{ name: string; color: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [locationPrompt, setLocationPrompt] = useState(false);
  const [customDirector, setCustomDirector] = useState("");
  const [showDirector, setShowDirector] = useState(false);

  const messages = session?.messages ?? [];
  const isObserver = config?.userRole === "Observer";

  useEffect(() => {
    if (session && messages.length === 0) {
      triggerNextAct("begin");
    }
  }, [activeSessionId]);

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages.length, typing]);

  const makeId = () => Math.random().toString(36).slice(2);

  const triggerNextAct = useCallback(async (directive?: string) => {
    if (!session || !activeSessionId || loading) return;
    setLoading(true);

    const chars = config!.characters;
    const speakerIdx = messages.filter((m) => m.speaker === "character").length % chars.length;
    const nextChar = chars[speakerIdx];

    setTyping({ name: nextChar.name, color: nextChar.color });

    try {
      const res = await fetch(`${BASE_URL()}/api/chat/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characters: config!.characters,
          userRole: config!.userRole === "Custom" ? (config!.userRoleCustom ?? "Guest") : config!.userRole,
          userRelationship: config!.userRelationship,
          location: config!.location,
          premise: config!.premise,
          heatLevel: config!.heatLevel,
          history: messages.slice(-16).map((m) => ({
            speaker: m.speaker === "user" ? "User" : m.characterName ?? "Director",
            content: m.content,
          })),
          directive: directive ?? "continue",
          isObserver,
        }),
      });
      if (!res.ok) throw new Error("Request failed");
      const data = await res.json();
      setTyping(null);

      if (data.turns && Array.isArray(data.turns)) {
        for (const turn of data.turns) {
          const char = chars.find((c) => c.name === turn.character) ?? chars[0];
          const msg: ChatMessage = {
            id: makeId(),
            speaker: "character",
            characterName: char.name,
            characterColor: char.color,
            content: turn.content,
            timestamp: new Date().toISOString(),
          };
          appendMessage(activeSessionId, msg);
          await new Promise((r) => setTimeout(r, 700));
        }
      }

      if (data.locationSuggestion) {
        const sysMsg: ChatMessage = {
          id: makeId(),
          speaker: "system",
          content: `📍 Scene shifts to: ${data.locationSuggestion}`,
          timestamp: new Date().toISOString(),
        };
        appendMessage(activeSessionId, sysMsg);
      }
    } catch {
      setTyping(null);
    }
    setLoading(false);
  }, [session, activeSessionId, messages, loading, config, isObserver]);

  const sendUserMessage = async () => {
    if (!userText.trim() || !activeSessionId || loading) return;
    const text = userText.trim();
    setUserText("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const userMsg: ChatMessage = {
      id: makeId(),
      speaker: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };
    appendMessage(activeSessionId, userMsg);
    await triggerNextAct(`User said: "${text}" — respond to this naturally`);
  };

  const handleChip = (action: string) => {
    Haptics.selectionAsync();
    const directives: Record<string, string> = {
      continue: "continue naturally",
      intensify: "raise the tension and desire significantly",
      slow: "slow down and become more tender and contemplative",
      new_act: "transition to a new act — something shifts in the scene",
      location: "naturally transition them to a new location in the same area",
    };
    triggerNextAct(directives[action] ?? action);
  };

  const handleDirectorNote = () => {
    if (!customDirector.trim()) return;
    const note = customDirector.trim();
    setCustomDirector("");
    setShowDirector(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!activeSessionId) return;
    const sysMsg: ChatMessage = {
      id: makeId(),
      speaker: "director",
      content: `🎬 Director: ${note}`,
      timestamp: new Date().toISOString(),
    };
    appendMessage(activeSessionId, sysMsg);
    triggerNextAct(`Director's note: "${note}" — weave this into the next exchange`);
  };

  if (!config) {
    return (
      <View style={[cs.root, { backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }]}>
        <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>No active scene.</Text>
        <Pressable onPress={() => router.push("/contacts")} style={{ marginTop: 16 }}>
          <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>Open Contacts</Text>
        </Pressable>
      </View>
    );
  }

  const castNames = config.characters.map((c) => c.name).join(" & ");

  return (
    <KeyboardAvoidingView
      style={[cs.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={[cs.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={{ paddingRight: 8 }}>
          <Ionicons name="chevron-back" size={24} color={colors.foreground} />
        </Pressable>
        <View style={cs.headerAvatarRow}>
          {config.characters.slice(0, 3).map((c, i) => (
            <View
              key={i}
              style={[cs.headerAvatar, { backgroundColor: c.color, marginLeft: i > 0 ? -10 : 0, zIndex: 3 - i }]}
            >
              <Text style={cs.headerAvatarTxt}>{c.avatar}</Text>
            </View>
          ))}
        </View>
        <View style={cs.headerCenter}>
          <Text style={[cs.headerName, { color: colors.foreground }]} numberOfLines={1}>{castNames}</Text>
          <Text style={[cs.headerSub, { color: colors.mutedForeground }]}>
            {config.location.emoji} {config.location.place}
            {config.userRole !== "Observer" ? ` · You: ${config.userRole}` : " · Watching"}
          </Text>
        </View>
        <Pressable
          onPress={() => setShowDirector((v) => !v)}
          style={[cs.directorBtn, { backgroundColor: showDirector ? colors.gold + "22" : colors.muted }]}
          hitSlop={8}
        >
          <Text style={{ fontSize: 16 }}>🎬</Text>
        </Pressable>
      </View>

      {/* Director input */}
      {showDirector && (
        <View style={[cs.directorRow, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <TextInput
            style={[cs.directorInput, { color: colors.foreground }]}
            placeholder="Direct the scene… (e.g. make them argue)"
            placeholderTextColor={colors.mutedForeground}
            value={customDirector}
            onChangeText={setCustomDirector}
            onSubmitEditing={handleDirectorNote}
            returnKeyType="send"
          />
          <Pressable onPress={handleDirectorNote} style={[cs.directorSend, { backgroundColor: colors.gold }]}>
            <Ionicons name="arrow-up" size={16} color="#fff" />
          </Pressable>
        </View>
      )}

      {/* Messages */}
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={cs.messageList}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {/* Scene opener card */}
        <View style={[cs.sceneBanner, { backgroundColor: colors.muted, borderColor: colors.border }]}>
          <Text style={[cs.sceneBannerTxt, { color: colors.mutedForeground }]}>
            {config.location.emoji} {config.location.category} · {config.location.place}
            {config.premise ? `\n"${config.premise}"` : ""}
          </Text>
        </View>

        {messages.map((msg) => {
          if (msg.speaker === "character") return <CharBubble key={msg.id} msg={msg} colors={colors} />;
          if (msg.speaker === "user") return <UserBubble key={msg.id} msg={msg} colors={colors} />;
          return <SystemCard key={msg.id} msg={msg} colors={colors} />;
        })}

        {typing && (
          <View style={cs.charRow}>
            <View style={[cs.charAvatar, { backgroundColor: typing.color }]}>
              <Text style={cs.charAvatarTxt}>{typing.name[0].toUpperCase()}</Text>
            </View>
            <View style={{ maxWidth: "75%" }}>
              <Text style={[cs.charName, { color: typing.color }]}>{typing.name}</Text>
              <View style={[cs.charBubble, { backgroundColor: colors.surface, borderColor: typing.color + "33" }]}>
                <TypingDots color={typing.color} />
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Input area */}
      <View style={[cs.inputArea, { paddingBottom: insets.bottom + 8, backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        {isObserver ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={cs.chipsRow}>
            {DIRECTOR_CHIPS.map((chip) => (
              <Pressable
                key={chip.action}
                onPress={() => handleChip(chip.action)}
                disabled={loading}
                style={({ pressed }) => [
                  cs.chipBtn,
                  { backgroundColor: colors.muted, borderColor: colors.border, opacity: pressed || loading ? 0.6 : 1 }
                ]}
              >
                <Text style={[cs.chipTxt, { color: colors.foreground }]}>{chip.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <View style={cs.inputRow}>
            <TextInput
              style={[cs.textInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
              placeholder="Say something…"
              placeholderTextColor={colors.mutedForeground}
              value={userText}
              onChangeText={setUserText}
              multiline
              maxLength={500}
              returnKeyType="send"
              onSubmitEditing={sendUserMessage}
              blurOnSubmit={false}
            />
            <Pressable
              onPress={sendUserMessage}
              disabled={!userText.trim() || loading}
              style={({ pressed }) => [cs.sendBtn, { backgroundColor: colors.primary, opacity: pressed || !userText.trim() ? 0.5 : 1 }]}
            >
              <Ionicons name="arrow-up" size={20} color={colors.primaryForeground} />
            </Pressable>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const cs = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 12, paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, gap: 8,
  },
  headerAvatarRow: { flexDirection: "row", alignItems: "center" },
  headerAvatar: {
    width: 34, height: 34, borderRadius: 17,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#060106",
  },
  headerAvatarTxt: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#fff" },
  headerCenter: { flex: 1 },
  headerName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  headerSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  directorBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  directorRow: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 12, paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth, gap: 8,
  },
  directorInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", padding: 0 },
  directorSend: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  messageList: { paddingHorizontal: 12, paddingTop: 16, paddingBottom: 20, gap: 14 },
  sceneBanner: {
    alignSelf: "center", paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, marginBottom: 8,
  },
  sceneBannerTxt: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 18 },
  charRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  charAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  charAvatarTxt: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#fff" },
  charName: { fontSize: 11, fontFamily: "Inter_600SemiBold", marginBottom: 3, marginLeft: 2 },
  charBubble: {
    borderRadius: 18, borderTopLeftRadius: 4,
    paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1,
  },
  userRow: { flexDirection: "row", justifyContent: "flex-end" },
  userBubble: { borderRadius: 18, borderTopRightRadius: 4, paddingHorizontal: 14, paddingVertical: 10, maxWidth: "75%" },
  bubbleTxt: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22 },
  systemRow: { alignItems: "center" },
  systemCard: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth },
  systemTxt: { fontSize: 12, fontFamily: "Inter_400Regular", fontStyle: "italic" },
  inputArea: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8, paddingHorizontal: 12 },
  chipsRow: { gap: 8, paddingVertical: 4 },
  chipBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, borderWidth: 1 },
  chipTxt: { fontSize: 13, fontFamily: "Inter_500Medium" },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  textInput: {
    flex: 1, borderRadius: 22, borderWidth: 1,
    paddingHorizontal: 16, paddingVertical: 10,
    fontSize: 15, fontFamily: "Inter_400Regular",
    maxHeight: 120, lineHeight: 22,
  },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});
