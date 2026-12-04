import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense, type ReactNode } from "react";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { AppShell } from "./components/app-shell";
import { ThemeProvider } from "./contexts/ThemeContext";

const Landing = lazy(() => import("./pages/Landing"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Discover = lazy(() => import("./pages/Discover"));
const Explore = lazy(() => import("./pages/Explore"));
const Gap = lazy(() => import("./pages/Gap"));
const Roadmap = lazy(() => import("./pages/Roadmap"));
const Learn = lazy(() => import("./pages/Learn"));
const Projects = lazy(() => import("./pages/Projects"));
const Passport = lazy(() => import("./pages/Passport"));
const Interview = lazy(() => import("./pages/Interview"));
const Identity = lazy(() => import("./pages/Identity"));
const Opportunities = lazy(() => import("./pages/Opportunities"));
const Jobs = lazy(() => import("./pages/Jobs"));
const Agent = lazy(() => import("./pages/Agent"));
const Goals = lazy(() => import("./pages/Goals"));
const Twin = lazy(() => import("./pages/Twin"));
const Profile = lazy(() => import("./pages/Profile"));

function Page({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

function Loading() {
  return (
    <div className="grid min-h-screen place-items-center bg-paper paper-grid">
      <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
        <span className="h-2 w-2 animate-pulse bg-violet" /> Loading CareerOS
      </div>
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<Loading />}>
      <Switch>
        <Route path="/" component={Landing} />
        <Route path="/onboarding" component={Onboarding} />

        <Route path="/app">{() => <Page><Dashboard /></Page>}</Route>
        <Route path="/app/discover">{() => <Page><Discover /></Page>}</Route>
        <Route path="/app/explore">{() => <Page><Explore /></Page>}</Route>
        <Route path="/app/gap">{() => <Page><Gap /></Page>}</Route>
        <Route path="/app/roadmap">{() => <Page><Roadmap /></Page>}</Route>
        <Route path="/app/learn">{() => <Page><Learn /></Page>}</Route>
        <Route path="/app/projects">{() => <Page><Projects /></Page>}</Route>
        <Route path="/app/passport">{() => <Page><Passport /></Page>}</Route>
        <Route path="/app/interview">{() => <Page><Interview /></Page>}</Route>
        <Route path="/app/identity">{() => <Page><Identity /></Page>}</Route>
        <Route path="/app/opportunities">{() => <Page><Opportunities /></Page>}</Route>
        <Route path="/app/jobs">{() => <Page><Jobs /></Page>}</Route>
        <Route path="/app/agent">{() => <Page><Agent /></Page>}</Route>
        <Route path="/app/goals">{() => <Page><Goals /></Page>}</Route>
        <Route path="/app/twin">{() => <Page><Twin /></Page>}</Route>
        <Route path="/app/profile">{() => <Page><Profile /></Page>}</Route>

        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
