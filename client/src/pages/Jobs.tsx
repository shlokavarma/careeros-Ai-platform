import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { jobBoards } from "@shared/catalog/opportunities";
import { Briefcase, ExternalLink, Loader2, Search, Sparkles } from "lucide-react";
import { useState } from "react";
import { EmptyState, InlineError, LoadingBlock, PageHeader, SectionTitle, Stamp, Tag } from "@/components/ui-kit";

type Analysis = {
  matchScore: number;
  summary: string;
  requiredSkills: string[];
  missingSkills: string[];
  qualificationGaps: string[];
  prepPlan: string[];
  questions: string[];
};

const input = "w-full border border-input bg-card px-3 py-2 text-sm outline-none focus:border-violet";

export default function Jobs() {
  const programs = trpc.opportunities.programs.useQuery();
  const analyses = trpc.jobs.analyses.useQuery();
  const [form, setForm] = useState({ role: "", company: "", jobDescription: "" });
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const analyze = trpc.jobs.analyze.useMutation({
    onSuccess: data => {
      setAnalysis(data.analysis as Analysis);
      analyses.refetch();
      setError("");
    },
    onError: e => setError(e.message),
  });

  const submit = () => {
    if (form.role.trim().length < 2) return setError("Enter the role you are targeting.");
    if (form.jobDescription.trim().length < 80) return setError("Paste at least a few lines of the job description.");
    analyze.mutate(form);
  };

  return (
    <div>
      <PageHeader
        number="07"
        kicker="Module 07 · Internships & Jobs"
        title="Match against the actual description."
        description="Paste a real posting and get a requirement-by-requirement comparison with your profile. Curated internship programmes link to their official pages — no invented listings."
        actions={<Stamp kind="live">Official sources only</Stamp>}
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
        <section>
          <SectionTitle hint="AI + keyword pass">Job description analyser</SectionTitle>
          <div className="border border-line bg-card p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="label mb-1 block">Role</span>
                <input className={input} value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} placeholder="Backend Engineering Intern" />
              </label>
              <label className="block">
                <span className="label mb-1 block">Company (optional)</span>
                <input className={input} value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} />
              </label>
            </div>
            <label className="mt-3 block">
              <span className="label mb-1 block">Job description</span>
              <textarea className={cn(input, "min-h-[200px] font-mono text-xs leading-relaxed")} value={form.jobDescription} onChange={e => setForm({ ...form, jobDescription: e.target.value })} placeholder="Paste the responsibilities, requirements and preferred qualifications here…" />
            </label>
            <InlineError message={error} />
            <button onClick={submit} disabled={analyze.isPending} className="mt-4 inline-flex items-center gap-2 bg-violet px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white hover:bg-ink disabled:opacity-60">
              {analyze.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />} Analyse match
            </button>
          </div>

          {analysis && (
            <div className="mt-4 border border-line bg-card p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="label">Match assessment</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{analysis.summary}</p>
                </div>
                <div className="text-right">
                  <p className="font-display text-3xl font-semibold text-violet">{analysis.matchScore}%</p>
                  <p className="label">match</p>
                </div>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="label mb-2">Required skills detected</p>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.requiredSkills.length ? analysis.requiredSkills.map(s => <Tag key={s}>{s}</Tag>) : <span className="text-xs text-muted-foreground">None detected</span>}
                  </div>
                </div>
                <div>
                  <p className="label mb-2">Missing from your profile</p>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.missingSkills.length ? analysis.missingSkills.map(s => <Tag key={s} tone="warn">{s}</Tag>) : <span className="text-xs text-muted-foreground">No catalogued gaps</span>}
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <p className="label mb-2">Qualification checks</p>
                <ul className="space-y-1 text-sm text-muted-foreground">{analysis.qualificationGaps.map(q => <li key={q}>· {q}</li>)}</ul>
              </div>
              <div className="mt-4">
                <p className="label mb-2">Preparation plan</p>
                <ul className="space-y-1 text-sm text-muted-foreground">{analysis.prepPlan.map(p => <li key={p}>· {p}</li>)}</ul>
              </div>
              <div className="mt-4 border-l-2 border-violet/50 pl-3">
                <p className="label mb-1">Likely questions</p>
                <ul className="space-y-1 text-sm text-muted-foreground">{analysis.questions.map(q => <li key={q}>· {q}</li>)}</ul>
              </div>
              <p className="mt-4 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Keyword and AI assessment · not a prediction of selection</p>
            </div>
          )}

          {analyses.data && analyses.data.length > 0 && (
            <div className="mt-6">
              <SectionTitle hint="history">Previous analyses</SectionTitle>
              <ul className="divide-y divide-line border border-line bg-card">
                {analyses.data.slice(0, 6).map(a => (
                  <li key={a.id} className="flex items-center justify-between p-3 text-sm">
                    <div>
                      <p className="font-medium">{a.role}{a.company ? ` · ${a.company}` : ""}</p>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{new Date(a.createdAt).toLocaleDateString()}</p>
                    </div>
                    <button onClick={() => setAnalysis(a.analysis as Analysis)} className="font-mono text-[10px] uppercase tracking-wider text-violet">View {a.matchScore}%</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="space-y-8">
          <div>
            <SectionTitle hint="curated">Internship programmes</SectionTitle>
            {programs.isLoading ? <LoadingBlock /> : (
              <div className="space-y-3">
                {(programs.data ?? []).map(p => (
                  <article key={p.slug} className={cn("border bg-card p-4", p.eligible === false ? "border-line opacity-70" : "border-line")}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="label">{p.organization}</p>
                        <h3 className="mt-1 font-display text-base font-semibold">{p.title}</h3>
                      </div>
                      {p.eligible === true && <Tag tone="lime">Level matches</Tag>}
                      {p.eligible === false && <Tag tone="neutral">Different level</Tag>}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{p.summary}</p>
                    <p className="mt-2 text-xs text-muted-foreground"><span className="font-mono text-[10px] uppercase tracking-wider">Cycle · </span>{p.cycle}</p>
                    <p className="mt-1 text-xs text-muted-foreground"><span className="font-mono text-[10px] uppercase tracking-wider">Pay · </span>{p.paid} · {p.location}</p>
                    <a href={p.sourceUrl} target="_blank" rel="noreferrer noopener" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-violet">
                      Official programme page <ExternalLink className="h-3 w-3" />
                    </a>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div>
            <SectionTitle hint="live listings">Where to search</SectionTitle>
            <div className="border border-line bg-card">
              {jobBoards.map(b => (
                <a key={b.name} href={b.url} target="_blank" rel="noreferrer noopener" className="flex items-start justify-between gap-3 border-b border-line p-3 text-sm last:border-0 hover:bg-paper">
                  <div>
                    <p className="font-medium">{b.name}</p>
                    <p className="text-xs text-muted-foreground">{b.note}</p>
                  </div>
                  <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-violet" />
                </a>
              ))}
            </div>
            <p className="mt-2 font-mono text-[10px] uppercase leading-relaxed tracking-[0.1em] text-muted-foreground">
              Listings change daily, so CareerOS links to the boards instead of copying stale postings. Paste any description above to analyse it.
            </p>
          </div>
        </section>
      </div>

      {!programs.isLoading && (programs.data ?? []).length === 0 && (
        <EmptyState icon={<Briefcase className="h-6 w-6" />} title="No programmes available" body="The internship catalogue could not be loaded." />
      )}
      <p className="mt-6 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        <Sparkles className="h-3 w-3" /> Analysis uses your stored profile — update it before comparing.
      </p>
    </div>
  );
}
