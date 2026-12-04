import { trpc } from "@/lib/trpc";
import { careers } from "@shared/catalog/careers";
import { ExternalLink, GitCompareArrows, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { EmptyState, ErrorBlock, LoadingBlock, Meter, PageHeader, SectionTitle, Stamp, Tag } from "@/components/ui-kit";

export default function Gap() {
  const profileQuery = trpc.profile.get.useQuery();
  const [slug, setSlug] = useState("");
  useEffect(() => {
    const target = profileQuery.data?.profile?.targetCareerSlug;
    if (target && !slug) setSlug(target);
  }, [profileQuery.data, slug]);
  const gap = trpc.twin.gapFor.useQuery({ careerSlug: slug }, { enabled: Boolean(slug) });

  if (profileQuery.isLoading) return <LoadingBlock label="Loading profile" />;
  if (profileQuery.error) return <ErrorBlock message={profileQuery.error.message} onRetry={() => profileQuery.refetch()} />;

  const clusters = new Map<string, typeof careers>();
  for (const c of careers) clusters.set(c.cluster, [...(clusters.get(c.cluster) ?? []), c]);
  const data = gap.data;

  return (
    <div>
      <PageHeader
        number="G"
        kicker="Career gap simulator"
        title="Compare yourself to any career."
        description="Pick a target — any target — and see exactly which requirements you meet, which you miss, and what to do first. Weighted by how central each skill is to the role."
        actions={<Stamp kind="live">Deterministic scoring</Stamp>}
      />

      <div className="mb-6 flex flex-wrap items-center gap-3 border border-line bg-card p-4">
        <label className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground" htmlFor="career">Target career</label>
        <select id="career" value={slug} onChange={e => setSlug(e.target.value)} className="min-w-[260px] border border-input bg-paper px-3 py-2 text-sm">
          <option value="">Select a career…</option>
          {[...clusters.entries()].map(([cluster, list]) => (
            <optgroup key={cluster} label={cluster}>
              {list.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </optgroup>
          ))}
        </select>
        {data && (
          <span className="ml-auto font-display text-2xl font-semibold text-violet">{data.match.fit}% <span className="text-sm font-normal text-muted-foreground">current fit</span></span>
        )}
      </div>

      {!slug ? (
        <EmptyState icon={<GitCompareArrows className="h-6 w-6" />} title="Choose a career to compare" body="Every comparison uses your stored profile and skills. Change target as often as you like." />
      ) : gap.isLoading ? (
        <LoadingBlock label="Comparing requirements" />
      ) : gap.error ? (
        <ErrorBlock message={gap.error.message} onRetry={() => gap.refetch()} />
      ) : !data ? (
        <EmptyState title="Career not found" body="That career is not in the catalogue." />
      ) : (
        <div className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="border border-ink bg-ink p-6 text-paper">
              <p className="label text-paper/50">{data.career.cluster}</p>
              <h2 className="mt-1 font-display text-3xl font-semibold">{data.career.name}</h2>
              <p className="mt-2 text-sm text-paper/60">{data.career.summary}</p>
              <div className="mt-5">
                <div className="mb-1 flex justify-between text-xs"><span>Core skill coverage</span><span>{data.match.covered}/{data.match.total}</span></div>
                <div className="h-2 bg-paper/15"><div className="h-full bg-lime" style={{ width: `${data.match.fit}%` }} /></div>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="label text-paper/40">You already match</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {data.match.matched.length ? data.match.matched.map(s => <span key={s.slug} className="border border-lime/40 bg-lime/15 px-1.5 py-0.5 text-[11px]">{s.name}</span>) : <span className="text-xs text-paper/50">None yet</span>}
                  </div>
                </div>
                <div>
                  <p className="label text-paper/40">Estimated effort</p>
                  <p className="mt-1 font-display text-2xl">{data.weeksEstimate} weeks</p>
                  <p className="text-[11px] text-paper/50">At your stated weekly hours — a rough estimate, not a deadline.</p>
                </div>
              </div>
            </div>

            <div className="border border-line bg-card p-6">
              <SectionTitle hint="published criteria">What the role expects</SectionTitle>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {data.career.qualifications.map(q => <li key={q} className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 bg-violet" />{q}</li>)}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">{data.career.education}</p>
              <div className="mt-4 border-t border-line pt-3">
                <p className="label mb-2">Responsibilities</p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {data.career.responsibilities.map(r => <li key={r}>· {r}</li>)}
                </ul>
              </div>
            </div>
          </div>

          <div>
            <SectionTitle hint="highest weight first">Missing requirements</SectionTitle>
            {data.gaps.length === 0 ? (
              <div className="border border-line bg-card p-6">
                <p className="font-display text-lg font-semibold">No core gaps detected.</p>
                <p className="mt-1 text-sm text-muted-foreground">Move to evidence: ship a project, run interviews, and add certifications if the role requires them.</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {data.gaps.map(g => (
                  <article key={g.slug} className="border border-line bg-card p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-semibold">{g.name}</h3>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {g.prerequisites.length ? `Prerequisites: ${g.prerequisites.join(", ")}` : "No prerequisites"}
                        </p>
                      </div>
                      <Tag tone={g.priority === "critical" ? "violet" : g.priority === "important" ? "lime" : "neutral"}>{g.priority}</Tag>
                    </div>
                    <div className="mt-3">
                      <p className="label mb-1">Learn</p>
                      <ul className="space-y-1">
                        {g.resources.map(r => (
                          <li key={r.url}>
                            <a href={r.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-xs text-violet hover:underline">
                              {r.title} <ExternalLink className="h-3 w-3" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                    {g.projectIdeas.length > 0 && (
                      <div className="mt-3 border-t border-line pt-2">
                        <p className="label mb-1">Prove it</p>
                        <p className="text-xs text-muted-foreground">{g.projectIdeas[0]}</p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>

          {data.preferredMissing.length > 0 && (
            <div className="border border-line bg-paper p-5">
              <p className="label mb-2">Preferred (not required)</p>
              <div className="flex flex-wrap gap-1.5">{data.preferredMissing.map(s => <Tag key={s}>{s}</Tag>)}</div>
              <p className="mt-2 text-xs text-muted-foreground">These strengthen an application but are usually not hard filters. Check the specific posting.</p>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <Link href="/app/roadmap" className="inline-flex items-center gap-2 bg-violet px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white hover:bg-ink">Build a roadmap for this</Link>
            <Link href="/app/twin" className="inline-flex items-center gap-2 border border-ink px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] hover:bg-ink hover:text-paper">Simulate the decision</Link>
          </div>
          {!data.profileReady && <p className="text-sm text-muted-foreground">Complete your profile for a meaningful comparison.</p>}
          {gap.isFetching && <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" /> Updating</p>}
        </div>
      )}
    </div>
  );
}
