import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { careers, careerBySlug } from "@shared/catalog/careers";
import { alternativePaths, industries, myths } from "@shared/catalog/exploration";
import { skills, skillName } from "@shared/catalog/skills";
import { BookOpen, Check, ExternalLink, Flame, Search, ShieldAlert, Sparkles, Swords, Telescope, X } from "lucide-react";
import { useMemo, useState } from "react";
import { EmptyState, ErrorBlock, LoadingBlock, PageHeader, SectionTitle, Stamp, Tag } from "@/components/ui-kit";

const TABS = [
  { id: "skills", label: "Skills" },
  { id: "industries", label: "Industries" },
  { id: "myths", label: "Myth Buster" },
  { id: "battles", label: "Myth Battles" },
  { id: "emerging", label: "Emerging" },
  { id: "paths", label: "Alternative paths" },
  { id: "day", label: "Day in the life" },
  { id: "hidden", label: "Hidden careers" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const difficultyLabel = ["", "Foundation", "Intermediate", "Advanced"];

export default function Explore() {
  const [tab, setTab] = useState<TabId>("skills");

  return (
    <div>
      <PageHeader
        number="E"
        kicker="Exploration ecosystem"
        title="Widen the map before you narrow it."
        description="Eight lenses on the world of work: skills, industries, myths, emerging roles, non-linear paths, real daily routines and careers you have probably never heard of."
        actions={<Stamp kind="live">Sources linked</Stamp>}
      />

      <div className="mb-8 flex flex-wrap gap-1 border-b border-line pb-px">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors",
              tab === t.id ? "border-violet text-ink" : "border-transparent text-muted-foreground hover:text-ink",
            )}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "skills" && <SkillExplorer />}
      {tab === "industries" && <IndustryExplorer />}
      {tab === "myths" && <MythBuster />}
      {tab === "battles" && <MythBattles />}
      {tab === "emerging" && <EmergingCareers />}
      {tab === "paths" && <AlternativePaths />}
      {tab === "day" && <DayInLife />}
      {tab === "hidden" && <HiddenCareers />}
    </div>
  );
}

