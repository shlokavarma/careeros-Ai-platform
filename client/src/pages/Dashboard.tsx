import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { ArrowRight, BadgeCheck, Bot, Compass, FileText, Fingerprint, FolderGit2, GraduationCap, Map, Mic, Target, Trophy } from "lucide-react";
import { EmptyState, ErrorBlock, LoadingBlock, Meter, PageHeader, ScoreRing, SectionTitle, Stamp, Stat } from "@/components/ui-kit";
import { cn } from "@/lib/utils";

const MODULES = [
  { href: "/app/discover", label: "Discover", icon: Compass, blurb: "Interest assessment and ranked paths" },
  { href: "/app/roadmap", label: "Roadmap", icon: Map, blurb: "Staged plan with weekly milestones" },
  { href: "/app/learn", label: "Learn", icon: GraduationCap, blurb: "Sequenced skill gaps and resources" },
  { href: "/app/projects", label: "Build", icon: FolderGit2, blurb: "Project ideas and portfolio tracking" },
  { href: "/app/opportunities", label: "Opportunities", icon: Trophy, blurb: "Real programmes with eligibility checks" },
  { href: "/app/identity", label: "Identity", icon: FileText, blurb: "Resume, LinkedIn, professional story" },
  { href: "/app/interview", label: "Interview Lab", icon: Mic, blurb: "Mock interviews with specific feedback" },
  { href: "/app/twin", label: "Digital Twin", icon: Fingerprint, blurb: "Simulate decisions before committing" },
];

