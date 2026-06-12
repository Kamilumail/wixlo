import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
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

interface Props {
  storyTitle: string;
  currentParagraph: string;
  onClose: () => void;
}

interface Message {
  role: "user" | "narrator";
  content: string;
}

const VOICES = [
  { id: "en-US-Journey-F", label: "Aria", gender: "F" },
  { id: "en-US-Journey-D", label: "Dante", gender: "M" },
  { id: "en-US-Neural2-C", label: "Clara", gender: "F" },
  { id: "en-US-Neural2-J", label: "James", gender: "M" },
];

const BASE_URL = () => {
  const d = process.env.EXPO_PUBLIC_DOMAIN;
  return d ? `https://${d}` : "";
};

export function LiveNarrator({ storyTitle, currentParagraph, onClose }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [messages, setMessages] = useState<Message[]>([
    {
      role: "narrator",
      content: `Welcome to "${storyTitle}". I am your narrator. Shall I begin?`,
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState(VOICES[0].id);
  const [audioError, setAudioError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const getAudioCtx = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioCtxRef.current;
  };

  const playBase64Audio = async (base64: string): Promise<void> => {
    return new Promise(async (resolve, reject) => {
      try {
        const ctx = getAudioCtx();
        if (ctx.state === "suspended") await ctx.resume();
        const byteStr = atob(base64);
        const bytes = new Uint8Array(byteStr.length);
        for (let i = 0; i < byteStr.length; i++) bytes[i] = byteStr.charCodeAt(i);
        const buffer = await ctx.decodeAudioData(bytes.buffer);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.onended = () => resolve();
        src.start(0);
        sourceRef.current = src;
      } catch (e) {
        reject(e);
      }
    });
  };

  const fetchAndPlayTTS = async (text: string) => {
    if (Platform.OS !== "web") {
      setAudioError("Audio narration works in the web preview.");
      return;
    }
    setAudioError(null);
    try {
      const res = await fetch(`${BASE_URL()}/api/story/narrate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice: selectedVoice }),
      });
      if (!res.ok) throw new Error("TTS failed");
      const data = (await res.json()) as { audioBase64: string };
      await playBase64Audio(data.audioBase64);
    } catch {
      setAudioError("TTS unavailable — make sure Google Cloud TTS is enabled on your API key.");
    }
  };

  const handleNarrate = async () => {
    if (playing) {
      sourceRef.current?.stop();
      setPlaying(false);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPlaying(true);
    try {
      await fetchAndPlayTTS(currentParagraph);
    } finally {
      setPlaying(false);
    }
  };

  const sendMessage = async () => {
    if (!inputText.trim() || loading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const userMsg: Message = { role: "user", content: inputText.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputText("");
    setLoading(true);

    try {
      const res = await fetch(`${BASE_URL()}/api/story/narrator/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyTitle,
          currentParagraph,
          messages: newMessages,
        }),
      });

      if (!res.body) throw new Error("No body");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let narratorReply = "";
      setMessages((prev) => [...prev, { role: "narrator", content: "" }]);

      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const p = JSON.parse(line.slice(6));
              if (p.content) {
                narratorReply += p.content;
                setMessages((prev) => {
                  const updated = [...prev];
                  updated[updated.length - 1] = { role: "narrator", content: narratorReply };
                  return updated;
                });
              }
            } catch {}
          }
        }
      }

      if (narratorReply && Platform.OS === "web") fetchAndPlayTTS(narratorReply);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "narrator", content: "The narrator is momentarily lost in thought..." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.panel, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.handleRow}>
        <View style={[styles.handle, { backgroundColor: colors.border }]} />
        <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
          <Ionicons name="close" size={18} color={colors.mutedForeground} />
        </Pressable>
      </View>

      <Text style={[styles.label, { color: colors.gold }]}>LIVE NARRATOR</Text>

      <View style={styles.voiceRow}>
        {VOICES.map((v) => (
          <Pressable
            key={v.id}
            onPress={() => { Haptics.selectionAsync(); setSelectedVoice(v.id); sourceRef.current?.stop(); setPlaying(false); }}
            style={[
              styles.voiceChip,
              { backgroundColor: selectedVoice === v.id ? colors.primary : colors.secondary, borderColor: selectedVoice === v.id ? colors.primary : colors.border },
            ]}
          >
            <Text style={[styles.voiceName, { color: selectedVoice === v.id ? colors.primaryForeground : colors.mutedForeground }]}>
              {v.label} {v.gender === "F" ? "♀" : "♂"}
            </Text>
          </Pressable>
        ))}
        <Pressable
          onPress={handleNarrate}
          style={[styles.playBtn, { backgroundColor: playing ? colors.accent : colors.primary }]}
        >
          <Ionicons name={playing ? "pause" : "play"} size={16} color={colors.primaryForeground} />
        </Pressable>
      </View>

      {audioError && (
        <Text style={[styles.audioError, { color: colors.mutedForeground }]}>{audioError}</Text>
      )}

      <ScrollView
        ref={scrollRef}
        style={styles.chat}
        contentContainerStyle={{ gap: 10, paddingBottom: 8 }}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((m, i) => (
          <View
            key={i}
            style={[
              styles.bubble,
              m.role === "user"
                ? [styles.userBubble, { backgroundColor: colors.primary }]
                : [styles.narratorBubble, { backgroundColor: colors.muted, borderColor: colors.border }],
            ]}
          >
            {m.role === "narrator" && (
              <Text style={[styles.bubbleLabel, { color: colors.gold }]}>Narrator</Text>
            )}
            <Text style={[styles.bubbleText, { color: m.role === "user" ? colors.primaryForeground : colors.foreground }]}>
              {m.content}
            </Text>
          </View>
        ))}
        {loading && (
          <View style={[styles.narratorBubble, styles.bubble, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <ActivityIndicator size="small" color={colors.gold} />
          </View>
        )}
      </ScrollView>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[styles.inputRow, { paddingBottom: botPad + 8, borderTopColor: colors.border }]}>
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder="Talk to the narrator..."
            placeholderTextColor={colors.mutedForeground}
            style={[styles.textInput, { color: colors.foreground, backgroundColor: colors.input, borderColor: colors.border }]}
            returnKeyType="send"
            onSubmitEditing={sendMessage}
          />
          <Pressable
            onPress={sendMessage}
            disabled={!inputText.trim() || loading}
            style={[styles.sendBtn, { backgroundColor: inputText.trim() ? colors.primary : colors.muted }]}
          >
            <Ionicons name="arrow-forward" size={16} color={inputText.trim() ? colors.primaryForeground : colors.mutedForeground} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: "absolute", bottom: 0, left: 0, right: 0, height: "65%",
    borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, overflow: "hidden",
  },
  handleRow: { alignItems: "center", paddingTop: 10, paddingHorizontal: 16, marginBottom: 4, position: "relative" },
  handle: { width: 36, height: 4, borderRadius: 2 },
  closeBtn: { position: "absolute", right: 16, top: 8 },
  label: { fontSize: 9, letterSpacing: 3, fontFamily: "Inter_600SemiBold", paddingHorizontal: 16, marginBottom: 10 },
  voiceRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, marginBottom: 10, alignItems: "center" },
  voiceChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16, borderWidth: 1 },
  voiceName: { fontSize: 11, fontFamily: "Inter_500Medium" },
  playBtn: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", marginLeft: "auto" },
  audioError: { fontSize: 11, paddingHorizontal: 16, marginBottom: 6, lineHeight: 16 },
  chat: { flex: 1, paddingHorizontal: 16 },
  bubble: { maxWidth: "88%", borderRadius: 14, padding: 12 },
  userBubble: { alignSelf: "flex-end" },
  narratorBubble: { alignSelf: "flex-start", borderWidth: 1 },
  bubbleLabel: { fontSize: 9, letterSpacing: 1.5, marginBottom: 4, fontFamily: "Inter_600SemiBold" },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1 },
  textInput: { flex: 1, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, fontFamily: "Inter_400Regular" },
  sendBtn: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
