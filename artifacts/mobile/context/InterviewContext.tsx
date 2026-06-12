import React, { createContext, useCallback, useContext, useState } from "react";

export interface QA {
  question: string;
  answer: string;
}

export interface InterviewQuestion {
  question: string;
  hint: string;
  quickOptions: string[];
  isLast: boolean;
  questionNumber: number;
  totalQuestions: number;
}

interface InterviewContextType {
  answers: QA[];
  addAnswer: (qa: QA) => void;
  reset: () => void;
}

const InterviewContext = createContext<InterviewContextType | null>(null);

export function InterviewProvider({ children }: { children: React.ReactNode }) {
  const [answers, setAnswers] = useState<QA[]>([]);

  const addAnswer = useCallback((qa: QA) => {
    setAnswers((prev) => [...prev, qa]);
  }, []);

  const reset = useCallback(() => setAnswers([]), []);

  return (
    <InterviewContext.Provider value={{ answers, addAnswer, reset }}>
      {children}
    </InterviewContext.Provider>
  );
}

export function useInterview() {
  const ctx = useContext(InterviewContext);
  if (!ctx) throw new Error("useInterview must be used inside InterviewProvider");
  return ctx;
}
