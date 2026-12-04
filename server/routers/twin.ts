import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { aiJson, profileContext, schemas } from "../ai";
import { eligibilityFor, gapAnalysis, matchCareer, readiness, rankCareers } from "../intelligence";
import { dashboardSnapshot, getProfile, listSkills } from "../queries";
import { careers, careerBySlug } from "@shared/catalog/careers";
import { alternativePaths, assessmentQuestions } from "@shared/catalog/exploration";
import { opportunities } from "@shared/catalog/opportunities";
import { skillBySlug, skillName } from "@shared/catalog/skills";

function simulatedReadiness(snapshot: Awaited<ReturnType<typeof dashboardSnapshot>>, extraSkills: string[], extraProjects: number, targetSlug: string | null) {
  const fakeSkills = [
    ...snapshot.skills,
    ...extraSkills.map(slug => ({
      id: -1,
      userId: snapshot.profile?.userId ?? 0,
      skillSlug: slug,
      proficiency: 3,
      evidence: "self_declared" as const,
      note: "simulated",
      createdAt: new Date(),
      updatedAt: new Date(),
    })),
  ];
  const fakeProjects = [
    ...snapshot.projects,
    ...Array.from({ length: extraProjects }, (_, i) => ({ id: -i - 1, userId: 0, title: "Simulated project", summary: "", level: "intermediate" as const, status: "completed" as const, techStack: null, skills: null, highlights: null, githubUrl: null, demoUrl: null, origin: "personal" as const, createdAt: new Date(), updatedAt: new Date() })),
  ];
  const profile = snapshot.profile ? { ...snapshot.profile, targetCareerSlug: targetSlug ?? snapshot.profile.targetCareerSlug } : null;
  return readiness({ profile, skills: fakeSkills, projects: fakeProjects, milestones: snapshot.milestones, interviews: snapshot.interviews });
}

export const twinRouter = router({
  snapshot: protectedProcedure.query(async ({ ctx }) => {
    const snapshot = await dashboardSnapshot(ctx.user.id);
    const target = snapshot.profile?.targetCareerSlug ? careerBySlug.get(snapshot.profile.targetCareerSlug) : undefined;
    const readinessResult = readiness(snapshot);
    const match = target ? matchCareer(target, snapshot.skills) : null;
    const gaps = target ? gapAnalysis(target, snapshot.skills) : [];

    const network = new Map<string, { name: string; slug: string; proficiency: number; verified: boolean; category: string }[]>();
    const evidence = new Set<string>();
    for (const p of snapshot.projects) if (p.status === "completed") for (const s of p.skills ?? []) evidence.add(s);
    for (const s of snapshot.skills) {
      if (s.evidence !== "self_declared") evidence.add(s.skillSlug);
      const meta = skillBySlug.get(s.skillSlug);
      const category = meta?.category ?? "Other";
      network.set(category, [...(network.get(category) ?? []), { name: skillName(s.skillSlug), slug: s.skillSlug, proficiency: s.proficiency, verified: evidence.has(s.skillSlug), category }]);
    }

    const eligibleOpportunities = snapshot.profile
      ? opportunities.filter(o => eligibilityFor(o, snapshot.profile, snapshot.skills).verdict === "eligible").length
      : 0;

    return {
      profile: snapshot.profile,
      target: target ? { slug: target.slug, name: target.name, cluster: target.cluster, summary: target.summary } : null,
      readiness: readinessResult,
      match,
      gaps,
      network: [...network.entries()].map(([category, items]) => ({ category, items })),
      timeline: snapshot.milestones.slice(0, 30).map(m => ({ id: m.id, title: m.title, stage: m.stage, status: m.status, week: m.week, type: m.type })),
      projects: snapshot.projects,
      interviews: snapshot.interviews.filter(i => i.status === "completed"),
      eligibleOpportunities,
      totalOpportunities: opportunities.length,
      discovery: snapshot.discovery,
      simOptions: (target ? [...new Set([...target.requiredSkills.map(r => r.slug), ...careers.slice(0, 4).flatMap(c => c.requiredSkills.slice(0, 2).map(r => r.slug))])] : careers.slice(0, 6).flatMap(c => c.requiredSkills.slice(0, 2).map(r => r.slug)))
        .filter(s => !snapshot.skills.some(o => o.skillSlug === s))
        .slice(0, 8)
        .map(slug => ({ slug, name: skillName(slug) })),
    };
  }),

  simulate: protectedProcedure
    .input(z.object({
      addSkills: z.array(z.string().max(80)).max(8).default([]),
      addProjects: z.coerce.number().int().min(0).max(10).default(0),
      targetSlug: z.string().trim().max(80).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const snapshot = await dashboardSnapshot(ctx.user.id);
      if (!snapshot.profile) return null;
      const before = readiness(snapshot);
      const target = (input.targetSlug || snapshot.profile.targetCareerSlug) ?? null;
      const career = target ? careerBySlug.get(target) : undefined;
      const after = simulatedReadiness(snapshot, input.addSkills, input.addProjects, target);
      const beforeMatch = career ? matchCareer(career, snapshot.skills) : null;
      const fakeSkills = [...snapshot.skills, ...input.addSkills.map(s => ({ id: -1, userId: ctx.user.id, skillSlug: s, proficiency: 3, evidence: "self_declared" as const, note: "simulated", createdAt: new Date(), updatedAt: new Date() }))];
      const afterMatch = career ? matchCareer(career, fakeSkills) : null;

      const eligibleBefore = opportunities.filter(o => eligibilityFor(o, snapshot.profile, snapshot.skills).verdict === "eligible").length;
      const eligibleAfter = opportunities.filter(o => eligibilityFor(o, snapshot.profile, fakeSkills).verdict === "eligible").length;
      const simulatedWeeks = input.addSkills.length * 3 + input.addProjects * 2;

      return {
        before: { score: before.score, label: before.label, components: before.components },
        after: { score: after.score, label: after.label, components: after.components },
        delta: after.score - before.score,
        career: career ? { slug: career.slug, name: career.name } : null,
        matchBefore: beforeMatch,
        matchAfter: afterMatch,
        newSkills: input.addSkills.map(s => ({ slug: s, name: skillName(s) })),
        eligibleBefore,
        eligibleAfter,
        simulatedWeeks,
        disclaimer: "SIMULATED — this models how tracked skills and projects change the readiness index. It is not a prediction of hiring outcomes or guaranteed eligibility.",
      };
    }),

  gapFor: protectedProcedure
    .input(z.object({ careerSlug: z.string().trim().min(2).max(80) }))
    .query(async ({ ctx, input }) => {
      const career = careerBySlug.get(input.careerSlug);
      if (!career) return null;
      const [profile, skills] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id)]);
      const match = matchCareer(career, skills);
      const gaps = gapAnalysis(career, skills);
      return {
        career: {
          slug: career.slug,
          name: career.name,
          cluster: career.cluster,
          summary: career.summary,
          responsibilities: career.responsibilities,
          qualifications: career.qualifications,
          education: career.education,
          paths: career.paths,
          alternatives: career.alternatives,
        },
        match,
        gaps,
        preferredMissing: career.preferredSkills.filter(s => !skills.some(o => o.skillSlug === s)).map(s => skillName(s)),
        profileReady: Boolean(profile),
        weeksEstimate: Math.ceil(gaps.reduce((sum, g) => sum + (g.weight === 3 ? 4 : g.weight === 2 ? 3 : 2), 0) / Math.max(1, Math.min(3, Math.floor((profile?.weeklyHours ?? 8) / 4)))),
      };
    }),
});

