import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { ClipboardCheck, FileText, Linkedin, Loader2, Printer, Save, Sparkles } from "lucide-react";
import { useState } from "react";
import { EmptyState, ErrorBlock, LoadingBlock, Meter, PageHeader, SectionTitle, Stamp, Tag } from "@/components/ui-kit";

type Content = {
  headline: string;
  summary: string;
  experience: { title: string; org: string; period: string; points: string[] }[];
  education: string;
  skills: string[];
  projects: { title: string; points: string[] }[];
};

const empty: Content = { headline: "", summary: "", experience: [], education: "", skills: [], projects: [] };
const input = "w-full border border-input bg-card px-3 py-2 text-sm outline-none focus:border-violet";

export default function Identity() {
  const resumes = trpc.identity.resumes.useQuery();
  const utils = trpc.useUtils();
  const [content, setContent] = useState<Content>(empty);
  const [title, setTitle] = useState("My resume");
  const [critique, setCritique] = useState<{ score: number; strengths: string[]; gaps: string[]; atsTips: string[]; rewrites: { original: string; suggested: string }[] } | null>(null);
  const [linkedin, setLinkedin] = useState<{ headline: string; about: string; tips: string[] } | null>(null);
  const [copied, setCopied] = useState("");

  const draft = trpc.identity.draft.useMutation({ onSuccess: data => setContent(data.draft as Content) });
  const save = trpc.identity.save.useMutation({
    onSuccess: () => {
      utils.identity.resumes.invalidate();
      setCopied("Resume saved");
      setTimeout(() => setCopied(""), 2500);
    },
  });
  const critiqueMutation = trpc.identity.critique.useMutation({ onSuccess: data => setCritique(data as typeof critique) });
  const linkedinMutation = trpc.identity.linkedin.useMutation({ onSuccess: data => setLinkedin(data) });

  if (resumes.isLoading) return <LoadingBlock label="Loading resumes" />;
  if (resumes.error) return <ErrorBlock message={resumes.error.message} onRetry={() => resumes.refetch()} />;

  const copy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(`${label} copied`);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("Copy failed — select the text manually");
    }
  };

  return (
    <div>
      <PageHeader
        number="06"
        kicker="Module 06 · Professional Identity"
        title="Show the work, not the wishlist."
        description="Resume and LinkedIn drafts assembled from your real profile and projects, then critiqued for evidence. You edit every line before saving."
        actions={
          <>
            <button onClick={() => draft.mutate()} disabled={draft.isPending} className="inline-flex items-center gap-2 border border-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] hover:bg-ink hover:text-paper disabled:opacity-60">
              {draft.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />} Build draft
            </button>
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper hover:bg-violet">
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
          </>
        }
      />
      {draft.error && <p className="mb-4 text-sm text-destructive">{draft.error.message}</p>}
      {copied && <p className="mb-4 inline-block bg-lime/50 px-3 py-1 font-mono text-[10px] uppercase tracking-wider">{copied}</p>}

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="print-area">
          <SectionTitle hint="edit before saving">Resume draft</SectionTitle>
          {!content.headline && content.projects.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="No draft yet"
              body="Build a draft from your profile, tracked skills and completed projects. Nothing is invented — empty sections stay empty."
              action={<button onClick={() => draft.mutate()} className="inline-flex items-center gap-2 bg-violet px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white">Build draft</button>}
            />
          ) : (
            <div className="space-y-4 border border-line bg-white p-6 text-ink">
              <input className={cn(input, "border-0 border-b border-line px-0 font-display text-xl font-semibold focus:border-violet")} value={content.headline} onChange={e => setContent({ ...content, headline: e.target.value })} placeholder="Headline" />
              <div>
                <p className="label mb-1">Summary</p>
                <textarea className={cn(input, "min-h-[90px]")} value={content.summary} onChange={e => setContent({ ...content, summary: e.target.value })} />
              </div>
              <div>
                <p className="label mb-1">Education</p>
                <textarea className={cn(input, "min-h-[50px]")} value={content.education} onChange={e => setContent({ ...content, education: e.target.value })} />
              </div>
              <div>
                <p className="label mb-1">Skills (comma separated)</p>
                <input className={input} value={content.skills.join(", ")} onChange={e => setContent({ ...content, skills: e.target.value.split(",").map(s => s.trim()).filter(Boolean) })} />
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="label">Projects</p>
                  <button onClick={() => setContent({ ...content, projects: [...content.projects, { title: "New project", points: [""] }] })} className="font-mono text-[10px] uppercase tracking-wider text-violet">+ Add</button>
                </div>
                {content.projects.map((project, pi) => (
                  <div key={pi} className="mb-3 border border-line p-3">
                    <input className={cn(input, "mb-2 font-medium")} value={project.title} onChange={e => {
                      const projects = [...content.projects];
                      projects[pi] = { ...project, title: e.target.value };
                      setContent({ ...content, projects });
                    }} />
                    {project.points.map((point, poi) => (
                      <textarea key={poi} className={cn(input, "mb-1 min-h-[42px] text-xs")} value={point} onChange={e => {
                        const projects = [...content.projects];
                        const points = [...project.points];
                        points[poi] = e.target.value;
                        projects[pi] = { ...project, points };
                        setContent({ ...content, projects });
                      }} />
                    ))}
                  </div>
                ))}
              </div>
              <div className="no-print flex flex-wrap items-center gap-2 border-t border-line pt-4">
                <input className={cn(input, "max-w-[200px]")} value={title} onChange={e => setTitle(e.target.value)} />
                <button onClick={() => save.mutate({ title, content, atsScore: critique?.score ?? null })} disabled={save.isPending} className="inline-flex items-center gap-2 bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-paper hover:bg-violet disabled:opacity-60">
                  {save.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />} Save
                </button>
                <button onClick={() => critiqueMutation.mutate(content)} disabled={critiqueMutation.isPending} className="inline-flex items-center gap-2 border border-violet px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-violet hover:bg-violet hover:text-white disabled:opacity-60">
                  {critiqueMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <ClipboardCheck className="h-3 w-3" />} Critique
                </button>
              </div>
            </div>
          )}

          {critique && (
            <div className="no-print mt-6 border border-line bg-card p-5">
              <div className="flex items-center justify-between">
                <SectionTitle hint="AI review">Resume critique</SectionTitle>
                <span className="font-display text-3xl font-semibold text-violet">{critique.score}</span>
              </div>
              <Meter value={critique.score} className="mb-4" />
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="label mb-2">Strengths</p>
                  <ul className="space-y-1 text-sm text-muted-foreground">{critique.strengths.map(s => <li key={s}>· {s}</li>)}</ul>
                </div>
                <div>
                  <p className="label mb-2">Gaps</p>
                  <ul className="space-y-1 text-sm text-muted-foreground">{critique.gaps.map(s => <li key={s}>· {s}</li>)}</ul>
                </div>
              </div>
              <div className="mt-4">
                <p className="label mb-2">ATS tips</p>
                <ul className="space-y-1 text-sm text-muted-foreground">{critique.atsTips.map(s => <li key={s}>· {s}</li>)}</ul>
              </div>
              {critique.rewrites.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="label">Suggested rewrites</p>
                  {critique.rewrites.map((r, i) => (
                    <div key={i} className="border border-line p-3 text-xs">
                      <p className="text-muted-foreground line-through">{r.original}</p>
                      <p className="mt-1 font-medium">{r.suggested}</p>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-3 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">AI-generated critique · verify every suggestion</p>
            </div>
          )}
        </section>

        <aside className="no-print space-y-6">
          <div className="border border-line bg-card p-5">
            <div className="flex items-center justify-between">
              <SectionTitle hint="headline + about">LinkedIn</SectionTitle>
              <Linkedin className="h-4 w-4 text-violet" />
            </div>
            {!linkedin ? (
              <>
                <p className="text-sm text-muted-foreground">Generate a headline and About section from your profile and projects.</p>
                <button onClick={() => linkedinMutation.mutate()} disabled={linkedinMutation.isPending} className="mt-4 inline-flex items-center gap-2 border border-violet px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-violet hover:bg-violet hover:text-white disabled:opacity-60">
                  {linkedinMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />} Generate
                </button>
                {linkedinMutation.error && <p className="mt-2 text-xs text-destructive">{linkedinMutation.error.message}</p>}
              </>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <p className="label">Headline</p>
                    <button onClick={() => copy("Headline", linkedin.headline)} className="font-mono text-[10px] uppercase tracking-wider text-violet">Copy</button>
                  </div>
                  <p className="mt-1 border border-line bg-paper p-3 text-sm">{linkedin.headline}</p>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <p className="label">About</p>
                    <button onClick={() => copy("About", linkedin.about)} className="font-mono text-[10px] uppercase tracking-wider text-violet">Copy</button>
                  </div>
                  <p className="mt-1 border border-line bg-paper p-3 text-sm leading-relaxed">{linkedin.about}</p>
                </div>
                <div>
                  <p className="label mb-2">Tips</p>
                  <ul className="space-y-1 text-xs text-muted-foreground">{linkedin.tips.map(t => <li key={t}>· {t}</li>)}</ul>
                </div>
                <Stamp kind="ai">AI-generated · edit before posting</Stamp>
              </div>
            )}
          </div>

          <div className="border border-line bg-card p-5">
            <SectionTitle hint={`${resumes.data?.length ?? 0} saved`}>Saved resumes</SectionTitle>
            {!resumes.data?.length ? (
              <p className="text-sm text-muted-foreground">No saved versions yet.</p>
            ) : (
              <ul className="space-y-2">
                {resumes.data.map(r => (
                  <li key={r.id} className="flex items-center justify-between border-b border-line pb-2 text-sm last:border-0">
                    <button onClick={() => setContent(r.content as Content)} className="text-left hover:text-violet">{r.title}</button>
                    <span className="font-mono text-[10px] uppercase text-muted-foreground">{r.atsScore ? `${r.atsScore}/100` : new Date(r.updatedAt).toLocaleDateString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border border-ink bg-ink p-5 text-paper">
            <p className="label text-paper/50">Reminder</p>
            <p className="mt-2 text-sm leading-relaxed text-paper/70">
              A resume is a summary of evidence, not a list of adjectives. If a claim cannot be backed by a project, certification or result, rewrite it or remove it.
            </p>
          </div>
        </aside>
      </div>
      <Tag tone="neutral">Print opens your browser's print dialog — choose "Save as PDF" for a text-based file.</Tag>
    </div>
  );
}
