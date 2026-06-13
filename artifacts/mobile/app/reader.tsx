import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LiveNarrator } from "@/components/LiveNarrator";
import { PaywallModal } from "@/components/PaywallModal";
import { HEAT_ZONES, useHeat } from "@/context/HeatContext";
import { usePerform } from "@/context/PerformContext";
import { useStory, type CharacterMessage, type Highlight } from "@/context/StoryContext";
import { useColors } from "@/hooks/useColors";
import { usePremium } from "@/hooks/usePremium";

const BASE_URL = () => {
  const d = process.env.EXPO_PUBLIC_DOMAIN;
  return d ? `https://${d}` : "";
};

const ENHANCERS = [
  { id: "hotter",    emoji: "🔥", label: "Hotter" },
  { id: "vivid",     emoji: "✍️", label: "More Vivid" },
  { id: "forbidden", emoji: "💋", label: "Forbidden" },
  { id: "deeper",    emoji: "💓", label: "Deeper" },
];

const HIGHLIGHT_COLORS = ["#c8102e", "#c9973a", "#7a5e50", "#6b3a8c"];
const REACTIONS = ["🔥", "😮", "❤️", "😈", "🥺"];
const CHAR_COLORS = ["#c8102e", "#c9973a", "#6b3a8c", "#1e88e5"];

const FREE_STORY_LIMIT = 1;
const FREE_CHAPTER_LIMIT = 2;

// ─── Narrator Contacts ────────────────────────────────────────────────────────

const NARRATOR_CONTACTS = [
  { id: "aria",  name: "Aria",  emoji: "🌹", tagline: "Warm · Intimate · Aching" },
  { id: "dante", name: "Dante", emoji: "🖤", tagline: "Intense · Commanding · Dark" },
  { id: "clara", name: "Clara", emoji: "✨", tagline: "Playful · Teasing · Light" },
  { id: "james", name: "James", emoji: "🥃", tagline: "Calm · Deep · Measured" },
] as const;
type NarratorId = "aria" | "dante" | "clara" | "james";

// ─── Heat Dial ────────────────────────────────────────────────────────────────

function HeatDial({ colors }: { colors: any }) {
  const { zoneIndex, setZone, zone } = useHeat();
  const [showLabel, setShowLabel] = useState(false);
  const labelAnim = useRef(new Animated.Value(0)).current;

  const handleZonePress = (idx: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setZone(idx);
    setShowLabel(true);
    labelAnim.setValue(1);
    Animated.timing(labelAnim, { toValue: 0, duration: 1800, delay: 600, useNativeDriver: true }).start(() =>
      setShowLabel(false)
    );
  };

  return (
    <View style={styles.heatDial} pointerEvents="box-none">
      {showLabel && (
        <Animated.View
          style={[styles.heatLabel, { backgroundColor: colors.surface, borderColor: colors.border, opacity: labelAnim }]}
        >
          <Text style={[styles.heatLabelText, { color: zone.color }]}>{zone.emoji} {zone.label}</Text>
        </Animated.View>
      )}
      <View style={[styles.heatTrack, { backgroundColor: colors.border + "40" }]}>
        {[...HEAT_ZONES].reverse().map((z, reversedIdx) => {
          const realIdx = HEAT_ZONES.length - 1 - reversedIdx;
          const isActive = realIdx === zoneIndex;
          const isPast = realIdx <= zoneIndex;
          return (
            <Pressable
              key={z.level}
              onPress={() => handleZonePress(realIdx)}
              style={[
                styles.heatZone,
                {
                  backgroundColor: isPast ? z.color + (isActive ? "ff" : "88") : colors.border + "22",
                  borderRadius: isActive ? 8 : 6,
                  transform: [{ scaleX: isActive ? 1.25 : 1 }],
                },
              ]}
            >
              <Text style={[styles.heatZoneEmoji, { opacity: isActive ? 1 : 0.55 }]}>
                {z.emoji}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// ─── Typing Indicator ─────────────────────────────────────────────────────────

function TypingDots({ colors }: { colors: any }) {
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animate = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: 1, duration: 350, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0.3, duration: 350, useNativeDriver: true }),
        ])
      ).start();
    animate(dot1, 0);
    animate(dot2, 160);
    animate(dot3, 320);
    return () => { dot1.stopAnimation(); dot2.stopAnimation(); dot3.stopAnimation(); };
  }, []);

  return (
    <View style={styles.typingDots}>
      {[dot1, dot2, dot3].map((d, i) => (
        <Animated.View key={i} style={[styles.typingDot, { backgroundColor: colors.gold, opacity: d }]} />
      ))}
    </View>
  );
}

// ─── Character Group Chat ─────────────────────────────────────────────────────

