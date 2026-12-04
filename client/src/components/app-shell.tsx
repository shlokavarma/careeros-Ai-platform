import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  BadgeCheck,
  Bot,
  Briefcase,
  Compass,
  FileText,
  Fingerprint,
  FolderGit2,
  GitCompareArrows,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Mic,
  Target,
  Telescope,
  Trophy,
  User,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";

const NAV = [
  {
    group: "Overview",
    items: [
      { href: "/app", label: "Dashboard", icon: LayoutDashboard },
      { href: "/app/twin", label: "Digital Twin", icon: Fingerprint },
    ],
  },
  {
    group: "Direction",
    items: [
      { href: "/app/discover", label: "Discover", icon: Compass },
      { href: "/app/explore", label: "Career Explorer", icon: Telescope },
      { href: "/app/gap", label: "Gap Simulator", icon: GitCompareArrows },
    ],
  },
  {
    group: "Develop",
    items: [
      { href: "/app/roadmap", label: "Roadmap", icon: Map },
      { href: "/app/learn", label: "Learn & Upskill", icon: GraduationCap },
      { href: "/app/projects", label: "Build & Showcase", icon: FolderGit2 },
    ],
  },
  {
    group: "Prove",
    items: [
      { href: "/app/passport", label: "Skill Passport", icon: BadgeCheck },
      { href: "/app/interview", label: "Interview Lab", icon: Mic },
      { href: "/app/identity", label: "Professional Identity", icon: FileText },
    ],
  },
  {
    group: "Opportunities",
    items: [
      { href: "/app/opportunities", label: "Opportunities", icon: Trophy },
      { href: "/app/jobs", label: "Internships & Jobs", icon: Briefcase },
    ],
  },
  {
    group: "Guidance",
    items: [
      { href: "/app/agent", label: "Career Agent", icon: Bot },
      { href: "/app/goals", label: "Accountability", icon: Target },
    ],
  },
];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/app" className="flex items-center gap-3">
      <span className="relative grid h-9 w-9 place-items-center rounded-full border border-sidebar-foreground/30">
        <span className="absolute inset-[7px] rounded-full border-2 border-violet" />
        <span className="absolute right-[3px] top-[3px] h-2 w-2 rounded-full bg-lime" />
      </span>
      {!compact && (
        <span className="font-display text-sm font-semibold tracking-[0.18em] text-sidebar-foreground">
          CAREER<span className="text-violet">OS</span>
        </span>
      )}
    </Link>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const [location] = useLocation();
  return (
    <nav className="flex flex-col gap-5">
      {NAV.map(group => (
        <div key={group.group}>
          <p className="mb-1.5 px-3 font-mono text-[9px] uppercase tracking-[0.2em] text-sidebar-foreground/35">{group.group}</p>
          <ul className="space-y-0.5">
            {group.items.map(item => {
              const active = item.href === "/app" ? location === "/app" : location.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "group flex items-center gap-3 border-l-2 px-3 py-2 text-[13px] transition-colors",
                      active
                        ? "border-violet bg-sidebar-accent text-white"
                        : "border-transparent text-sidebar-foreground/65 hover:bg-sidebar-accent/60 hover:text-white",
                    )}>
                    <item.icon className={cn("h-4 w-4 shrink-0", active ? "text-lime" : "text-sidebar-foreground/50 group-hover:text-white")} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const profileQuery = trpc.profile.get.useQuery(undefined, { enabled: Boolean(user), retry: false });
  const [location] = useLocation();

  useEffect(() => {
    if (user && !profileQuery.isLoading && profileQuery.data && !profileQuery.data.profile) {
      navigate("/onboarding");
    }
  }, [user, profileQuery.isLoading, profileQuery.data, navigate]);

  useEffect(() => {
    setOpen(false);
  }, [location]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper paper-grid">
        <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
          <span className="h-2 w-2 animate-pulse bg-violet" /> Loading CareerOS
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper paper-grid px-4">
        <div className="w-full max-w-md border border-line bg-card p-8">
          <Logo />
          <h1 className="mt-8 font-display text-3xl font-semibold">Sign in to your career workspace.</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your profile, roadmap and evidence live in one account. CareerOS uses your Manus account for secure sign-in.
          </p>
          <button
            onClick={() => startLogin()}
            className="mt-6 w-full bg-ink px-4 py-3 font-mono text-xs uppercase tracking-[0.16em] text-paper transition-colors hover:bg-violet">
            Continue with Manus
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-sidebar-border bg-sidebar ink-grid md:flex">
        <div className="border-b border-sidebar-border px-4 py-5">
          <Logo />
        </div>
        <div className="flex-1 overflow-y-auto px-1 py-5">
          <NavList />
        </div>
        <div className="border-t border-sidebar-border p-3">
          <Link
            href="/app/profile"
            className="mb-1 flex items-center gap-3 px-3 py-2 text-[13px] text-sidebar-foreground/65 transition-colors hover:bg-sidebar-accent hover:text-white">
            <User className="h-4 w-4" /> Profile & skills
          </Link>
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-sidebar-foreground">{profileQuery.data?.profile?.fullName ?? user.name ?? "Student"}</p>
              <p className="truncate font-mono text-[10px] text-sidebar-foreground/40">{user.email ?? "signed in"}</p>
            </div>
            <button
              onClick={() => logout()}
              title="Sign out"
              className="rounded p-1.5 text-sidebar-foreground/50 transition-colors hover:bg-sidebar-accent hover:text-white">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-paper/95 px-4 backdrop-blur md:ml-[248px] md:px-8">
        <div className="flex items-center gap-3">
          <button className="md:hidden" onClick={() => setOpen(true)} aria-label="Open navigation">
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            {profileQuery.data?.profile?.targetCareerTitle ? `Target · ${profileQuery.data.profile.targetCareerTitle}` : "No target career set"}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground sm:inline">
            {profileQuery.data?.skills.length ?? 0} skills tracked
          </span>
          <Link href="/app/profile" className="border border-ink px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors hover:bg-ink hover:text-paper">
            Profile
          </Link>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[280px] overflow-y-auto bg-sidebar p-4">
            <div className="mb-6 flex items-center justify-between">
              <Logo />
              <button onClick={() => setOpen(false)} aria-label="Close navigation" className="text-sidebar-foreground/70">
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavList onNavigate={() => setOpen(false)} />
            <Link href="/app/profile" onClick={() => setOpen(false)} className="mt-6 flex items-center gap-3 border-t border-sidebar-border px-3 pt-4 text-[13px] text-sidebar-foreground/65">
              <User className="h-4 w-4" /> Profile & skills
            </Link>
          </div>
        </div>
      )}

      <main className="min-h-[calc(100vh-56px)] md:ml-[248px]">
        <div className="mx-auto max-w-[1180px] px-4 py-8 md:px-8 md:py-10">{children}</div>
      </main>
    </div>
  );
}
