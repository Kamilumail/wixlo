import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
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

import { useDesire } from "@/context/DesireContext";
import { useStory, type Story, type StoryOutline, type Character, type ChapterOutline } from "@/context/StoryContext";
import { useColors } from "@/hooks/useColors";

const BASE_URL = () => {
  const d = process.env.EXPO_PUBLIC_DOMAIN;
  return d ? `https://${d}` : "";
};

type AiTarget = {
  section: "story" | "character" | "chapter";
  field: string;
  label: string;
  index?: number;
};

export default function OutlineScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { selectedConcept, seriesContext } = useDesire();
  const { saveStory, setCurrentStory } = useStory();

  const [outline, setOutline] = useState<StoryOutline | null>(null);
  const [chapterCount, setChapterCount] = useState(3);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  // AI refine modal
  const [aiModal, setAiModal] = useState(false);
  const [aiTarget, setAiTarget] = useState<AiTarget | null>(null);
  const [aiInstruction, setAiInstruction] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  // Generate outline on mount
  useEffect(() => {
    if (!selectedConcept) {
      router.replace("/desire");
      return;
    }
    generateOutline(chapterCount);
  }, []);

  const generateOutline = async (count: number) => {
    if (!selectedConcept) return;
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL()}/api/story/outline/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          concept: selectedConcept,
          chapterCount: count,
          seriesContext: seriesContext ?? undefined,
        }),
      });
      const data = await res.json();
      setOutline(data.outline);
      setChapterCount(count);
    } catch {
      Alert.alert("Error", "Failed to generate outline. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const changeChapterCount = (delta: number) => {
    const next = Math.min(8, Math.max(3, chapterCount + delta));
    if (next === chapterCount) return;
    setChapterCount(next);
    if (!outline) return;
    if (delta > 0) {
      // Add placeholder chapters
      const newChapters = [...outline.chapters];
      for (let i = outline.chapters.length; i < next; i++) {
        newChapters.push({ index: i, title: `Chapter ${i + 1}`, summary: "To be written…", mood: "", endingHook: "" });
      }
      setOutline({ ...outline, chapters: newChapters });
    } else {
      setOutline({ ...outline, chapters: outline.chapters.slice(0, next) });
    }
  };

  // Inline edit helpers
  const editStoryField = (field: keyof StoryOutline, value: string) => {
    if (!outline) return;
    setOutline({ ...outline, [field]: value });
  };

  const editCharField = (idx: number, field: keyof Character, value: string) => {
    if (!outline) return;
    const chars = outline.characters.map((c, i) => i === idx ? { ...c, [field]: value } : c);
    setOutline({ ...outline, characters: chars });
  };

  const editChapterField = (idx: number, field: keyof ChapterOutline, value: string) => {
    if (!outline) return;
    const chapters = outline.chapters.map((c, i) => i === idx ? { ...c, [field]: value } : c);
    setOutline({ ...outline, chapters });
  };

  const addCharacter = () => {
    if (!outline) return;
    setOutline({
      ...outline,
      characters: [...outline.characters, { name: "New Character", role: "Supporting", description: "", desire: "" }],
    });
  };

  const removeCharacter = (idx: number) => {
    if (!outline) return;
    setOutline({ ...outline, characters: outline.characters.filter((_, i) => i !== idx) });
  };

  // AI refine section
  const openAiRefine = (target: AiTarget) => {
    setAiTarget(target);
    setAiInstruction("");
    setAiModal(true);
  };

  const runAiRefine = async () => {
    if (!aiTarget || !aiInstruction.trim() || !outline) return;
    setAiLoading(true);
    try {
      const res = await fetch(`${BASE_URL()}/api/story/outline/refine-section`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outline,
          section: aiTarget.section,
          field: aiTarget.field,
          instruction: aiInstruction,
          index: aiTarget.index,
        }),
      });
      const data = await res.json();
      if (data.updated) {
        if (aiTarget.section === "story") {
          editStoryField(aiTarget.field as keyof StoryOutline, data.updated);
        } else if (aiTarget.section === "character" && aiTarget.index !== undefined) {
          editCharField(aiTarget.index, aiTarget.field as keyof Character, data.updated);
        } else if (aiTarget.section === "chapter" && aiTarget.index !== undefined) {
          editChapterField(aiTarget.index, aiTarget.field as keyof ChapterOutline, data.updated);
        }
        setAiModal(false);
      }
    } catch {
      Alert.alert("Error", "AI refinement failed. Please try again.");
    } finally {
      setAiLoading(false);
    }
  };

  const proceed = () => {
    if (!outline || !selectedConcept) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const story: Story = {
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: "draft" as const,
      concept: selectedConcept,
      outline,
      chapters: {},
      generatedCount: 0,
      highlights: [],
      parentId: seriesContext?.parentId,
    };
    saveStory(story);
    setCurrentStory(story);
    router.push("/reader");
  };

  if (loading) {
    return (
      <View style={[styles.root, styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
          Crafting your story outline…
        </Text>
      </View>
    );
  }

  if (!outline) {
    return (
      <View style={[styles.root, styles.center, { backgroundColor: colors.background }]}>
        <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
          Something went wrong.
        </Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={{ color: colors.primary }}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={16} style={styles.headerSide}>
          <Ionicons name="chevron-back" size={22} color={colors.foreground} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Story Outline</Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
            Tap to edit · ✦ to ask AI
          </Text>
        </View>
        <Pressable
          onPress={() => generateOutline(chapterCount)}
          hitSlop={12}
          style={[styles.headerSide, styles.regenBtn]}
        >
          <Ionicons name="refresh" size={18} color={colors.mutedForeground} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: botPad + 120 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Story Info ── */}
        <Section label="STORY INFO" colors={colors}>
          <FieldRow
            label="Title"
            value={outline.title}
            onChangeText={(v) => editStoryField("title", v)}
            onAskAI={() => openAiRefine({ section: "story", field: "title", label: "Title" })}
            colors={colors}
            multiline={false}
          />
          <FieldRow
            label="Genre"
            value={outline.genre}
            onChangeText={(v) => editStoryField("genre", v)}
            onAskAI={() => openAiRefine({ section: "story", field: "genre", label: "Genre" })}
            colors={colors}
            multiline={false}
          />
          <FieldRow
            label="Tone"
            value={outline.tone}
            onChangeText={(v) => editStoryField("tone", v)}
            onAskAI={() => openAiRefine({ section: "story", field: "tone", label: "Tone" })}
            colors={colors}
            multiline={false}
          />
          <FieldRow
            label="Setting"
            value={outline.setting?.primary || ""}
            onChangeText={(v) => setOutline({ ...outline, setting: { ...outline.setting, primary: v } })}
            onAskAI={() => openAiRefine({ section: "story", field: "setting", label: "Setting" })}
            colors={colors}
            multiline={false}
          />
        </Section>

        {/* ── Chapter Count ── */}
        <Section label="CHAPTERS" colors={colors}>
          <View style={styles.stepperRow}>
            <Text style={[styles.stepperLabel, { color: colors.foreground }]}>
              Number of chapters
            </Text>
            <View style={styles.stepper}>
              <Pressable
                onPress={() => changeChapterCount(-1)}
                style={[styles.stepBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
              >
                <Ionicons name="remove" size={16} color={colors.foreground} />
              </Pressable>
              <Text style={[styles.stepCount, { color: colors.foreground }]}>{chapterCount}</Text>
              <Pressable
                onPress={() => changeChapterCount(1)}
                style={[styles.stepBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
              >
                <Ionicons name="add" size={16} color={colors.foreground} />
              </Pressable>
            </View>
          </View>
        </Section>

        {/* ── Characters ── */}
        <Section label="CHARACTERS" colors={colors}>
          {outline.characters.map((char, idx) => (
            <View
              key={idx}
              style={[styles.subCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={styles.subCardHeader}>
                <Text style={[styles.subCardNum, { color: colors.gold }]}>
                  {char.role?.toUpperCase()}
                </Text>
                <Pressable onPress={() => removeCharacter(idx)} hitSlop={12}>
                  <Ionicons name="close" size={16} color={colors.mutedForeground} />
                </Pressable>
              </View>
              <FieldRow
                label="Name"
                value={char.name}
                onChangeText={(v) => editCharField(idx, "name", v)}
                onAskAI={() => openAiRefine({ section: "character", field: "name", label: `Character ${idx + 1} Name`, index: idx })}
                colors={colors}
                multiline={false}
              />
              <FieldRow
                label="Role"
                value={char.role}
                onChangeText={(v) => editCharField(idx, "role", v)}
                onAskAI={() => openAiRefine({ section: "character", field: "role", label: `Character ${idx + 1} Role`, index: idx })}
                colors={colors}
                multiline={false}
              />
              <FieldRow
                label="Description"
                value={char.description}
                onChangeText={(v) => editCharField(idx, "description", v)}
                onAskAI={() => openAiRefine({ section: "character", field: "description", label: `${char.name}'s description`, index: idx })}
                colors={colors}
                multiline
              />
            </View>
          ))}
          <Pressable
            onPress={addCharacter}
            style={[styles.addBtn, { borderColor: colors.border }]}
          >
            <Ionicons name="add" size={16} color={colors.mutedForeground} />
            <Text style={[styles.addBtnText, { color: colors.mutedForeground }]}>Add Character</Text>
          </Pressable>
        </Section>

        {/* ── Chapter List ── */}
        <Section label="CHAPTER OUTLINE" colors={colors}>
          {outline.chapters.map((ch, idx) => (
            <View
              key={idx}
              style={[styles.subCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Text style={[styles.subCardNum, { color: colors.gold, marginBottom: 8 }]}>
                CHAPTER {idx + 1}
              </Text>
              <FieldRow
                label="Title"
                value={ch.title}
                onChangeText={(v) => editChapterField(idx, "title", v)}
                onAskAI={() => openAiRefine({ section: "chapter", field: "title", label: `Chapter ${idx + 1} Title`, index: idx })}
                colors={colors}
                multiline={false}
              />
              <FieldRow
                label="Summary"
                value={ch.summary}
                onChangeText={(v) => editChapterField(idx, "summary", v)}
                onAskAI={() => openAiRefine({ section: "chapter", field: "summary", label: `Chapter ${idx + 1} Summary`, index: idx })}
                colors={colors}
                multiline
              />
            </View>
          ))}
        </Section>
      </ScrollView>

      {/* Sticky proceed button */}
      <View
        style={[
          styles.footer,
          { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: botPad + 16 },
        ]}
      >
        <Pressable
          onPress={proceed}
          style={({ pressed }) => [
            styles.proceedBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Ionicons name="sparkles" size={18} color={colors.primaryForeground} />
          <Text style={[styles.proceedText, { color: colors.primaryForeground }]}>
            Generate Story
          </Text>
        </Pressable>
      </View>

      {/* AI Refine Modal */}
      <Modal visible={aiModal} transparent animationType="slide" onRequestClose={() => setAiModal(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setAiModal(false)}>
          <Pressable
            style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => {}}
          >
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>
              Ask AI: {aiTarget?.label}
            </Text>
            <Text style={[styles.modalSub, { color: colors.mutedForeground }]}>
              Tell the AI how you want to change this field
            </Text>
            <TextInput
              value={aiInstruction}
              onChangeText={setAiInstruction}
              placeholder="Make it more mysterious… change the setting to Paris…"
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.modalInput,
                { color: colors.foreground, backgroundColor: colors.background, borderColor: colors.border },
              ]}
              multiline
              autoFocus
            />
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setAiModal(false)}
                style={[styles.modalCancel, { borderColor: colors.border }]}
              >
                <Text style={{ color: colors.mutedForeground }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={runAiRefine}
                disabled={!aiInstruction.trim() || aiLoading}
                style={[
                  styles.modalConfirm,
                  { backgroundColor: aiInstruction.trim() ? colors.primary : colors.muted },
                ]}
              >
                {aiLoading ? (
                  <ActivityIndicator size="small" color={colors.primaryForeground} />
                ) : (
                  <Text style={{ color: colors.primaryForeground, fontFamily: "Inter_600SemiBold" }}>
                    Update
                  </Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

// ── Shared sub-components ──────────────────────────────────────────────────────

function Section({ label, colors, children }: { label: string; colors: any; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: colors.gold }]}>{label}</Text>
      {children}
    </View>
  );
}

function FieldRow({
  label,
  value,
  onChangeText,
  onAskAI,
  colors,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  onAskAI: () => void;
  colors: any;
  multiline: boolean;
}) {
  return (
    <View style={styles.fieldRow}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={styles.fieldInputWrap}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          style={[styles.fieldInput, { color: colors.foreground }, multiline && styles.fieldInputMulti]}
          multiline={multiline}
          placeholderTextColor={colors.mutedForeground}
        />
        <Pressable onPress={onAskAI} hitSlop={10} style={styles.aiBtn}>
          <Text style={{ color: colors.gold, fontSize: 14 }}>✦</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center", gap: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerSide: { width: 40, alignItems: "center", justifyContent: "center" },
  headerCenter: { flex: 1, alignItems: "center", gap: 2 },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  headerSub: { fontSize: 11, textAlign: "center" },
  regenBtn: { alignItems: "flex-end" },
  loadingText: { fontSize: 14, marginTop: 12 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 4, gap: 4 },

  section: { marginBottom: 20 },
  sectionLabel: {
    fontSize: 10,
    letterSpacing: 2,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 10,
    paddingLeft: 2,
  },

  stepperRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  stepperLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 16 },
  stepBtn: { width: 34, height: 34, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  stepCount: { fontSize: 18, fontFamily: "Inter_600SemiBold", minWidth: 24, textAlign: "center" },

  subCard: { borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 10 },
  subCardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  subCardNum: { fontSize: 9, letterSpacing: 2, fontFamily: "Inter_600SemiBold" },

  fieldRow: { marginBottom: 10 },
  fieldLabel: { fontSize: 11, fontFamily: "Inter_500Medium", marginBottom: 4, letterSpacing: 0.3 },
  fieldInputWrap: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  fieldInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21, padding: 0 },
  fieldInputMulti: { minHeight: 60 },
  aiBtn: { paddingTop: 2 },

  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 10,
    paddingVertical: 12,
  },
  addBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  proceedBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 17,
    borderRadius: 14,
  },
  proceedText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },

  modalOverlay: { flex: 1, backgroundColor: "#00000088", justifyContent: "flex-end" },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 24,
    gap: 12,
  },
  modalTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  modalSub: { fontSize: 13 },
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 90,
    textAlignVertical: "top",
  },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 4 },
  modalCancel: { flex: 1, borderWidth: 1, borderRadius: 10, paddingVertical: 13, alignItems: "center" },
  modalConfirm: { flex: 1, borderRadius: 10, paddingVertical: 13, alignItems: "center" },
});
