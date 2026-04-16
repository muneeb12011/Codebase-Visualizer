import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { User, Mail, Shield, Trash2, Save, LogOut, BarChart3 } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { logout } from "@/lib/auth";
import { Layout } from "@/components/layout/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getHealthColor, getLanguageColor, formatNumber } from "@/lib/utils";
import { toast } from "sonner";

export default function Profile() {
  const [, navigate] = useLocation();
  const { user, setUser, history, clearHistory } = useAppStore();
  const [name, setName] = useState(user?.name ?? "");
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  function saveName() {
    setSaving(true);
    setTimeout(() => {
      const updated = { ...user!, name };
      setUser(updated);
      toast.success("Name updated");
      setSaving(false);
    }, 600);
  }

  function handleLogout() {
    logout();
    setUser(null);
    navigate("/login");
  }

  function handleDeleteData() {
    clearHistory();
    logout();
    setUser(null);
    localStorage.clear();
    sessionStorage.clear();
    navigate("/signup");
    toast.success("Account data deleted");
  }

  const avgHealth = history.length
    ? Math.round(history.reduce((a, b) => a + b.healthScore, 0) / history.length)
    : null;

  const langCount: Record<string, number> = {};
  history.forEach((h) =>
    h.languages.forEach((l) => {
      langCount[l.language] = (langCount[l.language] ?? 0) + 1;
    })
  );
  const topLang = Object.entries(langCount).sort((a, b) => b[1] - a[1])[0]?.[0];

  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const providerLabel =
    user.provider === "github"
      ? "GitHub"
      : user.provider === "google"
      ? "Google"
      : "Email";

  return (
    <Layout>
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-2xl font-bold text-white mb-1">Profile</h1>
            <p className="text-slate-500 text-sm">Manage your account and view your stats.</p>
          </motion.div>

          {/* Avatar + basic info */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-5">
                  {user.picture ? (
                    <img
                      src={user.picture}
                      alt={user.name}
                      className="w-16 h-16 rounded-2xl object-cover flex-shrink-0 shadow-lg shadow-indigo-500/20"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-indigo-500/20 flex-shrink-0">
                      {initials}
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="text-lg font-semibold text-white">{user.name}</div>
                    <div className="text-sm text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <Mail className="w-3.5 h-3.5" /> {user.email}
                    </div>
                    <div className="text-xs text-slate-600 flex items-center gap-1.5 mt-1">
                      <Shield className="w-3 h-3" /> Signed in with {providerLabel}
                    </div>
                    {user.createdAt && (
                      <div className="text-xs text-slate-600 mt-1">
                        Member since{" "}
                        {new Date(user.createdAt).toLocaleDateString("en-US", {
                          month: "long",
                          year: "numeric",
                        })}
                      </div>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                    className="text-slate-500 hover:text-red-400 hover:border-red-500/30"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign out
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Stats */}
          {history.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <BarChart3 className="w-4 h-4 text-indigo-400" /> Your Stats
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="text-center p-3 rounded-lg bg-[#1a1a2a]">
                      <div className="text-2xl font-bold text-white">{history.length}</div>
                      <div className="text-xs text-slate-500 mt-0.5">Repos Analyzed</div>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-[#1a1a2a]">
                      <div
                        className="text-2xl font-bold"
                        style={{ color: getHealthColor(avgHealth ?? 0) }}
                      >
                        {avgHealth ?? "—"}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">Avg Health Score</div>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-[#1a1a2a]">
                      <div className="text-2xl font-bold text-white">
                        {formatNumber(history.reduce((a, b) => a + b.totalFiles, 0))}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">Files Scanned</div>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-[#1a1a2a]">
                      {topLang ? (
                        <>
                          <div
                            className="text-lg font-bold"
                            style={{ color: getLanguageColor(topLang) }}
                          >
                            {topLang}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">Top Language</div>
                        </>
                      ) : (
                        <div className="text-slate-600 text-sm">—</div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Edit name — only for email provider */}
          {user.provider === "email" && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <User className="w-4 h-4 text-indigo-400" /> Edit Profile
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs text-slate-500 uppercase tracking-wider font-medium">
                      Display Name
                    </label>
                    <div className="flex gap-2">
                      <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="flex-1"
                      />
                      <Button
                        onClick={saveName}
                        disabled={saving || name === user.name || !name.trim()}
                        size="sm"
                        className="gap-2"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {saving ? "Saving…" : "Save"}
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-slate-500 uppercase tracking-wider font-medium">
                      Email
                    </label>
                    <Input value={user.email} disabled className="text-slate-500" />
                    <p className="text-xs text-slate-700">Email cannot be changed.</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Danger zone */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
          >
            <Card className="border-red-500/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm text-red-400">
                  <Trash2 className="w-4 h-4" /> Danger Zone
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-slate-300 font-medium">Delete account data</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Removes your account, history, and all cached analyses permanently.
                    </div>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDeleteData}
                    className="ml-4 flex-shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete all data
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}