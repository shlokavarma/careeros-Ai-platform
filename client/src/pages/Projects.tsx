import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { ExternalLink, FolderGit2, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { EmptyState, ErrorBlock, InlineError, LoadingBlock, PageHeader, SectionTitle, Stamp, Tag } from "@/components/ui-kit";

const LEVELS = ["beginner", "intermediate", "advanced"] as const;
type Level = (typeof LEVELS)[number];

const input = "w-full border border-input bg-card px-3 py-2 text-sm outline-none focus:border-violet";

export default function Projects() {
  const query = trpc.projects.list.useQuery();
  const utils = trpc.useUtils();
  const [level, setLevel] = useState<Level>("beginner");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", summary: "", level: "beginner" as Level, status: "building" as "idea" | "building" | "completed", stack: "", githubUrl: "", highlights: "" });
  const [error, setError] = useState("");

  const generate = trpc.projects.generateIdeas.useMutation({ onSuccess: () => utils.projects.list.invalidate() });
  const create = trpc.projects.create.useMutation({
    onSuccess: async () => {
      setForm({ title: "", summary: "", level: "beginner", status: "building", stack: "", githubUrl: "", highlights: "" });
      setShowForm(false);
      setError("");
      await utils.projects.list.invalidate();
      await utils.dashboard.summary.invalidate();
      await utils.twin.snapshot.invalidate();
      await utils.identity.passport.invalidate();
    },
    onError: e => setError(e.message),
  });
  const update = trpc.projects.update.useMutation({ onSuccess: () => { utils.projects.list.invalidate(); utils.twin.snapshot.invalidate(); utils.identity.passport.invalidate(); } });
  const remove = trpc.projects.remove.useMutation({ onSuccess: () => { utils.projects.list.invalidate(); utils.dashboard.summary.invalidate(); } });

  if (query.isLoading) return <LoadingBlock label="Loading projects" />;
  if (query.error) return <ErrorBlock message={query.error.message} onRetry={() => query.refetch()} />;
  const { projects, ideas } = query.data!;
  const levelIdeas = ideas.filter(i => i.level === level);
  const completed = projects.filter(p => p.status === "completed");

  const save = () => {
    if (form.title.trim().length < 3) return setError("Give the project a title (3+ characters).");
    create.mutate({
      title: form.title,
      summary: form.summary,
      level: form.level,
      status: form.status,
      techStack: form.stack.split(",").map(s => s.trim()).filter(Boolean),
      skills: [],
      highlights: form.highlights,
      githubUrl: form.githubUrl,
      demoUrl: "",
      origin: "personal",
    });
  };

  return (
    <div>
      <PageHeader
        number="04"
        kicker="Module 04 · Build & Showcase"
        title="Convert knowledge into evidence."
        description="Project ideas scoped to your level and target career, then tracked from idea to shipped. Completed projects feed your passport and resume."
        actions={
          <button onClick={() => setShowForm(v => !v)} className="inline-flex items-center gap-2 bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper hover:bg-violet">
            <Plus className="h-3.5 w-3.5" /> Add project
          </button>
        }
      />

      {showForm && (
        <div className="mb-8 border border-ink bg-card p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block md:col-span-2">
              <span className="label mb-1 block">Title</span>
              <input className={input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Expense tracker with SQLite" />
            </label>
            <label className="block md:col-span-2">
              <span className="label mb-1 block">What it does and what you learned</span>
              <textarea className={cn(input, "min-h-[80px]")} value={form.summary} onChange={e => setForm({ ...form, summary: e.target.value })} />
            </label>
            <label className="block">
              <span className="label mb-1 block">Level</span>
              <select className={input} value={form.level} onChange={e => setForm({ ...form, level: e.target.value as Level })}>
                {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="label mb-1 block">Status</span>
              <select className={input} value={form.status} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                <option value="idea">Idea</option>
                <option value="building">Building</option>
                <option value="completed">Completed</option>
              </select>
            </label>
            <label className="block">
              <span className="label mb-1 block">Tech stack (comma separated)</span>
              <input className={input} value={form.stack} onChange={e => setForm({ ...form, stack: e.target.value })} placeholder="Python, SQLite, Click" />
            </label>
            <label className="block">
              <span className="label mb-1 block">GitHub URL</span>
              <input className={input} value={form.githubUrl} onChange={e => setForm({ ...form, githubUrl: e.target.value })} placeholder="https://github.com/you/project" />
            </label>
            <label className="block md:col-span-2">
              <span className="label mb-1 block">Highlights (results, scale, what was hard)</span>
              <textarea className={cn(input, "min-h-[60px]")} value={form.highlights} onChange={e => setForm({ ...form, highlights: e.target.value })} />
            </label>
          </div>
          <InlineError message={error} />
          <div className="mt-4 flex gap-2">
            <button onClick={save} disabled={create.isPending} className="inline-flex items-center gap-2 bg-violet px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-white hover:bg-ink disabled:opacity-60">
              {create.isPending && <Loader2 className="h-3 w-3 animate-spin" />} Save project
            </button>
            <button onClick={() => setShowForm(false)} className="border border-line px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground hover:border-ink">Cancel</button>
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <section>
          <SectionTitle hint={`${projects.length} tracked`}>Your projects</SectionTitle>
          {projects.length === 0 ? (
            <EmptyState
              icon={<FolderGit2 className="h-6 w-6" />}
              title="No projects yet"
              body="Start with one scoped build you can finish in two weeks. Add it here so it appears in your passport and resume."
              action={<button onClick={() => setShowForm(true)} className="inline-flex items-center gap-2 bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper hover:bg-violet">Add your first project</button>}
            />
          ) : (
            <div className="space-y-3">
              {projects.map(project => (
                <article key={project.id} className="border border-line bg-card p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-semibold">{project.title}</h3>
                        <Tag tone={project.status === "completed" ? "lime" : project.status === "building" ? "violet" : "neutral"}>{project.status}</Tag>
                        <Tag>{project.level}</Tag>
                      </div>
                      {project.summary && <p className="mt-1 text-sm text-muted-foreground">{project.summary}</p>}
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(project.techStack ?? []).map(t => <span key={t} className="border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{t}</span>)}
                      </div>
                      <div className="mt-3 flex items-center gap-4">
                        {project.githubUrl && (
                          <a href={project.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-violet">
                            Repository <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <select
                          value={project.status}
                          onChange={e => update.mutate({ id: project.id, patch: { status: e.target.value as "idea" | "building" | "completed" } })}
                          className="border border-line bg-paper px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          <option value="idea">idea</option>
                          <option value="building">building</option>
                          <option value="completed">completed</option>
                        </select>
                      </div>
                    </div>
                    <button onClick={() => remove.mutate({ id: project.id })} className="text-muted-foreground hover:text-destructive" aria-label={`Delete ${project.title}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {completed.length > 0 && (
            <div className="mt-8">
              <SectionTitle hint="showcase">Completed work</SectionTitle>
              <div className="grid gap-px border border-line bg-line sm:grid-cols-2">
                {completed.map(p => (
                  <div key={p.id} className="bg-ink p-5 text-paper">
                    <p className="label text-paper/40">Showcase</p>
                    <h3 className="mt-1 font-display text-lg font-semibold">{p.title}</h3>
                    <p className="mt-1 line-clamp-3 text-sm text-paper/60">{p.highlights || p.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section>
          <SectionTitle hint="generated from your gaps">Project ideas</SectionTitle>
          <div className="flex gap-1 border border-line p-1">
            {LEVELS.map(l => (
              <button
                key={l}
                onClick={() => setLevel(l)}
                className={cn("flex-1 px-2 py-2 font-mono text-[10px] uppercase tracking-wider", level === l ? "bg-ink text-paper" : "text-muted-foreground hover:bg-ink/5")}>
                {l}
              </button>
            ))}
          </div>
          <button
            onClick={() => generate.mutate({ level })}
            disabled={generate.isPending}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 border border-violet bg-violet/5 px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider text-violet hover:bg-violet hover:text-white disabled:opacity-60">
            {generate.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {levelIdeas.length ? `Regenerate ${level} ideas` : `Generate ${level} ideas`}
          </button>
          {generate.error && <p className="mt-2 text-xs text-destructive">{generate.error.message}</p>}

          <div className="mt-4 space-y-3">
            {levelIdeas.length === 0 && (
              <div className="border border-dashed border-ink/25 p-5 text-sm text-muted-foreground">
                Generate three ideas grounded in your target career and current skill gaps.
              </div>
            )}
            {levelIdeas.map(idea => (
              <article key={idea.id} className="border border-line bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold">{idea.title}</h3>
                  {generate.isSuccess && <Stamp kind="ai">AI</Stamp>}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{idea.summary}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {(idea.stack ?? []).slice(0, 4).map(s => <span key={s} className="border border-line px-1.5 py-0.5 font-mono text-[10px]">{s}</span>)}
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-wider text-violet">Build steps</summary>
                  <ol className="mt-2 space-y-1 text-xs text-muted-foreground">
                    {(idea.steps ?? []).map((step, i) => <li key={i}>{i + 1}. {step}</li>)}
                  </ol>
                </details>
                <button
                  onClick={() => create.mutate({ title: idea.title, summary: idea.summary ?? "", level: idea.level, status: "idea", techStack: idea.stack ?? [], skills: idea.skills ?? [], origin: "ai_suggested" })}
                  className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-violet hover:underline">
                  <Plus className="h-3 w-3" /> Save to my projects
                </button>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
