import { useEffect } from "react";
import { Switch, Route, useLocation, Redirect } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { getCurrentUser, consumeTokenFromUrl, getToken } from "@/lib/auth";
import { useAppStore } from "@/lib/store";
import Home from "@/pages/home";
import Dashboard from "@/pages/dashboard";
import Analyze from "@/pages/analyze";
import Summary from "@/pages/summary";
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import Profile from "@/pages/profile";
import NotFound from "@/pages/not-found";

// Check if a token was just consumed from the OAuth redirect URL
// Must run synchronously before first render
const hadTokenInUrl = (() => {
  const params = new URLSearchParams(window.location.search);
  return params.has("token");
})();
consumeTokenFromUrl();

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.2 } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.12 } },
};

function Page({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      style={{ height: "100%", display: "flex", flexDirection: "column" }}
    >
      {children}
    </motion.div>
  );
}

function Protected({ children }: { children: React.ReactNode }) {
  const user = useAppStore((s) => s.user);
  // undefined = still loading, null = confirmed not logged in
  if (user === undefined) return null;
  if (!user) return <Redirect to="/login" />;
  return <>{children}</>;
}

export default function App() {
  const setUser = useAppStore((s) => s.setUser);
  const [location, navigate] = useLocation();

  useEffect(() => {
    async function loadUser() {
      const u = await getCurrentUser();
      setUser(u ?? null);

      if (u) {
        // If we just came back from OAuth redirect, go to home page
        if (hadTokenInUrl) {
          navigate("/");
        }
      } else {
        // No valid session — redirect away from protected pages
        const protectedPaths = ["/dashboard", "/analyze", "/summary", "/profile"];
        if (protectedPaths.some((p) => location.startsWith(p))) {
          navigate("/login");
        }
      }
    }
    loadUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AnimatePresence mode="wait">
      <Switch key={location} location={location}>
        <Route path="/login">
          <Page><Login /></Page>
        </Route>

        <Route path="/signup">
          <Page><Signup /></Page>
        </Route>

        <Route path="/dashboard">
          <Page><Protected><Dashboard /></Protected></Page>
        </Route>

        <Route path="/analyze">
          <Page><Protected><Analyze /></Protected></Page>
        </Route>

        <Route path="/summary">
          <Page><Protected><Summary /></Protected></Page>
        </Route>

        <Route path="/profile">
          <Page><Protected><Profile /></Protected></Page>
        </Route>

        <Route path="/">
          <Page><Home /></Page>
        </Route>

        <Route>
          <Page><NotFound /></Page>
        </Route>
      </Switch>
    </AnimatePresence>
  );
}