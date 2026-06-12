import React, { createContext, useCallback, useContext, useState } from "react";
import type { ConceptCard } from "./StoryContext";

export interface SeriesContext {
  parentId: string;
  characters: Array<{ name: string; role: string; description: string; continuationDesire?: string }>;
  worldDetails: string;
  openThreads: string[];
  suggestedNextArc: string;
}

interface DesireContextType {
  rawInput: string;
  setRawInput: (v: string) => void;
  cards: ConceptCard[];
  setCards: (cards: ConceptCard[]) => void;
  selectedConcept: ConceptCard | null;
  setSelectedConcept: (card: ConceptCard | null) => void;
  refineHistory: string[];
  addRefinement: (r: string) => void;
  seriesContext: SeriesContext | null;
  setSeriesContext: (ctx: SeriesContext | null) => void;
  generatedOutline: any | null;
  setGeneratedOutline: (o: any | null) => void;
  reset: () => void;
}

const DesireContext = createContext<DesireContextType | null>(null);

export function DesireProvider({ children }: { children: React.ReactNode }) {
  const [rawInput, setRawInput] = useState("");
  const [cards, setCards] = useState<ConceptCard[]>([]);
  const [selectedConcept, setSelectedConcept] = useState<ConceptCard | null>(null);
  const [refineHistory, setRefineHistory] = useState<string[]>([]);
  const [seriesContext, setSeriesContext] = useState<SeriesContext | null>(null);
  const [generatedOutline, setGeneratedOutline] = useState<any | null>(null);

  const addRefinement = useCallback((r: string) => {
    setRefineHistory((prev) => [...prev, r]);
  }, []);

  const reset = useCallback(() => {
    setRawInput("");
    setCards([]);
    setSelectedConcept(null);
    setRefineHistory([]);
    setSeriesContext(null);
    setGeneratedOutline(null);
  }, []);

  return (
    <DesireContext.Provider
      value={{
        rawInput, setRawInput,
        cards, setCards,
        selectedConcept, setSelectedConcept,
        refineHistory, addRefinement,
        seriesContext, setSeriesContext,
        generatedOutline, setGeneratedOutline,
        reset,
      }}
    >
      {children}
    </DesireContext.Provider>
  );
}

export function useDesire() {
  const ctx = useContext(DesireContext);
  if (!ctx) throw new Error("useDesire must be inside DesireProvider");
  return ctx;
}
