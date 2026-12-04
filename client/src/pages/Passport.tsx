import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { BadgeCheck, ExternalLink, Fingerprint, Printer, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import { EmptyState, ErrorBlock, LoadingBlock, Meter, PageHeader, ScoreRing, SectionTitle, Stamp, Tag } from "@/components/ui-kit";

const evidenceLabels: Record<string, string> = {
  self_declared: "Self-declared",
  project: "Project",
  certification: "Certification",
  interview: "Interview",
  work: "Work",
};

export default function Passport() {
  const query = trpc.identity.passport.useQuery();
  if (query.isLoading) return <LoadingBlock label="Opening your passport" />;
  if (query.error) return <ErrorBlock message={query.error.message} onRetry={() => query.refetch()} />;
  const data = query.data!;

  if (!data.profile) {
    return (
      <div>
        <PageHeader number="P" kicker="Proof-of-skill passport" title="Evidence over claims." />
        <EmptyState title="Profile required" body="Your passport is assembled from your profile and tracked evidence." action={<Link href="/onboarding" className="bg-ink px-4 py-2 font-mono text-[10px] uppercase text-paper">Complete profile</Link>} />
      </div>
    );
  }

  const verified = data.entries.filter(e => e.verified);
  const selfDeclared = data.entries.filter(e => !e.verified);
  const completed = data.projects.filter(p => p.status === "completed");

  return (
    <div>
      <PageHeader
        number="P"
        kicker="Proof-of-skill passport"
        title="Skills, separated by evidence."
        description="A skill you say you have and a skill you can prove are different. This page keeps them apart, and shows exactly what backs each claim."
        actions={
          <>
            <Stamp kind="live"><ShieldCheck className="h-3 w-3" /> Evidence-linked</Stamp>
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 border border-ink px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] hover:bg-ink hover:text-paper">
              <Printer className="h-3 w-3" /> Print
            </button>
          </>
        }
      />

      <section className="border border-ink bg-card">
        <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="label">CareerOS · Skill passport</p>
            <h2 className="mt-1 font-display text-3xl font-semibold">{data.profile.fullName}</h2>
            <p className="text-sm text-muted-foreground">{data.profile.degree} · {data.profile.institution} · {data.profile.graduationYear}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Tag tone="violet">Target · {data.career?.name ?? "not set"}</Tag>
              <Tag>{verified.length} verified / {data.total} tracked</Tag>
              <Tag tone="lime">{completed.length} completed projects</Tag>
            </div>
          </div>
          <ScoreRing value={data.targetCoverage} label="target evidence" size={140} />
        </div>
        <div className="grid gap-4 border-t border-line p-6 sm:grid-cols-3">
          <div>
            <p className="label mb-1">Evidence-backed</p>
            <p className="font-display text-2xl font-semibold">{verified.length}</p>
            <Meter value={data.total ? (verified.length / data.total) * 100 : 0} className="mt-2" />
          </div>
          <div>
            <p className="label mb-1">Self-declared only</p>
            <p className="font-display text-2xl font-semibold">{selfDeclared.length}</p>
            <Meter value={data.total ? (selfDeclared.length / data.total) * 100 : 0} tone="ink" className="mt-2" />
          </div>
          <div>
            <p className="label mb-1">Target requirement coverage</p>
            <p className="font-display text-2xl font-semibold">{data.targetCoverage}%</p>
            <p className="mt-1 text-[11px] text-muted-foreground">Share of the target role's core skills with at least one evidence item.</p>
          </div>
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section>
          <SectionTitle hint="claim → proof">Verified skills</SectionTitle>
          {verified.length === 0 ? (
            <EmptyState icon={<BadgeCheck className="h-6 w-6" />} title="Nothing verified yet" body="Finish a project and tag the skills it demonstrates, add a certification, or complete an interview. Completed projects in Build & Showcase are the fastest route." action={<Link href="/app/projects" className="border border-ink px-4 py-2 font-mono text-[10px] uppercase hover:bg-ink hover:text-paper">Open projects</Link>} />
          ) : (
            <div className="divide-y divide-line border border-line bg-card">
              {verified.map(e => (
                <div key={e.slug} className="flex items-start justify-between gap-4 p-4">
                  <div>
                    <p className="font-medium">{e.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{e.evidence.join(" · ")}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{e.proficiency}/5</span>
                    <Tag tone="violet">{evidenceLabels[e.evidenceType] ?? e.evidenceType}</Tag>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-8">
            <SectionTitle hint="not yet provable">Self-declared skills</SectionTitle>
            {selfDeclared.length === 0 ? (
              <p className="border border-dashed border-ink/25 p-4 text-sm text-muted-foreground">Every tracked skill has evidence. Strong passport.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {selfDeclared.map(e => <span key={e.slug} className="border border-ink/15 bg-paper px-2 py-1 text-xs text-ink/70">{e.name} <span className="font-mono text-[9px] opacity-60">{e.proficiency}/5</span></span>)}
              </div>
            )}
            <p className="mt-2 text-[11px] text-muted-foreground">Self-declared skills are not hidden — they are just labelled honestly. Add a project that uses them to move them up.</p>
          </div>
        </section>

        <aside>
          <SectionTitle hint="completed work">Evidence inventory</SectionTitle>
          {completed.length === 0 ? (
            <div className="border border-dashed border-ink/25 p-5 text-sm text-muted-foreground">No completed projects yet. A finished, documented project is the strongest single evidence item you can produce.</div>
          ) : (
            <div className="space-y-3">
              {completed.map(p => (
                <div key={p.id} className="border border-line bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium">{p.title}</p>
                    <Tag tone="lime">{p.level}</Tag>
                  </div>
                  {p.summary && <p className="mt-1 text-xs text-muted-foreground">{p.summary}</p>}
                  <div className="mt-2 flex flex-wrap gap-1">
                    {(p.skills ?? []).map(s => <span key={s} className="border border-violet/30 bg-violet/10 px-1.5 py-0.5 text-[10px] text-violet">{s}</span>)}
                  </div>
                  <div className="mt-2 flex gap-3">
                    {p.githubUrl && <a href={p.githubUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-[11px] text-violet hover:underline">Repository <ExternalLink className="h-2.5 w-2.5" /></a>}
                    {p.demoUrl && <a href={p.demoUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-[11px] text-violet hover:underline">Demo <ExternalLink className="h-2.5 w-2.5" /></a>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {data.match && (
            <div className="mt-6 border border-ink bg-ink p-5 text-paper">
              <div className="flex items-center gap-2"><Fingerprint className="h-4 w-4 text-lime" /><p className="label text-paper/50">Twin link</p></div>
              <p className="mt-2 text-sm text-paper/70">Core skill match for {data.career?.name}: <span className="font-display text-lg text-lime">{data.match.fit}%</span> ({data.match.covered}/{data.match.total}).</p>
              <Link href="/app/twin" className="mt-3 inline-block font-mono text-[10px] uppercase tracking-wider text-lime">Open digital twin →</Link>
            </div>
          )}

          <div className={cn("mt-6 border border-line bg-paper p-4 text-[11px] leading-relaxed text-muted-foreground")}>
            This passport is a private record of claims and evidence. It is not a certification, and it does not predict hiring outcomes. Employers should verify links and artefacts directly.
          </div>
        </aside>
      </div>
    </div>
  );
}
