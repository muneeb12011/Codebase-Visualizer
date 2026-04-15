import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  Network, GitBranch, ArrowRight, Loader2, Zap, Shield,
  BarChart3, AlertTriangle, LayoutDashboard, Lock,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { Layout } from "@/components/layout/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import type { RepoHistoryItem } from "@/lib/store";

const EXAMPLES = [
  { name: "FastAPI", url: "https://github.com/fastapi/fastapi", desc: "Modern Python web framework", lang: "Python" },
  { name: "Flask", url: "https://github.com/pallets/flask", desc: "Python microframework", lang: "Python" },
  { name: "Requests", url: "https://github.com/psf/requests", desc: "HTTP for Humans", lang: "Python" },
  { name: "Rich", url: "https://github.com/Textualize/rich", desc: "Beautiful terminal output", lang: "Python" },
];

const FEATURES = [
  { icon: Network, title: "Dependency Graph", desc: "Interactive force-directed visualization of all file dependencies with WebGL rendering" },
  { icon: AlertTriangle, title: "Circular Detection", desc: "Instantly spot circular imports highlighted in red — a common architectural smell" },
  { icon: Zap, title: "AST Complexity Analysis", desc: "Python AST-based cyclomatic complexity score for every function and class" },
  { icon: Shield, title: "Health Score", desc: "Architecture quality score 0–100 weighted by circular deps, complexity, and size" },
  { icon: BarChart3, title: "Language Breakdown", desc: "File count, line count and percentage breakdown per language with charts" },
  { icon: GitBranch, title: "Branch Support", desc: "Analyze any branch of any public GitHub repository instantly" },
];

