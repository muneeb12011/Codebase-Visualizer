const BASE = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/$/, "")
  : "";

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err?.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export interface GraphNode {
  id: string;
  language: string;
  linesOfCode: number;
  complexity: number;
  size: number;
}

export interface GraphEdge {
  source: string;
  target: string;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  circularDependencies: string[][];
}

export interface LanguageStat {
  language: string;
  files: number;
  lines: number;
  percentage: number;
}

export interface SummaryData {
  repoName: string;
  totalFiles: number;
  totalLines: number;
  totalSize: number;
  avgComplexity: number;
  languages: LanguageStat[];
  circularDependencies: number;
  highComplexityFiles: number;
  healthScore: number;
}

export interface AnalysisResult {
  graph: GraphData;
  summary: SummaryData;
}

export interface FunctionInfo {
  name: string;
  line: number;
  complexity: number;
}

export interface ClassInfo {
  name: string;
  line: number;
  methods: string[];
}

export interface FileDetails {
  filePath: string;
  language: string;
  linesOfCode: number;
  size: number;
  complexity: number;
  imports: string[];
  exports: string[];
  functions: FunctionInfo[];
  classes: ClassInfo[];
  isCircular: boolean;
  content: string;
}

export const api = {
  analyze(repoUrl: string, branch?: string | null): Promise<AnalysisResult> {
    return post("/api/analysis/analyze", { repoUrl, branch: branch ?? null });
  },
  getFile(repoUrl: string, branch: string | null, filePath: string, isCircular = false): Promise<FileDetails> {
    return post("/api/analysis/file", { repoUrl, branch, filePath, isCircular });
  },
  healthz(): Promise<{ status: string }> {
    return fetch(`${BASE}/api/healthz`).then((r) => r.json());
  },
};
