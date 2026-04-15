import { Link } from "wouter";
import { motion } from "framer-motion";
import { Network, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 mb-6">
          <Network className="w-8 h-8 text-indigo-400" />
        </div>
        <h1 className="text-6xl font-bold text-slate-700 mb-4">404</h1>
        <h2 className="text-xl font-semibold text-slate-300 mb-2">Page not found</h2>
        <p className="text-slate-500 mb-8">The page you're looking for doesn't exist.</p>
        <Link href="/">
          <Button>
            <Home className="w-4 h-4" />
            Go home
          </Button>
        </Link>
      </motion.div>
    </div>
  );
}
