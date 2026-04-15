import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

export function getLanguageColor(lang: string): string {
  const map: Record<string, string> = {
    Python: "#3b82f6",
    JavaScript: "#eab308",
    TypeScript: "#6366f1",
    Java: "#f97316",
    Go: "#06b6d4",
    Rust: "#f59e0b",
    "C++": "#8b5cf6",
    C: "#6b7280",
    "C#": "#a855f7",
    Ruby: "#ef4444",
    PHP: "#7c3aed",
    Swift: "#fb923c",
    Kotlin: "#7c3aed",
    Scala: "#ef4444",
    Vue: "#22c55e",
    Svelte: "#f97316",
    HTML: "#f97316",
    CSS: "#06b6d4",
    SCSS: "#ec4899",
    JSON: "#22c55e",
    YAML: "#94a3b8",
    Markdown: "#94a3b8",
    Shell: "#64748b",
    SQL: "#f59e0b",
  };
  return map[lang] ?? "#6366f1";
}

export function getComplexityLabel(complexity: number): {
  label: string;
  color: string;
} {
  if (complexity <= 3) return { label: "Simple", color: "#22c55e" };
  if (complexity <= 7) return { label: "Moderate", color: "#f59e0b" };
  if (complexity <= 15) return { label: "Complex", color: "#f97316" };
  return { label: "Very Complex", color: "#ef4444" };
}

export function getHealthColor(score: number): string {
  if (score >= 80) return "#22c55e";
  if (score >= 60) return "#f59e0b";
  if (score >= 40) return "#f97316";
  return "#ef4444";
}

export function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
