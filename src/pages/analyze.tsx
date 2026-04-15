import { useEffect, useRef, useState, useCallback } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, X, Filter, Download, ZoomIn, ZoomOut, Maximize2,
  Files, GitBranch, AlertTriangle, ChevronDown, ChevronUp,
  SlidersHorizontal, Eye,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { Layout } from "@/components/layout/layout";
import { CodeGraph } from "@/components/graph";
import { FileDetailsPanel } from "@/components/file-details";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { getLanguageColor, getHealthColor, cn } from "@/lib/utils";
import type { GraphNode } from "@/lib/api";

export default function Analyze() {
  const [, navigate] = useLocation();
  const {
    analysisResult, repoUrl, branch,
    selectedNode, setSelectedNode,
    graphFilter, setGraphFilter,
  } = useAppStore();

  const [filterOpen, setFilterOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(true);
  const searchRef = useRef<HTMLInputElement>(null);
  const graphRef = useRef<any>(null);

  useEffect(() => {
    if (!analysisResult) navigate("/");
  }, [analysisResult]);

  // Keyboard shortcut: F to focus search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === "f") { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  if (!analysisResult) return null;
  const { graph, summary } = analysisResult;

  const circularSet = new Set(graph.circularDependencies.flat());
  const allLanguages = [...new Set(graph.nodes.map((n) => n.language))].sort();

  // Apply filters
  const filteredNodes = graph.nodes.filter((n) => {
    if (graphFilter.search && !n.id.toLowerCase().includes(graphFilter.search.toLowerCase())) return false;
    if (graphFilter.languages.length > 0 && !graphFilter.languages.includes(n.language)) return false;
    if (n.complexity > graphFilter.maxComplexity) return false;
    if (graphFilter.showOnlyCircular && !circularSet.has(n.id)) return false;
    return true;
  });

  const filteredNodeIds = new Set(filteredNodes.map((n) => n.id));
  const filteredGraph = {
    nodes: filteredNodes,
    edges: graph.edges.filter((e) => filteredNodeIds.has(e.source) && filteredNodeIds.has(e.target)),
    circularDependencies: graph.circularDependencies,
  };

  const activeFilters =
    (graphFilter.search ? 1 : 0) +
    graphFilter.languages.length +
    (graphFilter.maxComplexity < 50 ? 1 : 0) +
    (graphFilter.showOnlyCircular ? 1 : 0);

  function toggleLanguage(lang: string) {
    const langs = graphFilter.languages.includes(lang)
      ? graphFilter.languages.filter((l) => l !== lang)
      : [...graphFilter.languages, lang];
    setGraphFilter({ languages: langs });
  }

  function exportJSON() {
    const data = {
      repoUrl,
      branch,
      analyzedAt: new Date().toISOString(),
      summary,
      graph: filteredGraph,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${summary.repoName}-analysis.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Layout>
      {/* Toolbar */}
      <div className="flex-shrink-0 px-3 h-11 border-b border-[#1e2438] bg-[#0a0a0f] flex items-center gap-2">
        {/* Search */}
        <div className="relative w-56">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
          <input
            ref={searchRef}
            value={graphFilter.search}
            onChange={(e) => setGraphFilter({ search: e.target.value })}
            placeholder="Search files… (F)"
            className="w-full h-7 pl-8 pr-8 text-xs bg-[#111118] border border-[#1e2438] rounded-md text-slate-300 placeholder:text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors"
          />
          {graphFilter.search && (
            <button
              onClick={() => setGraphFilter({ search: "" })}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Filter toggle */}
        <button
          onClick={() => setFilterOpen(!filterOpen)}
          className={cn(
            "flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs font-medium transition-colors",
            filterOpen || activeFilters > 0
              ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/30"
              : "text-slate-500 hover:text-slate-300 hover:bg-white/5"
          )}
        >
          <Filter className="w-3.5 h-3.5" />
          Filters
          {activeFilters > 0 && (
            <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] flex items-center justify-center">
              {activeFilters}
            </span>
          )}
        </button>

        {/* Stats */}
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="flex items-center gap-1">
            <Files className="w-3 h-3" />
            {filteredNodes.length}/{graph.nodes.length}
          </span>
          {graph.circularDependencies.length > 0 && (
            <span className="flex items-center gap-1 text-red-500">
              <AlertTriangle className="w-3 h-3" />
              {graph.circularDependencies.length} circular
            </span>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          {/* Health score */}
          <div className="hidden sm:flex items-center gap-1.5 mr-2">
            <span className="text-xs text-slate-600">Health</span>
            <span className="text-xs font-bold" style={{ color: getHealthColor(summary.healthScore) }}>
              {summary.healthScore}/100
            </span>
          </div>

          {/* Language pills */}
          <div className="hidden md:flex gap-1">
            {summary.languages.slice(0, 3).map((l) => (
              <span
                key={l.language}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs cursor-pointer transition-opacity"
                style={{
                  backgroundColor: getLanguageColor(l.language) + "22",
                  color: getLanguageColor(l.language),
                  opacity: graphFilter.languages.length === 0 || graphFilter.languages.includes(l.language) ? 1 : 0.3,
                }}
                onClick={() => toggleLanguage(l.language)}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: getLanguageColor(l.language) }} />
                {l.language}
              </span>
            ))}
          </div>

          <Button variant="ghost" size="sm" onClick={exportJSON} className="h-7 px-2 text-xs text-slate-500 hover:text-slate-300 gap-1.5">
            <Download className="w-3.5 h-3.5" /> Export
          </Button>
        </div>
      </div>

      {/* Filter panel */}
      <AnimatePresence>
        {filterOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-shrink-0 overflow-hidden border-b border-[#1e2438] bg-[#0c0c14]"
          >
            <div className="px-4 py-3 flex flex-wrap gap-4 items-start">
              {/* Languages */}
              <div className="space-y-1.5">
                <div className="text-xs text-slate-600 uppercase tracking-wider font-medium">Language</div>
                <div className="flex flex-wrap gap-1.5">
                  {allLanguages.map((lang) => {
                    const active = graphFilter.languages.includes(lang);
                    const count = graph.nodes.filter((n) => n.language === lang).length;
                    return (
                      <button
                        key={lang}
                        onClick={() => toggleLanguage(lang)}
                        className={cn(
                          "flex items-center gap-1.5 px-2 py-1 rounded-md text-xs transition-all",
                          active
                            ? "border text-white"
                            : "bg-[#1a1a28] text-slate-500 hover:text-slate-300 border border-transparent"
                        )}
                        style={active ? { backgroundColor: getLanguageColor(lang) + "30", borderColor: getLanguageColor(lang) + "60", color: getLanguageColor(lang) } : {}}
                      >
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: getLanguageColor(lang) }} />
                        {lang} <span className="text-slate-600">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Max complexity */}
              <div className="space-y-1.5 w-48">
                <div className="text-xs text-slate-600 uppercase tracking-wider font-medium flex justify-between">
                  <span>Max Complexity</span>
                  <span className="text-indigo-400">{graphFilter.maxComplexity}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={50}
                  value={graphFilter.maxComplexity}
                  onChange={(e) => setGraphFilter({ maxComplexity: Number(e.target.value) })}
                  className="w-full accent-indigo-500 h-1.5 bg-[#1e2438] rounded cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-700">
                  <span>Simple</span><span>Very Complex</span>
                </div>
              </div>

              {/* Show only circular */}
              {graph.circularDependencies.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs text-slate-600 uppercase tracking-wider font-medium">Visibility</div>
                  <button
                    onClick={() => setGraphFilter({ showOnlyCircular: !graphFilter.showOnlyCircular })}
                    className={cn(
                      "flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs border transition-colors",
                      graphFilter.showOnlyCircular
                        ? "bg-red-500/15 border-red-500/40 text-red-400"
                        : "border-[#1e2438] text-slate-500 hover:text-slate-300 bg-[#1a1a28]"
                    )}
                  >
                    <AlertTriangle className="w-3 h-3" />
                    Circular deps only
                  </button>
                </div>
              )}

              {/* Reset */}
              {activeFilters > 0 && (
                <div className="flex items-end">
                  <button
                    onClick={() => setGraphFilter({ search: "", languages: [], maxComplexity: 50, showOnlyCircular: false })}
                    className="text-xs text-slate-600 hover:text-slate-400 flex items-center gap-1 py-1 transition-colors"
                  >
                    <X className="w-3 h-3" /> Clear filters
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Graph + panel */}
      <div className="flex-1 min-h-0 flex">
        <div className="flex-1 min-w-0 relative">
          <CodeGraph
            ref={graphRef}
            data={filteredGraph}
            onNodeClick={(node) =>
              setSelectedNode(selectedNode?.id === node.id ? null : node)
            }
            selectedNodeId={selectedNode?.id}
            highlightIds={graphFilter.search ? new Set(filteredNodes.map((n) => n.id)) : undefined}
          />

          {/* Empty state */}
          {filteredNodes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <Filter className="w-10 h-10 text-slate-700 mx-auto mb-3" />
                <div className="text-slate-500 font-medium">No nodes match filters</div>
                <button
                  onClick={() => setGraphFilter({ search: "", languages: [], maxComplexity: 50, showOnlyCircular: false })}
                  className="text-indigo-400 text-sm mt-2 hover:text-indigo-300"
                >
                  Clear all filters
                </button>
              </div>
            </div>
          )}
        </div>

        {selectedNode && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 340, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="flex-shrink-0 h-full overflow-hidden"
            style={{ width: 340 }}
          >
            <FileDetailsPanel
              repoUrl={repoUrl}
              branch={branch}
              node={selectedNode}
              onClose={() => setSelectedNode(null)}
            />
          </motion.div>
        )}
      </div>

      {/* Status bar */}
      <div className="flex-shrink-0 px-4 h-7 border-t border-[#1e2438] bg-[#0a0a0f] flex items-center gap-4 text-xs text-slate-700">
        <span>Click node to inspect • Scroll to zoom • Drag to pan • <kbd className="text-slate-600 font-mono">F</kbd> to search</span>
        {graph.circularDependencies.length > 0 && (
          <span className="flex items-center gap-1 text-red-500/60">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" /> Circular dep
          </span>
        )}
      </div>
    </Layout>
  );
}
