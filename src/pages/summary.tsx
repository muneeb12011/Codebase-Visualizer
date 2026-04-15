import { useEffect } from "react";
import { useLocation, Link } from "wouter";
import { motion } from "framer-motion";
import {
  RadialBarChart, RadialBar, ResponsiveContainer,
  PieChart, Pie, Cell, Tooltip, Legend,
} from "recharts";
import { useAppStore } from "@/lib/store";
import { Layout } from "@/components/layout/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  Files, Code2, AlertTriangle, Zap, Shield, GitBranch, BarChart3, RefreshCw
} from "lucide-react";
import { getLanguageColor, getHealthColor, formatBytes, formatNumber } from "@/lib/utils";

export default function Summary() {
  const [, navigate] = useLocation();
  const { analysisResult, repoUrl, reset } = useAppStore();

  useEffect(() => {
    if (!analysisResult) navigate("/");
  }, [analysisResult]);

  if (!analysisResult) return null;

  const { summary } = analysisResult;
  const healthColor = getHealthColor(summary.healthScore);

  const langChartData = summary.languages.slice(0, 6).map((l) => ({
    name: l.language,
    value: l.files,
    color: getLanguageColor(l.language),
  }));

  const statCards = [
    { icon: Files, label: "Total Files", value: formatNumber(summary.totalFiles), color: "#6366f1" },
    { icon: Code2, label: "Lines of Code", value: formatNumber(summary.totalLines), color: "#22c55e" },
    { icon: Zap, label: "Avg Complexity", value: summary.avgComplexity.toFixed(1), color: "#f59e0b" },
    { icon: AlertTriangle, label: "Circular Deps", value: summary.circularDependencies.toString(), color: summary.circularDependencies > 0 ? "#ef4444" : "#22c55e" },
    { icon: Shield, label: "High Complexity", value: summary.highComplexityFiles.toString(), color: summary.highComplexityFiles > 0 ? "#f97316" : "#22c55e" },
    { icon: BarChart3, label: "Total Size", value: formatBytes(summary.totalSize), color: "#06b6d4" },
  ];

  const healthCategories = [
    { label: "Circular Dependencies", impact: summary.circularDependencies * 10, color: "#ef4444" },
    { label: "High Complexity Files", impact: summary.highComplexityFiles * 2, color: "#f97316" },
    { label: "Average Complexity", impact: Math.max(0, (summary.avgComplexity - 5) * 3), color: "#f59e0b" },
  ];

  return (
    <Layout>
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between"
          >
            <div>
              <h1 className="text-2xl font-bold text-white">
                {summary.repoName}
              </h1>
              <p className="text-sm text-slate-500 mt-0.5 font-mono truncate max-w-md">{repoUrl}</p>
            </div>
            <div className="flex gap-2">
              <Link href="/analyze">
                <Button variant="outline" size="sm">
                  <GitBranch className="w-3.5 h-3.5" />
                  View Graph
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { reset(); navigate("/"); }}
                className="text-slate-500 hover:text-slate-300"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                New Analysis
              </Button>
            </div>
          </motion.div>

          {/* Health Score + Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Health Score Card */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
              <Card className="lg:col-span-1 h-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-indigo-400" />
                    Architecture Health
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col items-center">
                    <div className="relative w-40 h-40">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadialBarChart
                          cx="50%"
                          cy="50%"
                          innerRadius="70%"
                          outerRadius="100%"
                          data={[{ value: summary.healthScore, fill: healthColor }]}
                          startAngle={90}
                          endAngle={90 - 360 * (summary.healthScore / 100)}
                        >
                          <RadialBar dataKey="value" background={{ fill: "#1e2438" }} cornerRadius={8} />
                        </RadialBarChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-3xl font-bold" style={{ color: healthColor }}>
                          {summary.healthScore}
                        </span>
                        <span className="text-xs text-slate-500">/ 100</span>
                      </div>
                    </div>

                    <div className="mt-4 w-full space-y-2">
                      {healthCategories.map((cat) => (
                        <div key={cat.label}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-500">{cat.label}</span>
                            <span style={{ color: cat.impact > 0 ? cat.color : "#22c55e" }}>
                              -{Math.min(cat.impact, 30).toFixed(0)} pts
                            </span>
                          </div>
                          <Progress value={Math.min(cat.impact * 3.3, 100)} color={cat.color} />
                        </div>
                      ))}
                    </div>

                    <Badge
                      className="mt-4"
                      variant={summary.healthScore >= 80 ? "success" : summary.healthScore >= 60 ? "warning" : "danger"}
                    >
                      {summary.healthScore >= 80 ? "Excellent" : summary.healthScore >= 60 ? "Good" : summary.healthScore >= 40 ? "Fair" : "Needs Work"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Stat Cards Grid */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3"
            >
              {statCards.map((s, i) => (
                <Card key={s.label} className="hover:border-slate-700 transition-colors">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-start gap-3">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: s.color + "22" }}
                      >
                        <s.icon className="w-4 h-4" style={{ color: s.color }} />
                      </div>
                      <div>
                        <div className="text-xl font-bold text-white">{s.value}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </motion.div>
          </div>

          {/* Languages */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-indigo-400" />
                  Language Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-6 items-center">
                  <div className="w-52 h-52 flex-shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={langChartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={90}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          {langChartData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ background: "#111118", border: "1px solid #1e2438", borderRadius: 8, fontSize: 12 }}
                          formatter={(v: number) => [`${v} files`]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 space-y-3 w-full">
                    {summary.languages.map((l) => (
                      <div key={l.language}>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                              style={{ backgroundColor: getLanguageColor(l.language) }}
                            />
                            <span className="text-sm font-medium text-slate-300">{l.language}</span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-slate-500">
                            <span>{l.files} files</span>
                            <span>{formatNumber(l.lines)} lines</span>
                            <span className="w-10 text-right font-mono">{l.percentage.toFixed(1)}%</span>
                          </div>
                        </div>
                        <Progress
                          value={l.percentage}
                          color={getLanguageColor(l.language)}
                          className="h-1.5"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
