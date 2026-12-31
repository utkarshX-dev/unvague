import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ConfirmedFinding {
  id: string;
  title: string;
  description: string;
  evidence: string;
  category: string;
  edited?: boolean;
}

export interface UnclearFinding {
  id: string;
  title: string;
  phrase: string;
  explanation: string;
  evidence: string;
  clarification_needed: string;
  edited?: boolean;
}

export interface MissingDecision {
  id: string;
  title: string;
  category: string;
  reason: string;
  clarification_needed: string;
  edited?: boolean;
}

export interface DeliverableItem {
  id: string;
  title: string;
  description: string;
  source_status: string;
  completed?: boolean;
  edited?: boolean;
}

export interface ClientQuestion {
  id: string;
  question: string;
  priority: string;
  reason: string;
  related_finding_id: string;
  resolved?: boolean;
  edited?: boolean;
}

export interface OutOfScopeItem {
  id: string;
  title: string;
  description: string;
  evidence: string;
}

export interface BriefAnalysis {
  project_title: string;
  project_overview: string;
  confirmed: ConfirmedFinding[];
  unclear: UnclearFinding[];
  missing: MissingDecision[];
  deliverables: DeliverableItem[];
  questions: ClientQuestion[];
  out_of_scope?: OutOfScopeItem[];
}

export type ProjectStatus = "active" | "in_review" | "on_hold" | "completed" | "archived";

export interface SavedProject {
  id: string;
  name: string;
  status?: ProjectStatus;
  originalRequest: string;
  analysis: BriefAnalysis;
  createdAt: string;
  updatedAt: string;
}

interface BriefState {
  originalRequest: string;
  analysis: BriefAnalysis | null;
  activeProjectId: string | null;
  projects: SavedProject[];
  setOriginalRequest: (text: string) => void;
  setAnalysis: (analysis: BriefAnalysis | null) => void;
  saveProject: (name: string, originalRequest: string, analysis: BriefAnalysis) => string;
  loadProject: (id: string) => void;
  renameProject: (id: string, name: string) => void;
  updateProjectStatus: (id: string, status: ProjectStatus) => void;
  deleteProject: (id: string) => void;
  toggleDeliverable: (id: string) => void;
  toggleQuestionResolved: (id: string) => void;
  updateQuestionText: (id: string, question: string) => void;
  deleteQuestion: (id: string) => void;
  updateConfirmed: (id: string, title: string, description: string) => void;
  updateUnclear: (id: string, phrase: string, explanation: string, clarificationNeeded: string) => void;
  updateMissing: (id: string, title: string, reason: string, clarificationNeeded: string) => void;
  updateDeliverable: (id: string, title: string, description: string) => void;
  updateQuestion: (id: string, question: string, reason: string) => void;
  resetAll: () => void;
}

const syncActiveProject = (state: BriefState, updatedAnalysis: BriefAnalysis): SavedProject[] => {
  if (!state.activeProjectId) return state.projects;
  const now = new Date().toISOString();
  return state.projects.map((p) =>
    p.id === state.activeProjectId
      ? { ...p, analysis: updatedAnalysis, updatedAt: now }
      : p
  );
};

