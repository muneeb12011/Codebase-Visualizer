import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  GitBranch, Clock, Trash2, RefreshCw, Plus, Shield,
  TrendingUp, Files, Code2, ArrowRight, BarChart3, Zap, AlertTriangle,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { Layout } from "@/components/layout/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { getHealthColor, getLanguageColor, formatNumber } from "@/lib/utils";
import { toast } from "sonner";
import type { RepoHistoryItem } from "@/lib/store";

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function HealthRing({ score }: { score: number }) {
  const color = getHealthColor(score);
  const r = 22;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <div className="relative w-14 h-14 flex-shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={r} fill="none" stroke="#1e2438" strokeWidth="4" />
        <circle
          cx="28" cy="28" r={r} fill="none"
          stroke={color} strokeWidth="4"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xs font-bold" style={{ color }}>{score}</span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [, navigate] = useLocation();
  const {
    user, history, removeFromHistory, clearHistory,
    setRepoUrl, setBranch, setAnalysisResult, addToHistory,
  } = useAppStore();

  const [reanalyzing, setReanalyzing] = useState<string | null>(null);

  async function reanalyze(item: RepoHistoryItem) {
    setReanalyzing(item.id);
    setRepoUrl(item.repoUrl);
    setBranch(item.branch);
    toast.info("Re-analyzing…");
    try {
      const result = await api.analyze(item.repoUrl, item.branch);
      setAnalysisResult(result);
      addToHistory({
        id: crypto.randomUUID(),
        repoUrl: item.repoUrl,
        repoName: result.summary.repoName,
        branch: item.branch,
        analyzedAt: new Date().toISOString(),
        healthScore: result.summary.healthScore,
        totalFiles: result.summary.totalFiles,
        totalLines: result.summary.totalLines,
        languages: result.summary.languages.slice(0, 4).map((l) => ({
          language: l.language,
          percentage: l.percentage,
        })),
        circularDeps: result.summary.circularDependencies,
      });
      navigate("/analyze");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setReanalyzing(null);
    }
  }

  // Aggregate stats
  const avgHealth = history.length
    ? Math.round(history.reduce((a, b) => a + b.healthScore, 0) / history.length)
    : null;
  const totalAnalyses = history.length;
  const withCircular = history.filter((h) => h.circularDeps > 0).length;

  return (
    <Layout>
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
          {/* Welcome */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between"
          >
            <div>
              <h1 className="text-2xl font-bold text-white">
                Welcome back, {user?.name?.split(" ")[0]} 👋
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                {history.length === 0
                  ? "Analyze your first repository to get started."
                  : `You've analyzed ${totalAnalyses} repositor${totalAnalyses === 1 ? "y" : "ies"}.`}
              </p>
            </div>
            <Button onClick={() => navigate("/")} className="gap-2">
              <Plus className="w-4 h-4" /> New Analysis
            </Button>
          </motion.div>

          {/* Summary stats */}
          {history.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-4"
            >
              {[
                { icon: BarChart3, label: "Repos Analyzed", value: totalAnalyses.toString(), color: "#6366f1" },
                { icon: Shield, label: "Avg Health Score", value: avgHealth !== null ? `${avgHealth}/100` : "—", color: getHealthColor(avgHealth ?? 0) },
                { icon: TrendingUp, label: "Total Files Scanned", value: formatNumber(history.reduce((a, b) => a + b.totalFiles, 0)), color: "#22c55e" },
                { icon: AlertTriangle, label: "With Circular Deps", value: withCircular.toString(), color: withCircular > 0 ? "#f59e0b" : "#22c55e" },
              ].map((s) => (
                <Card key={s.label} className="hover:border-slate-700 transition-colors">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: s.color + "22" }}>
                        <s.icon className="w-4 h-4" style={{ color: s.color }} />
                      </div>
                      <div>
                        <div className="text-lg font-bold text-white">{s.value}</div>
                        <div className="text-xs text-slate-500">{s.label}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </motion.div>
          )}

          {/* History list */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-200">
                Analysis History
              </h2>
              {history.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    clearHistory();
                    toast.success("History cleared");
                  }}
                  className="text-slate-600 hover:text-red-400 text-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear all
                </Button>
              )}
            </div>

            {history.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-16 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center mx-auto mb-4">
                    <GitBranch className="w-7 h-7 text-indigo-400" />
                  </div>
                  <h3 className="text-slate-300 font-medium mb-2">No analyses yet</h3>
                  <p className="text-slate-600 text-sm mb-5">
                    Paste a GitHub repository URL to start visualizing.
                  </p>
                  <Button onClick={() => navigate("/")} size="sm">
                    <Plus className="w-4 h-4" /> Analyze a repo
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {history.map((item, i) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <Card className="hover:border-indigo-500/25 transition-all duration-200 group">
                      <CardContent className="py-4 px-5">
                        <div className="flex items-center gap-4">
                          <HealthRing score={item.healthScore} />

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-semibold text-white text-sm">
                                {item.repoName}
                              </span>
                              {item.branch && (
                                <Badge variant="outline" className="text-xs">
                                  <GitBranch className="w-2.5 h-2.5" /> {item.branch}
                                </Badge>
                              )}
                              {item.circularDeps > 0 && (
                                <Badge variant="warning" className="text-xs">
                                  <AlertTriangle className="w-2.5 h-2.5" /> {item.circularDeps} circular
                                </Badge>
                              )}
                            </div>
                            <div className="text-xs text-slate-600 font-mono truncate mb-2">
                              {item.repoUrl}
                            </div>

                            {/* Language bar */}
                            <div className="flex gap-0.5 h-1.5 rounded-full overflow-hidden w-full max-w-xs">
                              {item.languages.map((l) => (
                                <div
                                  key={l.language}
                                  style={{
                                    width: `${l.percentage}%`,
                                    backgroundColor: getLanguageColor(l.language),
                                  }}
                                  title={`${l.language} ${l.percentage.toFixed(0)}%`}
                                />
                              ))}
                            </div>

                            <div className="flex items-center gap-4 mt-2 text-xs text-slate-600">
                              <span className="flex items-center gap-1">
                                <Files className="w-3 h-3" /> {item.totalFiles} files
                              </span>
                              <span className="flex items-center gap-1">
                                <Code2 className="w-3 h-3" /> {formatNumber(item.totalLines)} lines
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {timeAgo(item.analyzedAt)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeFromHistory(item.id)}
                              className="text-slate-600 hover:text-red-400 h-8 w-8 p-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => reanalyze(item)}
                              disabled={reanalyzing === item.id}
                              className="h-8 text-xs"
                            >
                              {reanalyzing === item.id ? (
                                <Spinner className="w-3 h-3" />
                              ) : (
                                <><RefreshCw className="w-3 h-3" /> Re-analyze</>
                              )}
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => {
                                setRepoUrl(item.repoUrl);
                                setBranch(item.branch);
                                navigate("/analyze");
                              }}
                              className="h-8 text-xs"
                              disabled={!useAppStore.getState().analysisResult}
                            >
                              View <ArrowRight className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