function CharacterGroupChat({ messages, colors }: { messages: CharacterMessage[]; colors: any }) {
  const [visibleCount, setVisibleCount] = useState(0);
  const animsRef = useRef<Animated.Value[]>([]);

  // Ensure we have enough anim values
  while (animsRef.current.length < messages.length) {
    animsRef.current.push(new Animated.Value(0));
  }

  useEffect(() => {
    setVisibleCount(0);
    animsRef.current.forEach((a) => a.setValue(0));

    messages.forEach((_, i) => {
      setTimeout(() => {
        setVisibleCount((v) => Math.max(v, i + 1));
        Animated.spring(animsRef.current[i], {
          toValue: 1,
          tension: 60,
          friction: 9,
          useNativeDriver: true,
        }).start();
      }, i * 700 + 500);
    });
  }, [messages]);

  if (messages.length === 0) return null;

  const names = messages.map((m) => m.character);
  const groupLabel =
    names.length === 1
      ? names[0]
      : names.length === 2
      ? names.join(" & ")
      : `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;

  return (
    <View style={gcStyles.container}>
      <View style={gcStyles.threadHeader}>
        <View style={[gcStyles.threadDot, { backgroundColor: colors.gold + "60" }]} />
        <Text style={[gcStyles.threadLabel, { color: colors.mutedForeground }]}>
          {groupLabel} · private thread
        </Text>
      </View>

      {messages.slice(0, visibleCount).map((msg, i) => {
        const anim = animsRef.current[i];
        if (!anim) return null;
        const color = CHAR_COLORS[i % CHAR_COLORS.length];
        return (
          <Animated.View
            key={i}
            style={{
              opacity: anim,
              transform: [
                {
                  translateX: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-18, 0],
                  }),
                },
              ],
            }}
          >
            <View style={gcStyles.msgRow}>
              <View style={[gcStyles.avatar, { backgroundColor: color + "20" }]}>
                <Text style={[gcStyles.avatarText, { color }]}>{msg.avatar}</Text>
              </View>
              <View style={gcStyles.msgContent}>
                <Text style={[gcStyles.name, { color }]}>{msg.character}</Text>
                <View style={[gcStyles.bubble, { backgroundColor: colors.surface, borderColor: color + "30" }]}>
                  <Text style={[gcStyles.bubbleText, { color: colors.foreground }]}>{msg.message}</Text>
                </View>
              </View>
            </View>
          </Animated.View>
        );
      })}
    </View>
  );
}

// ─── Narrator Picker ──────────────────────────────────────────────────────────

function NarratorPicker({
  selected,
  onSelect,
  onClose,
  colors,
}: {
  selected: NarratorId;
  onSelect: (id: NarratorId) => void;
  onClose: () => void;
  colors: any;
}) {
  return (
    <View style={npStyles.overlay}>
      <Pressable style={npStyles.backdrop} onPress={onClose} />
      <View style={[npStyles.sheet, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <View style={[npStyles.handle, { backgroundColor: colors.border }]} />
        <Text style={[npStyles.title, { color: colors.foreground }]}>Choose Your Narrator</Text>
        <Text style={[npStyles.subtitle, { color: colors.mutedForeground }]}>
          Their voice and personality shapes how the story speaks to you
        </Text>
        <View style={npStyles.contacts}>
          {NARRATOR_CONTACTS.map((n) => {
            const isSel = selected === n.id;
            return (
              <Pressable
                key={n.id}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onSelect(n.id);
                }}
                style={[
                  npStyles.contactRow,
                  {
                    backgroundColor: isSel ? colors.primary + "12" : colors.surface,
                    borderColor: isSel ? colors.primary + "50" : colors.border,
                  },
                ]}
              >
                <View style={[npStyles.emojiWrap, { backgroundColor: isSel ? colors.primary + "20" : colors.muted }]}>
                  <Text style={npStyles.emoji}>{n.emoji}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[npStyles.contactName, { color: isSel ? colors.primary : colors.foreground }]}>
                    {n.name}
                  </Text>
                  <Text style={[npStyles.tagline, { color: colors.mutedForeground }]}>{n.tagline}</Text>
                </View>
                {isSel && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

// ─── Chapter Reactions ────────────────────────────────────────────────────────

function ChapterReactions({
  chapterIndex,
  currentReaction,
  onReact,
  colors,
}: {
  chapterIndex: number;
  currentReaction?: string;
  onReact: (emoji: string) => void;
  colors: any;
}) {
  const scaleAnims = useRef(REACTIONS.map(() => new Animated.Value(1))).current;

  const handleReact = (emoji: string, idx: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.sequence([
      Animated.timing(scaleAnims[idx], { toValue: 1.5, duration: 150, useNativeDriver: true }),
      Animated.timing(scaleAnims[idx], { toValue: 1, duration: 150, useNativeDriver: true }),
    ]).start();
    onReact(emoji);
  };

  return (
    <View style={[styles.reactionsRow, { borderTopColor: colors.border }]}>
      <Text style={[styles.reactionsLabel, { color: colors.mutedForeground }]}>How did this chapter feel?</Text>
      <View style={styles.reactionEmojis}>
        {REACTIONS.map((emoji, idx) => {
          const isSelected = currentReaction === emoji;
          return (
            <Pressable key={emoji} onPress={() => handleReact(emoji, idx)} hitSlop={6}>
              <Animated.View
                style={[
                  styles.reactionBtn,
                  {
                    backgroundColor: isSelected ? colors.primary + "22" : "transparent",
                    borderColor: isSelected ? colors.primary : "transparent",
                    transform: [{ scale: scaleAnims[idx] }],
                  },
                ]}
              >
                <Text style={styles.reactionEmoji}>{emoji}</Text>
              </Animated.View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function ReaderScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { currentStory, updateStory, addHighlight, removeHighlight, addReaction, addChapterMessages, stories } = useStory();
  const { isPremium } = usePremium();
  const { heat, zone, zoneIndex } = useHeat();
  const { setScene } = usePerform();

  const [activeChapter, setActiveChapter] = useState<number | null>(null);
  const [stageOpen, setStageOpen] = useState(false);
  const [stagePremise, setStagePremise] = useState("");
  const [generatingChapter, setGeneratingChapter] = useState<number | null>(null);
  const [enhancing, setEnhancing] = useState<string | null>(null);
  const [enhanceCounts, setEnhanceCounts] = useState<Record<string, number>>({});
  const [liveText, setLiveText] = useState<string>("");
  const [narratorPickerOpen, setNarratorPickerOpen] = useState(false);
  const [narratorOpen, setNarratorOpen] = useState(false);
  const [selectedNarrator, setSelectedNarrator] = useState<NarratorId>("aria");
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [fetchingMessages, setFetchingMessages] = useState(false);
  const [groupChatMessages, setGroupChatMessages] = useState<CharacterMessage[] | null>(null);

  const [selectedPara, setSelectedPara] = useState<{ chapterIndex: number; paragraphIndex: number; text: string } | null>(null);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  useEffect(() => {
    if (!currentStory) { router.replace("/"); return; }
    const firstPending = currentStory.outline.chapters.findIndex((_, i) => !currentStory.chapters[i]);
    if (firstPending !== -1) generateChapter(firstPending);
    else { setActiveChapter(0); setLiveText(currentStory.chapters[0] ?? ""); }
  }, []);

  useEffect(() => {
    if (activeChapter !== null && currentStory?.chapters[activeChapter]) {
      setLiveText(currentStory.chapters[activeChapter]);
      setGroupChatMessages(null);
      maybeLoadCharMessages(activeChapter);
    }
  }, [activeChapter]);

  useEffect(() => {
    if (enhancing) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
    }
  }, [enhancing]);

  const maybeLoadCharMessages = async (chapterIndex: number) => {
    if (!currentStory) return;
    const existing = currentStory.chapterMessages?.[chapterIndex];
    if (existing && existing.length > 0) {
      setTimeout(() => setGroupChatMessages(existing), 1400);
      return;
    }
    const chapterText = currentStory.chapters[chapterIndex];
    if (!chapterText) return;
    setFetchingMessages(true);
    try {
      const res = await fetch(`${BASE_URL()}/api/story/character-messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outline: currentStory.outline,
          chapterIndex,
          chapterText: chapterText.slice(0, 2000),
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      const msgs: CharacterMessage[] = data.messages ?? [];
      if (msgs.length > 0) {
        addChapterMessages(currentStory.id, chapterIndex, msgs);
        setTimeout(() => setGroupChatMessages(msgs), 1000);
      }
    } catch {}
    finally { setFetchingMessages(false); }
  };

  const checkFreeLimit = (): boolean => {
    if (isPremium) return true;
    const totalGeneratedChapters = stories.reduce(
      (sum, s) => sum + Object.keys(s.chapters || {}).filter((k) => !!(s.chapters as any)[k]).length,
      0
    );
    if (totalGeneratedChapters >= FREE_CHAPTER_LIMIT) {
      setPaywallOpen(true);
      return false;
    }
    return true;
  };

  const generateChapter = async (chapterIndex: number) => {
    if (!currentStory) return;
    if (!checkFreeLimit()) return;

    setGeneratingChapter(chapterIndex);
    setGroupChatMessages(null);
    if (activeChapter === null) { setActiveChapter(chapterIndex); setLiveText(""); }

    let fullText = "";
    try {
      const res = await fetch(`${BASE_URL()}/api/story/chapter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outline: currentStory.outline,
          chapterIndex,
          previousChapters: currentStory.chapters,
          heatLevel: heat,
        }),
      });

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No reader");
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          try {
            const json = JSON.parse(line.slice(5).trim());
            if (json.content) { fullText += json.content; setLiveText(fullText); }
          } catch {}
        }
      }

      updateStory(currentStory.id, {
        chapters: { ...currentStory.chapters, [chapterIndex]: fullText },
        generatedCount: Math.max(currentStory.generatedCount || 0, chapterIndex + 1),
      });
      setActiveChapter(chapterIndex);
      setTimeout(() => maybeLoadCharMessages(chapterIndex), 1500);
    } catch {
      Alert.alert("Error", "Chapter generation failed. Please try again.");
    } finally {
      setGeneratingChapter(null);
    }
  };

  const enhanceChapter = async (modifier: string) => {
    if (!currentStory || activeChapter === null || enhancing || generatingChapter !== null) return;
    if (!checkFreeLimit()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const currentText = liveText;
    const modifierCount = (enhanceCounts[modifier] ?? 0) + 1;
    const outlineContext = `"${currentStory.outline.title}" — ${currentStory.outline.genre}, ${currentStory.outline.tone}. Chapter ${activeChapter + 1}: "${currentStory.outline.chapters[activeChapter]?.title}"`;

    setEnhancing(modifier);
    setEnhanceCounts((prev) => ({ ...prev, [modifier]: modifierCount }));
    setLiveText("");
    setGroupChatMessages(null);

    let enhanced = "";
    try {
      const res = await fetch(`${BASE_URL()}/api/story/chapter/enhance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapterText: currentText, modifier, modifierCount, outlineContext, heatLevel: heat }),
      });

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No reader");
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          try {
            const json = JSON.parse(line.slice(5).trim());
            if (json.content) { enhanced += json.content; setLiveText(enhanced); }
          } catch {}
        }
      }

      updateStory(currentStory.id, {
        chapters: { ...currentStory.chapters, [activeChapter]: enhanced },
      });
    } catch {
      setLiveText(currentText);
      setEnhanceCounts((prev) => ({ ...prev, [modifier]: modifierCount - 1 }));
      Alert.alert("Error", "Enhancement failed. Please try again.");
    } finally {
      setEnhancing(null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const rewriteChapter = (chapterIndex: number) => {
    Alert.alert("Rewrite chapter?", "This regenerates this chapter from scratch.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Rewrite",
        onPress: () => {
          if (!currentStory) return;
          setEnhanceCounts({});
          updateStory(currentStory.id, { chapters: { ...currentStory.chapters, [chapterIndex]: "" } });
          generateChapter(chapterIndex);
        },
      },
    ]);
  };

  const markFinished = () => {
    if (!currentStory) return;
    Alert.alert("Mark as finished?", "This story will move to your Finished library.", [
      { text: "Cancel", style: "cancel" },
      { text: "Finish", onPress: () => { updateStory(currentStory.id, { status: "finished" }); router.replace("/"); } },
    ]);
  };

  const handleParagraphLongPress = (chapterIndex: number, paragraphIndex: number, text: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedPara({ chapterIndex, paragraphIndex, text });
  };

  const handleHighlight = (color: string) => {
    if (!currentStory || !selectedPara) return;
    const highlight: Highlight = {
      chapterIndex: selectedPara.chapterIndex,
      paragraphIndex: selectedPara.paragraphIndex,
      text: selectedPara.text,
      color,
      isFavorite: false,
      createdAt: new Date().toISOString(),
    };
    addHighlight(currentStory.id, highlight);
    setSelectedPara(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleFavorite = () => {
    if (!currentStory || !selectedPara) return;
    const highlight: Highlight = {
      chapterIndex: selectedPara.chapterIndex,
      paragraphIndex: selectedPara.paragraphIndex,
      text: selectedPara.text,
      color: colors.rose,
      isFavorite: true,
      createdAt: new Date().toISOString(),
    };
    addHighlight(currentStory.id, highlight);
    setSelectedPara(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleRemoveHighlight = () => {
    if (!currentStory || !selectedPara) return;
    removeHighlight(currentStory.id, selectedPara.chapterIndex, selectedPara.paragraphIndex);
    setSelectedPara(null);
  };

  const getHighlight = (chapterIndex: number, paragraphIndex: number): Highlight | undefined => {
    return currentStory?.highlights?.find(
      (h) => h.chapterIndex === chapterIndex && h.paragraphIndex === paragraphIndex
    );
  };

  const openNarrator = () => {
    setNarratorPickerOpen(true);
  };

  const handleStageLaunch = () => {
    if (!currentStory || !stagePremise.trim()) return;
    const stageColors = ["#c8102e", "#c9973a", "#6b3a8c", "#1e88e5", "#2e7d32"];
    const characters = (currentStory.outline.characters ?? []).slice(0, 4).map((c: any, i: number) => ({
      name: c.name,
      role: c.role,
      description: c.description ?? "",
      desire: c.desire,
      color: stageColors[i % stageColors.length],
      avatar: (c.name[0] ?? "?").toUpperCase(),
    }));
    setScene({
      characters,
      premise: stagePremise.trim(),
      storyTitle: currentStory.outline.title,
      heatLevel: heat,
    });
    setStageOpen(false);
    setStagePremise("");
    router.push("/perform");
  };

  const onNarratorSelect = (id: NarratorId) => {
    setSelectedNarrator(id);
    setNarratorPickerOpen(false);
    setNarratorOpen(true);
  };

  if (!currentStory) return null;

  const outline = currentStory.outline;
  const totalChapters = outline.chapters.length;
  const generatedCount = Object.keys(currentStory.chapters).filter((k) => !!currentStory.chapters[Number(k)]).length;
  const activeOutline = activeChapter !== null ? outline.chapters[activeChapter] : null;
  const isGenerating = generatingChapter !== null;
  const currentNarrator = NARRATOR_CONTACTS.find((n) => n.id === selectedNarrator);

  const paragraphs = liveText
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const currentReaction = activeChapter !== null ? currentStory.chapterReactions?.[activeChapter] : undefined;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>

      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: topPad + 10 }]}>
        <Pressable onPress={() => router.replace("/")} hitSlop={20} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={20} color={colors.mutedForeground} />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={1}>
            {outline.title}
          </Text>
          <Text style={[styles.headerMeta, { color: colors.mutedForeground }]}>
            {generatedCount}/{totalChapters} chapters
            {currentStory.status === "finished" ? " · Finished" : ""}
          </Text>
        </View>

        <View style={styles.headerRight}>
          {liveText ? (
            <Pressable onPress={openNarrator} hitSlop={14} style={styles.headerBtn}>
              <View style={styles.narratorBtn}>
                <Text style={styles.narratorEmoji}>{currentNarrator?.emoji ?? "🎙"}</Text>
                <Text style={[styles.narratorName, { color: colors.gold }]}>{currentNarrator?.name ?? "Narrator"}</Text>
              </View>
            </Pressable>
          ) : null}
          {currentStory.status !== "finished" && (
            <Pressable onPress={markFinished} hitSlop={14} style={styles.headerBtn}>
              <Ionicons name="checkmark-done-outline" size={20} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>
      </View>

      {/* ── Chapter tabs ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.tabs, { borderBottomColor: colors.border }]}
        contentContainerStyle={styles.tabsContent}
      >
        {outline.chapters.map((_, idx) => {
          const isGen = !!currentStory.chapters[idx];
          const isGen2 = generatingChapter === idx;
          const isAct = activeChapter === idx;
          const locked = !isPremium && idx >= FREE_CHAPTER_LIMIT;
          const reaction = currentStory.chapterReactions?.[idx];
          return (
            <Pressable
              key={idx}
              onPress={() => {
                if (locked) { setPaywallOpen(true); return; }
                if (isGen) { setActiveChapter(idx); }
                else if (!isGen2) { generateChapter(idx); }
              }}
              onLongPress={() => isGen && rewriteChapter(idx)}
              style={[
                styles.tab,
                {
                  backgroundColor: isAct ? colors.primary : "transparent",
                  borderColor: isAct ? colors.primary : isGen ? colors.border : colors.border + "55",
                },
              ]}
            >
              {isGen2 ? (
                <ActivityIndicator size="small" color={isAct ? colors.primaryForeground : colors.primary} style={{ width: 16 }} />
              ) : locked ? (
                <Ionicons name="lock-closed" size={12} color={colors.mutedForeground + "88"} />
              ) : (
                <Text style={[styles.tabText, { color: isAct ? colors.primaryForeground : isGen ? colors.foreground : colors.mutedForeground + "88" }]}>
                  {reaction && isGen ? reaction : idx + 1}
                </Text>
              )}
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => {
            if (!currentStory) return;
            if (!isPremium) { setPaywallOpen(true); return; }
            const ni = outline.chapters.length;
            updateStory(currentStory.id, { outline: { ...outline, chapters: [...outline.chapters, { index: ni, title: `Chapter ${ni + 1}`, summary: "A new chapter unfolds…", mood: "", endingHook: "" }] } });
          }}
          style={[styles.tab, { borderColor: colors.border + "44", borderStyle: "dashed" }]}
        >
          <Ionicons name="add" size={13} color={colors.mutedForeground + "66"} />
        </Pressable>
      </ScrollView>

      {/* ── Content ── */}
      {activeChapter === null || (!liveText && !isGenerating) ? (
        <View style={styles.empty}>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Tap a chapter to begin
          </Text>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: botPad + 180 }]}
            showsVerticalScrollIndicator={false}
            onStartShouldSetResponder={() => { setSelectedPara(null); return false; }}
          >
            {/* Chapter heading */}
            <View style={styles.chapterHeading}>
              <View style={[styles.headingRule, { backgroundColor: colors.goldDim }]} />
              <Text style={[styles.chapterEyebrow, { color: colors.gold }]}>
                CHAPTER {(activeChapter ?? 0) + 1}
              </Text>
              {activeOutline && (
                <Text style={[styles.chapterName, { color: colors.foreground }]}>
                  {activeOutline.title}
                </Text>
              )}
              <View style={[styles.heatBadge, { backgroundColor: zone.color + "22" }]}>
                <Text style={[styles.heatBadgeText, { color: zone.color }]}>{zone.emoji} {zone.label}</Text>
              </View>
            </View>

            {/* Paragraphs */}
            {isGenerating && paragraphs.length === 0 ? (
              <View style={styles.typingContainer}>
                <Text style={[styles.typingLabel, { color: colors.mutedForeground }]}>Author is writing</Text>
                <TypingDots colors={colors} />
              </View>
            ) : (
              paragraphs.map((para, pIdx) => {
                const hl = activeChapter !== null ? getHighlight(activeChapter, pIdx) : undefined;
                const isSelected = selectedPara?.paragraphIndex === pIdx && selectedPara?.chapterIndex === activeChapter;
                return (
                  <Pressable
                    key={pIdx}
                    onLongPress={() => activeChapter !== null && handleParagraphLongPress(activeChapter, pIdx, para)}
                    delayLongPress={400}
                    style={[
                      styles.paraWrap,
                      hl ? { backgroundColor: hl.color + "22", borderRadius: 6 } : undefined,
                      isSelected ? { backgroundColor: colors.gold + "22", borderRadius: 6 } : undefined,
                    ]}
                  >
                    <Text style={[styles.body, { color: colors.foreground }]}>
                      {para}
                      {isGenerating && pIdx === paragraphs.length - 1 && (
                        <Text style={{ color: colors.gold }}>▌</Text>
                      )}
                    </Text>
                    {hl?.isFavorite && (
                      <Text style={[styles.favTag, { color: colors.rose }]}>♥</Text>
                    )}
                  </Pressable>
                );
              })
            )}

            {/* Character Group Chat */}
            {!isGenerating && !enhancing && groupChatMessages && groupChatMessages.length > 0 && (
              <CharacterGroupChat
                key={`gc-${activeChapter}`}
                messages={groupChatMessages}
                colors={colors}
              />
            )}

            {/* Chapter Reactions */}
            {liveText && !isGenerating && !enhancing && activeChapter !== null && (
              <ChapterReactions
                chapterIndex={activeChapter}
                currentReaction={currentReaction}
                onReact={(emoji) => addReaction(currentStory.id, activeChapter, emoji)}
                colors={colors}
              />
            )}

            {/* Bottom actions */}
            {liveText && !isGenerating && !enhancing && (
              <View style={styles.endActions}>
                <Pressable
                  onPress={() => rewriteChapter(activeChapter!)}
                  style={[styles.ghostBtn, { borderColor: colors.border }]}
                >
                  <Ionicons name="refresh-outline" size={13} color={colors.mutedForeground} />
                  <Text style={[styles.ghostBtnText, { color: colors.mutedForeground }]}>Rewrite</Text>
                </Pressable>

                <Pressable
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); router.push("/contacts"); }}
                  style={[styles.ghostBtn, { borderColor: "#c9973a55" }]}
                >
                  <Text style={{ fontSize: 13 }}>💬</Text>
                  <Text style={[styles.ghostBtnText, { color: "#c9973a" }]}>Characters</Text>
                </Pressable>

                {activeChapter! < totalChapters - 1 && (
                  <Pressable
                    onPress={() => {
                      const next = activeChapter! + 1;
                      if (!isPremium && next >= FREE_CHAPTER_LIMIT) { setPaywallOpen(true); return; }
                      if (currentStory.chapters[next]) { setActiveChapter(next); }
                      else { generateChapter(next); }
                    }}
                    style={[styles.nextBtn, { backgroundColor: colors.primary }]}
                  >
                    <Text style={[styles.nextBtnText, { color: colors.primaryForeground }]}>
                      Next Chapter
                    </Text>
                    <Ionicons name="arrow-forward" size={14} color={colors.primaryForeground} />
                  </Pressable>
                )}
              </View>
            )}
          </ScrollView>

          {/* Heat Dial — floats on right side */}
          {!isGenerating && !selectedPara && <HeatDial colors={colors} />}
        </View>
      )}

      {/* ── Highlight Toolbar ── */}
      {selectedPara && (
        <View style={[styles.hlBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Pressable onPress={handleFavorite} style={styles.hlAction}>
            <Text style={[styles.hlActionIcon, { color: colors.rose }]}>♥</Text>
            <Text style={[styles.hlActionLabel, { color: colors.mutedForeground }]}>Favorite</Text>
          </Pressable>

          <View style={[styles.hlDivider, { backgroundColor: colors.border }]} />

          <View style={styles.hlColors}>
            {HIGHLIGHT_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => handleHighlight(c)}
                style={[styles.hlColorDot, { backgroundColor: c }]}
              />
            ))}
          </View>

          <View style={[styles.hlDivider, { backgroundColor: colors.border }]} />

          {getHighlight(selectedPara.chapterIndex, selectedPara.paragraphIndex) && (
            <Pressable onPress={handleRemoveHighlight} style={styles.hlAction}>
              <Ionicons name="trash-outline" size={16} color={colors.mutedForeground} />
            </Pressable>
          )}

          <Pressable onPress={() => setSelectedPara(null)} style={styles.hlAction}>
            <Ionicons name="close" size={18} color={colors.mutedForeground} />
          </Pressable>
        </View>
      )}

      {/* ── Enhancement Bar ── */}
      {liveText && !isGenerating && !selectedPara && (
        <View
          style={[
            styles.enhanceBar,
            { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: botPad + 10 },
          ]}
        >
          <Text style={[styles.enhanceLabel, { color: colors.mutedForeground }]}>ENHANCE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.enhancePills}>
            {ENHANCERS.map((e) => {
              const count = enhanceCounts[e.id] ?? 0;
              const isActive = enhancing === e.id;
              return (
                <Pressable
                  key={e.id}
                  onPress={() => enhanceChapter(e.id)}
                  disabled={!!enhancing}
                  style={({ pressed }) => [
                    styles.pill,
                    {
                      backgroundColor: isActive ? colors.primary : count > 0 ? colors.card : colors.muted,
                      borderColor: isActive ? colors.primary : count > 0 ? colors.border : "transparent",
                      opacity: enhancing && !isActive ? 0.4 : pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  {isActive ? (
                    <ActivityIndicator size="small" color={colors.primaryForeground} style={{ width: 16 }} />
                  ) : (
                    <Text style={styles.pillEmoji}>{e.emoji}</Text>
                  )}
                  <Text style={[styles.pillLabel, { color: isActive ? colors.primaryForeground : count > 0 ? colors.foreground : colors.mutedForeground }]}>
                    {e.label}
                  </Text>
                  {count > 0 && (
                    <View style={[styles.pillBadge, { backgroundColor: isActive ? colors.primaryForeground : colors.gold }]}>
                      <Text style={[styles.pillBadgeText, { color: isActive ? colors.primary : colors.background }]}>
                        {count}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Narrator Picker */}
      {narratorPickerOpen && (
        <NarratorPicker
          selected={selectedNarrator}
          onSelect={onNarratorSelect}
          onClose={() => setNarratorPickerOpen(false)}
          colors={colors}
        />
      )}

      {narratorOpen && liveText && (
        <LiveNarrator
          storyTitle={outline.title}
          currentParagraph={liveText.split("\n\n")[0] || ""}
          onClose={() => setNarratorOpen(false)}
        />
      )}

      <PaywallModal visible={paywallOpen} onClose={() => setPaywallOpen(false)} />

      {/* ── Stage Setup Overlay ── */}
      {stageOpen && (
        <Pressable
          style={[StyleSheet.absoluteFill, stageOvl.backdrop]}
          onPress={() => setStageOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[stageOvl.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={stageOvl.handle} />
            <Text style={stageOvl.eyebrow}>🎬  THE STAGE</Text>
            <Text style={[stageOvl.heading, { color: colors.foreground }]}>Set the scene</Text>
            <Text style={[stageOvl.sub, { color: colors.mutedForeground }]}>
              Your characters will perform in real-time. You direct from the sidelines.
            </Text>

            {/* Character pills */}
            <View style={stageOvl.charRow}>
              {(currentStory?.outline?.characters ?? []).slice(0, 4).map((c: any, i: number) => {
                const cs = ["#c8102e", "#c9973a", "#6b3a8c", "#1e88e5"];
                const col = cs[i % cs.length];
                return (
                  <View key={i} style={[stageOvl.charPill, { borderColor: col + "55", backgroundColor: col + "15" }]}>
                    <View style={[stageOvl.charDot, { backgroundColor: col }]}>
                      <Text style={stageOvl.charDotTxt}>{(c.name[0] ?? "?").toUpperCase()}</Text>
                    </View>
                    <Text style={[stageOvl.charName, { color: colors.foreground }]}>{c.name}</Text>
                  </View>
                );
              })}
            </View>

            <TextInput
              style={[stageOvl.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
              placeholder="What's the scene? (e.g. They meet again after years apart…)"
              placeholderTextColor={colors.mutedForeground}
              value={stagePremise}
              onChangeText={setStagePremise}
              multiline
              numberOfLines={3}
              returnKeyType="done"
            />

            <Pressable
              onPress={handleStageLaunch}
              disabled={!stagePremise.trim()}
              style={({ pressed }) => [
                stageOvl.launchBtn,
                { backgroundColor: stagePremise.trim() ? "#c9973a" : colors.muted, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Text style={[stageOvl.launchTxt, { color: stagePremise.trim() ? "#fff" : colors.mutedForeground }]}>
                ▶  Begin Performance
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      )}
    </View>
  );
}

const stageOvl = StyleSheet.create({
  backdrop: { backgroundColor: "rgba(0,0,0,0.72)", justifyContent: "flex-end" },
  panel: {
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 24, paddingTop: 14, paddingBottom: 36,
    gap: 14,
  },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: "#ffffff30", alignSelf: "center", marginBottom: 6 },
  eyebrow: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 2, color: "#c9973a", opacity: 0.8 },
  heading: { fontSize: 22, fontFamily: "Inter_700Bold" },
  sub: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21, marginTop: -4 },
  charRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  charPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  charDot: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  charDotTxt: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#fff" },
  charName: { fontSize: 13, fontFamily: "Inter_500Medium" },
  input: {
    borderRadius: 14, borderWidth: 1,
    padding: 14, fontSize: 15, fontFamily: "Inter_400Regular",
    lineHeight: 22, minHeight: 90, textAlignVertical: "top",
  },
  launchBtn: { borderRadius: 16, paddingVertical: 16, alignItems: "center" },
  launchTxt: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: 0.3 },
});

// ─── Group Chat Styles ────────────────────────────────────────────────────────

const gcStyles = StyleSheet.create({
  container: {
    marginHorizontal: 4,
    marginVertical: 20,
    gap: 12,
  },
  threadHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingBottom: 4,
  },
  threadDot: {
    width: 6, height: 6, borderRadius: 3,
  },
  threadLabel: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.3,
  },
  msgRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarText: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
  },
  msgContent: {
    flex: 1,
    maxWidth: "82%",
    gap: 2,
  },
  name: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    marginLeft: 2,
  },
  bubble: {
    borderRadius: 16,
    borderTopLeftRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
});

// ─── Narrator Picker Styles ───────────────────────────────────────────────────

const npStyles = StyleSheet.create({
  overlay: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: "flex-end",
    zIndex: 100,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheet: {
    borderRadius: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingBottom: 36,
    paddingTop: 12,
    gap: 6,
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    alignSelf: "center", marginBottom: 12,
  },
  title: {
    fontSize: 20, fontFamily: "Inter_700Bold", textAlign: "center", marginBottom: 2,
  },
  subtitle: {
    fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20, marginBottom: 12,
  },
  contacts: { gap: 10 },
  contactRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderRadius: 16, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  emojiWrap: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: "center", justifyContent: "center",
  },
  emoji: { fontSize: 22 },
  contactName: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  tagline: { fontSize: 12, fontFamily: "Inter_400Regular" },
});

// ─── Main Styles ──────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 4,
  },
  headerBtn: { width: 44, height: 36, alignItems: "center", justifyContent: "center" },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", letterSpacing: 0.2 },
  headerMeta: { fontSize: 10, marginTop: 1, letterSpacing: 0.3 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 2 },

  narratorBtn: { alignItems: "center", gap: 1 },
  narratorEmoji: { fontSize: 16 },
  narratorName: { fontSize: 8, fontFamily: "Inter_600SemiBold", letterSpacing: 0.4 },

  tabs: { borderBottomWidth: 1, flexGrow: 0 },
  tabsContent: { paddingHorizontal: 20, paddingVertical: 10, gap: 6 },
  tab: {
    width: 36, height: 36, borderRadius: 18, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  empty: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyText: { fontSize: 14 },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingTop: 24 },

  chapterHeading: { alignItems: "center", marginBottom: 28, gap: 6 },
  headingRule: { width: 40, height: 1, marginBottom: 8 },
  chapterEyebrow: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 2 },
  chapterName: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center", lineHeight: 30 },
  heatBadge: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, marginTop: 4,
  },
  heatBadgeText: { fontSize: 11, fontFamily: "Inter_500Medium" },

  typingContainer: {
    paddingVertical: 32, alignItems: "center", gap: 12,
  },
  typingLabel: { fontSize: 13, fontFamily: "Inter_400Regular", letterSpacing: 0.3 },
  typingDots: { flexDirection: "row", gap: 6 },
  typingDot: { width: 7, height: 7, borderRadius: 4 },

  paraWrap: { marginBottom: 20, paddingHorizontal: 2 },
  body: { fontSize: 16, lineHeight: 28, fontFamily: "Inter_400Regular" },
  favTag: { fontSize: 12, marginTop: 4 },

  reactionsRow: {
    marginVertical: 16,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
    alignItems: "center",
  },
  reactionsLabel: { fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 0.3 },
  reactionEmojis: { flexDirection: "row", gap: 6 },
  reactionBtn: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5,
  },
  reactionEmoji: { fontSize: 22 },

  endActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 16,
    paddingBottom: 8,
  },
  ghostBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 16, paddingVertical: 11,
    borderRadius: 12, borderWidth: 1,
  },
  ghostBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  nextBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 14, borderRadius: 14,
  },
  nextBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },

  hlBar: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 16, paddingVertical: 14, gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  hlAction: { padding: 6, alignItems: "center", gap: 4 },
  hlActionIcon: { fontSize: 18 },
  hlActionLabel: { fontSize: 9, fontFamily: "Inter_500Medium" },
  hlDivider: { width: 1, height: 28 },
  hlColors: { flexDirection: "row", gap: 8, flex: 1, justifyContent: "center" },
  hlColorDot: { width: 22, height: 22, borderRadius: 11 },

  enhanceBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  enhanceLabel: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 1.5, paddingHorizontal: 20, marginBottom: 6 },
  enhancePills: { paddingHorizontal: 16, gap: 8 },
  pill: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: 20, borderWidth: 1,
  },
  pillEmoji: { fontSize: 14 },
  pillLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  pillBadge: {
    width: 16, height: 16, borderRadius: 8,
    alignItems: "center", justifyContent: "center",
  },
  pillBadgeText: { fontSize: 9, fontFamily: "Inter_700Bold" },

  heatDial: {
    position: "absolute",
    right: 0, top: 0, bottom: 0,
    width: 44,
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "box-none",
  },
  heatLabel: {
    position: "absolute", right: 52,
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, minWidth: 140,
  },
  heatLabelText: { fontSize: 11, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  heatTrack: { borderRadius: 8, overflow: "hidden", gap: 3, padding: 4 },
  heatZone: { width: 28, height: 28, alignItems: "center", justifyContent: "center" },
  heatZoneEmoji: { fontSize: 14 },
});