function SkillExplorer() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<string | null>(null);
  const categories = useMemo(() => ["All", ...new Set(skills.map(s => s.category))], []);
  const filtered = skills.filter(
    s =>
      (category === "All" || s.category === category) &&
      (query.trim() === "" ||
        s.name.toLowerCase().includes(query.toLowerCase()) ||
        s.description.toLowerCase().includes(query.toLowerCase()) ||
        s.careers.some(c => c.toLowerCase().includes(query.toLowerCase()))),
  );
  const skill = selected ? skills.find(s => s.slug === selected) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div>
        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search skills, careers or concepts" className="w-full border border-input bg-card py-2.5 pl-9 pr-3 text-sm outline-none focus:border-violet" />
          </div>
          <select value={category} onChange={e => setCategory(e.target.value)} className="border border-input bg-card px-3 py-2.5 text-sm">
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <p className="label mb-3">{filtered.length} skills</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {filtered.map(s => (
            <button key={s.slug} onClick={() => setSelected(s.slug)} className={cn("border p-3 text-left transition-colors", selected === s.slug ? "border-violet bg-violet/5" : "border-line bg-card hover:border-ink/40")}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-medium">{s.name}</span>
                <span className="font-mono text-[9px] uppercase text-muted-foreground">{difficultyLabel[s.difficulty]}</span>
              </div>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{s.description}</p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-violet">{s.category}</p>
            </button>
          ))}
        </div>
        {filtered.length === 0 && <EmptyState title="No skills match" body="Try a broader search term or reset the category." />}
      </div>

      <aside className="lg:sticky lg:top-20 lg:self-start">
        {!skill ? (
          <div className="border border-dashed border-ink/25 p-6 text-sm text-muted-foreground">Select a skill to see prerequisites, resources and project ideas.</div>
        ) : (
          <div className="border border-ink bg-card p-5">
            <p className="label">{skill.category} · {difficultyLabel[skill.difficulty]}</p>
            <h3 className="mt-1 font-display text-xl font-semibold">{skill.name}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{skill.description}</p>
            {skill.prerequisites.length > 0 && (
              <div className="mt-4">
                <p className="label mb-1">Learn after</p>
                <div className="flex flex-wrap gap-1">{skill.prerequisites.map(p => <Tag key={p}>{skillName(p)}</Tag>)}</div>
              </div>
            )}
            <div className="mt-4">
              <p className="label mb-1">Resources</p>
              <ul className="space-y-1.5">
                {skill.resources.map(r => (
                  <li key={r.url}>
                    <a href={r.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-xs text-violet hover:underline">
                      {r.title} · {r.provider} {r.free && <span className="text-[9px] uppercase text-muted-foreground">free</span>}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-4">
              <p className="label mb-1">Practice ideas</p>
              <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">{skill.projectIdeas.map(p => <li key={p}>{p}</li>)}</ul>
            </div>
            <div className="mt-4 border-t border-line pt-3">
              <p className="label mb-1">Used in</p>
              <div className="flex flex-wrap gap-1">{skill.careers.slice(0, 8).map(c => <Tag key={c} tone="lime">{c}</Tag>)}</div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

function IndustryExplorer() {
  const [slug, setSlug] = useState(industries[0].slug);
  const industry = industries.find(i => i.slug === slug) ?? industries[0];
  return (
    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
      <div className="flex gap-1 overflow-x-auto md:flex-col">
        {industries.map(i => (
          <button key={i.slug} onClick={() => setSlug(i.slug)} className={cn("whitespace-nowrap border-l-2 px-3 py-2 text-left text-sm", slug === i.slug ? "border-violet bg-violet/5 font-medium" : "border-transparent text-muted-foreground hover:text-ink")}>
            {i.name}
          </button>
        ))}
      </div>
      <div className="border border-line bg-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold">{industry.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{industry.blurb}</p>
          </div>
          <a href={industry.sourceUrl} target="_blank" rel="noreferrer noopener" className="inline-flex shrink-0 items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-violet">Source <ExternalLink className="h-3 w-3" /></a>
        </div>
        <p className="mt-4 border-l-2 border-violet/40 pl-3 text-sm">{industry.whatTheyDo}</p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="label mb-1">Typical roles</p>
            <ul className="space-y-0.5 text-sm text-muted-foreground">{industry.roles.map(r => <li key={r}>· {r}</li>)}</ul>
          </div>
          <div>
            <p className="label mb-1">Core skills</p>
            <div className="flex flex-wrap gap-1">{industry.skills.map(s => <Tag key={s} tone="violet">{skillName(s)}</Tag>)}</div>
          </div>
          <div>
            <p className="label mb-1">Where the work is</p>
            <ul className="space-y-0.5 text-sm text-muted-foreground">{industry.opportunities.map(o => <li key={o}>· {o}</li>)}</ul>
          </div>
          <div>
            <p className="label mb-1">Hard parts</p>
            <ul className="space-y-0.5 text-sm text-muted-foreground">{industry.challenges.map(o => <li key={o}>· {o}</li>)}</ul>
          </div>
        </div>
        <div className="mt-5 border-t border-line pt-4">
          <p className="label mb-2">Directions to watch</p>
          <div className="flex flex-wrap gap-1.5">{industry.trends.map(t => <Tag key={t} tone="lime">{t}</Tag>)}</div>
          <p className="mt-3 text-xs text-muted-foreground">Qualification norms: {industry.qualifications}</p>
        </div>
      </div>
    </div>
  );
}

function MythBuster() {
  return (
    <div>
      <p className="mb-5 max-w-3xl text-sm text-muted-foreground">
        Each claim below is an opinion or generalisation you will hear from peers, seniors and the internet — not a verified fact. We pair it with a more accurate reading and link the sources so you can check.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {myths.map(m => (
          <article key={m.id} className="border border-line bg-card p-5">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber-600" />
              <span className="label">Myth</span>
            </div>
            <h3 className="mt-2 font-display text-lg font-semibold leading-snug">"{m.myth}"</h3>
            <div className="mt-3 border-l-2 border-violet pl-3">
              <p className="font-mono text-[9px] uppercase tracking-wider text-violet">Reality</p>
              <p className="mt-1 text-sm">{m.reality}</p>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{m.explanation}</p>
            <p className="mt-3 text-xs"><span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Try this · </span>{m.action}</p>
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-line pt-2">
              {m.sources.map(s => (
                <a key={s.url} href={s.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-[11px] text-violet hover:underline">
                  {s.label} <ExternalLink className="h-2.5 w-2.5" />
                </a>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

type BattleCard = { id: string; statement: string; isMyth: boolean; explanation: string; sources: { label: string; url: string }[] };

function MythBattles() {
  const deck = useMemo<BattleCard[]>(() => {
    const cards: BattleCard[] = [];
    myths.forEach(m => {
      cards.push({ id: `${m.id}-myth`, statement: m.myth, isMyth: true, explanation: m.reality, sources: m.sources });
      cards.push({ id: `${m.id}-fact`, statement: m.reality, isMyth: false, explanation: m.explanation, sources: m.sources });
    });
    return cards.sort(() => Math.random() - 0.5);
  }, []);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<"myth" | "fact" | null>(null);
  const [score, setScore] = useState({ right: 0, wrong: 0 });
  const [finished, setFinished] = useState(false);
  const card = deck[index];

  const answer = (pick: "myth" | "fact") => {
    if (choice) return;
    setChoice(pick);
    setScore(s => ({ ...s, [pick === (card.isMyth ? "myth" : "fact") ? "right" : "wrong"]: s[pick === (card.isMyth ? "myth" : "fact") ? "right" : "wrong"] + 1 }));
  };

  const next = () => {
    if (index + 1 >= Math.min(deck.length, 12)) {
      setFinished(true);
      return;
    }
    setIndex(i => i + 1);
    setChoice(null);
  };

  if (finished) {
    return (
      <div className="mx-auto max-w-xl border border-ink bg-ink p-8 text-paper">
        <Swords className="h-6 w-6 text-lime" />
        <h2 className="mt-3 font-display text-3xl font-semibold">{score.right}/{score.right + score.wrong} correct</h2>
        <p className="mt-2 text-sm text-paper/60">
          You classified claims as myth or supported statement. Each card links to its source — the point is to check claims, not to trust either version by default.
        </p>
        <button onClick={() => { setIndex(0); setChoice(null); setScore({ right: 0, wrong: 0 }); setFinished(false); }} className="mt-6 bg-lime px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink">Play again</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between">
        <p className="label">Card {index + 1} of 12</p>
        <div className="flex gap-4 font-mono text-[10px] uppercase tracking-wider">
          <span className="text-emerald-700">{score.right} right</span>
          <span className="text-destructive">{score.wrong} wrong</span>
        </div>
      </div>
      <div className="border border-ink bg-card p-8">
        <p className="label mb-3">Statement</p>
        <p className="min-h-[90px] font-display text-2xl font-medium leading-snug">"{card.statement}"</p>
        {!choice ? (
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button onClick={() => answer("myth")} className="border border-amber-600/40 bg-amber-500/10 px-4 py-4 font-mono text-xs uppercase tracking-[0.14em] text-amber-800 hover:bg-amber-500/20">
              <ShieldAlert className="mx-auto mb-2 h-5 w-5" /> Myth
            </button>
            <button onClick={() => answer("fact")} className="border border-emerald-600/40 bg-emerald-500/10 px-4 py-4 font-mono text-xs uppercase tracking-[0.14em] text-emerald-800 hover:bg-emerald-500/20">
              <Check className="mx-auto mb-2 h-5 w-5" /> Supported
            </button>
          </div>
        ) : (
          <div className="mt-6 rise">
            <div className={cn("flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider", (choice === "myth") === card.isMyth ? "text-emerald-700" : "text-destructive")}>
              {(choice === "myth") === card.isMyth ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
              {(choice === "myth") === card.isMyth ? "Correct" : "Not quite"} · this is {card.isMyth ? "a myth" : "supported by the linked sources"}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{card.explanation}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {card.sources.map(s => (
                <a key={s.url} href={s.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-xs text-violet hover:underline">{s.label} <ExternalLink className="h-3 w-3" /></a>
              ))}
            </div>
            <button onClick={next} className="mt-5 bg-ink px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-paper hover:bg-violet">
              {index + 1 >= Math.min(deck.length, 12) ? "See result" : "Next card"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function EmergingCareers() {
  const emerging = careers.filter(c => c.emerging);
  const list = emerging.length ? emerging : careers.filter(c => ["AI", "Security", "Cloud", "Data"].includes(c.cluster)).slice(0, 8);
  return (
    <div>
      <div className="mb-5 flex items-center gap-2 text-sm text-muted-foreground">
        <Sparkles className="h-4 w-4 text-violet" />
        Roles that are growing with new technology. Titles vary by company — check postings in your region.
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {list.map(c => (
          <article key={c.slug} className="border border-line bg-card p-5">
            <div className="flex items-center justify-between">
              <Tag tone="violet">{c.cluster}</Tag>
              <a href={c.sourceUrl} target="_blank" rel="noreferrer noopener" className="text-muted-foreground hover:text-violet" title="Source"><ExternalLink className="h-3.5 w-3.5" /></a>
            </div>
            <h3 className="mt-2 font-display text-lg font-semibold">{c.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{c.summary}</p>
            <div className="mt-3 flex flex-wrap gap-1">{c.requiredSkills.slice(0, 4).map(s => <Tag key={s.slug} tone="lime">{skillName(s.slug)}</Tag>)}</div>
            <p className="mt-3 text-xs text-muted-foreground">{c.qualifications[0]}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

function AlternativePaths() {
  return (
    <div>
      <p className="mb-5 max-w-3xl text-sm text-muted-foreground">Routes that reuse what you are already learning. Transferable strengths are listed explicitly — these are hypotheses to test, not claims about local demand.</p>
      <div className="space-y-3">
        {alternativePaths.map(p => (
          <article key={p.id} className="grid gap-4 border border-line bg-card p-5 md:grid-cols-[220px_1fr]">
            <div>
              <p className="label">From {p.fromDegree}</p>
              <h3 className="mt-1 font-display text-xl font-semibold">{p.title}</h3>
              <div className="mt-2 flex flex-wrap gap-1">{p.transferable.map(t => <Tag key={t}>{t}</Tag>)}</div>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{p.summary}</p>
              <div className="mt-3">
                <p className="label mb-1">Skills to add</p>
                <div className="flex flex-wrap gap-1">{p.toLearn.map(s => <Tag key={s} tone="violet">{skillName(s)}</Tag>)}</div>
              </div>
              <p className="mt-3 border-l-2 border-lime pl-3 text-xs"><span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">First step · </span>{p.firstStep}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function DayInLife() {
  const [slug, setSlug] = useState(careers[0].slug);
  const career = careerBySlug.get(slug) ?? careers[0];
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <label className="label" htmlFor="day-career">Career</label>
        <select id="day-career" value={slug} onChange={e => setSlug(e.target.value)} className="min-w-[240px] border border-input bg-card px-3 py-2 text-sm">
          {careers.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="border border-line bg-card p-6">
          <h2 className="font-display text-2xl font-semibold">{career.name}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{career.dayInLife.rhythm}</p>
          <ol className="mt-5 border-l border-ink/20">
            {career.dayInLife.blocks.map(b => (
              <li key={b.time} className="relative pb-5 pl-6">
                <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 bg-violet" />
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{b.time}</p>
                <p className="font-medium">{b.activity}</p>
                <p className="text-sm text-muted-foreground">{b.detail}</p>
              </li>
            ))}
          </ol>
          <p className="border-t border-line pt-3 text-[11px] text-muted-foreground">An illustrative routine, not a guarantee of any employer's schedule. <a className="text-violet underline" href={career.sourceUrl} target="_blank" rel="noreferrer noopener">Check the source</a>.</p>
        </div>
        <aside className="space-y-4">
          <div className="border border-line bg-card p-5">
            <p className="label mb-2">Tools you would touch</p>
            <div className="flex flex-wrap gap-1">{career.dayInLife.tools.map(t => <Tag key={t}>{t}</Tag>)}</div>
          </div>
          <div className="border border-line bg-card p-5">
            <p className="label mb-2">Recurring hard parts</p>
            <ul className="space-y-1 text-sm text-muted-foreground">{career.dayInLife.challenges.map(c => <li key={c}>· {c}</li>)}</ul>
          </div>
          <div className="border border-line bg-card p-5">
            <p className="label mb-2">How people get here</p>
            <ul className="space-y-1 text-sm text-muted-foreground">{career.paths.map(c => <li key={c}>· {c}</li>)}</ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function HiddenCareers() {
  const mutation = trpc.exploration.hiddenCareers.useMutation();
  return (
    <div>
      <div className="border border-violet/30 bg-violet/[0.03] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2"><Telescope className="h-4 w-4 text-violet" /><p className="label">Hidden career explorer</p><Stamp kind="ai">AI-assisted</Stamp></div>
            <h2 className="mt-2 font-display text-2xl font-semibold">Roles adjacent to your profile that rarely appear on campus posters.</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Uses your degree, skills and target to suggest less-obvious real job titles, with the transferable link and a first exploratory step.</p>
          </div>
          <button onClick={() => mutation.mutate()} disabled={mutation.isPending} className="inline-flex items-center gap-2 bg-violet px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white hover:bg-ink disabled:opacity-50">
            <Sparkles className="h-3.5 w-3.5" /> {mutation.isPending ? "Exploring…" : "Find hidden careers"}
          </button>
        </div>
      </div>
      <div className="mt-6">
        {mutation.isPending && <LoadingBlock label="Mapping adjacent careers from your profile" />}
        {mutation.error && <ErrorBlock message={mutation.error.message} />}
        {mutation.data && (
          <>
            {mutation.data.aiGenerated ? <p className="mb-3 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">AI-generated suggestions — verify titles and local demand yourself</p> : <p className="mb-3 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Curated fallback list — profile required for personalisation</p>}
            <div className="grid gap-4 md:grid-cols-2">
              {mutation.data.careers.map(c => (
                <article key={c.name} className="border border-line bg-card p-5">
                  <h3 className="font-display text-lg font-semibold">{c.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{c.why}</p>
                  <div className="mt-3 flex flex-wrap gap-1">{c.skills.map(s => <Tag key={s} tone="violet">{s}</Tag>)}</div>
                  <p className="mt-3 border-l-2 border-lime pl-3 text-xs"><span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">First step · </span>{c.firstStep}</p>
                  <p className="mt-2 text-[11px] text-muted-foreground">{c.caution}</p>
                </article>
              ))}
            </div>
          </>
        )}
        {!mutation.data && !mutation.isPending && !mutation.error && (
          <EmptyState icon={<BookOpen className="h-6 w-6" />} title="Run the explorer" body="Suggestions are generated from your stored profile. Nothing is invented about salaries or demand — you get roles, the transferable link and a step to test them." />
        )}
      </div>
    </div>
  );
}
