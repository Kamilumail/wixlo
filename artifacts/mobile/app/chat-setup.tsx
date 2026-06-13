import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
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

import {
  CharStyle,
  CharTone,
  ChatCharacter,
  UserRole,
  useChat,
} from "@/context/ChatContext";
import { LOCATIONS, LocationCategory } from "@/constants/locations";
import { useColors } from "@/hooks/useColors";
import { useHeat } from "@/context/HeatContext";

const USER_ROLES: UserRole[] = [
  "Observer",
  "Stranger",
  "Colleague",
  "Old Flame",
  "Rival",
  "Forbidden Lover",
  "Trusted Friend",
  "Mysterious Visitor",
  "Custom",
];

const RELATIONSHIPS = [
  "Just Met", "Old Friends", "Former Lovers", "Forbidden",
  "Secret Affair", "Rivals", "Colleagues", "Strangers",
];

const TONES: CharTone[] = [
  "Romantic", "Mysterious", "Playful", "Dominant",
  "Tender", "Raw", "Poetic", "Teasing", "Intense", "Cold", "Vulnerable", "Bold",
];

const STYLES: CharStyle[] = [
  "Literary", "Conversational", "Direct", "Descriptive", "Poetic",
];

export default function ChatSetupScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { pendingConfig, setPendingConfig, startSession } = useChat();
  const { heat } = useHeat();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [userRole, setUserRole] = useState<UserRole>(pendingConfig?.userRole ?? "Observer");
  const [customRole, setCustomRole] = useState("");
  const [relationship, setRelationship] = useState("Just Met");
  const [locCat, setLocCat] = useState<LocationCategory>(LOCATIONS[0]);
  const [locPlace, setLocPlace] = useState(LOCATIONS[0].places[0]);
  const [premise, setPremise] = useState("");
  const [charTones, setCharTones] = useState<Record<string, CharTone[]>>({});
  const [charStyles, setCharStyles] = useState<Record<string, CharStyle>>({});
  const [locationExpanded, setLocationExpanded] = useState(false);
  const [activeCharTab, setActiveCharTab] = useState(0);

  if (!pendingConfig) {
    router.replace("/contacts");
    return null;
  }

  const characters = pendingConfig.characters;

  const toggleTone = (charName: string, tone: CharTone) => {
    setCharTones((prev) => {
      const cur = prev[charName] ?? [];
      const has = cur.includes(tone);
      const next = has ? cur.filter((t) => t !== tone) : cur.length < 3 ? [...cur, tone] : cur;
      return { ...prev, [charName]: next };
    });
  };

  const setStyle = (charName: string, style: CharStyle) => {
    setCharStyles((prev) => ({ ...prev, [charName]: style }));
  };

  const handleStart = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const enrichedChars: ChatCharacter[] = characters.map((c) => ({
      ...c,
      tones: charTones[c.name] ?? ["Romantic", "Mysterious"],
      style: charStyles[c.name] ?? "Conversational",
    }));
    const config = {
      ...pendingConfig,
      id: Date.now().toString(),
      characters: enrichedChars,
      userRole,
      userRoleCustom: userRole === "Custom" ? customRole : undefined,
      userRelationship: relationship,
      location: { category: locCat.category, place: locPlace, emoji: locCat.emoji },
      premise: premise.trim(),
      heatLevel: heat,
      createdAt: new Date().toISOString(),
    };
    startSession(config);
    setPendingConfig(null);
    router.push("/chat");
  };

  const activeChar = characters[activeCharTab];

  return (
    <View style={[s.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[s.header, { paddingTop: topPad + 10, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[s.headerTitle, { color: colors.gold }]}>Set the Scene</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>

        {/* Characters in this scene */}
        <View style={s.section}>
          <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>CAST</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 16 }}>
            {characters.map((c, i) => (
              <View key={i} style={[s.castCard, { backgroundColor: c.color + "18", borderColor: c.color + "55" }]}>
                <View style={[s.castAvatar, { backgroundColor: c.color }]}>
                  <Text style={s.castAvatarTxt}>{c.avatar}</Text>
                </View>
                <Text style={[s.castName, { color: colors.foreground }]}>{c.name}</Text>
                <Text style={[s.castRole, { color: colors.mutedForeground }]}>{c.role}</Text>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* Your role */}
        <View style={s.section}>
          <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>YOUR ROLE IN THE SCENE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
            {USER_ROLES.map((r) => (
              <Pressable
                key={r}
                onPress={() => { setUserRole(r); Haptics.selectionAsync(); }}
                style={[s.chip, {
                  backgroundColor: userRole === r ? colors.primary + "22" : colors.muted,
                  borderColor: userRole === r ? colors.primary : colors.border,
                }]}
              >
                <Text style={[s.chipTxt, { color: userRole === r ? colors.primary : colors.mutedForeground }]}>{r}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {userRole === "Custom" && (
            <TextInput
              style={[s.textInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border, marginHorizontal: 16, marginTop: 10 }]}
              placeholder="Describe your role…"
              placeholderTextColor={colors.mutedForeground}
              value={customRole}
              onChangeText={setCustomRole}
            />
          )}
          {userRole !== "Observer" && (
            <View style={{ paddingHorizontal: 16, marginTop: 10 }}>
              <Text style={[s.subLabel, { color: colors.mutedForeground }]}>Your relationship to the characters</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 8 }}>
                {RELATIONSHIPS.map((r) => (
                  <Pressable
                    key={r}
                    onPress={() => { setRelationship(r); Haptics.selectionAsync(); }}
                    style={[s.chip, {
                      backgroundColor: relationship === r ? colors.gold + "22" : colors.muted,
                      borderColor: relationship === r ? colors.gold : colors.border,
                    }]}
                  >
                    <Text style={[s.chipTxt, { color: relationship === r ? colors.gold : colors.mutedForeground }]}>{r}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Location picker */}
        <View style={s.section}>
          <Pressable
            onPress={() => setLocationExpanded((v) => !v)}
            style={[s.locationHeader, { borderColor: colors.border }]}
          >
            <Text style={[s.sectionLabel, { color: colors.mutedForeground, marginBottom: 0 }]}>LOCATION</Text>
            <View style={s.locationCurrent}>
              <Text style={{ fontSize: 18 }}>{locCat.emoji}</Text>
              <Text style={[s.locationLabel, { color: colors.foreground }]}>{locPlace}</Text>
              <Ionicons name={locationExpanded ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
            </View>
          </Pressable>

          {locationExpanded && (
            <View style={{ marginTop: 10 }}>
              {/* Category tabs */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, marginBottom: 12 }}>
                {LOCATIONS.map((cat) => (
                  <Pressable
                    key={cat.category}
                    onPress={() => { setLocCat(cat); setLocPlace(cat.places[0]); Haptics.selectionAsync(); }}
                    style={[s.chip, {
                      backgroundColor: locCat.category === cat.category ? "#1e88e522" : colors.muted,
                      borderColor: locCat.category === cat.category ? "#1e88e5" : colors.border,
                    }]}
                  >
                    <Text style={{ fontSize: 14 }}>{cat.emoji}</Text>
                    <Text style={[s.chipTxt, { color: locCat.category === cat.category ? "#1e88e5" : colors.mutedForeground }]}>{cat.category}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              {/* Places */}
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16 }}>
                {locCat.places.map((p) => (
                  <Pressable
                    key={p}
                    onPress={() => { setLocPlace(p); Haptics.selectionAsync(); }}
                    style={[s.chip, {
                      backgroundColor: locPlace === p ? locCat.emoji === "🏢" ? "#1e88e522" : colors.primary + "22" : colors.muted,
                      borderColor: locPlace === p ? colors.primary : colors.border,
                    }]}
                  >
                    <Text style={[s.chipTxt, { color: locPlace === p ? colors.primary : colors.mutedForeground }]}>{p}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Scene premise */}
        <View style={[s.section, { paddingHorizontal: 16 }]}>
          <Text style={[s.sectionLabel, { color: colors.mutedForeground }]}>OPENING PREMISE (optional)</Text>
          <TextInput
            style={[s.textareaInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
            placeholder="What brought them here? (e.g. She left a note…)"
            placeholderTextColor={colors.mutedForeground}
            value={premise}
            onChangeText={setPremise}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Character tones */}
        <View style={s.section}>
          <Text style={[s.sectionLabel, { color: colors.mutedForeground, paddingHorizontal: 16 }]}>CHARACTER TONE & STYLE</Text>
          {/* Tab per character */}
          {characters.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, marginBottom: 12 }}>
              {characters.map((c, i) => (
                <Pressable
                  key={i}
                  onPress={() => setActiveCharTab(i)}
                  style={[s.chip, {
                    backgroundColor: activeCharTab === i ? c.color + "22" : colors.muted,
                    borderColor: activeCharTab === i ? c.color : colors.border,
                  }]}
                >
                  <View style={[s.miniAvatar, { backgroundColor: c.color }]}>
                    <Text style={s.miniAvatarTxt}>{c.avatar}</Text>
                  </View>
                  <Text style={[s.chipTxt, { color: activeCharTab === i ? c.color : colors.mutedForeground }]}>{c.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
          {activeChar && (
            <View style={{ paddingHorizontal: 16 }}>
              <Text style={[s.subLabel, { color: colors.mutedForeground }]}>Tones (pick up to 3)</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                {TONES.map((t) => {
                  const on = (charTones[activeChar.name] ?? []).includes(t);
                  return (
                    <Pressable
                      key={t}
                      onPress={() => { toggleTone(activeChar.name, t); Haptics.selectionAsync(); }}
                      style={[s.chip, {
                        backgroundColor: on ? activeChar.color + "22" : colors.muted,
                        borderColor: on ? activeChar.color : colors.border,
                      }]}
                    >
                      <Text style={[s.chipTxt, { color: on ? activeChar.color : colors.mutedForeground }]}>{t}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={[s.subLabel, { color: colors.mutedForeground, marginTop: 16 }]}>Speaking style</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                {STYLES.map((st) => {
                  const on = (charStyles[activeChar.name] ?? "Conversational") === st;
                  return (
                    <Pressable
                      key={st}
                      onPress={() => { setStyle(activeChar.name, st); Haptics.selectionAsync(); }}
                      style={[s.chip, {
                        backgroundColor: on ? colors.gold + "22" : colors.muted,
                        borderColor: on ? colors.gold : colors.border,
                      }]}
                    >
                      <Text style={[s.chipTxt, { color: on ? colors.gold : colors.mutedForeground }]}>{st}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Start button — fixed bottom */}
      <View style={[s.footer, { paddingBottom: insets.bottom + 16, backgroundColor: colors.background, borderTopColor: colors.border }]}>
        <Pressable
          onPress={handleStart}
          style={({ pressed }) => [s.startBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
        >
          <Text style={{ fontSize: 18 }}>🎬</Text>
          <Text style={[s.startBtnTxt, { color: colors.primaryForeground }]}>Begin the Scene</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  section: { marginTop: 24 },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: 1.5, marginBottom: 12 },
  subLabel: { fontSize: 12, fontFamily: "Inter_500Medium", letterSpacing: 0.5 },
  castCard: {
    alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: 16, borderWidth: 1,
    minWidth: 80,
  },
  castAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  castAvatarTxt: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#fff" },
  castName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  castRole: { fontSize: 11, fontFamily: "Inter_400Regular" },
  chip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1,
  },
  chipTxt: { fontSize: 13, fontFamily: "Inter_500Medium" },
  miniAvatar: { width: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  miniAvatarTxt: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#fff" },
  locationHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginHorizontal: 16, paddingVertical: 12, paddingHorizontal: 14,
    borderRadius: 14, borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: "transparent",
  },
  locationCurrent: { flexDirection: "row", alignItems: "center", gap: 8 },
  locationLabel: { fontSize: 15, fontFamily: "Inter_500Medium" },
  textInput: {
    borderRadius: 12, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 15, fontFamily: "Inter_400Regular",
  },
  textareaInput: {
    borderRadius: 14, borderWidth: 1,
    padding: 14, fontSize: 15, fontFamily: "Inter_400Regular",
    lineHeight: 22, minHeight: 80, textAlignVertical: "top",
  },
  footer: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20, paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  startBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, borderRadius: 18, paddingVertical: 16,
  },
  startBtnTxt: { fontSize: 17, fontFamily: "Inter_700Bold" },
});
