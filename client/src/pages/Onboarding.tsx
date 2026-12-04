import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { careers } from "@shared/catalog/careers";
import { EDUCATION_LEVELS, educationLabels, profileInputSchema } from "@shared/validation";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";

type Form = {
  fullName: string;
  phone: string;
  country: string;
  city: string;
  educationLevel: (typeof EDUCATION_LEVELS)[number];
  degree: string;
  specialization: string;
  institution: string;
  academicYear: string;
  graduationYear: string;
  cgpa: string;
  percentage: string;
  targetCareerSlug: string;
  careerGoal: string;
  weeklyHours: string;
  linkedinUrl: string;
  githubUrl: string;
};

const emptyForm: Form = {
  fullName: "",
  phone: "",
  country: "",
  city: "",
  educationLevel: "undergraduate",
  degree: "",
  specialization: "",
  institution: "",
  academicYear: "2",
  graduationYear: String(new Date().getFullYear() + 2),
  cgpa: "",
  percentage: "",
  targetCareerSlug: "",
  careerGoal: "",
  weeklyHours: "8",
  linkedinUrl: "",
  githubUrl: "",
};

const STEP_FIELDS: Record<number, (keyof Form)[]> = {
  1: ["fullName", "phone", "country", "city"],
  2: ["educationLevel", "degree", "specialization", "institution", "academicYear", "graduationYear", "cgpa", "percentage"],
  3: ["targetCareerSlug", "careerGoal", "weeklyHours"],
};

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label mb-1.5 block">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
      {error && <span className="mt-1 block text-[11px] text-destructive">{error}</span>}
    </label>
  );
}

const inputClass =
  "w-full border border-input bg-card px-3 py-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-violet focus:ring-1 focus:ring-violet/30";