export default function Dashboard() {
  const query = trpc.dashboard.summary.useQuery();
  const goalsQuery = trpc.goals.list.useQuery();
  const toggleGoal = trpc.goals.toggle.useMutation({ onSuccess: () => goalsQuery.refetch() });

  if (query.isLoading) return <LoadingBlock label="Loading your workspace" />;
  if (query.error) return <ErrorBlock message={query.error.message} onRetry={() => query.refetch()} />;
  const data = query.data;
  if (!data) return null;

  const today = new Date().toISOString().slice(0, 10);
  const openGoals = (goalsQuery.data ?? []).filter(g => g.status === "todo");

  return (
    <div>
      <PageHeader
        number="00"
        kicker="Workspace overview"
        title={`Good to see you, ${data.profile?.fullName?.split(" ")[0] ?? "there"}.`}
        description="One profile feeds every module. Here is where the system thinks you stand — and what it would do next."
        actions={
          <>
            <Link href="/app/agent" className="inline-flex items-center gap-2 border border-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] hover:bg-ink hover:text-paper">
              <Bot className="h-3.5 w-3.5" /> Ask the agent
            </Link>
            <Link href="/app/roadmap" className="inline-flex items-center gap-2 bg-violet px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white hover:bg-ink">
              Open roadmap <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <section className="border border-line bg-card">
          <div className="flex flex-col gap-6 border-b border-line p-6 sm:flex-row sm:items-center">
            <ScoreRing value={data.readiness.score} label={data.readiness.label} />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Stamp kind="live"><BadgeCheck className="h-3 w-3" /> Deterministic index</Stamp>
                {data.target ? <Stamp kind="ai">Target · {data.target.name}</Stamp> : <Stamp kind="sim">No target set</Stamp>}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                The readiness index combines skill coverage, completed projects, roadmap milestones, interview practice and profile depth.
                It measures preparation evidence — not employability.
              </p>
              {data.match && (
                <div className="mt-4">
                  <div className="mb-1 flex justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    <span>Skill coverage for target</span>
                    <span>{data.match.covered}/{data.match.total} core skills</span>
                  </div>
                  <Meter value={data.match.fit} />
                </div>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6 p-6 sm:grid-cols-3">
            {data.readiness.components.map(c => (
              <div key={c.key}>
                <div className="mb-1 flex items-baseline justify-between">
                  <span className="label">{c.label}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">{c.score}/{c.max}</span>
                </div>
                <Meter value={(c.score / c.max) * 100} tone={c.score / c.max > 0.6 ? "violet" : "ink"} />
                <p className="mt-1 text-[11px] text-muted-foreground">{c.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border border-ink bg-ink p-6 text-paper">
          <p className="label text-paper/50">Next best action</p>
          {data.nextMilestone ? (
            <>
              <h3 className="mt-3 font-display text-xl font-semibold leading-snug">{data.nextMilestone.title}</h3>
              <p className="mt-2 line-clamp-3 text-sm text-paper/60">{data.nextMilestone.description}</p>
              <div className="mt-4 flex items-center gap-2">
                <span className="stamp border-paper/20 text-paper/70">Week {data.nextMilestone.week}</span>
                <span className="stamp border-paper/20 text-paper/70">{data.nextMilestone.stage}</span>
              </div>
              <Link href="/app/roadmap" className="mt-6 inline-flex items-center gap-2 border border-paper/30 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] hover:bg-paper hover:text-ink">
                Go to roadmap <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <>
              <h3 className="mt-3 font-display text-xl font-semibold leading-snug">No open milestones yet.</h3>
              <p className="mt-2 text-sm text-paper/60">Generate a roadmap from your target career and current gaps.</p>
              <Link href="/app/roadmap" className="mt-6 inline-flex items-center gap-2 border border-paper/30 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] hover:bg-paper hover:text-ink">
                Build roadmap <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
          <div className="mt-8 border-t border-paper/15 pt-4">
            <p className="label text-paper/40">This week</p>
            {openGoals.length === 0 ? (
              <p className="mt-2 text-sm text-paper/60">No open goals. Set one in Accountability.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {openGoals.slice(0, 3).map(goal => (
                  <li key={goal.id} className="flex items-start gap-2 text-sm text-paper/80">
                    <button
                      onClick={() => toggleGoal.mutate({ id: goal.id, done: true })}
                      className="mt-1 h-3.5 w-3.5 shrink-0 border border-paper/40 hover:border-lime hover:bg-lime/30"
                      aria-label={`Complete ${goal.title}`}
                    />
                    <span>{goal.title}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/app/goals" className="mt-3 inline-block font-mono text-[10px] uppercase tracking-wider text-lime underline underline-offset-2">
              Manage goals
            </Link>
          </div>
        </section>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-6 border-y border-line py-6 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Skills" value={data.counts.skills} hint={`${data.counts.verifiedSkills} with evidence`} />
        <Stat label="Projects" value={data.counts.projects} hint={`${data.counts.completedProjects} completed`} />
        <Stat label="Milestones" value={`${data.counts.doneMilestones}/${data.counts.milestones}`} hint="completed" />
        <Stat label="Interviews" value={data.counts.interviews} hint="mock sessions" />
        <Stat label="Open goals" value={data.counts.openGoals} hint="this period" />
        <Stat label="Profile" value={`${data.completeness}%`} hint="depth score" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section>
          <SectionTitle hint="one thread">Continue where you left off</SectionTitle>
          <div className="grid gap-px border border-line bg-line sm:grid-cols-2">
            {MODULES.map(m => (
              <Link key={m.href} href={m.href} className="group flex items-start gap-4 bg-card p-4 transition-colors hover:bg-paper">
                <m.icon className="mt-0.5 h-4 w-4 shrink-0 text-violet" />
                <div>
                  <p className="font-display text-sm font-semibold group-hover:text-violet">{m.label}</p>
                  <p className="text-xs text-muted-foreground">{m.blurb}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <div>
            <SectionTitle hint="from your assessment">Career signal</SectionTitle>
            {data.topCareer ? (
              <div className="border border-line bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="label">Top match</p>
                    <h3 className="mt-1 font-display text-xl font-semibold">{data.topCareer.name}</h3>
                  </div>
                  <span className="font-display text-3xl font-semibold text-violet">{data.topCareer.fit}%</span>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  This is a blend of your interest patterns and tracked skills. Re-run the assessment as your interests sharpen.
                </p>
                <Link href="/app/discover" className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-violet">
                  Open Discover <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ) : (
              <EmptyState
                icon={<Compass className="h-5 w-5" />}
                title="No assessment yet"
                body="Answer twelve questions about how you like to work. You will get ranked careers with a written reason for each."
                action={
                  <Link href="/app/discover" className="inline-flex items-center gap-2 bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper hover:bg-violet">
                    Start assessment
                  </Link>
                }
              />
            )}
          </div>
          <div>
            <SectionTitle hint="evidence first">Profile completeness</SectionTitle>
            <div className={cn("border border-line bg-card p-5")}>
              <div className="flex items-end justify-between">
                <span className="font-display text-4xl font-semibold">{data.completeness}%</span>
                <Target className="h-5 w-5 text-violet" />
              </div>
              <Meter value={data.completeness} className="mt-3" />
              <p className="mt-2 text-xs text-muted-foreground">
                Add a target career, projects and certifications to make every module more specific.
              </p>
              <Link href="/app/profile" className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-violet">
                Edit profile <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </section>
      </div>
      <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
        Snapshot generated {today} · progress indicators are transparent, not employment predictions
      </p>
    </div>
  );
}
