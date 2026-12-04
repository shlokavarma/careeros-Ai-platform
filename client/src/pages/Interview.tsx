import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { careerBySlug } from "@shared/catalog/careers";
import { interviewStartSchema } from "@shared/validation";
import { ArrowLeft, ArrowRight, Check, ClipboardList, Loader2, Mic, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState, ErrorBlock, InlineError, LoadingBlock, PageHeader, SectionTitle, Stamp, Tag } from "@/components/ui-kit";

interface Question { question: string; focus: string; guidance: string }
interface Feedback {
  overallScore: number;
  summary: string;
  perAnswer: { index: number; score: number; strengths: string; improvements: string }[];
  communication: string;
  technicalGaps: string[];
  practicePlan: string[];
}

function Report({ role, difficulty, questions, answers, feedback }: { role: string; difficulty: string; questions: Question[]; answers: string[]; feedback: Feedback }) {
  return (
    <div className="space-y-6">
      <div className="border border-ink bg-ink p-6 text-paper">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label text-paper/50">{role} · {difficulty}</p>
            <p className="mt-1 font-display text-4xl font-semibold">{feedback.overallScore}<span className="text-lg text-paper/40">/100</span></p>
            <p className="font-mono text-[9px] uppercase tracking-wider text-paper/40">Heuristic score on relevance, structure, specificity</p>
          </div>
          <Tag tone="lime">Practice evaluation — not a hiring prediction</Tag>
        </div>
        <p className="mt-4 max-w-3xl text-sm text-paper/70">{feedback.summary}</p>
        <p className="mt-3 border-l-2 border-lime pl-3 text-xs text-paper/60">{feedback.communication}</p>
      </div>

      <div className="space-y-4">
        {questions.map((q, i) => {
          const pa = feedback.perAnswer.find(p => p.index === i);
          return (
            <article key={i} className="border border-line bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="label">Q{i + 1} · {q.focus}</p>
                  <p className="mt-1 font-medium">{q.question}</p>
                </div>
                {pa && <span className={cn("shrink-0 font-display text-2xl font-semibold", pa.score >= 70 ? "text-emerald-700" : pa.score >= 45 ? "text-amber-700" : "text-destructive")}>{pa.score}</span>}
              </div>
              <p className="mt-3 border-l-2 border-line pl-3 text-xs italic text-muted-foreground">Your answer: {answers[i] || "(empty)"}</p>
              {pa && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div><p className="label mb-1">Working</p><p className="text-sm text-muted-foreground">{pa.strengths}</p></div>
                  <div><p className="label mb-1">Improve</p><p className="text-sm text-muted-foreground">{pa.improvements}</p></div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="border border-line bg-card p-5">
          <p className="label mb-2">Knowledge gaps surfaced</p>
          {feedback.technicalGaps.length ? <ul className="space-y-1 text-sm text-muted-foreground">{feedback.technicalGaps.map(g => <li key={g}>· {g}</li>)}</ul> : <p className="text-sm text-muted-foreground">No specific technical gap identified in these answers.</p>}
        </div>
        <div className="border border-line bg-card p-5">
          <p className="label mb-2">Practice plan</p>
          <ol className="list-decimal space-y-1 pl-4 text-sm text-muted-foreground">{feedback.practicePlan.map(p => <li key={p}>{p}</li>)}</ol>
        </div>
      </div>
    </div>
  );
}

export default function Interview() {
  const profileQuery = trpc.profile.get.useQuery();
  const utils = trpc.useUtils();
  const history = trpc.interview.list.useQuery();
  const [mode, setMode] = useState<"setup" | "live" | "report">("setup");
  const [role, setRole] = useState("");
  const [type, setType] = useState<"technical" | "hr" | "behavioral" | "mixed">("mixed");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("intermediate");
  const [error, setError] = useState("");
  const [session, setSession] = useState<{ id: number; questions: Question[] } | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [report, setReport] = useState<{ role: string; difficulty: string; questions: Question[]; answers: string[]; feedback: Feedback } | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);

  useEffect(() => {
    const target = profileQuery.data?.profile?.targetCareerSlug;
    if (target && !role) setRole(careerBySlug.get(target)?.name ?? "");
  }, [profileQuery.data, role]);

  const start = trpc.interview.start.useMutation({
    onSuccess: data => {
      setSession({ id: data.id, questions: data.questions as Question[] });
      setAnswers(Array.from({ length: (data.questions as Question[]).length }, () => ""));
      setStep(0);
      setMode("live");
      utils.interview.list.invalidate();
    },
    onError: e => setError(e.message),
  });

  const submit = trpc.interview.submit.useMutation({
    onSuccess: data => {
      setReport({ role: data.role, difficulty: data.difficulty, questions: (data.questions ?? []) as Question[], answers: (data.answers ?? []) as string[], feedback: data.feedback as Feedback });
      setMode("report");
      utils.interview.list.invalidate();
      utils.twin.snapshot.invalidate();
      utils.identity.passport.invalidate();
    },
    onError: e => setError(e.message),
  });

  const begin = () => {
    setError("");
    const parsed = interviewStartSchema.safeParse({ role, interviewType: type, difficulty });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form");
      return;
    }
    start.mutate(parsed.data);
  };

  const finish = () => {
    if (!session) return;
    if (answers.every(a => a.trim().length < 20)) {
      setError("Answer at least one question with more than a few words before submitting.");
      return;
    }
    setError("");
    submit.mutate({ interviewId: session.id, answers });
  };

  const openPast = async (id: number) => {
    setViewing(id);
    const data = await utils.client.interview.get.query({ id });
    setReport({ role: data.role, difficulty: data.difficulty, questions: (data.questions ?? []) as Question[], answers: (data.answers ?? []) as string[], feedback: data.feedback as Feedback });
    setMode("report");
    setViewing(null);
  };

  const reset = () => {
    setSession(null);
    setReport(null);
    setAnswers([]);
    setStep(0);
    setMode("setup");
    setError("");
  };

  const current = session?.questions[step];
  const past = history.data?.filter(i => i.status === "completed") ?? [];
  const trend = [...past].reverse().slice(-8);

  return (
    <div>
      <PageHeader
        number="I"
        kicker="AI interview simulator"
        title="Practice the conversation, not the script."
        description="Role-, type- and difficulty-specific questions generated from your profile. Answers are scored for relevance, structure and specificity — useful feedback, not a hiring probability."
        actions={<Stamp kind="ai"><Mic className="h-3 w-3" /> AI feedback</Stamp>}
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          {error && <div className="mb-4"><ErrorBlock message={error} /></div>}

          {mode === "setup" && (
            <section className="border border-line bg-card p-6">
              <h2 className="font-display text-xl font-semibold">Set up a mock interview</h2>
              <div className="mt-5 space-y-4">
                <label className="block">
                  <span className="label mb-1 block">Role</span>
                  <input value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Backend Engineer Intern" className="w-full border border-input bg-paper px-3 py-2.5 text-sm focus:border-violet" />
                  <InlineError message={role && role.trim().length < 2 ? "Enter the role" : undefined} />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="label mb-1 block">Interview type</span>
                    <select value={type} onChange={e => setType(e.target.value as typeof type)} className="w-full border border-input bg-paper px-3 py-2.5 text-sm">
                      <option value="mixed">Mixed</option>
                      <option value="technical">Technical</option>
                      <option value="behavioral">Behavioral</option>
                      <option value="hr">HR / culture</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="label mb-1 block">Difficulty</span>
                    <select value={difficulty} onChange={e => setDifficulty(e.target.value as typeof difficulty)} className="w-full border border-input bg-paper px-3 py-2.5 text-sm">
                      <option value="beginner">Beginner — internship</option>
                      <option value="intermediate">Intermediate — new grad</option>
                      <option value="advanced">Advanced — demanding</option>
                    </select>
                  </label>
                </div>
                <button onClick={begin} disabled={start.isPending} className="inline-flex items-center gap-2 bg-violet px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white hover:bg-ink disabled:opacity-50">
                  {start.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mic className="h-3.5 w-3.5" />} {start.isPending ? "Preparing questions" : "Start interview"}
                </button>
                <p className="text-[11px] text-muted-foreground">Questions are generated when the AI model is reachable; otherwise a curated question set is used. Type your answers as if speaking aloud.</p>
              </div>
            </section>
          )}

          {mode === "live" && session && current && (
            <section className="border border-ink bg-card">
              <div className="flex items-center justify-between border-b border-line px-6 py-3">
                <p className="label">Question {step + 1} of {session.questions.length}</p>
                <div className="flex gap-1">
                  {session.questions.map((_, i) => <span key={i} className={cn("h-1.5 w-6", answers[i]?.trim() ? "bg-violet" : i === step ? "bg-ink" : "bg-ink/15")} />)}
                </div>
              </div>
              <div className="p-6">
                <Tag tone="violet">{current.focus}</Tag>
                <h2 className="mt-3 font-display text-2xl font-medium leading-snug">{current.question}</h2>
                <p className="mt-2 text-xs text-muted-foreground">Hint · {current.guidance}</p>
                <textarea
                  value={answers[step]}
                  onChange={e => setAnswers(prev => prev.map((a, i) => (i === step ? e.target.value : a)))}
                  placeholder="Type your answer. Aim for 60–150 words with one concrete example."
                  className="mt-5 min-h-[200px] w-full border border-input bg-paper p-4 text-sm leading-relaxed focus:border-violet"
                />
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{answers[step]?.trim().split(/\s+/).filter(Boolean).length ?? 0} words</span>
                  <div className="flex gap-2">
                    <button onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0} className="inline-flex items-center gap-1 border border-ink/20 px-4 py-2 font-mono text-[10px] uppercase tracking-wider disabled:opacity-30">
                      <ArrowLeft className="h-3 w-3" /> Back
                    </button>
                    {step < session.questions.length - 1 ? (
                      <button onClick={() => setStep(s => s + 1)} className="inline-flex items-center gap-1 bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-paper hover:bg-violet">
                        Next <ArrowRight className="h-3 w-3" />
                      </button>
                    ) : (
                      <button onClick={finish} disabled={submit.isPending} className="inline-flex items-center gap-1 bg-violet px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-white hover:bg-ink disabled:opacity-50">
                        {submit.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} {submit.isPending ? "Evaluating" : "Submit answers"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {mode === "report" && report && (
            <div>
              <div className="mb-4 flex justify-end">
                <button onClick={reset} className="inline-flex items-center gap-2 border border-ink px-4 py-2 font-mono text-[10px] uppercase tracking-wider hover:bg-ink hover:text-paper"><RotateCcw className="h-3 w-3" /> New interview</button>
              </div>
              <Report {...report} />
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="border border-line bg-card p-5">
            <SectionTitle hint={`${past.length} completed`}>Score trend</SectionTitle>
            {trend.length === 0 ? (
              <p className="text-sm text-muted-foreground">Complete interviews to see your progress.</p>
            ) : (
              <div className="flex h-32 items-end gap-2">
                {trend.map(i => (
                  <div key={i.id} className="flex flex-1 flex-col items-center gap-1">
                    <span className="font-mono text-[9px] text-muted-foreground">{i.overallScore ?? 0}</span>
                    <div className="w-full bg-violet/80" style={{ height: `${Math.max(4, i.overallScore ?? 0)}%` }} />
                    <span className="font-mono text-[8px] text-muted-foreground">{new Date(i.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                  </div>
                ))}
              </div>
            )}
            {past.length > 0 && (
              <p className="mt-3 text-[11px] text-muted-foreground">Scores reflect answer quality against the rubric at that moment — they are not comparable to real interview results.</p>
            )}
          </div>

          <div className="border border-line bg-card p-5">
            <SectionTitle>History</SectionTitle>
            {history.isLoading ? (
              <LoadingBlock label="Loading history" />
            ) : past.length === 0 ? (
              <EmptyState icon={<ClipboardList className="h-5 w-5" />} title="No completed interviews" body="Your first mock interview will appear here with its full report." />
            ) : (
              <ul className="divide-y divide-line">
                {past.slice(0, 8).map(i => (
                  <li key={i.id}>
                    <button onClick={() => openPast(i.id)} disabled={viewing === i.id} className="flex w-full items-center justify-between gap-2 py-2.5 text-left hover:text-violet">
                      <div>
                        <p className="text-sm font-medium">{i.role}</p>
                        <p className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{i.difficulty} · {new Date(i.createdAt).toLocaleDateString()}</p>
                      </div>
                      <span className="font-display text-lg">{viewing === i.id ? "…" : i.overallScore}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border border-line bg-paper p-4 text-[11px] leading-relaxed text-muted-foreground">
            The simulator evaluates written answers. It cannot assess tone, pacing or presence. Use it to rehearse structure, then practise aloud with a person.
          </div>
        </aside>
      </div>
    </div>
  );
}
