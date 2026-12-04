import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { goalInputSchema } from "@shared/validation";
import { AlertTriangle, Check, Loader2, Plus, Sparkles, Target, Trash2 } from "lucide-react";
import { useState } from "react";
import { EmptyState, ErrorBlock, InlineError, LoadingBlock, Meter, PageHeader, SectionTitle, Stamp } from "@/components/ui-kit";

function mondayOf(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}

const MODULES = ["general", "roadmap", "learning", "projects", "opportunities", "interview", "identity"];

export default function Goals() {
  const utils = trpc.useUtils();
  const query = trpc.goals.list.useQuery();
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [module, setModule] = useState("general");
  const [weekStart, setWeekStart] = useState(mondayOf());
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [review, setReview] = useState<string | null>(null);

  const refresh = () => {
    utils.goals.list.invalidate();
    utils.dashboard.summary.invalidate();
  };
  const create = trpc.goals.create.useMutation({ onSuccess: () => { setTitle(""); setDetail(""); setError(""); refresh(); }, onError: e => setError(e.message) });
  const toggle = trpc.goals.toggle.useMutation({ onSuccess: refresh, onError: e => setError(e.message) });
  const remove = trpc.goals.remove.useMutation({ onSuccess: refresh, onError: e => setError(e.message) });
  const runReview = trpc.goals.review.useMutation({ onSuccess: data => setReview(data.review), onError: e => setError(e.message) });

  const submit = () => {
    const parsed = goalInputSchema.safeParse({ title, detail, module, weekStart });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Check the goal");
      return;
    }
    setFieldError("");
    create.mutate(parsed.data);
  };

  if (query.isLoading) return <LoadingBlock label="Loading your week" />;
  if (query.error) return <ErrorBlock message={query.error.message} onRetry={() => query.refetch()} />;

  const goals = query.data ?? [];
  const todo = goals.filter(g => g.status === "todo");
  const done = goals.filter(g => g.status === "done");
  const overdue = todo.filter(g => g.weekStart < mondayOf());
  const completion = goals.length ? Math.round((done.length / goals.length) * 100) : 0;

  return (
    <div>
      <PageHeader
        number="A"
        kicker="Accountability partner"
        title="Small weekly commitments, kept honestly."
        description="Set one to three goals per week, connect them to a module, and let the agent review what actually moved."
        actions={<Stamp kind="ai"><Sparkles className="h-3 w-3" /> AI weekly review</Stamp>}
      />

      {error && <div className="mb-4"><ErrorBlock message={error} /></div>}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section>
          <div className="mb-5 border border-line bg-card p-5">
            <div className="flex items-end justify-between">
              <div>
                <p className="label">This week · {mondayOf()}</p>
                <p className="mt-1 font-display text-3xl font-semibold">{done.length}/{goals.length || 0} <span className="text-base font-normal text-muted-foreground">complete</span></p>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{completion}%</span>
            </div>
            <Meter value={completion} className="mt-3" />
          </div>

          {overdue.length > 0 && (
            <div className="mb-5 flex gap-3 border border-amber-600/30 bg-amber-500/5 p-4">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <p className="text-sm font-medium text-amber-900">{overdue.length} goal{overdue.length > 1 ? "s" : ""} carried over from earlier weeks</p>
                <p className="mt-1 text-xs text-muted-foreground">{overdue.map(g => g.title).join(" · ")}. Finish, shrink or delete them — carried weight slows the plan.</p>
              </div>
            </div>
          )}

          <SectionTitle hint="current">Open goals</SectionTitle>
          {todo.length === 0 ? (
            <EmptyState icon={<Target className="h-6 w-6" />} title="No open goals" body="Add a specific, finishable goal for this week. 'Study more' is not a goal; 'finish SQLBolt lessons 1–6' is." />
          ) : (
            <ul className="space-y-2">
              {todo.map(g => (
                <li key={g.id} className={cn("flex items-start gap-3 border bg-card p-4", g.weekStart < mondayOf() ? "border-amber-600/30" : "border-line")}>
                  <button onClick={() => toggle.mutate({ id: g.id, done: true })} disabled={toggle.isPending} aria-label={`Complete ${g.title}`} className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center border border-ink/40 transition-colors hover:border-violet hover:bg-violet hover:text-white">
                    <Check className="h-3 w-3 opacity-0 transition-opacity hover:opacity-100" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{g.title}</p>
                    {g.detail && <p className="text-xs text-muted-foreground">{g.detail}</p>}
                    <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{g.module} · week of {g.weekStart}</p>
                  </div>
                  <button onClick={() => remove.mutate({ id: g.id })} aria-label="Delete goal" className="text-muted-foreground hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-8">
            <SectionTitle hint={`${done.length} completed`}>Done</SectionTitle>
            {done.length === 0 ? (
              <p className="border border-dashed border-ink/20 p-4 text-sm text-muted-foreground">Completed goals land here. Keep them visible — they are your evidence of consistency.</p>
            ) : (
              <ul className="space-y-2">
                {done.slice(0, 10).map(g => (
                  <li key={g.id} className="flex items-start gap-3 border border-line bg-paper p-3 opacity-70">
                    <button onClick={() => toggle.mutate({ id: g.id, done: false })} aria-label="Reopen" className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center bg-violet text-white"><Check className="h-3 w-3" /></button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm line-through">{g.title}</p>
                      <p className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{g.module} · week of {g.weekStart}</p>
                    </div>
                    <button onClick={() => remove.mutate({ id: g.id })} aria-label="Delete goal" className="text-muted-foreground hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <div className="border border-line bg-card p-5">
            <SectionTitle>New goal</SectionTitle>
            <div className="space-y-3">
              <label className="block">
                <span className="label mb-1 block">Goal</span>
                <input value={title} onChange={e => { setTitle(e.target.value); setFieldError(""); }} placeholder="Finish SQLBolt lessons 1–6" className="w-full border border-input bg-paper px-3 py-2 text-sm focus:border-violet" />
                <InlineError message={fieldError && fieldError.toLowerCase().includes("goal") ? fieldError : undefined} />
              </label>
              <label className="block">
                <span className="label mb-1 block">Detail (optional)</span>
                <textarea value={detail} onChange={e => setDetail(e.target.value)} rows={2} className="w-full resize-y border border-input bg-paper px-3 py-2 text-sm" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="label mb-1 block">Module</span>
                  <select value={module} onChange={e => setModule(e.target.value)} className="w-full border border-input bg-paper px-3 py-2 text-sm">
                    {MODULES.map(m => <option key={m}>{m}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="label mb-1 block">Week of</span>
                  <input type="date" value={weekStart} onChange={e => setWeekStart(e.target.value)} className="w-full border border-input bg-paper px-3 py-2 text-sm" />
                </label>
              </div>
              <button onClick={submit} disabled={create.isPending} className="inline-flex w-full items-center justify-center gap-2 bg-ink px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-paper hover:bg-violet disabled:opacity-50">
                {create.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Add goal
              </button>
            </div>
          </div>

          <div className="border border-ink bg-ink p-5 text-paper">
            <div className="flex items-center justify-between">
              <p className="label text-paper/50">Weekly review</p>
              <Sparkles className="h-4 w-4 text-lime" />
            </div>
            {review ? (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-paper/80">{review}</p>
            ) : (
              <p className="mt-3 text-sm text-paper/60">A short, data-grounded summary of goals, roadmap progress, projects and interviews — plus one next action.</p>
            )}
            <button onClick={() => runReview.mutate()} disabled={runReview.isPending} className="mt-4 inline-flex items-center gap-2 bg-lime px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink disabled:opacity-50">
              {runReview.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} {runReview.isPending ? "Reviewing" : "Generate review"}
            </button>
          </div>

          <div className="border border-line bg-paper p-4 text-[11px] leading-relaxed text-muted-foreground">
            The partner only uses what you have recorded. It will not invent progress. If the model is unreachable, a deterministic summary is shown instead.
          </div>
        </aside>
      </div>
    </div>
  );
}
