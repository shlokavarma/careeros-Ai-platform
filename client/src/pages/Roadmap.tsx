import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { Check, Loader2, Map, RefreshCw, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { EmptyState, ErrorBlock, LoadingBlock, Meter, PageHeader, Stamp, Tag } from "@/components/ui-kit";

const STAGES = [
  { key: "beginner", label: "Beginner", note: "Foundations and first evidence" },
  { key: "intermediate", label: "Intermediate", note: "Depth and portfolio-grade work" },
  { key: "advanced", label: "Advanced", note: "Specialisation and application readiness" },
] as const;

export default function Roadmap() {
  const query = trpc.roadmap.get.useQuery();
  const profileQuery = trpc.profile.get.useQuery();
  const utils = trpc.useUtils();
  const generate = trpc.roadmap.generate.useMutation({
    onSuccess: async () => {
      await utils.roadmap.get.invalidate();
      await utils.dashboard.summary.invalidate();
      await utils.twin.snapshot.invalidate();
    },
  });
  const toggle = trpc.roadmap.toggle.useMutation({
    onSuccess: async () => {
      await utils.roadmap.get.invalidate();
      await utils.dashboard.summary.invalidate();
    },
  });

  if (query.isLoading) return <LoadingBlock label="Loading roadmap" />;
  if (query.error) return <ErrorBlock message={query.error.message} onRetry={() => query.refetch()} />;
  const { roadmap, milestones, progress } = query.data!;
  const target = profileQuery.data?.profile?.targetCareerTitle;

  return (
    <div>
      <PageHeader
        number="02"
        kicker="Module 02 · Roadmap"
        title="A plan that reacts to your progress."
        description="Staged milestones ordered by week, generated from your target career and current gaps. Completing work updates the twin, readiness index and agent context."
        actions={
          <button
            onClick={() => generate.mutate()}
            disabled={generate.isPending}
            className="inline-flex items-center gap-2 bg-violet px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white hover:bg-ink disabled:opacity-60">
            {generate.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : roadmap ? <RefreshCw className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
            {roadmap ? "Regenerate" : "Generate roadmap"}
          </button>
        }
      />

      {generate.error && <p className="mb-4 border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{generate.error.message}</p>}

      {!roadmap ? (
        <EmptyState
          icon={<Map className="h-6 w-6" />}
          title={target ? `No roadmap for ${target} yet` : "Set a target career first"}
          body={
            target
              ? "Generate a staged plan from your current skill gaps. It takes your weekly availability into account and can be regenerated at any time."
              : "The roadmap is built around a target career. Choose one in your profile, then generate the plan."
          }
          action={
            target ? (
              <button onClick={() => generate.mutate()} disabled={generate.isPending} className="inline-flex items-center gap-2 bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper hover:bg-violet">
                {generate.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />} Generate now
              </button>
            ) : (
              <Link href="/app/profile" className="inline-flex items-center gap-2 bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper hover:bg-violet">
                Edit profile
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-8">
          <div className="border border-ink bg-ink p-6 text-paper">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Stamp kind="ai"><Sparkles className="h-3 w-3" /> AI-assisted plan</Stamp>
                  <span className="stamp border-paper/20 text-paper/60">{roadmap.careerSlug.replace(/-/g, " ")}</span>
                </div>
                <h2 className="mt-3 font-display text-2xl font-semibold">{roadmap.title}</h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper/60">{roadmap.summary}</p>
              </div>
              <div className="min-w-[140px]">
                <p className="font-mono text-[10px] uppercase tracking-wider text-paper/50">Progress</p>
                <p className="font-display text-4xl font-semibold">{progress}%</p>
                <div className="mt-2 h-1.5 bg-paper/15">
                  <div className="h-full bg-lime transition-all" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-1 font-mono text-[10px] text-paper/50">{milestones.filter(m => m.status === "done").length}/{milestones.length} milestones</p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {STAGES.map((stage, stageIndex) => {
              const items = milestones.filter(m => m.stage === stage.key);
              const done = items.filter(m => m.status === "done").length;
              return (
                <section key={stage.key} className="border border-line bg-card">
                  <div className="border-b border-line p-4">
                    <div className="flex items-center justify-between">
                      <p className="label">Stage 0{stageIndex + 1}</p>
                      <span className="font-mono text-[10px] text-muted-foreground">{done}/{items.length}</span>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-semibold">{stage.label}</h3>
                    <p className="text-xs text-muted-foreground">{stage.note}</p>
                    <Meter value={items.length ? (done / items.length) * 100 : 0} className="mt-3" />
                  </div>
                  <ul className="divide-y divide-line">
                    {items.length === 0 && <li className="p-4 text-sm text-muted-foreground">No milestones at this stage yet.</li>}
                    {items.map(item => (
                      <li key={item.id} className="flex gap-3 p-4">
                        <button
                          onClick={() => toggle.mutate({ milestoneId: item.id, done: item.status !== "done" })}
                          aria-label={item.status === "done" ? `Mark ${item.title} incomplete` : `Complete ${item.title}`}
                          className={cn(
                            "mt-0.5 grid h-5 w-5 shrink-0 place-items-center border transition-colors",
                            item.status === "done" ? "border-violet bg-violet text-white" : "border-ink/30 hover:border-violet",
                          )}>
                          {item.status === "done" && <Check className="h-3.5 w-3.5" />}
                        </button>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={cn("text-sm font-medium", item.status === "done" && "text-muted-foreground line-through")}>{item.title}</span>
                            <Tag tone={item.type === "project" ? "violet" : item.type === "certification" ? "lime" : "neutral"}>{item.type}</Tag>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
                          <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/70">Week {item.week}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          <p className="font-mono text-[10px] uppercase leading-relaxed tracking-[0.12em] text-muted-foreground">
            Plans are AI-assisted and based on your profile at generation time. Regenerate after significant changes. Completing milestones builds evidence — it does not guarantee an offer.
          </p>
        </div>
      )}
    </div>
  );
}
