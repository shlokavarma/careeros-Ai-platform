import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { careers } from "@shared/catalog/careers";
import { Activity, Fingerprint, GitBranch, Loader2, Play, Target } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { EmptyState, ErrorBlock, LoadingBlock, Meter, PageHeader, ScoreRing, SectionTitle, Stamp, Tag } from "@/components/ui-kit";

type SimResult = {
  before: { score: number; label: string };
  after: { score: number; label: string };
  delta: number;
  career: { name: string } | null;
  matchBefore: { fit: number; covered: number; total: number } | null;
  matchAfter: { fit: number; covered: number; total: number } | null;
  newSkills: { name: string }[];
  eligibleBefore: number;
  eligibleAfter: number;
  simulatedWeeks: number;
  disclaimer: string;
};

export default function Twin() {
  const query = trpc.twin.snapshot.useQuery();
  const utils = trpc.useUtils();
  const [selected, setSelected] = useState<string[]>([]);
  const [projects, setProjects] = useState(0);
  const [target, setTarget] = useState("");
  const [result, setResult] = useState<SimResult | null>(null);
  const simulate = trpc.twin.simulate.useMutation({
    onSuccess: data => {
      setResult(data as SimResult);
      utils.twin.snapshot.invalidate();
    },
  });

  if (query.isLoading) return <LoadingBlock label="Assembling your digital twin" />;
  if (query.error) return <ErrorBlock message={query.error.message} onRetry={() => query.refetch()} />;
  const data = query.data!;

  if (!data.profile) {
    return (
      <div>
        <PageHeader number="T" kicker="Digital twin" title="A model of your professional identity." />
        <EmptyState title="Profile required" body="Complete your profile to create your twin." action={<Link href="/onboarding" className="bg-ink px-4 py-2 font-mono text-[10px] uppercase text-paper">Complete profile</Link>} />
      </div>
    );
  }

  const toggleSkill = (slug: string) => setSelected(prev => (prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug]));

  return (
    <div>
      <PageHeader
        number="T"
        kicker="Career digital twin"
        title="Your evolving professional identity."
        description="Education, skills, projects, milestones and interview results in one model — compared against a target, with simulations you can run before committing months."
        actions={<Stamp kind="sim"><Activity className="h-3 w-3" /> Simulated outcomes labelled</Stamp>}
      />

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="border border-line bg-card p-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <ScoreRing value={data.readiness.score} label={data.readiness.label} size={150} />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Fingerprint className="h-4 w-4 text-violet" />
                <span className="label">Twin · {data.profile.fullName}</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-semibold">{data.target?.name ?? "No target career yet"}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{data.target?.summary ?? "Set a target to compare your profile against its requirements."}</p>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div>
                  <p className="label">Skills</p>
                  <p className="font-display text-xl font-semibold">{data.readiness.components[0].score}/40</p>
                </div>
                <div>
                  <p className="label">Evidence</p>
                  <p className="font-display text-xl font-semibold">{data.projects.filter(p => p.status === "completed").length}</p>
                </div>
                <div>
                  <p className="label">Eligible now</p>
                  <p className="font-display text-xl font-semibold">{data.eligibleOpportunities}<span className="text-sm text-muted-foreground">/{data.totalOpportunities}</span></p>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
            {data.readiness.components.map(c => (
              <div key={c.key}>
                <div className="mb-1 flex justify-between text-xs">
                  <span>{c.label}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">{c.score}/{c.max}</span>
                </div>
                <Meter value={(c.score / c.max) * 100} />
                <p className="mt-1 text-[11px] text-muted-foreground">{c.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border border-ink bg-ink p-6 text-paper">
          <div className="flex items-center justify-between">
            <p className="label text-paper/50">Career gap · target requirements</p>
            <Target className="h-4 w-4 text-lime" />
          </div>
          {!data.target ? (
            <p className="mt-4 text-sm text-paper/60">Choose a target career in your profile to see the gap.</p>
          ) : (
            <>
              <div className="mt-4 space-y-3">
                {(data.match?.matched ?? []).slice(0, 4).map(s => (
                  <div key={s.slug}>
                    <div className="mb-1 flex justify-between text-xs"><span>{s.name}</span><span className="text-lime">covered</span></div>
                    <div className="h-1.5 bg-paper/15"><div className="h-full bg-lime" style={{ width: "100%" }} /></div>
                  </div>
                ))}
                {data.gaps.slice(0, 5).map(g => (
                  <div key={g.slug}>
                    <div className="mb-1 flex justify-between text-xs"><span>{g.name}</span><span className="font-mono text-[9px] uppercase text-paper/50">{g.priority}</span></div>
                    <div className="h-1.5 bg-paper/15"><div className="h-full bg-paper/40" style={{ width: g.priority === "critical" ? "15%" : "30%" }} /></div>
                  </div>
                ))}
              </div>
              <Link href="/app/gap" className="mt-5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-lime">Open gap simulator →</Link>
            </>
          )}
        </section>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <section>
          <SectionTitle hint="tracked skills">Skill network</SectionTitle>
          {data.network.length === 0 ? (
            <div className="border border-dashed border-ink/25 p-6 text-sm text-muted-foreground">No skills tracked yet. Add skills in Learn or your profile.</div>
          ) : (
            <div className="space-y-4">
              {data.network.map(group => (
                <div key={group.category} className="border border-line bg-card p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="font-display text-sm font-semibold">{group.category}</p>
                    <span className="label">{group.items.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map(item => (
                      <span
                        key={item.slug}
                        title={`Proficiency ${item.proficiency}/5`}
                        className={cn(
                          "border px-2 py-1 text-[11px]",
                          item.verified ? "border-violet/40 bg-violet/10 text-violet" : "border-ink/15 bg-paper text-ink/70",
                        )}>
                        {item.name}
                        <span className="ml-1 font-mono text-[9px] opacity-60">{item.proficiency}/5{item.verified ? " ✓" : ""}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              <p className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">✓ = backed by project, certification, work or interview evidence</p>
            </div>
          )}
        </section>

        <section>
          <SectionTitle hint="week by week">Development timeline</SectionTitle>
          {data.timeline.length === 0 ? (
            <div className="border border-dashed border-ink/25 p-6 text-sm text-muted-foreground">
              Generate a roadmap to populate the timeline.
            </div>
          ) : (
            <ol className="relative border-l border-line pl-6">
              {data.timeline.map(item => (
                <li key={item.id} className="relative pb-5">
                  <span className={cn("absolute -left-[30px] top-1 grid h-3 w-3 place-items-center rounded-full border", item.status === "done" ? "border-violet bg-violet" : "border-ink/30 bg-paper")} />
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={cn("text-sm font-medium", item.status === "done" && "text-muted-foreground line-through")}>{item.title}</p>
                    <Tag tone={item.stage === "advanced" ? "violet" : item.stage === "intermediate" ? "lime" : "neutral"}>{item.stage}</Tag>
                  </div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Week {item.week} · {item.type}</p>
                </li>
              ))}
            </ol>
          )}
          {data.discovery && (
            <div className="mt-6 border border-line bg-card p-4">
              <p className="label">Discovery signal</p>
              <p className="mt-1 text-sm text-muted-foreground">{(data.discovery.summary ?? "").slice(0, 220)}…</p>
              <Link href="/app/discover" className="mt-2 inline-block font-mono text-[10px] uppercase tracking-wider text-violet">Review results →</Link>
            </div>
          )}
        </section>
      </div>

      <section className="mt-10 border border-violet/30 bg-violet/[0.03] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-violet" />
              <p className="label">Career simulation</p>
              <Stamp kind="sim">Simulated</Stamp>
            </div>
            <h2 className="mt-2 font-display text-2xl font-semibold">What if you changed one variable?</h2>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              Choose skills to learn or projects to finish. The twin recomputes readiness, target coverage and opportunity eligibility from the same deterministic model.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="border border-line bg-card p-5">
            <p className="label mb-2">Add skills</p>
            <div className="flex flex-wrap gap-1.5">
              {data.simOptions.map(s => (
                <button
                  key={s.slug}
                  onClick={() => toggleSkill(s.slug)}
                  className={cn("border px-2.5 py-1.5 text-xs transition-colors", selected.includes(s.slug) ? "border-violet bg-violet text-white" : "border-ink/20 hover:border-violet")}>
                  {s.name}
                </button>
              ))}
              {data.simOptions.length === 0 && <p className="text-xs text-muted-foreground">You already track every suggested skill.</p>}
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="label mb-1 block">Completed projects to add</span>
                <input type="number" min={0} max={10} value={projects} onChange={e => setProjects(Math.max(0, Math.min(10, Number(e.target.value))))} className="w-full border border-input bg-paper px-3 py-2 text-sm" />
              </label>
              <label className="block">
                <span className="label mb-1 block">Compare against target</span>
                <select value={target} onChange={e => setTarget(e.target.value)} className="w-full border border-input bg-paper px-3 py-2 text-sm">
                  <option value="">Current target</option>
                  {careers.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
              </label>
            </div>
            <button
              onClick={() => simulate.mutate({ addSkills: selected, addProjects: projects, targetSlug: target || undefined })}
              disabled={simulate.isPending || (selected.length === 0 && projects === 0 && !target)}
              className="mt-5 inline-flex items-center gap-2 bg-violet px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white hover:bg-ink disabled:opacity-40">
              {simulate.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />} Run simulation
            </button>
          </div>

          <div className="border border-ink bg-ink p-5 text-paper">
            {!result ? (
              <div className="flex h-full min-h-[220px] flex-col justify-center">
                <p className="label text-paper/40">No simulation run</p>
                <p className="mt-2 text-sm text-paper/60">Results will show the before/after readiness delta, target coverage and how many opportunities move into "eligible".</p>
              </div>
            ) : (
              <>
                <div className="flex items-end justify-between">
                  <div>
                    <p className="label text-paper/40">Readiness</p>
                    <p className="font-display text-3xl font-semibold">
                      {result.before.score} <span className="text-paper/40">→</span> <span className="text-lime">{result.after.score}</span>
                    </p>
                  </div>
                  <span className={cn("font-mono text-xs", result.delta >= 0 ? "text-lime" : "text-red-400")}>{result.delta >= 0 ? "+" : ""}{result.delta}</span>
                </div>
                {result.matchAfter && (
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs"><span>Target coverage · {result.career?.name}</span><span>{result.matchBefore?.covered ?? 0} → {result.matchAfter.covered}/{result.matchAfter.total}</span></div>
                    <div className="h-2 bg-paper/15"><div className="h-full bg-lime" style={{ width: `${result.matchAfter.fit}%` }} /></div>
                  </div>
                )}
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="border border-paper/15 p-3">
                    <p className="font-mono text-[9px] uppercase text-paper/40">Eligible opportunities</p>
                    <p className="mt-1 font-display text-xl">{result.eligibleBefore} → {result.eligibleAfter}</p>
                  </div>
                  <div className="border border-paper/15 p-3">
                    <p className="font-mono text-[9px] uppercase text-paper/40">Estimated effort</p>
                    <p className="mt-1 font-display text-xl">~{result.simulatedWeeks} weeks</p>
                  </div>
                </div>
                <p className="mt-4 font-mono text-[9px] uppercase leading-relaxed tracking-[0.1em] text-paper/40">{result.disclaimer}</p>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
