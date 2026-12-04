import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { careers } from "@shared/catalog/careers";
import { skills, skillBySlug, skillName } from "@shared/catalog/skills";
import { EDUCATION_LEVELS, educationLabels, profileInputSchema } from "@shared/validation";
import { Check, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ErrorBlock, InlineError, LoadingBlock, PageHeader, SectionTitle, Stamp, Tag } from "@/components/ui-kit";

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

const inputClass = "w-full border border-input bg-card px-3 py-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-violet focus:ring-1 focus:ring-violet/30";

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

const EVIDENCE = [
  ["self_declared", "Self-declared"],
  ["project", "Project"],
  ["certification", "Certification"],
  ["interview", "Interview"],
  ["work", "Work / internship"],
] as const;

export default function Profile() {
  const query = trpc.profile.get.useQuery();
  const utils = trpc.useUtils();
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [skillQuery, setSkillQuery] = useState("");
  const [picked, setPicked] = useState("");
  const [proficiency, setProficiency] = useState(3);
  const [evidence, setEvidence] = useState<(typeof EVIDENCE)[number][0]>("self_declared");
  const [skillError, setSkillError] = useState("");

  const save = trpc.profile.save.useMutation({
    onSuccess: async () => {
      setSaved(true);
      setErrors({});
      await utils.profile.get.invalidate();
      await utils.dashboard.summary.invalidate();
      await utils.twin.snapshot.invalidate();
      await utils.learning.plan.invalidate();
      await utils.roadmap.get.invalidate();
      setTimeout(() => setSaved(false), 2500);
    },
    onError: e => setErrors({ _form: e.message }),
  });
  const addSkill = trpc.profile.addSkill.useMutation({
    onSuccess: async () => { setSkillError(""); setPicked(""); await utils.profile.get.invalidate(); await utils.twin.snapshot.invalidate(); await utils.learning.plan.invalidate(); },
    onError: e => setSkillError(e.message),
  });
  const removeSkill = trpc.profile.removeSkill.useMutation({
    onSuccess: async () => { await utils.profile.get.invalidate(); await utils.twin.snapshot.invalidate(); await utils.learning.plan.invalidate(); },
    onError: e => setSkillError(e.message),
  });

  useEffect(() => {
    const p = query.data?.profile;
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
      academicYear: String(p.academicYear ?? 1),
      graduationYear: String(p.graduationYear ?? new Date().getFullYear() + 2),
      cgpa: p.cgpa ?? "",
      percentage: p.percentage ?? "",
      targetCareerSlug: p.targetCareerSlug ?? "",
      careerGoal: p.careerGoal ?? "",
      weeklyHours: String(p.weeklyHours ?? 8),
      linkedinUrl: p.linkedinUrl ?? "",
      githubUrl: p.githubUrl ?? "",
    });
  }, [query.data]);

  const clusters = useMemo(() => {
    const map = new Map<string, typeof careers>();
    for (const c of careers) map.set(c.cluster, [...(map.get(c.cluster) ?? []), c]);
    return [...map.entries()];
  }, []);

  const suggestions = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    const owned = new Set(query.data?.skills.map(s => s.skillSlug) ?? []);
    return skills.filter(s => !owned.has(s.slug) && (q === "" || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q))).slice(0, 8);
  }, [skillQuery, query.data]);

  if (query.isLoading) return <LoadingBlock label="Loading profile" />;
  if (query.error) return <ErrorBlock message={query.error.message} onRetry={() => query.refetch()} />;
  if (!form) return null;

  const set = (key: keyof Form, value: string) => {
    setForm(prev => (prev ? { ...prev, [key]: value } : prev));
    setErrors(prev => { const next = { ...prev }; delete next[key]; return next; });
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

  const currentSkills = query.data?.skills ?? [];

  return (
    <div>
      <PageHeader
        number="U"
        kicker="Unified profile"
        title="One profile. Every module."
        description="Changes here propagate to discovery, gap analysis, roadmaps, eligibility checks, your twin and generated documents. Nothing is silently replaced — invalid values are rejected with the reason."
        actions={saved ? <Stamp kind="live"><Check className="h-3 w-3" /> Saved</Stamp> : undefined}
      />

      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="space-y-8">
          <div className="border border-line bg-card p-6">
            <SectionTitle hint="identity">Who you are</SectionTitle>
            <div className="space-y-4">
              <Field label="Full name" error={errors.fullName}>
                <input className={inputClass} value={form.fullName} onChange={e => set("fullName", e.target.value)} autoComplete="name" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone" hint="7–15 digits, optional" error={errors.phone}>
                  <input className={inputClass} value={form.phone} onChange={e => set("phone", e.target.value)} inputMode="tel" />
                </Field>
                <Field label="Email" hint="Managed by your Manus sign-in">
                  <input className={cn(inputClass, "bg-ink/5 text-muted-foreground")} value={query.data?.profile ? "" : ""} readOnly placeholder="Set by your login" />
                </Field>
                <Field label="Country" error={errors.country}>
                  <input className={inputClass} value={form.country} onChange={e => set("country", e.target.value)} />
                </Field>
                <Field label="City" error={errors.city}>
                  <input className={inputClass} value={form.city} onChange={e => set("city", e.target.value)} />
                </Field>
              </div>
            </div>
          </div>

          <div className="border border-line bg-card p-6">
            <SectionTitle hint="education-aware">Academic context</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Education level" error={errors.educationLevel}>
                <select className={inputClass} value={form.educationLevel} onChange={e => set("educationLevel", e.target.value)}>
                  {EDUCATION_LEVELS.map(l => <option key={l} value={l}>{educationLabels[l]}</option>)}
                </select>
              </Field>
              <Field label="Degree / programme" error={errors.degree}>
                <input className={inputClass} value={form.degree} onChange={e => set("degree", e.target.value)} />
              </Field>
              <Field label="Specialization" error={errors.specialization}>
                <input className={inputClass} value={form.specialization} onChange={e => set("specialization", e.target.value)} />
              </Field>
              <Field label="Institution" error={errors.institution}>
                <input className={inputClass} value={form.institution} onChange={e => set("institution", e.target.value)} />
              </Field>
              <Field label="Current year" hint="1–6" error={errors.academicYear}>
                <input className={inputClass} value={form.academicYear} onChange={e => set("academicYear", e.target.value)} inputMode="numeric" />
              </Field>
              <Field label="Expected graduation" error={errors.graduationYear}>
                <input className={inputClass} value={form.graduationYear} onChange={e => set("graduationYear", e.target.value)} inputMode="numeric" />
              </Field>
              <Field label="CGPA" hint="0–10, leave blank if unused" error={errors.cgpa}>
                <input className={inputClass} value={form.cgpa} onChange={e => set("cgpa", e.target.value)} inputMode="decimal" />
              </Field>
              <Field label="Percentage" hint="0–100, leave blank if unused" error={errors.percentage}>
                <input className={inputClass} value={form.percentage} onChange={e => set("percentage", e.target.value)} inputMode="decimal" />
              </Field>
            </div>
          </div>

          <div className="border border-line bg-card p-6">
            <SectionTitle hint="direction">Target and capacity</SectionTitle>
            <div className="space-y-4">
              <Field label="Target career" error={errors.targetCareerSlug}>
                <select className={inputClass} value={form.targetCareerSlug} onChange={e => set("targetCareerSlug", e.target.value)}>
                  <option value="">Not sure yet</option>
                  {clusters.map(([cluster, list]) => (
                    <optgroup key={cluster} label={cluster}>
                      {list.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                    </optgroup>
                  ))}
                </select>
              </Field>
              <Field label="Your goal in your own words" error={errors.careerGoal}>
                <textarea className={cn(inputClass, "min-h-[100px]")} value={form.careerGoal} onChange={e => set("careerGoal", e.target.value)} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Hours / week" error={errors.weeklyHours}>
                  <input className={inputClass} value={form.weeklyHours} onChange={e => set("weeklyHours", e.target.value)} inputMode="numeric" />
                </Field>
                <Field label="GitHub" error={errors.githubUrl}>
                  <input className={inputClass} value={form.githubUrl} onChange={e => set("githubUrl", e.target.value)} placeholder="https://github.com/you" />
                </Field>
                <Field label="LinkedIn" error={errors.linkedinUrl}>
                  <input className={inputClass} value={form.linkedinUrl} onChange={e => set("linkedinUrl", e.target.value)} placeholder="https://linkedin.com/in/you" />
                </Field>
              </div>
              {errors._form && <p className="border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{errors._form}</p>}
              <button onClick={submit} disabled={save.isPending} className="inline-flex items-center gap-2 bg-violet px-6 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-white hover:bg-ink disabled:opacity-50">
                {save.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Save profile
              </button>
            </div>
          </div>
        </section>

        <aside>
          <div className="border border-line bg-card p-6">
            <SectionTitle hint={`${currentSkills.length} tracked`}>Skills</SectionTitle>
            {currentSkills.length === 0 ? (
              <p className="text-sm text-muted-foreground">Add your first skill below. Track only what you can honestly claim.</p>
            ) : (
              <ul className="divide-y divide-line">
                {currentSkills.map(s => (
                  <li key={s.skillSlug} className="flex items-start justify-between gap-2 py-2.5">
                    <div>
                      <p className="text-sm font-medium">{skillName(s.skillSlug)}</p>
                      <p className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{s.evidence.replace("_", " ")} · {s.proficiency}/5 · {skillBySlug.get(s.skillSlug)?.category ?? "Other"}</p>
                    </div>
                    <button onClick={() => removeSkill.mutate({ skillSlug: s.skillSlug })} aria-label={`Remove ${skillName(s.skillSlug)}`} className="mt-1 text-muted-foreground hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5 border-t border-line pt-4">
              <p className="label mb-2">Add a skill</p>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input value={skillQuery} onChange={e => setSkillQuery(e.target.value)} placeholder="Search the skill catalogue" className="w-full border border-input bg-paper py-2 pl-8 pr-2 text-sm" />
              </div>
              <div className="mt-2 max-h-40 space-y-1 overflow-y-auto">
                {suggestions.map(s => (
                  <button key={s.slug} onClick={() => setPicked(s.slug)} className={cn("flex w-full items-center justify-between border px-2 py-1.5 text-left text-xs", picked === s.slug ? "border-violet bg-violet/5" : "border-transparent hover:bg-ink/5")}>
                    <span>{s.name}</span>
                    <span className="font-mono text-[9px] uppercase text-muted-foreground">{s.category}</span>
                  </button>
                ))}
                {suggestions.length === 0 && <p className="text-xs text-muted-foreground">No matching skills left to add.</p>}
              </div>
              {picked && (
                <div className="mt-3 space-y-2 border border-violet/30 bg-violet/[0.03] p-3">
                  <p className="text-sm font-medium">{skillName(picked)}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="label mb-1 block">Proficiency</span>
                      <select value={proficiency} onChange={e => setProficiency(Number(e.target.value))} className="w-full border border-input bg-card px-2 py-1.5 text-xs">
                        {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} — {["just started", "basic", "working", "confident", "strong"][n - 1]}</option>)}
                      </select>
                    </label>
                    <label className="block">
                      <span className="label mb-1 block">Evidence</span>
                      <select value={evidence} onChange={e => setEvidence(e.target.value as typeof evidence)} className="w-full border border-input bg-card px-2 py-1.5 text-xs">
                        {EVIDENCE.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                    </label>
                  </div>
                  <button onClick={() => addSkill.mutate({ skillSlug: picked, proficiency, evidence, note: "" })} disabled={addSkill.isPending} className="inline-flex w-full items-center justify-center gap-1 bg-ink px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-paper hover:bg-violet disabled:opacity-50">
                    {addSkill.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />} Add skill
                  </button>
                </div>
              )}
              {skillError && <p className="mt-2 text-xs text-destructive">{skillError}</p>}
              <InlineError message={picked ? undefined : skillError} />
            </div>
          </div>

          <div className="mt-6 border border-line bg-paper p-4">
            <p className="label mb-2">What we never do</p>
            <ul className="space-y-1 text-[11px] text-muted-foreground">
              <li>· Invent a CGPA, employer or certification</li>
              <li>· Treat a self-declared skill as verified</li>
              <li>· Hide requirements you do not meet</li>
              <li>· Show expired opportunities as active</li>
            </ul>
            <div className="mt-3 flex flex-wrap gap-1"><Tag tone="violet">Server-validated</Tag><Tag tone="lime">Inline errors</Tag></div>
          </div>
        </aside>
      </div>
    </div>
  );
}
