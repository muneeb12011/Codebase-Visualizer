import { useEffect } from "react";
import { Switch, Route, useLocation, Redirect } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { getCurrentUser } from "@/lib/auth";
import { useAppStore } from "@/lib/store";
import Home from "@/pages/home";
import Dashboard from "@/pages/dashboard";
import Analyze from "@/pages/analyze";
import Summary from "@/pages/summary";
import Login from "@/pages/login";
// import Signup from "@/pages/signup"; // optional (can remove later)
import Profile from "@/pages/profile";
import NotFound from "@/pages/not-found";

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

  // prevent flicker while loading user
  if (user === undefined) return null;

  if (!user) return <Redirect to="/login" />;
  return <>{children}</>;
}

export default function App() {
  const setUser = useAppStore((s) => s.setUser);
  const [location] = useLocation();

  useEffect(() => {
    async function loadUser() {
      const u = await getCurrentUser();
      if (u) setUser(u);
    }
    loadUser();
  }, [setUser]);

  return (
    <AnimatePresence mode="wait">
      <Switch key={location} location={location}>
        <Route path="/login">
          <Page><Login /></Page>
        </Route>

        {/* Optional: remove signup later */}
        {/* 
        <Route path="/signup">
          <Page><Signup /></Page>
        </Route>
        */}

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