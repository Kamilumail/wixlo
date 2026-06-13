import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export const CHAR_COLORS = ["#c8102e", "#c9973a", "#6b3a8c", "#1e88e5", "#2e7d32", "#b5581c"];

export type UserRole =
  | "Observer"
  | "Stranger"
  | "Colleague"
  | "Old Flame"
  | "Rival"
  | "Forbidden Lover"
  | "Trusted Friend"
  | "Mysterious Visitor"
  | "Custom";

export type CharTone =
  | "Romantic"
  | "Mysterious"
  | "Playful"
  | "Dominant"
  | "Tender"
  | "Raw"
  | "Poetic"
  | "Teasing"
  | "Intense"
  | "Cold"
  | "Vulnerable"
  | "Bold";

export type CharStyle = "Literary" | "Conversational" | "Direct" | "Descriptive" | "Poetic";

export interface ChatCharacter {
  name: string;
  role: string;
  description: string;
  desire?: string;
  age?: string;
  profession?: string;
  maritalStatus?: string;
  personality?: string;
  color: string;
  avatar: string;
  storyTitle: string;
  storyId: string;
  tones: CharTone[];
  style: CharStyle;
}

export interface Location {
  category: string;
  place: string;
  emoji: string;
}

export interface ChatConfig {
  id: string;
  characters: ChatCharacter[];
  userRole: UserRole;
  userRoleCustom?: string;
  userRelationship?: string;
  location: Location;
  premise: string;
  heatLevel: number;
  storyContext?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  speaker: "character" | "user" | "director" | "system";
  characterName?: string;
  characterColor?: string;
  content: string;
  timestamp: string;
}

export interface ChatSession {
  config: ChatConfig;
  messages: ChatMessage[];
  lastActive: string;
}

interface ChatContextType {
  sessions: Record<string, ChatSession>;
  activeSessionId: string | null;
  pendingConfig: ChatConfig | null;
  setPendingConfig: (c: ChatConfig | null) => void;
  startSession: (config: ChatConfig) => string;
  appendMessage: (sessionId: string, msg: ChatMessage) => void;
  setActiveSession: (id: string | null) => void;
  clearSession: (id: string) => void;
  updateSessionLocation: (sessionId: string, location: Location) => void;
}

const ChatContext = createContext<ChatContextType | null>(null);
const STORAGE_KEY = "litero_chat_sessions_v1";

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [sessions, setSessions] = useState<Record<string, ChatSession>>({});
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [pendingConfig, setPendingConfig] = useState<ChatConfig | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) { try { setSessions(JSON.parse(raw)); } catch {} }
    });
  }, []);

  const persist = useCallback((next: Record<string, ChatSession>) => {
    setSessions(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const startSession = useCallback((config: ChatConfig) => {
    const id = config.id;
    const session: ChatSession = { config, messages: [], lastActive: new Date().toISOString() };
    setSessions((prev) => {
      const next = { ...prev, [id]: session };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
    setActiveSessionId(id);
    return id;
  }, []);

  const appendMessage = useCallback((sessionId: string, msg: ChatMessage) => {
    setSessions((prev) => {
      const session = prev[sessionId];
      if (!session) return prev;
      const next = {
        ...prev,
        [sessionId]: {
          ...session,
          messages: [...session.messages, msg],
          lastActive: new Date().toISOString(),
        },
      };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const setActiveSession = useCallback((id: string | null) => {
    setActiveSessionId(id);
  }, []);

  const clearSession = useCallback((id: string) => {
    setSessions((prev) => {
      const next = { ...prev };
      delete next[id];
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const updateSessionLocation = useCallback((sessionId: string, location: Location) => {
    setSessions((prev) => {
      const session = prev[sessionId];
      if (!session) return prev;
      const next = {
        ...prev,
        [sessionId]: {
          ...session,
          config: { ...session.config, location },
          lastActive: new Date().toISOString(),
        },
      };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return (
    <ChatContext.Provider value={{
      sessions, activeSessionId, pendingConfig, setPendingConfig,
      startSession, appendMessage, setActiveSession, clearSession, updateSessionLocation,
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be inside ChatProvider");
  return ctx;
}