export default function Home() {
  const [, navigate] = useLocation();
  const { user, setRepoUrl, setBranch, setAnalysisResult, addToHistory, history } = useAppStore();
  const [repoInput, setRepoInput] = useState("");
  const [branchInput, setBranchInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAnalyze(url: string, branch?: string) {
    if (!url.trim()) { setError("Please enter a GitHub repository URL"); return; }
    if (!url.includes("github.com")) { setError("Only GitHub URLs are supported"); return; }
    if (!user) { navigate("/login"); return; }
    setError(""); setLoading(true);
    setRepoUrl(url); setBranch(branch || null);
    const toastId = toast.loading("Cloning & analyzing repository…");
    try {
      const result = await api.analyze(url, branch || null);
      setAnalysisResult(result);
      const historyItem: RepoHistoryItem = {
        id: crypto.randomUUID(),
        repoUrl: url,
        repoName: result.summary.repoName,
        branch: branch || null,
        analyzedAt: new Date().toISOString(),
        healthScore: result.summary.healthScore,
        totalFiles: result.summary.totalFiles,
        totalLines: result.summary.totalLines,
        languages: result.summary.languages.slice(0, 5).map((l) => ({
          language: l.language,
          percentage: l.percentage,
        })),
        circularDeps: result.summary.circularDependencies,
      };
      addToHistory(historyItem);
      toast.success(`Analyzed ${result.summary.repoName} — ${result.summary.totalFiles} files`, { id: toastId });
      navigate("/analyze");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Analysis failed";
      setError(msg);
      toast.error(msg, { id: toastId });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout>
      <div className="flex-1 overflow-y-auto">
        {/* Hero */}
        <div className="relative flex flex-col items-center justify-center pt-16 pb-12 px-6 text-center overflow-hidden">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[450px] bg-indigo-600/7 rounded-full blur-3xl" />
            <div className="absolute top-20 left-1/4 w-56 h-56 bg-violet-600/5 rounded-full blur-2xl" />
            <div className="absolute top-20 right-1/4 w-56 h-56 bg-cyan-600/5 rounded-full blur-2xl" />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="relative z-10 max-w-3xl w-full"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium mb-6"
            >
              <Zap className="w-3 h-3" />
              Python AST • NetworkX graphs • Real-time analysis
            </motion.div>

            <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-white mb-5 leading-[1.1]">
              Understand Code{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-violet-400 to-cyan-400">
                Graphically
              </span>
            </h1>

            <p className="text-lg text-slate-400 mb-10 max-w-xl mx-auto leading-relaxed">
              Visualize dependencies, detect circular imports, measure complexity, and score architecture health — for any public GitHub repository.
            </p>

            {/* Input Card */}
            <Card className="border-indigo-500/12 bg-[#0e0e18]/80 backdrop-blur-xl shadow-2xl shadow-black/50 max-w-2xl mx-auto">
              <CardContent className="pt-5 pb-5">
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <div className="flex-1 relative">
                      <Network className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                      <Input
                        value={repoInput}
                        onChange={(e) => { setRepoInput(e.target.value); setError(""); }}
                        placeholder="https://github.com/owner/repo"
                        className="pl-9 h-12 font-mono text-sm bg-[#0a0a0f] border-[#252540]"
                        disabled={loading}
                        onKeyDown={(e) => e.key === "Enter" && handleAnalyze(repoInput, branchInput)}
                      />
                    </div>
                    <div className="relative w-32">
                      <GitBranch className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
                      <Input
                        value={branchInput}
                        onChange={(e) => setBranchInput(e.target.value)}
                        placeholder="branch"
                        className="pl-9 h-12 text-sm bg-[#0a0a0f] border-[#252540]"
                        disabled={loading}
                      />
                    </div>
                    <Button
                      onClick={() => handleAnalyze(repoInput, branchInput)}
                      className="h-12 px-5 font-semibold"
                      disabled={loading}
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : !user ? (
                        <><Lock className="w-3.5 h-3.5" /> Sign in to analyze</>
                      ) : (
                        <>Analyze <ArrowRight className="w-4 h-4" /></>
                      )}
                    </Button>
                  </div>

                  {error && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-sm text-red-400 bg-red-500/8 rounded-lg px-3 py-2 text-left flex items-center gap-2"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                      {error}
                    </motion.p>
                  )}

                  {!user && (
                    <p className="text-xs text-slate-600 text-center">
                      <button onClick={() => navigate("/login")} className="text-indigo-500 hover:text-indigo-400 underline underline-offset-2">Sign in</button> or{" "}
                      <button onClick={() => navigate("/signup")} className="text-indigo-500 hover:text-indigo-400 underline underline-offset-2">create a free account</button> to start analyzing.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Examples */}
            <div className="mt-6">
              <p className="text-xs text-slate-700 mb-3 uppercase tracking-wider">Try an example</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex.name}
                    onClick={() => handleAnalyze(ex.url)}
                    disabled={loading}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#1e2438] bg-[#111118] hover:border-indigo-500/35 hover:bg-indigo-600/5 text-sm text-slate-400 hover:text-slate-200 transition-all duration-200 disabled:opacity-50"
                  >
                    <span className="text-xs text-slate-600">{ex.lang}</span>
                    <span className="font-medium">{ex.name}</span>
                    <span className="text-xs text-slate-600 hidden md:block">— {ex.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Dashboard link for logged-in users with history */}
            {user && history.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="mt-6"
              >
                <button
                  onClick={() => navigate("/dashboard")}
                  className="flex items-center gap-2 mx-auto text-sm text-slate-500 hover:text-slate-300 transition-colors"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  View your {history.length} previous {history.length === 1 ? "analysis" : "analyses"}
                  <ArrowRight className="w-3 h-3" />
                </button>
              </motion.div>
            )}
          </motion.div>
        </div>

        {/* Features Grid */}
        <div className="max-w-5xl mx-auto px-6 pb-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.15 + i * 0.05 }}
              >
                <Card className="h-full hover:border-indigo-500/25 transition-all duration-200 hover:bg-indigo-600/2">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-600/12 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <f.icon className="w-4 h-4 text-indigo-400" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-sm text-slate-200 mb-1">{f.title}</h3>
                        <p className="text-xs text-slate-500 leading-relaxed">{f.desc}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
