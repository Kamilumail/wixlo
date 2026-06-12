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

import { useDesire, type SeriesContext } from "@/context/DesireContext";
import { usePerform } from "@/context/PerformContext";
import { useStory, type Story } from "@/context/StoryContext";
import { useTasteProfile } from "@/context/TasteProfileContext";
import { useColors } from "@/hooks/useColors";
import { useDiscreetMode } from "@/hooks/useDiscreetMode";
import { usePremium } from "@/hooks/usePremium";

const BASE_URL = () => {
  const d = process.env.EXPO_PUBLIC_DOMAIN;
  return d ? `https://${d}` : "";
};

type Tab = "stories" | "feed" | "saved" | "profile";

// ─── The Muse — daily rotating seed ─────────────────────────────────────────

const MUSE_SEEDS = [
  "A professor who marks your paper with notes only meant for the two of you.",
  "Two rivals forced to share a single hotel room during a conference.",
  "The bodyguard who has watched over her for three years in silence.",
  "A late-night text sent to the wrong number — but neither wants to stop.",
  "She finds a journal in the library. The last entry is about her.",
  "An old flame returns — but as her new boss.",
  "He's been her best friend for ten years. Tonight, the power goes out.",
  "A masquerade ball where everyone knows exactly who the other is.",
  "The heir and the servant who have been pretending for years.",
  "She agrees to pose as his girlfriend for the weekend. One weekend.",
  "A musician who plays only for one person in the crowd every night.",
  "The forbidden door in the estate she was told never to open.",
  "Two people who hate each other stranded at an airport for 18 hours.",
  "He's her therapist's brother. She shouldn't. She does.",
  "A dare that started as a game and became something neither expected.",
  "The new neighbor who keeps leaving anonymous notes under her door.",
  "She discovers her assistant has been writing about her for years.",
  "A slow dance at a wedding between two people who once broke each other's hearts.",
  "The villain who only ever wanted her attention.",
  "An art auction, one painting, and the stranger who keeps outbidding her.",
  "He says he doesn't believe in love. She decides to prove him wrong.",
  "Two exes agree to one final night before he leaves the country.",
  "The storm cuts the power. The cabin. The fireplace. The unfinished argument.",
  "She finds his love letters — written to someone who has her exact name.",
  "A midnight swim that was never supposed to happen.",
  "The man at the bar says he can read her perfectly. She says try.",
  "A late-night library, a found book, the same margin notes in different hands.",
  "She married him for his protection. He married her for reasons he won't admit.",
  "The gallery owner who buys every piece she creates — but never introduces himself.",
  "One elevator. Stuck. For an hour. With him.",
];

function getDailyMuse(): string {
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  return MUSE_SEEDS[dayOfYear % MUSE_SEEDS.length];
}

function MuseCard({ colors, onPress }: { colors: any; onPress: () => void }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const seed = getDailyMuse();

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 600, delay: 200, useNativeDriver: true }).start();
  }, []);

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.museCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.gold + "44",
            opacity: pressed ? 0.88 : 1,
          },
        ]}
      >
        <View style={styles.museTop}>
          <View style={[styles.museDot, { backgroundColor: colors.gold + "30" }]}>
            <Text style={styles.museDotEmoji}>✦</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.museFrom, { color: colors.gold }]}>The Muse · Today</Text>
            <Text style={[styles.museSeed, { color: colors.foreground }]} numberOfLines={2}>
              {seed}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
        </View>
        <Text style={[styles.museCta, { color: colors.mutedForeground }]}>Tap to write this story →</Text>
      </Pressable>
    </Animated.View>
  );
}

// ─── Feed Tab — community passages ───────────────────────────────────────────

