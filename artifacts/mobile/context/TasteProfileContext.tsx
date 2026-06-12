import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface TasteProfile {
  tropes: string[];
  intensity: number;
  style: "Literary" | "Pulpy" | "Cinematic";
}

interface TasteProfileContextType {
  profile: TasteProfile | null;
  hasOnboarded: boolean;
  saveProfile: (p: TasteProfile) => Promise<void>;
  clearProfile: () => Promise<void>;
  loading: boolean;
}

const STORAGE_KEY = "litero_taste_profile";

const TasteProfileContext = createContext<TasteProfileContextType | null>(null);

export function TasteProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<TasteProfile | null>(null);
  const [hasOnboarded, setHasOnboarded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((data) => {
      if (data) {
        try {
          setProfile(JSON.parse(data));
          setHasOnboarded(true);
        } catch {}
      }
      setLoading(false);
    });
  }, []);

  const saveProfile = useCallback(async (p: TasteProfile) => {
    setProfile(p);
    setHasOnboarded(true);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  }, []);

  const clearProfile = useCallback(async () => {
    setProfile(null);
    setHasOnboarded(false);
    await AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  return (
    <TasteProfileContext.Provider value={{ profile, hasOnboarded, saveProfile, clearProfile, loading }}>
      {children}
    </TasteProfileContext.Provider>
  );
}

export function useTasteProfile() {
  const ctx = useContext(TasteProfileContext);
  if (!ctx) throw new Error("useTasteProfile must be inside TasteProfileProvider");
  return ctx;
}
