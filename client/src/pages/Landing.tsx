import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { careers } from "@shared/catalog/careers";
import { skills } from "@shared/catalog/skills";
import { ArrowRight, BadgeCheck, Bot, Compass, FileText, Fingerprint, FolderGit2, GraduationCap, Map, Mic, Trophy } from "lucide-react";
import { Link } from "wouter";

const QUESTIONS = [
  "Where am I now?",
  "What fits me?",
  "What am I missing?",
  "What comes next?",
  "Can I prove it?",
  "Am I ready?",
];

const MODULES = [
  { icon: Compass, title: "Discover", body: "An interest assessment that returns ranked, explained career paths — not a personality label." },
  { icon: Map, title: "Roadmap", body: "A staged plan with weekly milestones that changes when your skills do." },
  { icon: GraduationCap, title: "Learn", body: "Missing skills sequenced by prerequisites, with free resources and projects." },
  { icon: FolderGit2, title: "Build", body: "Project ideas scoped to your level, then tracked from idea to showcase." },
  { icon: Trophy, title: "Opportunities", body: "Real programmes with official sources, eligibility checks and honest match scores." },
  { icon: FileText, title: "Identity", body: "Resume and LinkedIn drafts generated from evidence you actually have." },
  { icon: Mic, title: "Interview", body: "Mock interviews grounded in your projects, scored with specific feedback." },
  { icon: Bot, title: "Agent", body: "A career assistant that reads your whole profile and names the next best action." },
];