const SAMPLE_PASSAGES = [
  {
    id: "s1",
    text: "She didn't look away. That was the thing — she had every chance to and she didn't, and he knew then that something had already shifted between them, irreversibly.",
    heat: "🔥",
    tags: ["slow burn", "tension"],
  },
  {
    id: "s2",
    text: "He leaned in just close enough to speak quietly, his breath warm against her neck. 'I've been thinking about you,' he said, as if it were the most ordinary thing in the world. It wasn't.",
    heat: "💗",
    tags: ["forbidden", "whisper"],
  },
  {
    id: "s3",
    text: "They'd argued for twenty minutes about nothing — and then suddenly they weren't arguing anymore, and the silence between them was louder than anything they'd said.",
    heat: "💋",
    tags: ["enemies", "tension"],
  },
  {
    id: "s4",
    text: "She knew exactly what she was doing. She also knew she'd make the same choice again without hesitation.",
    heat: "😈",
    tags: ["bold", "power"],
  },
  {
    id: "s5",
    text: "He read every word she'd written. Three years of her diary, left behind. He read it once to understand her. He read it twice because he couldn't stop.",
    heat: "💗",
    tags: ["literary", "obsession"],
  },
  {
    id: "s6",
    text: "The want was familiar by now — that slow ache she'd learned to carry like something beautiful and unbearable. She wondered if he felt it too. She was fairly certain he did.",
    heat: "🔥",
    tags: ["longing", "unspoken"],
  },
  {
    id: "s7",
    text: "She said no three times. The fourth time, she didn't say anything at all — and that silence between them was the most honest thing either had admitted.",
    heat: "💋",
    tags: ["surrender", "bold"],
  },
  {
    id: "s8",
    text: "He had a way of looking at her that made her feel both completely seen and desperately exposed — like he could read everything she'd spent years learning to hide.",
    heat: "💗",
    tags: ["intimacy", "psychological"],
  },
];

