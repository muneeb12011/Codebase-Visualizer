import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AnalysisResult, GraphNode, FileDetails } from "./api";
import type { User } from "./auth";

export interface RepoHistoryItem {
  id: string;
  repoUrl: string;
  repoName: string;
  branch: string | null;
  analyzedAt: string;
  healthScore: number;
  totalFiles: number;
  totalLines: number;
  languages: { language: string; percentage: number }[];
  circularDeps: number;
}

interface AppStore {
  user: User | null;
  setUser: (user: User | null) => void;

  repoUrl: string;
  branch: string | null;
  analysisResult: AnalysisResult | null;
  setRepoUrl: (url: string) => void;
  setBranch: (branch: string | null) => void;
  setAnalysisResult: (result: AnalysisResult | null) => void;

  selectedNode: GraphNode | null;
  setSelectedNode: (node: GraphNode | null) => void;

  fileDetailsCache: Record<string, FileDetails>;
  setFileDetails: (key: string, details: FileDetails) => void;

  history: RepoHistoryItem[];
  addToHistory: (item: RepoHistoryItem) => void;
  removeFromHistory: (id: string) => void;
  clearHistory: () => void;

  graphFilter: {
    search: string;
    languages: string[];
    maxComplexity: number;
    showOnlyCircular: boolean;
  };
  setGraphFilter: (f: Partial<AppStore["graphFilter"]>) => void;

  reset: () => void;
}

const DEFAULT_FILTER = {
  search: "",
  languages: [] as string[],
  maxComplexity: 50,
  showOnlyCircular: false,
};

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),

      repoUrl: "",
      branch: null,
      analysisResult: null,
      selectedNode: null,
      fileDetailsCache: {},
      history: [],
      graphFilter: DEFAULT_FILTER,

      setRepoUrl: (repoUrl) => set({ repoUrl }),
      setBranch: (branch) => set({ branch }),
      setAnalysisResult: (analysisResult) =>
        set({ analysisResult, selectedNode: null, fileDetailsCache: {} }),
      setSelectedNode: (selectedNode) => set({ selectedNode }),
      setFileDetails: (key, details) =>
        set((s) => ({ fileDetailsCache: { ...s.fileDetailsCache, [key]: details } })),

      addToHistory: (item) =>
        set((s) => {
          const filtered = s.history.filter((h) => h.repoUrl !== item.repoUrl);
          return { history: [item, ...filtered].slice(0, 20) };
        }),
      removeFromHistory: (id) =>
        set((s) => ({ history: s.history.filter((h) => h.id !== id) })),
      clearHistory: () => set({ history: [] }),

      setGraphFilter: (f) =>
        set((s) => ({ graphFilter: { ...s.graphFilter, ...f } })),

      reset: () =>
        set({
          repoUrl: "",
          branch: null,
          analysisResult: null,
          selectedNode: null,
          fileDetailsCache: {},
          graphFilter: DEFAULT_FILTER,
        }),
    }),
    {
      name: "cv-store-v2",
      partialize: (s) => ({
        repoUrl: s.repoUrl,
        branch: s.branch,
        analysisResult: s.analysisResult,
        fileDetailsCache: s.fileDetailsCache,
        history: s.history,
      }),
    }
  )
);
