import React from "react";
import { StyleSheet, View } from "react-native";
import { useColors } from "@/hooks/useColors";

export function GradientBackground({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.overlay1, { backgroundColor: colors.accent + "22" }]} />
      <View style={[styles.overlay2, { backgroundColor: colors.primary + "11" }]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  overlay1: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 300,
  },
  overlay2: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 200,
  },
});