export const dashboardRouter = router({
  summary: protectedProcedure.query(async ({ ctx }) => {
    const snapshot = await dashboardSnapshot(ctx.user.id);
    const profile = snapshot.profile;
    const readinessResult = readiness(snapshot);
    const target = profile?.targetCareerSlug ? careerBySlug.get(profile.targetCareerSlug) : undefined;
    const match = target ? matchCareer(target, snapshot.skills) : null;
    const fields = profile ? [profile.fullName, profile.degree, profile.institution, profile.careerGoal, profile.targetCareerSlug, profile.graduationYear] : [];
    const completeness = profile ? Math.round((fields.filter(Boolean).length / fields.length) * 100) : 0;
    const latestDiscovery = snapshot.discovery?.results as { name: string; fit: number }[] | undefined;
    return {
      profile,
      readiness: readinessResult,
      completeness,
      target: target ? { slug: target.slug, name: target.name } : null,
      match,
      nextMilestone: snapshot.milestones.find(m => m.status === "todo") ?? null,
      counts: {
        skills: snapshot.skills.length,
        verifiedSkills: snapshot.skills.filter(s => s.evidence !== "self_declared").length,
        projects: snapshot.projects.length,
        completedProjects: snapshot.projects.filter(p => p.status === "completed").length,
        milestones: snapshot.milestones.length,
        doneMilestones: snapshot.milestones.filter(m => m.status === "done").length,
        interviews: snapshot.interviews.filter(i => i.status === "completed").length,
        openGoals: snapshot.goals.filter(g => g.status === "todo").length,
      },
      topCareer: latestDiscovery?.[0] ?? null,
      goals: snapshot.goals.slice(0, 5),
      roadmap: snapshot.roadmap ? { title: snapshot.roadmap.title, progress: snapshot.milestones.length ? Math.round((snapshot.milestones.filter(m => m.status === "done").length / snapshot.milestones.length) * 100) : 0 } : null,
    };
  }),
});

export const explorationRouter = router({
  hiddenCareers: protectedProcedure.mutation(async ({ ctx }) => {
    const [profile, skills] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id)]);
    if (!profile) return { careers: [] as { name: string; why: string; skills: string[]; firstStep: string; caution: string }[], aiGenerated: false };
    const traitAnswers = {} as Record<string, string>;
    const traits = rankCareers(
      Object.fromEntries(["build", "analyze", "protect", "create", "organize", "influence", "explore", "lead"].map(t => [t, 1])),
      skills,
      6,
    );
    void traitAnswers;
    void assessmentQuestions;
    const fallback = alternativePaths
      .filter(p => !traits.slice(0, 3).some(t => t.name.toLowerCase().includes(p.title.toLowerCase())))
      .slice(0, 4)
      .map(p => ({
        name: p.title,
        why: `${p.summary} Your ${p.transferable.join(", ").toLowerCase()} background transfers directly.`,
        skills: p.toLearn.map(skillName),
        firstStep: p.firstStep,
        caution: "This is a suggestion to explore, not a claim that the role is in demand in your region. Check real postings before committing.",
      }));
    const ai = await aiJson<{ careers: { name: string; why: string; skills: string[]; firstStep: string; caution: string }[] }>(
      "hiddenCareers",
      schemas.hiddenCareers,
      "Suggest four less-obvious careers adjacent to the student's profile and target. Use real job titles only. Explain the transferable link concretely and give a first exploratory step. Add a caution about verifying local demand. Do not invent salaries or statistics.",
      `${profileContext(profile, skills)}\nCurrent top interests: ${traits.slice(0, 3).map(t => t.name).join(", ")}`,
      1600,
    );
    return { careers: ai?.careers?.length ? ai.careers.slice(0, 4) : fallback, aiGenerated: Boolean(ai?.careers?.length) };
  }),
});
