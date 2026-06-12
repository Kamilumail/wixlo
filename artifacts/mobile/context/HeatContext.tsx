import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface HeatZone {
  level: number;
  label: string;
  emoji: string;
  color: string;
  systemHint: string;
}

export const HEAT_ZONES: HeatZone[] = [
  { level: 10,  label: "Steamy Tension",       emoji: "🌸", color: "#e8a0b0", systemHint: "Keep desire simmering but restrained. Charged glances, breathless tension, forbidden thoughts. Nothing explicit — all ache and anticipation." },
  { level: 30,  label: "Sensual Warmth",        emoji: "💗", color: "#c8102e", systemHint: "Allow warmth and sensuality. Kisses that linger, hands that wander. Emotionally and physically intimate but tasteful." },
  { level: 50,  label: "Passionately Explicit", emoji: "🔥", color: "#ff6030", systemHint: "Write with full passionate explicitness. Vivid sensory detail, raw desire, unfiltered physical intimacy." },
  { level: 70,  label: "Raw & Graphic",         emoji: "💋", color: "#9b2335", systemHint: "Write graphically and viscerally. Power dynamics, urgent need, every sensation amplified. Push the edge of literary erotica." },
  { level: 90,  label: "Unfiltered",            emoji: "😈", color: "#5c0a1a", systemHint: "No limits. Transgressive, forbidden, deeply explicit. Write the most intense version possible — psychological, physical, darkly compelling." },
];

interface HeatContextType {
  heat: number;
  setHeat: (h: number) => void;
  zone: HeatZone;
  zoneIndex: number;
  setZone: (index: number) => void;
}

const HeatContext = createContext<HeatContextType | null>(null);
const STORAGE_KEY = "litero_heat_v1";

export function HeatProvider({ children }: { children: React.ReactNode }) {
  const [zoneIndex, setZoneIndexState] = useState(2);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((v) => {
      if (v !== null) {
        const idx = Number(v);
        if (idx >= 0 && idx < HEAT_ZONES.length) setZoneIndexState(idx);
      }
    });
  }, []);

  const setZone = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(HEAT_ZONES.length - 1, index));
    setZoneIndexState(clamped);
    AsyncStorage.setItem(STORAGE_KEY, String(clamped));
  }, []);

  const zone = HEAT_ZONES[zoneIndex];
  const heat = zone.level;

  const setHeat = useCallback((h: number) => {
    const idx = HEAT_ZONES.findIndex((z) => h <= z.level + 10);
    setZone(idx >= 0 ? idx : HEAT_ZONES.length - 1);
  }, [setZone]);

  return (
    <HeatContext.Provider value={{ heat, setHeat, zone, zoneIndex, setZone }}>
      {children}
    </HeatContext.Provider>
  );
}

export function useHeat() {
  const ctx = useContext(HeatContext);
  if (!ctx) throw new Error("useHeat must be inside HeatProvider");
  return ctx;
}
