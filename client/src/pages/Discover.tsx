import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { assessmentQuestions, traitLabels } from "@shared/catalog/exploration";
import { ArrowLeft, ArrowRight, Compass, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "wouter";
import { EmptyState, LoadingBlock, Meter, PageHeader, SectionTitle, Stamp, Tag, Why } from "@/components/ui-kit";

interface Recommendation {
  slug: string;
  name: string;
  cluster: string;
  fit: number;
  traitFit: number;
  skillFit: number;
  why: string;
  matched: string[];
  missing: string[];
  summary: string;
}

export default function Discover() {
  const latest = trpc.discovery.latest.useQuery();
  const utils = trpc.useUtils();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<"intro" | "quiz" | "results">("intro");
  const run = trpc.discovery.run.useMutation({
    onSuccess: async () => {
      await utils.discovery.latest.invalidate();
      setMode("results");
    },
  });

  const answered = Object.keys(answers).length;
  const question = assessmentQuestions[index];
  const stored = latest.data;
  const results = (stored?.results as Recommendation[] | undefined) ?? [];
  const traits = (stored?.traits as Record<string, number> | undefined) ?? {};
  const maxTrait = Math.max(1, ...Object.values(traits));

  const traitList = useMemo(
    () => Object.entries(traits).sort((a, b) => b[1] - a[1]).map(([key, value]) => ({ key, label: traitLabels[key] ?? key, value })),
    [traits],
  );

  if (latest.isLoading) return <LoadingBlock label="Loading your assessment" />;

  return (
    <div>
      <PageHeader
        number="01"
        kicker="Module 01 · Discover"
        title="Find the work that fits how you think."
        description="Twelve questions about how you like to work — not what you already know. Results blend interest patterns with your tracked skills and explain every recommendation."
        actions={
          stored && mode === "results" ? (
            <button onClick={() => { setAnswers({}); setIndex(0); setMode("quiz"); }} className="inline-flex items-center gap-2 border border-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] hover:bg-ink hover:text-paper">
              <RotateCcw className="h-3.5 w-3.5" /> Retake
            </button>
          ) : null
        }
      />

      {mode === "intro" && !stored && (
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="border border-line bg-card p-8">
            <Stamp kind="live">12 questions · about 4 minutes</Stamp>
            <h2 className="mt-5 font-display text-3xl font-semibold leading-tight">No right answers. Just honest ones.</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              We score eight work preferences — building, analysis, protection, creation, organisation, influence, exploration and leadership —
              then compare them with how each career actually works. Your existing skills adjust the ranking, but interests lead.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                "Ranked careers with a written why",
                "Skills you already match",
                "The gaps worth closing first",
                "No personality-type box",
              ].map(item => (
                <div key={item} className="flex items-center gap-2 border border-line px-3 py-2 text-sm">
                  <span className="h-1.5 w-1.5 bg-violet" /> {item}
                </div>
              ))}
            </div>
            <button onClick={() => setMode("quiz")} className="mt-8 inline-flex items-center gap-2 bg-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.14em] text-paper hover:bg-violet">
              Begin assessment <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="border border-ink bg-ink p-8 text-paper">
            <Compass className="h-6 w-6 text-lime" />
            <p className="mt-6 font-display text-2xl font-semibold leading-snug">"What should I do with my life?" is too big. Start smaller.</p>
            <p className="mt-3 text-sm leading-relaxed text-paper/60">
              The assessment does not decide your career. It gives you three or four credible hypotheses and one small experiment for each.
              Evidence beats introspection.
            </p>
            <p className="mt-6 font-mono text-[10px] uppercase leading-relaxed tracking-[0.12em] text-paper/40">
              Your answers and results are saved to your profile so every other module can use them.
            </p>
          </div>
        </div>
      )}

      {mode === "quiz" && (
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 flex items-center justify-between">
            <span className="label">Question {index + 1} of {assessmentQuestions.length}</span>
            <span className="label">{answered} answered</span>
          </div>
          <Meter value={(answered / assessmentQuestions.length) * 100} className="mb-8 h-1" />
          <div className="border border-line bg-card p-6 md:p-8">
            <h2 className="font-display text-2xl font-semibold leading-snug">{question.prompt}</h2>
            <div className="mt-6 space-y-2">
              {question.options.map(option => {
                const selected = answers[question.id] === option.value;
                return (
                  <button
                    key={option.value}
                    onClick={() => {
                      setAnswers(prev => ({ ...prev, [question.id]: option.value }));
                      if (index < assessmentQuestions.length - 1) setTimeout(() => setIndex(i => i + 1), 120);
                    }}
                    className={cn(
                      "flex w-full items-center gap-4 border px-4 py-3.5 text-left text-sm transition-colors",
                      selected ? "border-violet bg-violet/5" : "border-line hover:border-ink/40 hover:bg-paper",
                    )}>
                    <span className={cn("grid h-6 w-6 shrink-0 place-items-center border font-mono text-[10px] uppercase", selected ? "border-violet bg-violet text-white" : "border-ink/25")}>
                      {option.value}
                    </span>
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-6 flex items-center justify-between">
            <button onClick={() => setIndex(i => Math.max(0, i - 1))} disabled={index === 0} className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground disabled:opacity-30">
              <ArrowLeft className="h-3.5 w-3.5" /> Previous
            </button>
            <div className="flex items-center gap-3">
              <button onClick={() => setIndex(i => Math.min(assessmentQuestions.length - 1, i + 1))} className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground hover:text-ink">
                Skip
              </button>
              <button
                onClick={() => run.mutate({ answers })}
                disabled={answered < assessmentQuestions.length || run.isPending}
                className="inline-flex items-center gap-2 bg-violet px-6 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-white hover:bg-ink disabled:opacity-40">
                {run.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                See results
              </button>
            </div>
          </div>
          {run.error && <p className="mt-4 text-sm text-destructive">{run.error.message}</p>}
        </div>
      )}

      {mode === "results" && stored && (
        <div className="space-y-10">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="border border-ink bg-ink p-6 text-paper">
              <Stamp kind="ai"><Sparkles className="h-3 w-3" /> AI interpretation</Stamp>
              <p className="mt-4 text-sm leading-relaxed text-paper/80">{stored.summary}</p>
              <p className="mt-4 font-mono text-[10px] uppercase leading-relaxed tracking-[0.12em] text-paper/40">
                Generated from your answers and profile. Treat it as a hypothesis.
              </p>
            </div>
            <div className="border border-line bg-card p-6">
              <SectionTitle hint="0–100 preference strength">Work preference profile</SectionTitle>
              <div className="space-y-3">
                {traitList.map(trait => (
                  <div key={trait.key}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium">{trait.label}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">{trait.value}</span>
                    </div>
                    <Meter value={(trait.value / maxTrait) * 100} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <SectionTitle hint="interests + skills">Recommended directions</SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              {results.map((rec, i) => (
                <div key={rec.slug} className="relative border border-line bg-card p-5">
                  <span className="absolute right-4 top-4 font-display text-3xl font-semibold text-violet">{rec.fit}%</span>
                  <p className="label">{String(i + 1).padStart(2, "0")} · {rec.cluster}</p>
                  <h3 className="mt-1 pr-16 font-display text-xl font-semibold">{rec.name}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{rec.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {rec.matched.slice(0, 4).map(s => <Tag key={s} tone="lime">{s}</Tag>)}
                    {rec.missing.slice(0, 3).map(s => <Tag key={s} tone="neutral">{s} · gap</Tag>)}
                  </div>
                  <Why>{rec.why}</Why>
                  <div className="mt-4 flex items-center gap-4 border-t border-line pt-3">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Interest {rec.traitFit}%</span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Skill {rec.skillFit}%</span>
                    <Link href="/app/gap" className="ml-auto font-mono text-[10px] uppercase tracking-wider text-violet">Compare gaps →</Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {mode === "intro" && stored && (
        <div className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="border border-ink bg-ink p-6 text-paper">
              <Stamp kind="ai"><Sparkles className="h-3 w-3" /> AI interpretation</Stamp>
              <p className="mt-4 text-sm leading-relaxed text-paper/80">{stored.summary}</p>
              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/40">Saved {new Date(stored.createdAt).toLocaleDateString()}</p>
            </div>
            <div className="border border-line bg-card p-6">
              <SectionTitle hint="0–100 preference strength">Work preference profile</SectionTitle>
              <div className="space-y-3">
                {traitList.map(trait => (
                  <div key={trait.key}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium">{trait.label}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">{trait.value}</span>
                    </div>
                    <Meter value={(trait.value / maxTrait) * 100} />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div>
            <SectionTitle hint="your latest results">Recommended directions</SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              {results.map((rec, i) => (
                <div key={rec.slug} className="relative border border-line bg-card p-5">
                  <span className="absolute right-4 top-4 font-display text-3xl font-semibold text-violet">{rec.fit}%</span>
                  <p className="label">{String(i + 1).padStart(2, "0")} · {rec.cluster}</p>
                  <h3 className="mt-1 pr-16 font-display text-xl font-semibold">{rec.name}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{rec.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {rec.matched.slice(0, 4).map(s => <Tag key={s} tone="lime">{s}</Tag>)}
                    {rec.missing.slice(0, 3).map(s => <Tag key={s} tone="neutral">{s} · gap</Tag>)}
                  </div>
                  <Why>{rec.why}</Why>
                  <Link href="/app/gap" className="mt-4 inline-block font-mono text-[10px] uppercase tracking-wider text-violet">Compare gaps →</Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {mode === "intro" && !stored && latest.error && <p className="text-sm text-destructive">{latest.error.message}</p>}
      {!stored && mode === "results" && (
        <EmptyState title="No results" body="Your assessment was submitted but no stored result was found. Run it again." />
      )}
    </div>
  );
}
