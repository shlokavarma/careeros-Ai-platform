import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { BadgeCheck, CalendarClock, ExternalLink, MapPin, Search, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import { EmptyState, ErrorBlock, LoadingBlock, PageHeader, Stamp, Tag } from "@/components/ui-kit";

const TYPES = ["all", "hackathon", "scholarship", "competition", "program", "certification", "training", "event", "challenge"] as const;
type Filter = (typeof TYPES)[number];

export default function Opportunities() {
  const query = trpc.opportunities.list.useQuery();
  const utils = trpc.useUtils();
  const [type, setType] = useState<Filter>("all");
  const [eligibility, setEligibility] = useState("all");
  const [search, setSearch] = useState("");
  const track = trpc.opportunities.track.useMutation({ onSuccess: () => utils.opportunities.list.invalidate() });
  const untrack = trpc.opportunities.untrack.useMutation({ onSuccess: () => utils.opportunities.list.invalidate() });

  const items = useMemo(() => {
    const list = query.data ?? [];
    return list.filter(o => {
      if (type !== "all" && o.type !== type) return false;
      if (eligibility !== "all" && o.eligibilityCheck.verdict !== eligibility) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return o.title.toLowerCase().includes(q) || o.organization.toLowerCase().includes(q) || o.requiredSkillNames.some(s => s.toLowerCase().includes(q));
      }
      return true;
    }).sort((a, b) => b.matchScore - a.matchScore);
  }, [query.data, type, eligibility, search]);

  if (query.isLoading) return <LoadingBlock label="Loading opportunities" />;
  if (query.error) return <ErrorBlock message={query.error.message} onRetry={() => query.refetch()} />;

  return (
    <div>
      <PageHeader
        number="05"
        kicker="Module 05 · Opportunities"
        title="Real programmes. Honest eligibility."
        description="A curated catalogue of real hackathons, scholarships and programmes, each with an official source and review date. Match scores use your education level and tracked skills — not wishful thinking."
        actions={<Stamp kind="live"><BadgeCheck className="h-3 w-3" /> Sources checked</Stamp>}
      />

      <div className="mb-6 grid gap-3 border border-line bg-card p-4 md:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search title, organisation or skill"
            className="w-full border border-input bg-paper py-2 pl-9 pr-3 text-sm outline-none focus:border-violet"
          />
        </div>
        <select value={type} onChange={e => setType(e.target.value as Filter)} className="border border-input bg-paper px-3 py-2 font-mono text-[10px] uppercase tracking-wider">
          {TYPES.map(t => <option key={t} value={t}>{t === "all" ? "All types" : t}</option>)}
        </select>
        <select value={eligibility} onChange={e => setEligibility(e.target.value)} className="border border-input bg-paper px-3 py-2 font-mono text-[10px] uppercase tracking-wider">
          <option value="all">All eligibility</option>
          <option value="eligible">Eligible</option>
          <option value="not_yet">Not yet eligible</option>
          <option value="unclear">Unclear</option>
        </select>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <p className="label">{items.length} opportunities</p>
        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Sorted by match</p>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={<Trophy className="h-6 w-6" />} title="Nothing matches those filters" body="Try a different type or clear the search. The catalogue only includes programmes with official sources." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map(op => (
            <article key={op.slug} className="flex flex-col border border-line bg-card">
              <div className="flex-1 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Tag tone="violet">{op.type}</Tag>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{op.organization}</span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-semibold leading-snug">{op.title}</h3>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-2xl font-semibold text-violet">{op.matchScore}%</p>
                    <p className="label">match</p>
                  </div>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{op.summary}</p>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {op.location}</span>
                  <span className="inline-flex items-center gap-1"><CalendarClock className="h-3 w-3" /> {op.cycle}</span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {op.requiredSkillNames.length === 0 && <Tag tone="neutral">No specific skills listed</Tag>}
                  {op.requiredSkills.map((slug, i) => (
                    <Tag key={slug} tone={op.eligibilityCheck.matchedSkills.includes(slug) ? "lime" : "neutral"}>
                      {op.requiredSkillNames[i] ?? slug}
                    </Tag>
                  ))}
                </div>

                <div className={cn("mt-4 border-l-2 pl-3 text-xs", op.eligibilityCheck.verdict === "eligible" ? "border-green-700/50" : op.eligibilityCheck.verdict === "not_yet" ? "border-amber-600/50" : "border-ink/20")}>
                  <p className="font-mono text-[10px] uppercase tracking-wider">
                    {op.eligibilityCheck.verdict === "eligible" ? "Eligible on listed criteria" : op.eligibilityCheck.verdict === "not_yet" ? "Not yet eligible" : "Eligibility unclear"}
                  </p>
                  <p className="mt-1 text-muted-foreground">{op.eligibilityCheck.reason}</p>
                  {op.eligibilityCheck.missingSkills.length > 0 && (
                    <p className="mt-1 text-muted-foreground">Missing skills: {op.eligibilityCheck.missingSkills.map(s => s.replace(/-/g, " ")).join(", ")}.</p>
                  )}
                </div>

                <details className="mt-3">
                  <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Published criteria</summary>
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                    {op.eligibility.map(item => <li key={item}>· {item}</li>)}
                    {op.deadlineNote && <li>{op.deadlineNote}</li>}
                    <li>Education levels: {op.educationLevels.map(l => l.replace("_", " ")).join(", ")}.</li>
                    <li>Verify all conditions on the official page before applying.</li>
                  </ul>
                </details>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper px-5 py-3">
                <a href={op.sourceUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-xs font-medium text-violet">
                  {op.sourceName} <ExternalLink className="h-3 w-3" />
                </a>
                <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Reviewed {op.verifiedAt}</span>
                <select
                  value={op.tracking?.status ?? ""}
                  onChange={e => {
                    const value = e.target.value;
                    if (!value) untrack.mutate({ opportunitySlug: op.slug });
                    else track.mutate({ opportunitySlug: op.slug, status: value as "saved", notes: op.tracking?.notes ?? "" });
                  }}
                  className="border border-line bg-card px-2 py-1 font-mono text-[10px] uppercase tracking-wider">
                  <option value="">Not tracking</option>
                  <option value="saved">Saved</option>
                  <option value="applied">Applied</option>
                  <option value="interviewing">Interviewing</option>
                  <option value="accepted">Accepted</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="mt-8 max-w-3xl font-mono text-[10px] uppercase leading-relaxed tracking-[0.12em] text-muted-foreground">
        Cycle windows are indicative and change yearly. Deadlines are confirmed only on the official page — CareerOS does not invent dates. Match scores reflect listed skills and education level, not selection odds.
      </p>
    </div>
  );
}