function FeedTab({
  colors,
  botPad,
  allFavorites,
  onInspire,
}: {
  colors: any;
  botPad: number;
  allFavorites: Array<{ text: string; storyTitle: string; chapterIndex: number; color?: string }>;
  onInspire: (seed: string) => void;
}) {
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: botPad + 80 }}
    >
      <Text style={[styles.feedSectionHeader, { color: colors.mutedForeground, borderBottomColor: colors.border }]}>
        FROM THE COMMUNITY
      </Text>
      <Text style={[styles.feedSubtext, { color: colors.mutedForeground + "99" }]}>
        Anonymous passages · tap any to write inspired by it
      </Text>

      {SAMPLE_PASSAGES.map((p) => (
        <Pressable
          key={p.id}
          onPress={() => onInspire(p.text)}
          style={({ pressed }) => [
            styles.feedCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <View style={styles.feedCardTop}>
            <Text style={styles.feedHeat}>{p.heat}</Text>
            <View style={styles.feedTags}>
              {p.tags.map((t) => (
                <View key={t} style={[styles.feedTag, { backgroundColor: colors.muted }]}>
                  <Text style={[styles.feedTagText, { color: colors.mutedForeground }]}>{t}</Text>
                </View>
              ))}
            </View>
          </View>
          <Text style={[styles.feedPassage, { color: colors.foreground }]}>"{p.text}"</Text>
          <Text style={[styles.feedCta, { color: colors.mutedForeground }]}>✦ Write inspired by this</Text>
        </Pressable>
      ))}

      {allFavorites.length > 0 && (
        <>
          <Text style={[styles.feedSectionHeader, { color: colors.mutedForeground, borderBottomColor: colors.border, marginTop: 8 }]}>
            YOUR SAVED PASSAGES
          </Text>
          {allFavorites.slice(0, 6).map((fav, idx) => (
            <Pressable
              key={idx}
              onPress={() => onInspire(fav.text)}
              style={({ pressed }) => [
                styles.feedCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: fav.color ? fav.color + "44" : colors.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[styles.feedMeta, { color: colors.mutedForeground }]}>
                {fav.storyTitle} · Ch. {fav.chapterIndex + 1}
              </Text>
              <Text style={[styles.feedPassage, { color: colors.foreground }]} numberOfLines={4}>
                "{fav.text}"
              </Text>
              <Text style={[styles.feedCta, { color: colors.mutedForeground }]}>✦ Write inspired by this</Text>
            </Pressable>
          ))}
        </>
      )}
    </ScrollView>
  );
}

// ─── Home Screen ─────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { stories, deleteStory, setCurrentStory, allFavorites } = useStory();
  const { reset: resetDesire, setSeriesContext, setRawInput } = useDesire();
  const { profile, clearProfile } = useTasteProfile();
  const { isPremium, unlock } = usePremium();
  const { isDiscreet } = useDiscreetMode();

  const { setScene } = usePerform();

  const [tab, setTab] = useState<Tab>("stories");
  const [expandedSagas, setExpandedSagas] = useState<Set<string>>(new Set());
  const [extractingId, setExtractingId] = useState<string | null>(null);
  const [stagePickerOpen, setStagePickerOpen] = useState(false);
  const [stagePremise, setStagePremise] = useState("");
  const [stageStoryIdx, setStageStoryIdx] = useState(0);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleNew = (seed?: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    resetDesire();
    if (seed) setRawInput(seed);
    router.push("/desire");
  };

  const handleOpen = (story: Story) => {
    Haptics.selectionAsync();
    setCurrentStory(story);
    router.push("/reader");
  };

  const handleDelete = (story: Story) => {
    Alert.alert(
      "Delete story?",
      `"${story.outline?.title || "This story"}" will be permanently removed.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            deleteStory(story.id);
          },
        },
      ]
    );
  };

  const handleContinueAsSeries = async (story: Story) => {
    if (!isPremium) {
      Alert.alert("Premium Feature", "Saga mode requires Litero Premium.", [
        { text: "Not Now", style: "cancel" },
        { text: "Upgrade", onPress: () => {} },
      ]);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setExtractingId(story.id);
    try {
      const res = await fetch(`${BASE_URL()}/api/story/series/extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapters: story.chapters, outline: story.outline }),
      });
      const extracted = await res.json();
      const ctx: SeriesContext = {
        parentId: story.id,
        characters: extracted.characters ?? [],
        worldDetails: extracted.worldDetails ?? "",
        openThreads: extracted.openThreads ?? [],
        suggestedNextArc: extracted.suggestedNextArc ?? "",
      };
      resetDesire();
      setSeriesContext(ctx);
      setRawInput(extracted.suggestedNextArc ?? "");
      router.push("/desire");
    } catch {
      Alert.alert("Error", "Could not extract story context. Please try again.");
    } finally {
      setExtractingId(null);
    }
  };

  const handleStageLaunch = () => {
    const storiesWithChars = standaloneStories.filter((s) => (s.outline?.characters ?? []).length > 0);
    if (!stagePremise.trim() || storiesWithChars.length === 0) return;
    const story = storiesWithChars[stageStoryIdx] ?? storiesWithChars[0];
    const stageColors = ["#c8102e", "#c9973a", "#6b3a8c", "#1e88e5"];
    const characters = (story.outline.characters ?? []).slice(0, 4).map((c: any, i: number) => ({
      name: c.name,
      role: c.role,
      description: c.description ?? "",
      desire: c.desire,
      color: stageColors[i % stageColors.length],
      avatar: (c.name[0] ?? "?").toUpperCase(),
    }));
    setScene({ characters, premise: stagePremise.trim(), storyTitle: story.outline.title, heatLevel: 50 });
    setStagePickerOpen(false);
    setStagePremise("");
    router.push("/perform");
  };

  const standaloneStories = stories.filter((s) => !s.parentId);

  const TAB_HEADERS: Record<Tab, string> = {
    stories: "Litero",
    feed: "Feed",
    saved: "Archive",
    profile: "Your Taste",
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: topPad + 10, borderBottomColor: colors.border }]}>
        {tab === "stories" ? (
          <>
            <View style={styles.headerSide} />
            <Text style={[styles.headerTitle, { color: isDiscreet ? colors.foreground : colors.gold }]}>
              {isDiscreet ? "Reading" : "✦ Litero"}
            </Text>
            <Pressable onPress={() => handleNew()} hitSlop={10} style={[styles.headerIcon, { backgroundColor: colors.primary }]}>
              <Ionicons name="add" size={20} color={colors.primaryForeground} />
            </Pressable>
          </>
        ) : (
          <>
            <View style={styles.headerSide} />
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>{TAB_HEADERS[tab]}</Text>
            <View style={styles.headerSide} />
          </>
        )}
      </View>

      {/* ── Tab Content ── */}
      <View style={{ flex: 1 }}>
        {tab === "stories" && (
          standaloneStories.length === 0 ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: botPad + 80 }}
            >
              <MuseCard colors={colors} onPress={() => handleNew(getDailyMuse())} />
              <EmptyState
                icon="book-outline"
                title="No stories yet"
                body={"Tap + to describe your desire.\nYour AI author will craft something unforgettable."}
                colors={colors}
                action={{ label: "Write Your First Story", onPress: () => handleNew() }}
              />
            </ScrollView>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: botPad + 80 }}
            >
              <MuseCard colors={colors} onPress={() => handleNew(getDailyMuse())} />
              <StageCard
                colors={colors}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setStagePickerOpen(true); }}
              />
              {standaloneStories.map((s) => (
                <StoryRow
                  key={s.id}
                  story={s}
                  colors={colors}
                  onPress={() => handleOpen(s)}
                  onDelete={() => handleDelete(s)}
                  onSeries={() => handleContinueAsSeries(s)}
                  extracting={extractingId === s.id}
                  linkedStories={stories.filter((ls) => ls.parentId === s.id)}
                  expanded={expandedSagas.has(s.id)}
                  onToggleSaga={() => {
                    setExpandedSagas((prev) => {
                      const next = new Set(prev);
                      next.has(s.id) ? next.delete(s.id) : next.add(s.id);
                      return next;
                    });
                  }}
                  onOpenLinked={(ls) => handleOpen(ls)}
                />
              ))}
            </ScrollView>
          )
        )}

        {tab === "feed" && (
          <FeedTab
            colors={colors}
            botPad={botPad}
            allFavorites={allFavorites}
            onInspire={(seed) => handleNew(seed)}
          />
        )}

        {tab === "saved" && (
          allFavorites.length === 0 ? (
            <EmptyState
              icon="heart-outline"
              title="No saved passages"
              body={"Long-press any paragraph while reading\nto save it here."}
              colors={colors}
            />
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: botPad + 80 }}
            >
              {allFavorites.map((fav, idx) => (
                <View key={idx} style={[styles.favRow, { borderBottomColor: colors.border }]}>
                  <View style={[styles.favBar, { backgroundColor: fav.color || colors.rose }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.favMeta, { color: colors.mutedForeground }]}>
                      {fav.storyTitle} · Chapter {fav.chapterIndex + 1}
                    </Text>
                    <Text style={[styles.favText, { color: colors.foreground }]} numberOfLines={5}>
                      {fav.text}
                    </Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          )
        )}

        {tab === "profile" && (
          <ProfileTab
            profile={profile}
            isPremium={isPremium}
            colors={colors}
            botPad={botPad}
            onEdit={() => router.push("/onboarding")}
            onClear={() =>
              Alert.alert("Clear profile?", "Your taste settings will be reset.", [
                { text: "Cancel", style: "cancel" },
                { text: "Clear", style: "destructive", onPress: clearProfile },
              ])
            }
            onPremium={() => unlock()}
            onSettings={() => router.push("/settings")}
          />
        )}
      </View>

      {/* ── Bottom Tab Bar ── */}
      <View style={[styles.tabBar, { borderTopColor: colors.border, paddingBottom: botPad + 4, backgroundColor: colors.surface }]}>
        <TabBtn label="Stories" icon="book" iconOutline="book-outline" active={tab === "stories"} colors={colors} onPress={() => setTab("stories")} />
        <TabBtn label="Feed" icon="flame" iconOutline="flame-outline" active={tab === "feed"} colors={colors} onPress={() => setTab("feed")} />
        <TabBtn label="Archive" icon="heart" iconOutline="heart-outline" active={tab === "saved"} badge={allFavorites.length} colors={colors} onPress={() => setTab("saved")} />
        <TabBtn label="Profile" icon="person" iconOutline="person-outline" active={tab === "profile"} colors={colors} onPress={() => setTab("profile")} />
      </View>

      {/* ── Stage Picker Overlay ── */}
      {stagePickerOpen && (
        <Pressable
          style={[StyleSheet.absoluteFill, stageStyles.backdrop]}
          onPress={() => setStagePickerOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[stageStyles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={stageStyles.handle} />
            <Text style={stageStyles.eyebrow}>🎬  THE STAGE</Text>
            <Text style={[stageStyles.heading, { color: colors.foreground }]}>Pick your cast</Text>

            {/* Story selector */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -4 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 4 }}>
              {standaloneStories.filter((s) => (s.outline?.characters ?? []).length > 0).map((s, i) => (
                <Pressable
                  key={s.id}
                  onPress={() => setStageStoryIdx(i)}
                  style={[stageStyles.storyChip, {
                    backgroundColor: stageStoryIdx === i ? "#c9973a22" : colors.muted,
                    borderColor: stageStoryIdx === i ? "#c9973a" : colors.border,
                  }]}
                >
                  <Text style={[stageStyles.storyChipTxt, { color: stageStoryIdx === i ? "#c9973a" : colors.mutedForeground }]} numberOfLines={1}>
                    {s.outline?.title ?? "Untitled"}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <TextInput
              style={[stageStyles.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
              placeholder="Set the scene… (e.g. A forbidden reunion at midnight)"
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
                stageStyles.launchBtn,
                { backgroundColor: stagePremise.trim() ? "#c9973a" : colors.muted, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Text style={[stageStyles.launchTxt, { color: stagePremise.trim() ? "#fff" : colors.mutedForeground }]}>
                ▶  Begin Performance
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      )}
    </View>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function TabBtn({
  label, icon, iconOutline, active, badge, colors, onPress,
}: {
  label: string; icon: any; iconOutline: any; active: boolean;
  badge?: number; colors: any; onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.tabBtn}>
      <View>
        <Ionicons name={active ? icon : iconOutline} size={22} color={active ? colors.gold : colors.mutedForeground} />
        {!!badge && badge > 0 && (
          <View style={[styles.badge, { backgroundColor: colors.rose }]}>
            <Text style={styles.badgeText}>{badge > 9 ? "9+" : badge}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.tabLabel, { color: active ? colors.gold : colors.mutedForeground }]}>{label}</Text>
    </Pressable>
  );
}

function StageCard({ colors, onPress }: { colors: any; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [stageStyles.card, { borderColor: "#c9973a44", backgroundColor: "#c9973a0c", opacity: pressed ? 0.82 : 1 }]}
    >
      <View style={stageStyles.cardLeft}>
        <Text style={stageStyles.cardIcon}>🎬</Text>
        <View>
          <Text style={[stageStyles.cardTitle, { color: colors.foreground }]}>The Stage</Text>
          <Text style={[stageStyles.cardSub, { color: colors.mutedForeground }]}>Watch your characters perform live</Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#c9973a" />
    </Pressable>
  );
}

const stageStyles = StyleSheet.create({
  card: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginHorizontal: 16, marginBottom: 12, padding: 14,
    borderRadius: 14, borderWidth: 1,
  },
  cardLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardIcon: { fontSize: 28 },
  cardTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  cardSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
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
  storyChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  storyChipTxt: { fontSize: 13, fontFamily: "Inter_500Medium", maxWidth: 160 },
  input: {
    borderRadius: 14, borderWidth: 1,
    padding: 14, fontSize: 15, fontFamily: "Inter_400Regular",
    lineHeight: 22, minHeight: 90, textAlignVertical: "top",
  },
  launchBtn: { borderRadius: 16, paddingVertical: 16, alignItems: "center" },
  launchTxt: { fontSize: 16, fontFamily: "Inter_600SemiBold", letterSpacing: 0.3 },
});

function EmptyState({ icon, title, body, colors, action }: {
  icon: any; title: string; body: string; colors: any;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={48} color={colors.border} />
      <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{title}</Text>
      <Text style={[styles.emptyBody, { color: colors.mutedForeground }]}>{body}</Text>
      {action && (
        <Pressable
          onPress={action.onPress}
          style={({ pressed }) => [styles.emptyBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
        >
          <Text style={[styles.emptyBtnText, { color: colors.primaryForeground }]}>{action.label}</Text>
        </Pressable>
      )}
    </View>
  );
}

function StoryRow({
  story, colors, onPress, onDelete, onSeries, extracting,
  linkedStories, expanded, onToggleSaga, onOpenLinked,
}: {
  story: Story; colors: any;
  onPress: () => void; onDelete: () => void; onSeries: () => void;
  extracting: boolean; linkedStories: Story[];
  expanded: boolean; onToggleSaga: () => void; onOpenLinked: (s: Story) => void;
}) {
  const total = story.outline?.chapters?.length ?? 0;
  const done = Object.keys(story.chapters || {}).filter((k) => !!(story.chapters as any)[k]).length;
  const isFinished = story.status === "finished";
  const hasSaga = linkedStories.length > 0;

  const lastReaction = story.chapterReactions
    ? Object.values(story.chapterReactions).slice(-1)[0]
    : undefined;

  return (
    <View>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.row, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
      >
        <View style={[styles.avatar, { backgroundColor: isFinished ? colors.gold + "22" : colors.primary + "22" }]}>
          {lastReaction ? (
            <Text style={{ fontSize: 20 }}>{lastReaction}</Text>
          ) : (
            <Ionicons name={isFinished ? "checkmark" : "book"} size={20} color={isFinished ? colors.gold : colors.primary} />
          )}
        </View>

        <View style={styles.rowInfo}>
          <View style={styles.rowTop}>
            <Text style={[styles.rowTitle, { color: colors.foreground }]} numberOfLines={1}>
              {story.outline?.title || story.concept?.title || "Untitled"}
            </Text>
            {hasSaga && (
              <View style={[styles.sagaTag, { backgroundColor: colors.rose + "22" }]}>
                <Text style={[styles.sagaTagText, { color: colors.rose }]}>SAGA</Text>
              </View>
            )}
          </View>
          <Text style={[styles.rowMeta, { color: colors.mutedForeground }]}>
            {done}/{total} chapters · {isFinished ? "Finished" : "In progress"}
          </Text>
          {story.concept?.tags && (
            <Text style={[styles.rowTags, { color: colors.mutedForeground }]} numberOfLines={1}>
              {story.concept.tags.slice(0, 3).join(" · ")}
            </Text>
          )}
        </View>

        <View style={styles.rowActions}>
          <Pressable onPress={(e) => { e.stopPropagation(); onDelete(); }} hitSlop={12} style={styles.actionBtn}>
            <Ionicons name="trash-outline" size={15} color={colors.mutedForeground} />
          </Pressable>
          {hasSaga ? (
            <Pressable onPress={(e) => { e.stopPropagation(); onToggleSaga(); }} hitSlop={12} style={styles.actionBtn}>
              <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={17} color={colors.mutedForeground} />
            </Pressable>
          ) : (
            <Ionicons name="chevron-forward" size={17} color={colors.mutedForeground + "66"} />
          )}
        </View>
      </Pressable>

      <View style={[styles.seriesRow, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
        <Pressable
          onPress={onSeries}
          disabled={extracting}
          style={({ pressed }) => [styles.seriesBtn, { opacity: pressed ? 0.7 : 1 }]}
        >
          {extracting ? (
            <ActivityIndicator size="small" color={colors.gold} />
          ) : (
            <>
              <Ionicons name="git-branch-outline" size={13} color={colors.gold} />
              <Text style={[styles.seriesBtnText, { color: colors.gold }]}>
                {hasSaga ? `Continue Saga · ${linkedStories.length} sequel${linkedStories.length > 1 ? "s" : ""}` : "Continue as Series"}
              </Text>
            </>
          )}
        </Pressable>
      </View>

      {hasSaga && expanded && (
        <View style={{ borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }}>
          {linkedStories.map((ls) => {
            const lsDone = Object.keys(ls.chapters || {}).filter((k) => !!(ls.chapters as any)[k]).length;
            const lsTotal = ls.outline?.chapters?.length ?? 0;
            return (
              <Pressable
                key={ls.id}
                onPress={() => onOpenLinked(ls)}
                style={({ pressed }) => [
                  styles.sagaEntry,
                  { borderBottomColor: colors.border, backgroundColor: colors.muted, opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <View style={[styles.sagaLine, { backgroundColor: colors.rose }]} />
                <Text style={[styles.sagaTitle, { color: colors.foreground }]} numberOfLines={1}>
                  {ls.outline?.title || ls.concept?.title || "Untitled"}
                </Text>
                <Text style={[styles.sagaMeta, { color: colors.mutedForeground }]}>{lsDone}/{lsTotal} ch.</Text>
                <Ionicons name="chevron-forward" size={14} color={colors.mutedForeground} />
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

function ProfileTab({ profile, isPremium, colors, botPad, onEdit, onClear, onPremium, onSettings }: {
  profile: any; isPremium: boolean; colors: any; botPad: number;
  onEdit: () => void; onClear: () => void; onPremium: () => void; onSettings: () => void;
}) {
  if (!profile) {
    return (
      <EmptyState
        icon="person-circle-outline"
        title="No taste profile"
        body="Answer 3 quick questions to personalize your stories."
        colors={colors}
        action={{ label: "Set Up Profile", onPress: onEdit }}
      />
    );
  }

  const intensityLabel =
    profile.intensity <= 20 ? "Steamy & Suggestive" :
    profile.intensity <= 45 ? "Passionately Heated" :
    profile.intensity <= 65 ? "Explicitly Sensual" :
    profile.intensity <= 85 ? "Graphic & Bold" : "Unfiltered & Raw";

  const rows = [
    { label: "Tropes", value: profile.tropes.join(" · "), icon: "heart-outline" },
    { label: "Heat Level", value: intensityLabel, icon: "flame-outline" },
    { label: "Writing Style", value: profile.style, icon: "book-outline" },
  ];

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: botPad + 100 }}>
      <View style={[styles.premiumBanner, { backgroundColor: isPremium ? colors.gold + "18" : colors.muted, borderColor: isPremium ? colors.gold : colors.border }]}>
        <Ionicons name={isPremium ? "star" : "star-outline"} size={18} color={isPremium ? colors.gold : colors.mutedForeground} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.premiumTitle, { color: isPremium ? colors.gold : colors.foreground }]}>
            {isPremium ? "Litero Premium" : "Free Plan"}
          </Text>
          <Text style={[styles.premiumSub, { color: colors.mutedForeground }]}>
            {isPremium ? "Unlimited stories & chapters" : "1 story · 2 chapters free"}
          </Text>
        </View>
        {!isPremium && (
          <Pressable onPress={onPremium} style={[styles.upgradeBtn, { backgroundColor: colors.gold }]}>
            <Text style={[styles.upgradeBtnText, { color: colors.background }]}>Upgrade</Text>
          </Pressable>
        )}
      </View>

      <Text style={[styles.sectionHeader, { color: colors.mutedForeground, borderBottomColor: colors.border }]}>
        TASTE PROFILE
      </Text>
      {rows.map((row) => (
        <View key={row.label} style={[styles.profileRow, { borderBottomColor: colors.border }]}>
          <View style={[styles.profileIcon, { backgroundColor: colors.surface }]}>
            <Ionicons name={row.icon as any} size={18} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.profileLabel, { color: colors.mutedForeground }]}>{row.label}</Text>
            <Text style={[styles.profileValue, { color: colors.foreground }]}>{row.value}</Text>
          </View>
        </View>
      ))}

      <Text style={[styles.sectionHeader, { color: colors.mutedForeground, borderBottomColor: colors.border, marginTop: 24 }]}>
        SETTINGS
      </Text>
      <Pressable
        onPress={onEdit}
        style={({ pressed }) => [styles.settingsRow, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
      >
        <Ionicons name="create-outline" size={20} color={colors.foreground} />
        <Text style={[styles.settingsLabel, { color: colors.foreground }]}>Edit Taste Profile</Text>
        <Ionicons name="chevron-forward" size={17} color={colors.mutedForeground} />
      </Pressable>
      <Pressable
        onPress={onClear}
        style={({ pressed }) => [styles.settingsRow, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
      >
        <Ionicons name="trash-outline" size={20} color={colors.destructive} />
        <Text style={[styles.settingsLabel, { color: colors.destructive }]}>Reset Profile</Text>
        <Ionicons name="chevron-forward" size={17} color={colors.mutedForeground} />
      </Pressable>
      <Pressable
        onPress={onSettings}
        style={({ pressed }) => [styles.settingsRow, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
      >
        <Ionicons name="key-outline" size={20} color={colors.gold} />
        <Text style={[styles.settingsLabel, { color: colors.foreground }]}>API Keys</Text>
        <Ionicons name="chevron-forward" size={17} color={colors.mutedForeground} />
      </Pressable>
    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_700Bold", textAlign: "center", flex: 1 },
  headerSide: { width: 36 },
  headerIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },

  tabBar: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  tabBtn: { flex: 1, alignItems: "center", gap: 3 },
  tabLabel: { fontSize: 10, fontFamily: "Inter_500Medium" },
  badge: {
    position: "absolute", top: -4, right: -8,
    minWidth: 16, height: 16, borderRadius: 8,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 3,
  },
  badgeText: { fontSize: 9, color: "#fff", fontFamily: "Inter_700Bold" },

  empty: {
    flex: 1, alignItems: "center", justifyContent: "center",
    paddingHorizontal: 40, gap: 12,
  },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  emptyBody: { fontSize: 14, textAlign: "center", lineHeight: 22 },
  emptyBtn: { marginTop: 8, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 28 },
  emptyBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },

  // Muse card
  museCard: {
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 6,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  museTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  museDot: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  museDotEmoji: { fontSize: 18, color: "#c9973a" },
  museFrom: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, marginBottom: 3 },
  museSeed: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19, flex: 1 },
  museCta: { fontSize: 11, fontFamily: "Inter_500Medium", paddingLeft: 52 },

  // Feed tab
  feedSectionHeader: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.5,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  feedSubtext: {
    fontSize: 11,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
    fontFamily: "Inter_400Regular",
  },
  feedCard: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 8,
  },
  feedCardTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  feedHeat: { fontSize: 18 },
  feedTags: { flexDirection: "row", gap: 6 },
  feedTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  feedTagText: { fontSize: 10, fontFamily: "Inter_500Medium" },
  feedMeta: { fontSize: 10, fontFamily: "Inter_500Medium", marginBottom: 2 },
  feedPassage: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22, fontStyle: "italic" },
  feedCta: { fontSize: 11, fontFamily: "Inter_500Medium" },

  // Story row
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    gap: 14,
    borderBottomWidth: 0,
  },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  rowInfo: { flex: 1, gap: 3, minWidth: 0 },
  rowTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1 },
  rowMeta: { fontSize: 12 },
  rowTags: { fontSize: 11, marginTop: 1 },
  sagaTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  sagaTagText: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  rowActions: { flexDirection: "column", alignItems: "center", gap: 6 },
  actionBtn: { padding: 4 },

  seriesRow: {
    paddingHorizontal: 76,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  seriesBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  seriesBtnText: { fontSize: 12, fontFamily: "Inter_500Medium" },

  sagaEntry: {
    flexDirection: "row", alignItems: "center",
    paddingLeft: 76, paddingRight: 16, paddingVertical: 12,
    gap: 10, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sagaLine: { width: 3, height: 16, borderRadius: 2, flexShrink: 0 },
  sagaTitle: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  sagaMeta: { fontSize: 11 },

  // Saved (archive) tab
  favRow: {
    flexDirection: "row", gap: 16,
    paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  favBar: { width: 3, borderRadius: 2, alignSelf: "stretch", flexShrink: 0 },
  favMeta: { fontSize: 11, marginBottom: 4 },
  favText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22, fontStyle: "italic" },

  // Profile tab
  premiumBanner: {
    flexDirection: "row", alignItems: "center", gap: 12,
    margin: 16, padding: 16, borderRadius: 14, borderWidth: 1,
  },
  premiumTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  premiumSub: { fontSize: 11, marginTop: 1 },
  upgradeBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  upgradeBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  sectionHeader: {
    fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 1.5,
    paddingHorizontal: 20, paddingTop: 0, paddingBottom: 0,
    marginBottom: 0, borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
  },
  profileRow: {
    flexDirection: "row", alignItems: "center", gap: 14,
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  profileIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  profileLabel: { fontSize: 10, fontFamily: "Inter_500Medium", letterSpacing: 0.3, marginBottom: 2 },
  profileValue: { fontSize: 14, fontFamily: "Inter_500Medium" },
  settingsRow: {
    flexDirection: "row", alignItems: "center", gap: 14,
    paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  settingsLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
});
