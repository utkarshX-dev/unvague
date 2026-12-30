import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ConfirmedFinding {
  id: string;
  title: string;
  description: string;
  evidence: string;
  category: string;
}

export interface UnclearFinding {
  id: string;
  title: string;
  phrase: string;
  explanation: string;
  evidence: string;
  clarification_needed: string;
}

export interface MissingDecision {
  id: string;
  title: string;
  category: string;
  reason: string;
  clarification_needed: string;
}

export interface DeliverableItem {
  id: string;
  title: string;
  description: string;
  source_status: string;
  completed?: boolean;
}

export interface ClientQuestion {
  id: string;
  question: string;
  priority: string;
  reason: string;
  related_finding_id: string;
  resolved?: boolean;
}

export interface BriefAnalysis {
  project_title: string;
  project_overview: string;
  confirmed: ConfirmedFinding[];
  unclear: UnclearFinding[];
  missing: MissingDecision[];
  deliverables: DeliverableItem[];
  questions: ClientQuestion[];
}

interface BriefState {
  originalRequest: string;
  analysis: BriefAnalysis | null;
  setOriginalRequest: (text: string) => void;
  setAnalysis: (analysis: BriefAnalysis | null) => void;
  toggleDeliverable: (id: string) => void;
  toggleQuestionResolved: (id: string) => void;
  updateQuestionText: (id: string, question: string) => void;
  deleteQuestion: (id: string) => void;
  updateConfirmed: (id: string, title: string, description: string) => void;
  resetAll: () => void;
}

export const useBriefStore = create<BriefState>()(
  persist(
    (set) => ({
      originalRequest: "",
      analysis: null,
      setOriginalRequest: (originalRequest) => set({ originalRequest }),
      setAnalysis: (analysis) => set({ analysis }),
      toggleDeliverable: (id) =>
        set((state) => {
          if (!state.analysis) return state;
          return {
            analysis: {
              ...state.analysis,
              deliverables: state.analysis.deliverables.map((d) =>
                d.id === id ? { ...d, completed: !d.completed } : d
              ),
            },
          };
        }),
      toggleQuestionResolved: (id) =>
        set((state) => {
          if (!state.analysis) return state;
          return {
            analysis: {
              ...state.analysis,
              questions: state.analysis.questions.map((q) =>
                q.id === id ? { ...q, resolved: !q.resolved } : q
              ),
            },
          };
        }),
      updateQuestionText: (id, question) =>
        set((state) => {
          if (!state.analysis) return state;
          return {
            analysis: {
              ...state.analysis,
              questions: state.analysis.questions.map((q) =>
                q.id === id ? { ...q, question } : q
              ),
            },
          };
        }),
      deleteQuestion: (id) =>
        set((state) => {
          if (!state.analysis) return state;
          return {
            analysis: {
              ...state.analysis,
              questions: state.analysis.questions.filter((q) => q.id !== id),
            },
          };
        }),
      updateConfirmed: (id, title, description) =>
        set((state) => {
          if (!state.analysis) return state;
          return {
            analysis: {
              ...state.analysis,
              confirmed: state.analysis.confirmed.map((c) =>
                c.id === id ? { ...c, title, description } : c
              ),
            },
          };
        }),
      resetAll: () => set({ originalRequest: "", analysis: null }),
    }),
    { name: "unvague-brief-store" }
  )
);