export default function Onboarding() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<Form>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const profileQuery = trpc.profile.get.useQuery(undefined, { enabled: Boolean(user), retry: false });
  const utils = trpc.useUtils();
  const save = trpc.profile.save.useMutation({
    onSuccess: async () => {
      await utils.profile.get.invalidate();
      await utils.dashboard.summary.invalidate();
      navigate("/app");
    },
    onError: error => setErrors({ _form: error.message }),
  });

  useEffect(() => {
    const p = profileQuery.data?.profile;
    if (!p) return;
    setForm({
      fullName: p.fullName ?? "",
      phone: p.phone ?? "",
      country: p.country ?? "",
      city: p.city ?? "",
      educationLevel: p.educationLevel,
      degree: p.degree ?? "",
      specialization: p.specialization ?? "",
      institution: p.institution ?? "",
      academicYear: p.academicYear ? String(p.academicYear) : "2",
      graduationYear: String(p.graduationYear ?? new Date().getFullYear() + 2),
      cgpa: p.cgpa ?? "",
      percentage: p.percentage ?? "",
      targetCareerSlug: p.targetCareerSlug ?? "",
      careerGoal: p.careerGoal ?? "",
      weeklyHours: String(p.weeklyHours ?? 8),
      linkedinUrl: p.linkedinUrl ?? "",
      githubUrl: p.githubUrl ?? "",
    });
  }, [profileQuery.data]);

  const clusters = useMemo(() => {
    const map = new Map<string, typeof careers>();
    for (const c of careers) map.set(c.cluster, [...(map.get(c.cluster) ?? []), c]);
    return [...map.entries()];
  }, []);

  const set = (key: keyof Form, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const validateStep = (target: number) => {
    const parsed = profileInputSchema.safeParse(form);
    if (parsed.success) return true;
    const fields = STEP_FIELDS[target] ?? [];
    const next: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "_form");
      if (fields.includes(key as keyof Form) && !next[key]) next[key] = issue.message;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const next = () => {
    if (!validateStep(step)) return;
    setStep(s => Math.min(3, s + 1));
  };

  const submit = () => {
    const parsed = profileInputSchema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "_form");
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    save.mutate(parsed.data);
  };

  if (loading) {
    return <div className="grid min-h-screen place-items-center bg-paper"><Loader2 className="h-5 w-5 animate-spin text-violet" /></div>;
  }

  if (!user) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper paper-grid px-4">
        <div className="w-full max-w-md border border-line bg-card p-8">
          <h1 className="font-display text-2xl font-semibold">Sign in to build your profile.</h1>
          <button onClick={() => startLogin()} className="mt-6 w-full bg-ink px-4 py-3 font-mono text-xs uppercase tracking-[0.16em] text-paper hover:bg-violet">
            Continue with Manus
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper md:grid md:grid-cols-[340px_1fr]">
      <aside className="hidden flex-col justify-between bg-ink p-8 text-paper md:flex">
        <div>
          <div className="flex items-center gap-3">
            <span className="relative grid h-8 w-8 place-items-center rounded-full border border-paper/30">
              <span className="absolute inset-[6px] rounded-full border-2 border-violet" />
              <span className="absolute right-[2px] top-[2px] h-1.5 w-1.5 rounded-full bg-lime" />
            </span>
            <span className="font-display text-sm font-semibold tracking-[0.18em]">CAREER<span className="text-violet">OS</span></span>
          </div>
          <h2 className="mt-16 font-display text-3xl font-semibold leading-tight">One profile powers every recommendation.</h2>
          <p className="mt-4 text-sm leading-relaxed text-paper/60">
            We validate it once and reuse it everywhere: discovery, roadmaps, learning, projects, opportunities, resume, interviews and the agent.
          </p>
        </div>
        <div className="space-y-3">
          {[
            ["Identity", "Name, contact, location"],
            ["Education", "Degree, year, academic record"],
            ["Direction", "Target career and available time"],
          ].map(([title, body], i) => (
            <div key={title} className={cn("border-l-2 pl-3", step === i + 1 ? "border-lime" : "border-paper/20")}>
              <p className="font-mono text-[10px] uppercase tracking-wider text-paper/40">Step 0{i + 1}</p>
              <p className="text-sm font-medium">{title}</p>
              <p className="text-xs text-paper/50">{body}</p>
            </div>
          ))}
        </div>
      </aside>

      <main className="flex min-h-screen flex-col">
        <div className="border-b border-line px-5 py-4 md:px-12">
          <div className="mx-auto flex max-w-2xl items-center justify-between">
            <span className="label">Profile setup · step {step} of 3</span>
            <div className="flex gap-1">
              {[1, 2, 3].map(i => (
                <span key={i} className={cn("h-1.5 w-10", i <= step ? "bg-violet" : "bg-ink/15")} />
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-1 justify-center px-5 py-10 md:px-12">
          <div className="w-full max-w-2xl">
            {step === 1 && (
              <div className="rise space-y-5">
                <div>
                  <h1 className="font-display text-3xl font-semibold">Start with who you are.</h1>
                  <p className="mt-2 text-sm text-muted-foreground">Use your legal name — it appears on generated resumes and interview briefs.</p>
                </div>
                <Field label="Full name" error={errors.fullName}>
                  <input className={inputClass} value={form.fullName} onChange={e => set("fullName", e.target.value)} placeholder="e.g. Lakkarasu Shloka" autoComplete="name" />
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Phone (optional)" hint="7–15 digits, country code allowed" error={errors.phone}>
                    <input className={inputClass} value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+91 98765 43210" inputMode="tel" />
                  </Field>
                  <Field label="Country" error={errors.country}>
                    <input className={inputClass} value={form.country} onChange={e => set("country", e.target.value)} placeholder="India" autoComplete="country-name" />
                  </Field>
                </div>
                <Field label="City" error={errors.city}>
                  <input className={inputClass} value={form.city} onChange={e => set("city", e.target.value)} placeholder="Hyderabad" autoComplete="address-level2" />
                </Field>
              </div>
            )}

            {step === 2 && (
              <div className="rise space-y-5">
                <div>
                  <h1 className="font-display text-3xl font-semibold">Your academic context.</h1>
                  <p className="mt-2 text-sm text-muted-foreground">This filters recommendations. A first-year student and a final-year student should not see the same advice.</p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Education level" error={errors.educationLevel}>
                    <select className={inputClass} value={form.educationLevel} onChange={e => set("educationLevel", e.target.value)}>
                      {EDUCATION_LEVELS.map(level => (
                        <option key={level} value={level}>{educationLabels[level]}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Degree / programme" error={errors.degree}>
                    <input className={inputClass} value={form.degree} onChange={e => set("degree", e.target.value)} placeholder="B.Tech Computer Science" />
                  </Field>
                  <Field label="Specialization (optional)" error={errors.specialization}>
                    <input className={inputClass} value={form.specialization} onChange={e => set("specialization", e.target.value)} placeholder="Artificial Intelligence" />
                  </Field>
                  <Field label="Institution" error={errors.institution}>
                    <input className={inputClass} value={form.institution} onChange={e => set("institution", e.target.value)} placeholder="Your college or university" />
                  </Field>
                  <Field label="Current year" hint="1–6" error={errors.academicYear}>
                    <input className={inputClass} value={form.academicYear} onChange={e => set("academicYear", e.target.value)} inputMode="numeric" />
                  </Field>
                  <Field label="Expected graduation year" error={errors.graduationYear}>
                    <input className={inputClass} value={form.graduationYear} onChange={e => set("graduationYear", e.target.value)} inputMode="numeric" />
                  </Field>
                  <Field label="CGPA (optional)" hint="0–10 scale" error={errors.cgpa}>
                    <input className={inputClass} value={form.cgpa} onChange={e => set("cgpa", e.target.value)} inputMode="decimal" placeholder="8.4" />
                  </Field>
                  <Field label="Percentage (optional)" hint="0–100" error={errors.percentage}>
                    <input className={inputClass} value={form.percentage} onChange={e => set("percentage", e.target.value)} inputMode="decimal" placeholder="84" />
                  </Field>
                </div>
                <p className="border-l-2 border-line pl-3 text-xs text-muted-foreground">
                  Provide CGPA or percentage only if your institution uses it. We never invent a missing academic score.
                </p>
              </div>
            )}

            {step === 3 && (
              <div className="rise space-y-5">
                <div>
                  <h1 className="font-display text-3xl font-semibold">Where are you aiming?</h1>
                  <p className="mt-2 text-sm text-muted-foreground">Pick a target from the catalogue. You can change it later — the roadmap and gaps will update.</p>
                </div>
                <Field label="Target career" error={errors.targetCareerSlug}>
                  <select className={inputClass} value={form.targetCareerSlug} onChange={e => set("targetCareerSlug", e.target.value)}>
                    <option value="">Not sure yet — recommend careers for me</option>
                    {clusters.map(([cluster, list]) => (
                      <optgroup key={cluster} label={cluster}>
                        {list.map(c => (
                          <option key={c.slug} value={c.slug}>{c.name}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </Field>
                <Field label="Your goal in your own words" hint="At least 10 characters. Be concrete: role, domain, timeline." error={errors.careerGoal}>
                  <textarea
                    className={cn(inputClass, "min-h-[110px] resize-y")}
                    value={form.careerGoal}
                    onChange={e => set("careerGoal", e.target.value)}
                    placeholder="I want an AI engineering internship by summer, focused on building reliable agent systems."
                  />
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Hours available per week" hint="Used to pace your roadmap" error={errors.weeklyHours}>
                    <input className={inputClass} value={form.weeklyHours} onChange={e => set("weeklyHours", e.target.value)} inputMode="numeric" />
                  </Field>
                  <div className="grid gap-5">
                    <Field label="GitHub (optional)" error={errors.githubUrl}>
                      <input className={inputClass} value={form.githubUrl} onChange={e => set("githubUrl", e.target.value)} placeholder="https://github.com/you" />
                    </Field>
                  </div>
                </div>
                <Field label="LinkedIn (optional)" error={errors.linkedinUrl}>
                  <input className={inputClass} value={form.linkedinUrl} onChange={e => set("linkedinUrl", e.target.value)} placeholder="https://linkedin.com/in/you" />
                </Field>
                {errors._form && <p className="border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{errors._form}</p>}
              </div>
            )}

            <div className="mt-10 flex items-center justify-between border-t border-line pt-6">
              <button
                onClick={() => setStep(s => Math.max(1, s - 1))}
                disabled={step === 1}
                className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground disabled:opacity-30">
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
              {step < 3 ? (
                <button onClick={next} className="inline-flex items-center gap-2 bg-ink px-6 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-paper hover:bg-violet">
                  Continue <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  onClick={submit}
                  disabled={save.isPending}
                  className="inline-flex items-center gap-2 bg-violet px-6 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-white hover:bg-ink disabled:opacity-60">
                  {save.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  Save profile
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