export const useBriefStore = create<BriefState>()(
  persist(
    (set) => ({
      originalRequest: "",
      analysis: null,
      activeProjectId: null,
      projects: [],
      setOriginalRequest: (originalRequest) => set({ originalRequest }),
      setAnalysis: (analysis) => set({ analysis }),
      saveProject: (name, originalRequest, analysis) => {
        const id = `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const now = new Date().toISOString();
        const projectName = name.trim() || analysis.project_title || "Untitled Project";
        const normalizedAnalysis = { ...analysis, project_title: projectName };
        const newProject: SavedProject = {
          id,
          name: projectName,
          status: "active",
          originalRequest,
          analysis: normalizedAnalysis,
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({
          originalRequest,
          analysis: normalizedAnalysis,
          activeProjectId: id,
          projects: [newProject, ...state.projects],
        }));
        return id;
      },
      loadProject: (id) =>
        set((state) => {
          const found = state.projects.find((p) => p.id === id);
          if (!found) return state;
          return {
            activeProjectId: found.id,
            originalRequest: found.originalRequest,
            analysis: found.analysis,
          };
        }),
      updateProjectStatus: (id, status) =>
        set((state) => {
          const now = new Date().toISOString();
          return {
            projects: state.projects.map((p) =>
              p.id === id ? { ...p, status, updatedAt: now } : p
            ),
          };
        }),
      renameProject: (id, name) =>
        set((state) => {
          const trimmed = name.trim();
          if (!trimmed) return state;
          const now = new Date().toISOString();
          const projects = state.projects.map((p) =>
            p.id === id
              ? {
                  ...p,
                  name: trimmed,
                  updatedAt: now,
                  analysis: { ...p.analysis, project_title: trimmed },
                }
              : p
          );
          const analysis =
            state.activeProjectId === id && state.analysis
              ? { ...state.analysis, project_title: trimmed }
              : state.analysis;
          return { projects, analysis };
        }),
      deleteProject: (id) =>
        set((state) => {
          const projects = state.projects.filter((p) => p.id !== id);
          if (state.activeProjectId === id) {
            return {
              projects,
              activeProjectId: null,
              originalRequest: "",
              analysis: null,
            };
          }
          return { projects };
        }),
      toggleDeliverable: (id) =>
        set((state) => {
          if (!state.analysis) return state;
          const updatedAnalysis = {
            ...state.analysis,
            deliverables: state.analysis.deliverables.map((d) =>
              d.id === id ? { ...d, completed: !d.completed } : d
            ),
          };
          return {
            analysis: updatedAnalysis,
            projects: syncActiveProject(state, updatedAnalysis),
          };
        }),
      toggleQuestionResolved: (id) =>
        set((state) => {
          if (!state.analysis) return state;
          const updatedAnalysis = {
            ...state.analysis,
            questions: state.analysis.questions.map((q) =>
              q.id === id ? { ...q, resolved: !q.resolved } : q
            ),
          };
          return {
            analysis: updatedAnalysis,
            projects: syncActiveProject(state, updatedAnalysis),
          };
        }),
      updateQuestionText: (id, question) =>
        set((state) => {
          if (!state.analysis) return state;
          const updatedAnalysis = {
            ...state.analysis,
            questions: state.analysis.questions.map((q) =>
              q.id === id ? { ...q, question, edited: true } : q
            ),
          };
          return {
            analysis: updatedAnalysis,
            projects: syncActiveProject(state, updatedAnalysis),
          };
        }),
      deleteQuestion: (id) =>
        set((state) => {
          if (!state.analysis) return state;
          const updatedAnalysis = {
            ...state.analysis,
            questions: state.analysis.questions.filter((q) => q.id !== id),
          };
          return {
            analysis: updatedAnalysis,
            projects: syncActiveProject(state, updatedAnalysis),
          };
        }),
      updateConfirmed: (id, title, description) =>
        set((state) => {
          if (!state.analysis) return state;
          const updatedAnalysis = {
            ...state.analysis,
            confirmed: state.analysis.confirmed.map((c) =>
              c.id === id ? { ...c, title, description, edited: true } : c
            ),
          };
          return {
            analysis: updatedAnalysis,
            projects: syncActiveProject(state, updatedAnalysis),
          };
        }),
      updateUnclear: (id, phrase, explanation, clarification_needed) =>
        set((state) => {
          if (!state.analysis) return state;
          const updatedAnalysis = {
            ...state.analysis,
            unclear: state.analysis.unclear.map((item) =>
              item.id === id
                ? { ...item, title: phrase, phrase, explanation, clarification_needed, edited: true }
                : item
            ),
          };
          return {
            analysis: updatedAnalysis,
            projects: syncActiveProject(state, updatedAnalysis),
          };
        }),
      updateMissing: (id, title, reason, clarification_needed) =>
        set((state) => {
          if (!state.analysis) return state;
          const updatedAnalysis = {
            ...state.analysis,
            missing: state.analysis.missing.map((item) =>
              item.id === id
                ? { ...item, title, reason, clarification_needed, edited: true }
                : item
            ),
          };
          return {
            analysis: updatedAnalysis,
            projects: syncActiveProject(state, updatedAnalysis),
          };
        }),
      updateDeliverable: (id, title, description) =>
        set((state) => {
          if (!state.analysis) return state;
          const updatedAnalysis = {
            ...state.analysis,
            deliverables: state.analysis.deliverables.map((item) =>
              item.id === id ? { ...item, title, description, edited: true } : item
            ),
          };
          return {
            analysis: updatedAnalysis,
            projects: syncActiveProject(state, updatedAnalysis),
          };
        }),
      updateQuestion: (id, question, reason) =>
        set((state) => {
          if (!state.analysis) return state;
          const updatedAnalysis = {
            ...state.analysis,
            questions: state.analysis.questions.map((item) =>
              item.id === id ? { ...item, question, reason, edited: true } : item
            ),
          };
          return {
            analysis: updatedAnalysis,
            projects: syncActiveProject(state, updatedAnalysis),
          };
        }),
      resetAll: () => set({ originalRequest: "", analysis: null, activeProjectId: null }),
    }),
    { name: "unvague-brief-store" }
  )
);
