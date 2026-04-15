import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, FileCode2, AlertTriangle, Code2, Layers, ArrowUpDown,
  ArrowDownUp, ChevronRight, Loader2
} from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { api } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getComplexityLabel, getLanguageColor, formatBytes } from "@/lib/utils";
import type { GraphNode, FileDetails } from "@/lib/api";

interface Props {
  repoUrl: string;
  branch: string | null;
  node: GraphNode;
  onClose: () => void;
}

const LANG_MAP: Record<string, string> = {
  Python: "python", JavaScript: "javascript", TypeScript: "typescript",
  Java: "java", Go: "go", Rust: "rust", "C++": "cpp", C: "c",
  "C#": "csharp", Ruby: "ruby", PHP: "php", Swift: "swift",
  Kotlin: "kotlin", Vue: "markup", HTML: "markup", CSS: "css",
  SCSS: "scss", JSON: "json", YAML: "yaml", Markdown: "markdown",
  Shell: "bash", SQL: "sql",
};

type Tab = "overview" | "code";

export function FileDetailsPanel({ repoUrl, branch, node, onClose }: Props) {
  const { fileDetailsCache, setFileDetails, analysisResult } = useAppStore();
  const cacheKey = `${repoUrl}::${branch}::${node.id}`;
  const cached = fileDetailsCache[cacheKey];

  // Determine isCircular from the already-cached analysis result — no extra network call
  const isCircular = Boolean(
    analysisResult?.graph.circularDependencies.some((chain) =>
      chain.includes(node.id)
    )
  );

  const [details, setDetails] = useState<FileDetails | null>(cached ?? null);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [showFullCode, setShowFullCode] = useState(false);

  useEffect(() => {
    if (cached) {
      setDetails(cached);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    // Pass isCircular so the fast file endpoint doesn't need to re-analyze the whole repo
    api
      .getFile(repoUrl, branch, node.id, isCircular)
      .then((d) => {
        setDetails(d);
        setFileDetails(cacheKey, d);
        setLoading(false);
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Failed to load file");
        setLoading(false);
      });
  }, [node.id, cacheKey]);

  const fileName = node.id.split("/").pop() ?? node.id;
  const complexity = getComplexityLabel(node.complexity);
  const langColor = getLanguageColor(node.language);
  const prismLang = LANG_MAP[node.language] ?? "text";

  return (
    <div className="h-full flex flex-col bg-[#0d0d16] border-l border-[#1e2438]">
      {/* Header */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-[#1e2438] flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: langColor + "22" }}>
          <FileCode2 className="w-4 h-4" style={{ color: langColor }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-mono text-sm text-slate-200 truncate" title={node.id}>{fileName}</div>
          <div className="text-xs text-slate-600 truncate">{node.id}</div>
        </div>
        <button onClick={onClose} className="text-slate-600 hover:text-slate-300 transition-colors flex-shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick stats */}
      <div className="flex-shrink-0 grid grid-cols-3 border-b border-[#1e2438]">
        {[
          { label: "Lines", value: node.linesOfCode.toLocaleString() },
          { label: "Size", value: formatBytes(node.size) },
          { label: "Complexity", value: node.complexity.toString(), color: complexity.color },
        ].map((s) => (
          <div key={s.label} className="p-3 text-center border-r border-[#1e2438] last:border-0">
            <div className="text-sm font-bold" style={s.color ? { color: s.color } : {}}>{s.value}</div>
            <div className="text-xs text-slate-600">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex-shrink-0 flex border-b border-[#1e2438]">
        {(["overview", "code"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 text-xs font-medium capitalize transition-colors ${
              tab === t
                ? "text-indigo-400 border-b-2 border-indigo-500"
                : "text-slate-600 hover:text-slate-400"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-full gap-2 text-slate-600">
            <Spinner className="w-4 h-4" />
            <span className="text-sm">Loading…</span>
          </div>
        ) : error ? (
          <div className="p-4 text-center text-red-400 text-sm">{error}</div>
        ) : details ? (
          <AnimatePresence mode="wait">
            {tab === "overview" ? (
              <motion.div
                key="overview"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="p-4 space-y-4"
              >
                {/* Badges */}
                <div className="flex flex-wrap gap-2">
                  <Badge style={{ backgroundColor: langColor + "22", color: langColor, borderColor: langColor + "44" }}>
                    {details.language}
                  </Badge>
                  <Badge variant={details.isCircular ? "danger" : "outline"}>
                    {details.isCircular ? <><AlertTriangle className="w-3 h-3" /> Circular</> : "No circular deps"}
                  </Badge>
                  <Badge variant={
                    details.complexity <= 3 ? "success" :
                    details.complexity <= 7 ? "warning" : "danger"
                  }>
                    Complexity {details.complexity}
                  </Badge>
                </div>

                {/* Imports */}
                {details.imports.length > 0 && (
                  <Section icon={ArrowUpDown} title={`Imports (${details.imports.length})`}>
                    <div className="flex flex-wrap gap-1.5">
                      {details.imports.slice(0, 20).map((imp) => (
                        <span key={imp} className="px-2 py-0.5 rounded-md bg-[#1a1a2a] text-slate-400 text-xs font-mono">
                          {imp}
                        </span>
                      ))}
                    </div>
                  </Section>
                )}

                {/* Functions */}
                {details.functions.length > 0 && (
                  <Section icon={Code2} title={`Functions (${details.functions.length})`}>
                    <div className="space-y-1">
                      {details.functions.slice(0, 15).map((fn) => (
                        <div key={fn.name + fn.line} className="flex items-center justify-between py-1 px-2 rounded-md hover:bg-white/3 transition-colors">
                          <span className="text-xs font-mono text-slate-300">{fn.name}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-600">L{fn.line}</span>
                            {fn.complexity > 5 && (
                              <span className="text-xs text-amber-400">⚡ {fn.complexity}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Section>
                )}

                {/* Classes */}
                {details.classes.length > 0 && (
                  <Section icon={Layers} title={`Classes (${details.classes.length})`}>
                    <div className="space-y-2">
                      {details.classes.slice(0, 10).map((cls) => (
                        <div key={cls.name} className="p-2 rounded-lg bg-[#1a1a2a]">
                          <div className="text-xs font-mono text-slate-300 font-semibold mb-1">
                            <ChevronRight className="w-3 h-3 inline text-indigo-400" /> {cls.name}
                          </div>
                          {cls.methods.length > 0 && (
                            <div className="flex flex-wrap gap-1 pl-4">
                              {cls.methods.slice(0, 8).map((m) => (
                                <span key={m} className="text-xs text-slate-500 font-mono">{m}()</span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </Section>
                )}

                {/* Exports */}
                {details.exports.length > 0 && (
                  <Section icon={ArrowDownUp} title={`Exports (${details.exports.length})`}>
                    <div className="flex flex-wrap gap-1.5">
                      {details.exports.slice(0, 15).map((exp) => (
                        <span key={exp} className="px-2 py-0.5 rounded-md bg-indigo-600/10 text-indigo-400 text-xs font-mono">
                          {exp}
                        </span>
                      ))}
                    </div>
                  </Section>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="code"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="h-full"
              >
                {details.content ? (
                  <div className="text-xs">
                    <SyntaxHighlighter
                      language={prismLang}
                      style={oneDark}
                      showLineNumbers
                      wrapLongLines={false}
                      customStyle={{
                        margin: 0,
                        background: "#0d0d16",
                        fontSize: "11px",
                        lineHeight: "1.6",
                        minHeight: "100%",
                      }}
                    >
                      {showFullCode
                        ? details.content
                        : details.content.split("\n").slice(0, 200).join("\n")}
                    </SyntaxHighlighter>
                    {details.content.split("\n").length > 200 && !showFullCode && (
                      <div className="p-3 text-center border-t border-[#1e2438]">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowFullCode(true)}
                          className="text-xs"
                        >
                          Show all {details.linesOfCode} lines
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-4 text-center text-slate-600 text-sm">
                    No content available for this file type.
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        ) : null}
      </div>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-3.5 h-3.5 text-indigo-400" />
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{title}</span>
      </div>
      {children}
    </div>
  );
}
