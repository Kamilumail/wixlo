import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import { Story } from "@/context/StoryContext";

interface Props {
  story: Story;
  onPress: () => void;
  onDelete: () => void;
}

export function StoryCard({ story, onPress, onDelete }: Props) {
  const colors = useColors();

  const handleDelete = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert("Delete Story", "Remove this story from your library?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: onDelete },
    ]);
  };

  const genreEmoji: Record<string, string> = {
    Romance: "♥",
    Fantasy: "✦",
    Historical: "⚜",
    Contemporary: "◆",
    Paranormal: "☽",
    Forbidden: "⛧",
  };

  const icon = genreEmoji[story.genre] ?? "◆";

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={[styles.accentBar, { backgroundColor: colors.primary }]} />
      <View style={styles.body}>
        <View style={styles.header}>
          <Text style={[styles.icon, { color: colors.gold }]}>{icon}</Text>
          <Text style={[styles.genre, { color: colors.mutedForeground }]}>
            {story.genre}
          </Text>
        </View>
        <Text
          style={[styles.title, { color: colors.foreground }]}
          numberOfLines={2}
        >
          {story.title}
        </Text>
        <Text
          style={[styles.preview, { color: colors.mutedForeground }]}
          numberOfLines={2}
        >
          {story.content.slice(0, 120)}...
        </Text>
        <View style={styles.footer}>
          <Text style={[styles.date, { color: colors.goldDim }]}>
            {new Date(story.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })}
          </Text>
          <Pressable onPress={handleDelete} hitSlop={10}>
            <Ionicons name="trash-outline" size={16} color={colors.mutedForeground} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    overflow: "hidden",
  },
  accentBar: { width: 3 },
  body: { flex: 1, padding: 14 },
  header: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  icon: { fontSize: 14 },
  genre: { fontSize: 11, textTransform: "uppercase", letterSpacing: 1.5 },
  title: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 6,
    lineHeight: 22,
  },
  preview: { fontSize: 13, lineHeight: 18, marginBottom: 10 },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  date: { fontSize: 11 },
});