export default function Landing() {
  const { user } = useAuth();
  const target = user ? "/app" : undefined;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="relative grid h-8 w-8 place-items-center rounded-full border border-ink/30">
              <span className="absolute inset-[6px] rounded-full border-2 border-violet" />
              <span className="absolute right-[2px] top-[2px] h-1.5 w-1.5 rounded-full bg-ink" />
            </span>
            <span className="font-display text-sm font-semibold tracking-[0.18em]">
              CAREER<span className="text-violet">OS</span>
            </span>
          </div>
          <nav className="hidden items-center gap-6 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground md:flex">
            <a href="#system" className="hover:text-ink">The system</a>
            <a href="#twin" className="hover:text-ink">Digital twin</a>
            <a href="#modules" className="hover:text-ink">Modules</a>
            <a href="#honesty" className="hover:text-ink">How it stays honest</a>
          </nav>
          {user ? (
            <Link href="/app" className="bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper hover:bg-violet">
              Open workspace
            </Link>
          ) : (
            <button onClick={() => startLogin()} className="bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper hover:bg-violet">
              Sign in
            </button>
          )}
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0 paper-grid opacity-70" />
        <div className="container relative grid gap-12 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
          <div className="rise">
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <span className="stamp stamp-live">Career intelligence · not another job board</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{careers.length} careers · {skills.length} skills</span>
            </div>
            <h1 className="font-display text-[44px] font-semibold leading-[0.98] tracking-tight sm:text-[62px] lg:text-[76px]">
              Your career,
              <br />
              <span className="text-violet">operated.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground">
              CareerOS turns scattered advice into one system: a profile that every module understands, a plan that reacts to
              progress, and evidence you can actually show. Built for students who refuse to guess.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {user ? (
                <Link href="/app" className="inline-flex items-center gap-2 bg-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.14em] text-paper hover:bg-violet">
                  Continue to workspace <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <button onClick={() => startLogin()} className="inline-flex items-center gap-2 bg-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.14em] text-paper hover:bg-violet">
                  Start your profile <ArrowRight className="h-4 w-4" />
                </button>
              )}
              <a href="#system" className="inline-flex items-center gap-2 border border-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.14em] hover:bg-ink hover:text-paper">
                See the six questions
              </a>
            </div>
            <p className="mt-5 max-w-lg font-mono text-[10px] uppercase leading-relaxed tracking-[0.12em] text-muted-foreground">
              Manus account sign-in · your data stays in your workspace · AI output is labelled, never passed off as fact
            </p>
          </div>

          <div className="relative hidden lg:block">
            <div className="absolute right-0 top-2 w-full max-w-[430px] border border-ink bg-card p-6 shadow-[10px_10px_0_0_rgba(21,20,15,0.9)]">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <span className="label">Digital twin · live snapshot</span>
                <span className="stamp stamp-sim">simulated view</span>
              </div>
              <div className="mt-5 flex items-center gap-6">
                <div className="relative grid h-28 w-28 place-items-center rounded-full border border-ink/15">
                  <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(21,20,15,0.1)" strokeWidth="7" />
                    <circle cx="50" cy="50" r="42" fill="none" stroke="var(--violet)" strokeWidth="7" strokeDasharray="264" strokeDashoffset="79" />
                  </svg>
                  <div className="text-center">
                    <p className="font-display text-3xl font-semibold leading-none">70</p>
                    <p className="label mt-1">readiness</p>
                  </div>
                </div>
                <div className="flex-1 space-y-3">
                  {[
                    ["Skills", 72],
                    ["Projects", 55],
                    ["Evidence", 48],
                    ["Interviews", 30],
                  ].map(([label, value]) => (
                    <div key={String(label)}>
                      <div className="mb-1 flex justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        <span>{label}</span>
                        <span>{value}%</span>
                      </div>
                      <div className="h-1 bg-ink/10">
                        <div className="h-full bg-ink" style={{ width: `${value}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-5 border-t border-line pt-4">
                <p className="label mb-2">Target · AI Agent Engineer</p>
                <div className="flex flex-wrap gap-1.5">
                  {["Python", "LLM apps", "Evaluation", "Tool design"].map((s, i) => (
                    <span key={s} className={i < 2 ? "border border-ink/20 bg-lime/40 px-2 py-0.5 text-[11px]" : "border border-dashed border-ink/30 px-2 py-0.5 text-[11px] text-muted-foreground"}>
                      {s}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  Solid coverage. Next: ship one agent with a 30-case evaluation.
                </p>
              </div>
            </div>
            <div className="absolute -bottom-8 right-10 h-24 w-24 rounded-full border border-violet/40" />
            <div className="absolute -left-4 top-10 h-3 w-3 rounded-full bg-violet" />
          </div>
        </div>
      </section>

      <section id="system" className="border-b border-line bg-ink text-paper">
        <div className="container py-14">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="label text-paper/50">The premise</p>
              <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-paper">
                One profile. Eight modules.
                <br />
                Six questions answered with evidence.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-paper/60">
                Courses, job boards, resume tools and advice all sit on different platforms with different ideas about who you are.
                CareerOS keeps a single, validated profile and makes every recommendation explain itself.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-px bg-paper/15 sm:grid-cols-3">
              {QUESTIONS.map((q, i) => (
                <div key={q} className="bg-ink p-5">
                  <p className="font-mono text-[10px] text-lime">0{i + 1}</p>
                  <p className="mt-2 font-display text-lg leading-snug text-paper">{q}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="twin" className="border-b border-line">
        <div className="container grid gap-10 py-16 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="stamp stamp-ai"><Fingerprint className="h-3 w-3" /> Digital twin</span>
            <h2 className="mt-5 font-display text-4xl font-semibold leading-tight">
              A model of you that updates when the evidence does.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              The twin holds your education, skills with proficiency, projects, certifications, learning history and interview results.
              It compares that against a target career, names the gaps, and lets you simulate decisions before you spend months on them.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                ["What if I learn Python?", "See the readiness delta and which doors open."],
                ["What if I finish three projects?", "See how evidence changes your passport."],
                ["What if I switch careers?", "Compare required skills and time to close gaps."],
                ["What if I do nothing?", "Watch the gap priority list — it does not shrink on its own."],
              ].map(([q, a]) => (
                <div key={q} className="border border-line bg-card p-4">
                  <p className="font-display text-sm font-semibold">{q}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{a}</p>
                </div>
              ))}
            </div>
            <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              Simulations are labelled SIMULATED. They model tracked inputs — they never promise an outcome.
            </p>
          </div>
          <div className="relative border border-ink bg-card p-8">
            <div className="absolute -left-2 -top-2 h-4 w-4 bg-violet" />
            <p className="label">Career gap · selected target</p>
            <h3 className="mt-2 font-display text-2xl font-semibold">Cybersecurity Analyst</h3>
            <div className="mt-6 space-y-4">
              {[
                ["Networking", 78, "covered"],
                ["Security fundamentals", 45, "in progress"],
                ["Linux", 62, "covered"],
                ["Detection & SIEM", 12, "gap"],
                ["Web security", 20, "gap"],
              ].map(([name, value, state]) => (
                <div key={String(name)}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span>{name}</span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{state}</span>
                  </div>
                  <div className="h-2 bg-ink/10">
                    <div className={String(state) === "gap" ? "h-full bg-ink/30" : "h-full bg-violet"} style={{ width: `${value}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 border-t border-line pt-4 text-xs text-muted-foreground">
              Priority order uses required-skill weight and prerequisites, not guesswork.
            </div>
          </div>
        </div>
      </section>

      <section id="modules" className="border-b border-line">
        <div className="container py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="label">The operating system</p>
              <h2 className="mt-2 font-display text-4xl font-semibold">Eight modules, one thread.</h2>
            </div>
            <p className="max-w-sm text-sm text-muted-foreground">
              Each module reads and writes the same profile. Finish a milestone and the roadmap, gaps, passport and agent all see it.
            </p>
          </div>
          <div className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {MODULES.map((m, i) => (
              <div key={m.title} className="group bg-paper p-6 transition-colors hover:bg-card">
                <div className="flex items-center justify-between">
                  <m.icon className="h-5 w-5 text-violet" />
                  <span className="font-mono text-[10px] text-muted-foreground">0{i + 1}</span>
                </div>
                <h3 className="mt-6 font-display text-lg font-semibold">{m.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{m.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="honesty" className="border-b border-line bg-card">
        <div className="container grid gap-10 py-16 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <span className="stamp stamp-live"><BadgeCheck className="h-3 w-3" /> Verification</span>
            <h2 className="mt-5 font-display text-4xl font-semibold leading-tight">The honesty rules are the product.</h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Career tools love confident answers. CareerOS labels the difference between what it knows, what it generated,
              and what it simulated. No invented opportunities, no fake statistics, no guaranteed outcomes.
            </p>
          </div>
          <div className="space-y-4">
            {[
              ["Real sources, checked dates", "Every listed opportunity links to the official programme page and shows when the catalogue was reviewed. Exact cycles are marked for confirmation."],
              ["AI is a tool, not an oracle", "Generated roadmaps, project ideas and feedback carry an AI label. Deterministic analysis powers matching and gaps, so you can see the reasoning."],
              ["Eligibility is assessed, not promised", "Mandatory degree or experience requirements are separated from skills you can learn. Learning a skill never guarantees selection."],
              ["Validation on both sides", "Names, emails, phone numbers, CGPA, percentages and graduation years are checked in the browser and again on the server."],
            ].map(([title, body]) => (
              <div key={title} className="flex gap-4 border-b border-line pb-4">
                <span className="mt-1 h-2 w-2 shrink-0 bg-violet" />
                <div>
                  <h3 className="font-display text-base font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-ink text-paper">
        <div className="container flex flex-col gap-6 py-10 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-display text-2xl font-semibold tracking-tight">Stop collecting advice. Start compounding evidence.</p>
            <p className="mt-2 max-w-lg text-sm text-paper/50">
              Built for students who want a direction, a plan and proof — in one place.
            </p>
          </div>
          {user ? (
            <Link href="/app" className="inline-flex items-center gap-2 border border-paper/30 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.14em] hover:bg-paper hover:text-ink">
              Open workspace <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <button onClick={() => startLogin()} className="inline-flex items-center gap-2 border border-paper/30 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.14em] hover:bg-paper hover:text-ink">
              Start free <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
