import React, { createContext, useCallback, useContext, useState } from "react";

export interface SceneCharacter {
  name: string;
  role: string;
  description: string;
  desire?: string;
  color: string;
  avatar: string;
}

export interface SceneConfig {
  characters: SceneCharacter[];
  premise: string;
  storyTitle?: string;
  heatLevel: number;
}

interface PerformContextType {
  scene: SceneConfig | null;
  setScene: (s: SceneConfig) => void;
  clearScene: () => void;
}

const PerformContext = createContext<PerformContextType | null>(null);

export function PerformProvider({ children }: { children: React.ReactNode }) {
  const [scene, setSceneState] = useState<SceneConfig | null>(null);

  const setScene = useCallback((s: SceneConfig) => {
    setSceneState(s);
  }, []);

  const clearScene = useCallback(() => {
    setSceneState(null);
  }, []);

  return (
    <PerformContext.Provider value={{ scene, setScene, clearScene }}>
      {children}
    </PerformContext.Provider>
  );
}

export function usePerform() {
  const ctx = useContext(PerformContext);
  if (!ctx) throw new Error("usePerform must be inside PerformProvider");
  return ctx;
}
