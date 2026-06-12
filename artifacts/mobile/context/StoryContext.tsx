import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ConceptCard {
  id: string;
  title: string;
  hook: string;
  tags: string[];
}

export interface Character {
  name: string;
  role: string;
  description: string;
  desire: string;
}

export interface ChapterOutline {
  index: number;
  title: string;
  summary: string;
  mood: string;
  endingHook: string;
}

export interface StoryOutline {
  title: string;
  genre: string;
  tone: string;
  setting: { primary: string; atmosphere: string };
  characters: Character[];
  chemistry: string;
  themes: string[];
  chapters: ChapterOutline[];
}

export interface Highlight {
  chapterIndex: number;
  paragraphIndex: number;
  text: string;
  color: string;
  isFavorite: boolean;
  createdAt: string;
}

export interface CharacterMessage {
  character: string;
  avatar: string;
  message: string;
}

export type StoryStatus = "draft" | "finished";

export interface Story {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: StoryStatus;
  concept: ConceptCard;
  outline: StoryOutline;
  chapters: Record<number, string>;
  generatedCount: number;
  highlights: Highlight[];
  chapterReactions?: Record<number, string>;
  chapterMessages?: Record<number, CharacterMessage[]>;
  parentId?: string;
  sagaId?: string;
}

// ─── Context ─────────────────────────────────────────────────────────────────

interface StoryContextType {
  stories: Story[];
  saveStory: (story: Story) => void;
  deleteStory: (id: string) => void;
  updateStory: (id: string, patch: Partial<Story>) => void;
  currentStory: Story | null;
  setCurrentStory: (story: Story | null) => void;
  addHighlight: (storyId: string, highlight: Highlight) => void;
  removeHighlight: (storyId: string, chapterIndex: number, paragraphIndex: number) => void;
  addReaction: (storyId: string, chapterIndex: number, emoji: string) => void;
  addChapterMessages: (storyId: string, chapterIndex: number, messages: CharacterMessage[]) => void;
  allFavorites: Array<Highlight & { storyId: string; storyTitle: string }>;
  addStory: (story: Story) => void;
}

const StoryContext = createContext<StoryContextType | null>(null);
const STORAGE_KEY = "litero_stories_v3";

