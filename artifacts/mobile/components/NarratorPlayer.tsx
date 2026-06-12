import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";

interface Props {
  storyText: string;
  voice: string;
}

const VOICES = [
  { id: "en-US-Journey-F", label: "Aria", gender: "F" },
  { id: "en-US-Journey-D", label: "Dante", gender: "M" },
  { id: "en-US-Neural2-C", label: "Clara", gender: "F" },
  { id: "en-US-Neural2-J", label: "James", gender: "M" },
];

export function NarratorPlayer({ storyText, voice: initialVoice }: Props) {
  const colors = useColors();
  const [selectedVoice, setSelectedVoice] = useState(initialVoice || VOICES[0].id);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);

  const fetchAudio = async (voice: string): Promise<AudioBuffer | null> => {
    const domain = process.env.EXPO_PUBLIC_DOMAIN;
    const base = domain ? `https://${domain}` : "";
    const res = await fetch(`${base}/api/story/narrate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: storyText.slice(0, 4000), voice }),
    });
    if (!res.ok) throw new Error("Narration request failed");
    const data = (await res.json()) as { audioBase64: string; mimeType: string };

    const byteStr = atob(data.audioBase64);
    const bytes = new Uint8Array(byteStr.length);
    for (let i = 0; i < byteStr.length; i++) bytes[i] = byteStr.charCodeAt(i);

    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext ||
        (window as any).webkitAudioContext)();
    }
    return audioCtxRef.current.decodeAudioData(bytes.buffer);
  };

  const handlePlay = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (Platform.OS !== "web") {
      setError("Live narration is available in the web preview. Scan the QR to test on device.");
      return;
    }

    if (playing) {
      sourceRef.current?.stop();
      sourceRef.current = null;
      setPlaying(false);
      return;
    }

    setError(null);

    try {
      let buf = audioBufferRef.current;
      if (!buf) {
        setLoading(true);
        buf = await fetchAudio(selectedVoice);
        audioBufferRef.current = buf;
        setLoading(false);
      }

      if (!buf || !audioCtxRef.current) return;

      if (audioCtxRef.current.state === "suspended") {
        await audioCtxRef.current.resume();
      }

      const src = audioCtxRef.current.createBufferSource();
      src.buffer = buf;
      src.connect(audioCtxRef.current.destination);
      src.onended = () => setPlaying(false);
      src.start(0);
      sourceRef.current = src;
      setPlaying(true);
    } catch (e) {
      setLoading(false);
      setError("Narration failed. Check your API key has Text-to-Speech enabled.");
    }
  };

  const handleStop = () => {
    sourceRef.current?.stop();
    sourceRef.current = null;
    setPlaying(false);
  };

  const switchVoice = (voiceId: string) => {
    Haptics.selectionAsync();
    if (playing) handleStop();
    setSelectedVoice(voiceId);
    audioBufferRef.current = null;
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.label, { color: colors.gold }]}>LIVE NARRATOR</Text>

      <View style={styles.voiceRow}>
        {VOICES.map((v) => (
          <Pressable
            key={v.id}
            onPress={() => switchVoice(v.id)}
            style={[
              styles.voiceBtn,
              {
                backgroundColor:
                  selectedVoice === v.id ? colors.primary : colors.secondary,
                borderColor:
                  selectedVoice === v.id ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.voiceName,
                {
                  color:
                    selectedVoice === v.id
                      ? colors.primaryForeground
                      : colors.mutedForeground,
                },
              ]}
            >
              {v.label}
            </Text>
            <Text style={[styles.voiceGender, { color: colors.goldDim }]}>
              {v.gender === "F" ? "♀" : "♂"}
            </Text>
          </Pressable>
        ))}
      </View>

      {error && (
        <Text style={[styles.error, { color: colors.rose }]}>{error}</Text>
      )}

      <View style={styles.controls}>
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <Pressable
            onPress={handlePlay}
            style={[styles.playBtn, { backgroundColor: colors.primary }]}
          >
            <Ionicons
              name={playing ? "pause" : "play"}
              size={22}
              color={colors.primaryForeground}
            />
          </Pressable>
        )}
        {(playing || audioBufferRef.current) && !loading && (
          <Pressable onPress={handleStop} style={styles.stopBtn}>
            <Ionicons name="stop" size={18} color={colors.mutedForeground} />
          </Pressable>
        )}
        <Text style={[styles.hint, { color: colors.mutedForeground }]}>
          {playing
            ? "Narrating..."
            : loading
            ? "Preparing voice..."
            : "Tap to hear your story"}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  label: {
    fontSize: 10,
    letterSpacing: 2,
    marginBottom: 12,
    fontFamily: "Inter_600SemiBold",
  },
  voiceRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
    flexWrap: "wrap",
  },
  voiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  voiceName: { fontSize: 12, fontFamily: "Inter_500Medium" },
  voiceGender: { fontSize: 12 },
  controls: { flexDirection: "row", alignItems: "center", gap: 12 },
  playBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  stopBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  hint: { fontSize: 13, flex: 1, fontFamily: "Inter_400Regular" },
  error: { fontSize: 12, marginBottom: 10, lineHeight: 18 },
});
