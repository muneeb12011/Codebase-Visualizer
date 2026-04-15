import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Network, BarChart3, GitBranch, LogOut, User, Home,
  LayoutDashboard, ChevronDown, Settings, Keyboard,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { logout } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: React.ReactNode;
}

function KeyHint({ keys }: { keys: string[] }) {
  return (
    <span className="flex items-center gap-0.5">
      {keys.map((k) => (
        <kbd key={k} className="px-1 py-0.5 text-[10px] font-mono bg-[#1e2438] border border-[#2d3550] rounded text-slate-500">
          {k}
        </kbd>
      ))}
    </span>
  );
}

export function Layout({ children }: LayoutProps) {
  const [location, navigate] = useLocation();
  const { user, setUser, analysisResult } = useAppStore();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setUser(null);
    setDropdownOpen(false);
    navigate("/login");
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "?" && e.shiftKey) setShortcutsOpen((o) => !o);
      if (e.key === "h") navigate("/");
      if (e.key === "d" && user) navigate("/dashboard");
      if (e.key === "g" && analysisResult) navigate("/analyze");
      if (e.key === "s" && analysisResult) navigate("/summary");
      if (e.key === "Escape") { setDropdownOpen(false); setShortcutsOpen(false); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [user, analysisResult]);

  const navLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, show: !!user, disabled: false },
    { href: "/analyze", label: "Graph", icon: GitBranch, show: true, disabled: !analysisResult },
    { href: "/summary", label: "Summary", icon: BarChart3, show: true, disabled: !analysisResult },
  ];

  return (
    <div className="flex flex-col h-screen bg-[#0a0a0f] overflow-hidden">
      {/* Top nav */}
      <nav className="flex-shrink-0 h-13 border-b border-[#1e2438] bg-[#0c0c14]/95 backdrop-blur-md flex items-center px-4 gap-2 z-40" style={{ height: 52 }}>
        <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2 text-slate-100 hover:text-white transition-colors mr-1">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Network className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-semibold text-sm hidden sm:block tracking-tight">Codebase Visualizer</span>
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-0.5">
          {navLinks.filter((n) => n.show).map(({ href, label, icon: Icon, disabled }) => (
            <Link
              key={href}
              href={disabled ? "#" : href}
              className={cn(
                "flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm font-medium transition-colors",
                disabled
                  ? "text-slate-700 cursor-not-allowed"
                  : location === href
                  ? "bg-indigo-600/15 text-indigo-400"
                  : "text-slate-500 hover:text-slate-200 hover:bg-white/5"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:block">{label}</span>
            </Link>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-1">
          {/* Keyboard shortcuts hint */}
          <button
            onClick={() => setShortcutsOpen(true)}
            className="hidden md:flex items-center gap-1.5 px-2 py-1.5 rounded-md text-slate-700 hover:text-slate-500 text-xs transition-colors"
            title="Keyboard shortcuts"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <KeyHint keys={["?"]} />
          </button>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-md hover:bg-white/5 transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-xs font-bold text-white shadow-sm">
                  {user.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)}
                </div>
                <span className="text-sm text-slate-400 hidden sm:block max-w-[120px] truncate">{user.name}</span>
                <ChevronDown className={cn("w-3.5 h-3.5 text-slate-600 transition-transform", dropdownOpen && "rotate-180")} />
              </button>

              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.12 }}
                    className="absolute right-0 top-full mt-1.5 w-52 rounded-xl border border-[#1e2438] bg-[#0f0f18] shadow-2xl shadow-black/40 py-1 z-50"
                  >
                    <div className="px-3 py-2 border-b border-[#1e2438]">
                      <div className="text-xs font-medium text-slate-300 truncate">{user.name}</div>
                      <div className="text-xs text-slate-600 truncate">{user.email}</div>
                    </div>
                    {[
                      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
                      { icon: User, label: "Profile", href: "/profile" },
                    ].map((item) => (
                      <button
                        key={item.href}
                        onClick={() => { navigate(item.href); setDropdownOpen(false); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors"
                      >
                        <item.icon className="w-3.5 h-3.5 text-slate-600" />
                        {item.label}
                      </button>
                    ))}
                    <div className="border-t border-[#1e2438] mt-1 pt-1">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-500 hover:text-red-400 hover:bg-red-500/5 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {dropdownOpen && (
                <div className="fixed inset-0 z-30" onClick={() => setDropdownOpen(false)} />
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link href="/login">
                <button className="px-3 py-1.5 text-sm text-slate-500 hover:text-slate-300 transition-colors">Log in</button>
              </Link>
              <Link href="/signup">
                <button className="px-3 py-1.5 text-sm bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors font-medium">
                  Sign up
                </button>
              </Link>
            </div>
          )}
        </div>
      </nav>

      {/* Keyboard shortcuts modal */}
      <AnimatePresence>
        {shortcutsOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-50 backdrop-blur-sm"
              onClick={() => setShortcutsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-80 rounded-2xl border border-[#1e2438] bg-[#0f0f18] shadow-2xl p-5"
            >
              <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-indigo-400" /> Keyboard Shortcuts
              </h3>
              <div className="space-y-2.5">
                {[
                  { keys: ["H"], label: "Go to Home" },
                  { keys: ["D"], label: "Go to Dashboard" },
                  { keys: ["G"], label: "Go to Graph" },
                  { keys: ["S"], label: "Go to Summary" },
                  { keys: ["F"], label: "Focus search (on Graph page)" },
                  { keys: ["Esc"], label: "Close panel / modal" },
                  { keys: ["?"], label: "Show this dialog" },
                ].map((s) => (
                  <div key={s.label} className="flex items-center justify-between">
                    <span className="text-sm text-slate-400">{s.label}</span>
                    <KeyHint keys={s.keys} />
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="flex-1 overflow-hidden flex flex-col">
        {children}
      </div>
    </div>
  );
}