export function StoryProvider({ children }: { children: React.ReactNode }) {
  const [stories, setStories] = useState<Story[]>([]);
  const [currentStory, setCurrentStory] = useState<Story | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((data) => {
      if (data) {
        try {
          const parsed: Story[] = JSON.parse(data);
          const migrated = parsed.map((s) => ({
            ...s,
            highlights: s.highlights ?? [],
            chapterReactions: s.chapterReactions ?? {},
            chapterMessages: s.chapterMessages ?? {},
          }));
          setStories(migrated);
        } catch {}
      }
    });
  }, []);

  const persist = useCallback((list: Story[]) => {
    setStories(list);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }, []);

  const saveStory = useCallback(
    (story: Story) => {
      const exists = stories.find((s) => s.id === story.id);
      if (exists) {
        persist(stories.map((s) => (s.id === story.id ? story : s)));
      } else {
        persist([story, ...stories]);
      }
    },
    [stories, persist]
  );

  const addStory = saveStory;

  const deleteStory = useCallback(
    (id: string) => persist(stories.filter((s) => s.id !== id)),
    [stories, persist]
  );

  const updateStory = useCallback(
    (id: string, patch: Partial<Story>) => {
      const updated = stories.map((s) =>
        s.id === id ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s
      );
      persist(updated);
      setCurrentStory((prev) =>
        prev?.id === id ? { ...prev, ...patch, updatedAt: new Date().toISOString() } : prev
      );
    },
    [stories, persist]
  );

  const addHighlight = useCallback(
    (storyId: string, highlight: Highlight) => {
      const updated = stories.map((s) => {
        if (s.id !== storyId) return s;
        const existing = s.highlights ?? [];
        const idx = existing.findIndex(
          (h) => h.chapterIndex === highlight.chapterIndex && h.paragraphIndex === highlight.paragraphIndex
        );
        const newHighlights = idx >= 0
          ? existing.map((h, i) => (i === idx ? highlight : h))
          : [...existing, highlight];
        return { ...s, highlights: newHighlights, updatedAt: new Date().toISOString() };
      });
      persist(updated);
      setCurrentStory((prev) => {
        if (!prev || prev.id !== storyId) return prev;
        const existing = prev.highlights ?? [];
        const idx = existing.findIndex(
          (h) => h.chapterIndex === highlight.chapterIndex && h.paragraphIndex === highlight.paragraphIndex
        );
        const newHighlights = idx >= 0
          ? existing.map((h, i) => (i === idx ? highlight : h))
          : [...existing, highlight];
        return { ...prev, highlights: newHighlights };
      });
    },
    [stories, persist]
  );

  const removeHighlight = useCallback(
    (storyId: string, chapterIndex: number, paragraphIndex: number) => {
      const updated = stories.map((s) => {
        if (s.id !== storyId) return s;
        return {
          ...s,
          highlights: (s.highlights ?? []).filter(
            (h) => !(h.chapterIndex === chapterIndex && h.paragraphIndex === paragraphIndex)
          ),
          updatedAt: new Date().toISOString(),
        };
      });
      persist(updated);
      setCurrentStory((prev) => {
        if (!prev || prev.id !== storyId) return prev;
        return {
          ...prev,
          highlights: (prev.highlights ?? []).filter(
            (h) => !(h.chapterIndex === chapterIndex && h.paragraphIndex === paragraphIndex)
          ),
        };
      });
    },
    [stories, persist]
  );

  const addReaction = useCallback(
    (storyId: string, chapterIndex: number, emoji: string) => {
      const updated = stories.map((s) => {
        if (s.id !== storyId) return s;
        const reactions = { ...(s.chapterReactions ?? {}), [chapterIndex]: emoji };
        return { ...s, chapterReactions: reactions, updatedAt: new Date().toISOString() };
      });
      persist(updated);
      setCurrentStory((prev) => {
        if (!prev || prev.id !== storyId) return prev;
        return { ...prev, chapterReactions: { ...(prev.chapterReactions ?? {}), [chapterIndex]: emoji } };
      });
    },
    [stories, persist]
  );

  const addChapterMessages = useCallback(
    (storyId: string, chapterIndex: number, messages: CharacterMessage[]) => {
      const updated = stories.map((s) => {
        if (s.id !== storyId) return s;
        const cm = { ...(s.chapterMessages ?? {}), [chapterIndex]: messages };
        return { ...s, chapterMessages: cm, updatedAt: new Date().toISOString() };
      });
      persist(updated);
      setCurrentStory((prev) => {
        if (!prev || prev.id !== storyId) return prev;
        return { ...prev, chapterMessages: { ...(prev.chapterMessages ?? {}), [chapterIndex]: messages } };
      });
    },
    [stories, persist]
  );

  const allFavorites = stories.flatMap((s) =>
    (s.highlights ?? [])
      .filter((h) => h.isFavorite)
      .map((h) => ({ ...h, storyId: s.id, storyTitle: s.outline?.title || s.concept?.title || "Untitled" }))
  );

  return (
    <StoryContext.Provider
      value={{
        stories,
        saveStory,
        deleteStory,
        updateStory,
        currentStory,
        setCurrentStory,
        addHighlight,
        removeHighlight,
        addReaction,
        addChapterMessages,
        allFavorites,
        addStory,
      }}
    >
      {children}
    </StoryContext.Provider>
  );
}

export function useStory() {
  const ctx = useContext(StoryContext);
  if (!ctx) throw new Error("useStory must be inside StoryProvider");
  return ctx;
}
