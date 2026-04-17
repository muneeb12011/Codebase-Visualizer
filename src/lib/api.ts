const BASE = (
  import.meta.env.VITE_API_URL ||
  "https://codebasebackend.vercel.app"
).replace(/\/$/, "");

// ========================
// GENERIC HELPERS
// ========================
async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: "include", // ✅ send cookies always
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({
      error: res.statusText,
    }));
    throw new Error(err?.error ?? `HTTP ${res.status}`);
  }

  return res.json();
}

function get<T>(path: string): Promise<T> {
  return request<T>(path, { method: "GET" });
}

function post<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// ========================
// TYPES
// ========================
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

// ========================
// API METHODS
// ========================
export const api = {
  analyze(
    repoUrl: string,
    branch?: string | null
  ): Promise<AnalysisResult> {
    return post("/api/analysis/analyze", {
      repoUrl,
      branch: branch ?? null,
    });
  },

  getFile(
    repoUrl: string,
    branch: string | null,
    filePath: string,
    isCircular = false
  ): Promise<FileDetails> {
    return post("/api/analysis/file", {
      repoUrl,
      branch,
      filePath,
      isCircular,
    });
  },

  healthz(): Promise<{ status: string }> {
    return get("/api/healthz");
  },
};