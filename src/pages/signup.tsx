import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import {
  Mail, Lock, Eye, EyeOff, User, ArrowRight, Loader2,
  CheckCircle2, Network,
} from "lucide-react";
import { signup, loginWithGoogle, loginWithGitHub, resendVerification } from "@/lib/auth";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";

/* ─── Schema ─── */
const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Include at least one uppercase letter")
    .regex(/[0-9]/, "Include at least one number"),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});
type FormData = z.infer<typeof schema>;

const PASSWORD_RULES = [
  { label: "8+ characters",    test: (p: string) => p.length >= 8 },
  { label: "Uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "Number",           test: (p: string) => /[0-9]/.test(p) },
];

/* ─── 3D Particle Canvas ─── */
function ParticleBg() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let animId: number;

    const PALETTE = ["#6366f1", "#8b5cf6", "#a78bfa", "#60a5fa", "#818cf8"];
    const NODE_COUNT = 65;
    const CONNECT_DIST = 150;
    const FOCAL = 700;

    interface P {
      x: number; y: number; z: number;
      vx: number; vy: number; vz: number;
      r: number; col: string;
    }

    let W = 0, H = 0;
    const pts: P[] = [];

    function resize() {
      W = canvas.width = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    }

    function init() {
      pts.length = 0;
      for (let i = 0; i < NODE_COUNT; i++) {
        pts.push({
          x: (Math.random() - 0.5) * 1000,
          y: (Math.random() - 0.5) * 800,
          z: Math.random() * 600 + 80,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
          vz: (Math.random() - 0.5) * 0.14,
          r: Math.random() * 1.8 + 0.7,
          col: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        });
      }
    }

    function project(p: P) {
      const scale = FOCAL / (FOCAL + p.z);
      return { sx: p.x * scale + W / 2, sy: p.y * scale + H / 2, scale };
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      const sorted = [...pts].sort((a, b) => b.z - a.z);

      for (let i = 0; i < sorted.length; i++) {
        const pi = project(sorted[i]);
        for (let j = i + 1; j < sorted.length; j++) {
          const pj = project(sorted[j]);
          const dx = pi.sx - pj.sx, dy = pi.sy - pj.sy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < CONNECT_DIST) {
            const alpha = (1 - dist / CONNECT_DIST) * 0.28 * Math.min(pi.scale, pj.scale);
            ctx.beginPath();
            ctx.moveTo(pi.sx, pi.sy);
            ctx.lineTo(pj.sx, pj.sy);
            ctx.strokeStyle = `rgba(99,102,241,${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      for (const p of sorted) {
        const { sx, sy, scale } = project(p);
        const r = p.r * scale * 1.6;
        const alpha = Math.min(1, scale * 1.1);
        const grd = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 3.5);
        grd.addColorStop(0, p.col + Math.round(alpha * 55).toString(16).padStart(2, "0"));
        grd.addColorStop(1, "transparent");
        ctx.beginPath();
        ctx.arc(sx, sy, r * 3.5, 0, Math.PI * 2);
        ctx.fillStyle = grd;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fillStyle = p.col + Math.round(alpha * 230).toString(16).padStart(2, "0");
        ctx.fill();
      }

      for (const p of pts) {
        p.x += p.vx; p.y += p.vy; p.z += p.vz;
        if (p.x > 600 || p.x < -600) p.vx *= -1;
        if (p.y > 500 || p.y < -500) p.vy *= -1;
        if (p.z > 700 || p.z < 50)   p.vz *= -1;
      }

      animId = requestAnimationFrame(draw);
    }

    resize(); init(); draw();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => { cancelAnimationFrame(animId); ro.disconnect(); };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
      style={{ opacity: 0.82 }}
    />
  );
}

/* ─── Icons ─── */
function GithubIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
    </svg>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

/* ─── Sub-components ─── */
function OAuthButton({ onClick, icon, label, loading }: {
  onClick: () => void; icon: React.ReactNode; label: string; loading?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="flex items-center justify-center gap-2.5 w-full h-11 rounded-xl text-sm font-medium text-slate-300 border border-[#232438] bg-[#0e0e1c]/70 hover:bg-[#141428]/90 hover:border-[#2e3055] transition-all duration-200 cursor-pointer disabled:opacity-50"
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : icon}
      {label}
    </button>
  );
}

/* ─── FIXED: extract onBlur/onChange so RHF handlers aren't overwritten ─── */
function GlowInput({ icon: Icon, type, placeholder, autoComplete, error, right, onBlur, onChange, ...rest }: any) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <div className="relative">
        <div
          className="absolute inset-0 rounded-xl pointer-events-none transition-opacity duration-300"
          style={{ opacity: focused ? 1 : 0, boxShadow: "0 0 0 1.5px #6366f1, 0 0 24px rgba(99,102,241,0.18)", borderRadius: 12 }}
        />
        <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 z-10 pointer-events-none" />
        <input
          type={type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e); // ← call RHF's onBlur so touched state updates correctly
          }}
          onChange={onChange}
          className="w-full h-11 pl-10 pr-10 bg-[#0f0f1a]/80 border border-[#1e2438] rounded-xl text-sm text-slate-200 placeholder:text-slate-700 focus:outline-none transition-all"
          {...rest}
        />
        {right && <div className="absolute right-3.5 top-1/2 -translate-y-1/2 z-10">{right}</div>}
      </div>
      {error && (
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-1.5 text-xs text-red-400">
          {error}
        </motion.p>
      )}
    </div>
  );
}

/* ─── Verify Email Banner ─── */
function VerifyEmailBanner({ email, onResend }: { email: string; onResend: () => Promise<void> }) {
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function handleResend() {
    setResending(true);
    try {
      await onResend();
      setCooldown(60);
      toast.success("Verification email sent!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to resend");
    } finally {
      setResending(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-5 text-center"
    >
      <div className="w-12 h-12 rounded-full bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center mx-auto mb-3">
        <Mail className="w-5 h-5 text-indigo-400" />
      </div>
      <p className="text-sm font-semibold text-indigo-300 mb-1">Verify your email</p>
      <p className="text-xs text-slate-500 leading-relaxed mb-3">
        We sent a verification link to{" "}
        <span className="text-slate-300">{email}</span>.{" "}
        Click it to activate your account, then{" "}
        <Link href="/login" className="text-indigo-400 hover:text-indigo-300 transition-colors">
          sign in
        </Link>.
      </p>
      <button
        type="button"
        onClick={handleResend}
        disabled={resending || cooldown > 0}
        className="text-xs text-indigo-400 hover:text-indigo-300 disabled:opacity-40 transition-colors cursor-pointer"
      >
        {resending ? "Sending…" : cooldown > 0 ? `Resend in ${cooldown}s` : "Resend verification email"}
      </button>
    </motion.div>
  );
}

/* ─── Page ─── */
export default function Signup() {
  const setUser = useAppStore((s) => s.setUser);
  const [, navigate] = useLocation();
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pw, setPw] = useState("");
  const [githubLoading, setGithubLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: FormData) {
    try {
      const { user, requiresVerification } = await signup(data.name, data.email, data.password);

      if (requiresVerification) {
        setPendingVerifyEmail(data.email);
        toast.success("Account created! Please check your email to verify.");
        return;
      }

      // Backend skipped verification (dev mode) — log straight in
      setUser(user);
      toast.success(`Welcome, ${user.name}! Let's visualize some code.`);
      navigate("/");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Signup failed");
    }
  }

  async function handleResendVerification() {
    if (pendingVerifyEmail) await resendVerification(pendingVerifyEmail);
  }

  function handleGithub() {
    try { setGithubLoading(true); loginWithGitHub(); }
    catch { toast.error("Failed to redirect to GitHub"); setGithubLoading(false); }
  }

  function handleGoogle() {
    try { setGoogleLoading(true); loginWithGoogle(); }
    catch { toast.error("Failed to redirect to Google"); setGoogleLoading(false); }
  }

  return (
    <div className="min-h-screen bg-[#08080f] flex items-center justify-center relative overflow-hidden">
      <ParticleBg />

      <div className="fixed inset-0 pointer-events-none z-[1]">
        <div className="absolute inset-0 bg-gradient-to-br from-violet-950/30 via-transparent to-indigo-950/18" />
        <div className="absolute bottom-0 left-0 right-0 h-2/3 bg-gradient-to-t from-[#08080f]/70 to-transparent" />
      </div>

      <div className="relative z-10 w-full max-w-md mx-auto px-6 py-10">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 mb-8 justify-center"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-xl shadow-indigo-500/30">
            <Network className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold text-white">Codebase Visualizer</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="rounded-2xl p-7 relative overflow-hidden"
          style={{
            background: "rgba(10,10,22,0.85)",
            backdropFilter: "blur(32px)",
            WebkitBackdropFilter: "blur(32px)",
            border: "1px solid rgba(99,102,241,0.15)",
            boxShadow: "0 40px 100px rgba(0,0,0,0.7), 0 0 0 1px rgba(99,102,241,0.06), inset 0 1px 0 rgba(255,255,255,0.04)",
          }}
        >
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-px bg-gradient-to-r from-transparent via-violet-500/55 to-transparent pointer-events-none" />

          {pendingVerifyEmail ? (
            <VerifyEmailBanner
              email={pendingVerifyEmail}
              onResend={handleResendVerification}
            />
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-[1.35rem] font-bold text-white">Create account</h2>
                <p className="text-slate-500 text-sm mt-1">Start visualizing code for free</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <OAuthButton
                  onClick={handleGithub}
                  loading={githubLoading}
                  icon={<GithubIcon className="w-4 h-4 text-slate-300" />}
                  label="GitHub"
                />
                <OAuthButton
                  onClick={handleGoogle}
                  loading={googleLoading}
                  icon={<GoogleIcon className="w-4 h-4" />}
                  label="Google"
                />
              </div>

              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 h-px bg-[#1e2438]" />
                <span className="text-[11px] text-slate-600 uppercase tracking-widest">or sign up with email</span>
                <div className="flex-1 h-px bg-[#1e2438]" />
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
                <div>
                  <label className="text-[10px] text-slate-600 uppercase tracking-widest font-semibold mb-1.5 block">
                    Full name
                  </label>
                  <GlowInput
                    icon={User}
                    type="text"
                    placeholder="Jane Smith"
                    autoComplete="name"
                    error={errors.name?.message}
                    {...register("name")}
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-600 uppercase tracking-widest font-semibold mb-1.5 block">
                    Email address
                  </label>
                  <GlowInput
                    icon={Mail}
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    error={errors.email?.message}
                    {...register("email")}
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-600 uppercase tracking-widest font-semibold mb-1.5 block">
                    Password
                  </label>
                  <GlowInput
                    icon={Lock}
                    type={showPw ? "text" : "password"}
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                    error={errors.password?.message}
                    right={
                      <button type="button" onClick={() => setShowPw(!showPw)} className="text-slate-600 hover:text-slate-400 transition-colors">
                        {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    }
                    {...register("password", { onChange: (e: any) => setPw(e.target.value) })}
                  />
                  {pw.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="mt-2 flex gap-3 flex-wrap"
                    >
                      {PASSWORD_RULES.map((rule) => {
                        const ok = rule.test(pw);
                        return (
                          <span
                            key={rule.label}
                            className="flex items-center gap-1 text-[11px] transition-colors"
                            style={{ color: ok ? "#34d399" : "#475569" }}
                          >
                            <CheckCircle2 className="w-3 h-3" /> {rule.label}
                          </span>
                        );
                      })}
                    </motion.div>
                  )}
                </div>

                <div>
                  <label className="text-[10px] text-slate-600 uppercase tracking-widest font-semibold mb-1.5 block">
                    Confirm password
                  </label>
                  <GlowInput
                    icon={Lock}
                    type={showConfirm ? "text" : "password"}
                    placeholder="Repeat your password"
                    autoComplete="new-password"
                    error={errors.confirmPassword?.message}
                    right={
                      <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="text-slate-600 hover:text-slate-400 transition-colors">
                        {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    }
                    {...register("confirmPassword")}
                  />
                </div>

                <motion.button
                  type="submit"
                  disabled={isSubmitting}
                  whileHover={{ scale: isSubmitting ? 1 : 1.015 }}
                  whileTap={{ scale: isSubmitting ? 1 : 0.975 }}
                  className="relative w-full h-12 rounded-xl font-semibold text-sm text-white overflow-hidden mt-2 disabled:opacity-60 cursor-pointer"
                  style={{
                    background: "linear-gradient(135deg, #5a5fef 0%, #8b5cf6 60%, #a855f7 100%)",
                    boxShadow: "0 4px 28px rgba(99,102,241,0.42), 0 1px 0 rgba(255,255,255,0.1) inset",
                  }}
                >
                  <motion.span
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: "linear-gradient(105deg,transparent 40%,rgba(255,255,255,0.11) 50%,transparent 60%)",
                      backgroundSize: "200% 100%",
                    }}
                    animate={{ backgroundPosition: ["200% 0", "-200% 0"] }}
                    transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
                  />
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                  ) : (
                    <span className="relative flex items-center justify-center gap-2">
                      Create account <ArrowRight className="w-4 h-4" />
                    </span>
                  )}
                </motion.button>
              </form>

              <div className="mt-6 pt-5 border-t border-[#1a1a30] text-center">
                <p className="text-sm text-slate-600">
                  Already have an account?{" "}
                  <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors">
                    Sign in →
                  </Link>
                </p>
              </div>
            </>
          )}
        </motion.div>

        <p className="text-center text-xs text-slate-800 mt-5">
          No server-side storage · Auth lives in your browser
        </p>
      </div>
    </div>
  );
}