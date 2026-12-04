import { trpc } from "@/lib/trpc";
import { ExternalLink, GraduationCap, Lock, Plus, Target } from "lucide-react";
import { Link } from "wouter";
import { EmptyState, ErrorBlock, LoadingBlock, PageHeader, SectionTitle, Stamp, Tag } from "@/components/ui-kit";

export default function Learn() {
  const query = trpc.learning.plan.useQuery();
  const utils = trpc.useUtils();
  const addSkill = trpc.profile.addSkill.useMutation({
    onSuccess: async () => {
      await utils.learning.plan.invalidate();
      await utils.profile.get.invalidate();
      await utils.twin.snapshot.invalidate();
      await utils.dashboard.summary.invalidate();
      await utils.roadmap.get.invalidate();
    },
  });

  if (query.isLoading) return <LoadingBlock label="Building your learning plan" />;
  if (query.error) return <ErrorBlock message={query.error.message} onRetry={() => query.refetch()} />;
  const { career, modules, owned } = query.data!;

  return (
    <div>
      <PageHeader
        number="03"
        kicker="Module 03 · Learn & Upskill"
        title="Close the gaps in the right order."
        description="Only the skills your target career requires. Prerequisites come first, each with free or low-cost resources and a project that proves the skill."
        actions={career ? <Stamp kind="ai">Sequenced for {career.name}</Stamp> : null}
      />

      {!career ? (
        <EmptyState
          icon={<Target className="h-6 w-6" />}
          title="Choose a target career to build a learning plan"
          body="Without a target, recommendations become generic. Set one in your profile and this page will rank the exact gaps."
          action={<Link href="/app/profile" className="inline-flex items-center gap-2 bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper hover:bg-violet">Set target career</Link>}
        />
      ) : modules.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="h-6 w-6" />}
          title="No required skills missing"
          body="Your tracked skills already cover the core list for this career. Move to depth: ship a harder project, run interviews, and collect evidence."
          action={<Link href="/app/projects" className="inline-flex items-center gap-2 bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper hover:bg-violet">Build a project</Link>}
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
          <div className="space-y-4">
            {modules.map(module => (
              <article key={module.slug} className="border border-line bg-card">
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex gap-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center border border-ink/20 font-mono text-xs">{String(module.order).padStart(2, "0")}</span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-semibold">{module.name}</h3>
                        <Tag tone={module.priority === "critical" ? "violet" : module.priority === "important" ? "lime" : "neutral"}>{module.priority}</Tag>
                        {module.blockedBy.length > 0 && (
                          <span className="inline-flex items-center gap-1 border border-amber-600/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-800">
                            <Lock className="h-3 w-3" /> Needs {module.blockedBy.join(", ")}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Required weight {module.weight}/3. {module.prerequisites.length ? `Prerequisites: ${module.prerequisites.join(", ")}.` : "No prerequisites — start now."}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => addSkill.mutate({ skillSlug: module.slug, proficiency: 2, evidence: "self_declared" })}
                    disabled={addSkill.isPending}
                    className="inline-flex shrink-0 items-center gap-1.5 border border-ink px-3 py-2 font-mono text-[10px] uppercase tracking-wider hover:bg-ink hover:text-paper disabled:opacity-50">
                    <Plus className="h-3 w-3" /> I know this
                  </button>
                </div>
                <div className="grid gap-px border-t border-line bg-line sm:grid-cols-2">
                  <div className="bg-card p-5">
                    <p className="label mb-2">Learn</p>
                    <ul className="space-y-2">
                      {module.resources.map(r => (
                        <li key={r.url}>
                          <a href={r.url} target="_blank" rel="noreferrer noopener" className="group inline-flex items-start gap-2 text-sm hover:text-violet">
                            <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            <span>
                              {r.title}
                              <span className="ml-1 text-xs text-muted-foreground">· {r.provider} · {r.free ? "free" : "paid"}</span>
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-card p-5">
                    <p className="label mb-2">Prove it</p>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      {module.projectIdeas.map(idea => (
                        <li key={idea} className="flex gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 bg-violet" /> {idea}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <aside className="space-y-6">
            <div className="border border-line bg-card p-5">
              <SectionTitle hint="already tracked">Your skills</SectionTitle>
              {owned.length === 0 ? (
                <p className="text-sm text-muted-foreground">No skills tracked yet. Add them from this page or your profile.</p>
              ) : (
                <ul className="space-y-2">
                  {owned.map(skill => (
                    <li key={skill.skillSlug} className="flex items-center justify-between border-b border-line pb-2 text-sm last:border-0">
                      <span>{skill.skillSlug.replace(/-/g, " ")}</span>
                      <span className="font-mono text-[10px] uppercase text-muted-foreground">{skill.proficiency}/5 · {skill.evidence.replace("_", " ")}</span>
                    </li>
                  ))}
                </ul>
              )}
              <Link href="/app/profile" className="mt-4 inline-block font-mono text-[10px] uppercase tracking-wider text-violet">Manage skills →</Link>
            </div>
            <div className="border border-ink bg-ink p-5 text-paper">
              <p className="label text-paper/50">Rule of thumb</p>
              <p className="mt-2 text-sm leading-relaxed text-paper/70">
                Learning without evidence is a claim. For every skill you add, attach one project or certification that proves it — the passport will separate the two.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
