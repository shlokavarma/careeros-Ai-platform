import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { milestones as milestonesTable } from "../../drizzle/schema";
import { aiJson, aiText, profileContext, schemas } from "../ai";
import { gapAnalysis, matchCareer, rankCareers, traitScores } from "../intelligence";
import {
  createGoal,
  createRoadmap,
  dashboardSnapshot,
  deleteGoal,
  getActiveRoadmap,
  getMilestones,
  getProfile,
  latestDiscovery,
  listGoals,
  listSkills,
  saveDiscovery,
  toggleGoal,
  toggleMilestone,
} from "../queries";
import { assessmentQuestions } from "@shared/catalog/exploration";
import { careerBySlug } from "@shared/catalog/careers";
import { skillBySlug, skillName } from "@shared/catalog/skills";
import { assessmentInputSchema, goalInputSchema } from "@shared/validation";

type Stage = "beginner" | "intermediate" | "advanced";
type MilestoneType = "skill" | "project" | "certification" | "action";

interface RoadmapItem {
  stage: Stage;
  title: string;
  description: string;
  type: MilestoneType;
  skillSlug: string;
  week: number;
}

function fallbackRoadmap(targetName: string, gaps: ReturnType<typeof gapAnalysis>, weeklyHours: number): { title: string; summary: string; items: RoadmapItem[] } {
  const pace = weeklyHours >= 15 ? 1 : weeklyHours >= 8 ? 1.5 : 2;
  const items: RoadmapItem[] = [];
  const stages: Stage[] = ["beginner", "intermediate", "advanced"];
  const perStage = Math.ceil(gaps.length / 3);
  let week = 1;
  stages.forEach((stage, index) => {
    const stageGaps = gaps.slice(index * perStage, index * perStage + perStage);
    stageGaps.forEach(gap => {
      const meta = skillBySlug.get(gap.slug);
      items.push({
        stage,
        title: `Learn ${gap.name}`,
        description: meta?.description ?? `Build working knowledge of ${gap.name}.`,
        type: "skill",
        skillSlug: gap.slug,
        week,
      });
      week += pace;
    });
    const projectGap = stageGaps[0];
    items.push({
      stage,
      title: index === 0 ? `Ship a first ${targetName.toLowerCase()} project` : index === 1 ? "Ship an intermediate portfolio project" : "Ship a capstone project",
      description: projectGap
        ? `Apply ${projectGap.name} in a small project: ${projectGap.projectIdeas[0] ?? "build something you can demo and document."}`
        : "Build something you can demo, document and discuss in interviews.",
      type: "project",
      skillSlug: projectGap?.slug ?? "",
      week,
    });
    week += pace;
  });
  items.push({
    stage: "advanced",
    title: "Prepare applications and interviews",
    description: `Review ${targetName} job descriptions, tailor your resume, and run at least two mock interviews.`,
    type: "action",
    skillSlug: "",
    week: week + 1,
  });
  return {
    title: `${targetName} roadmap`,
    summary: `A ${Math.ceil(week)}-week plan starting from your current gaps, paced for ${weeklyHours} hours per week. Generated from the skill catalog — review and adjust it as you learn.`,
    items: items.slice(0, 14),
  };
}

function normalizeRoadmap(raw: unknown, targetName: string, weeklyHours: number, gaps: ReturnType<typeof gapAnalysis>) {
  const fallback = fallbackRoadmap(targetName, gaps, weeklyHours);
  const parsed = raw as { title?: string; summary?: string; stages?: { stage?: string; milestones?: { title?: string; description?: string; type?: string; skillSlug?: string; week?: number }[] }[] } | null;
  if (!parsed?.stages?.length) return fallback;
  const items: RoadmapItem[] = [];
  let fallbackWeek = 1;
  for (const stage of parsed.stages) {
    const stageName = (["beginner", "intermediate", "advanced"] as const).includes(stage.stage as Stage) ? (stage.stage as Stage) : "beginner";
    for (const m of stage.milestones ?? []) {
      if (!m.title) continue;
      const type = (["skill", "project", "certification", "action"] as const).includes(m.type as MilestoneType) ? (m.type as MilestoneType) : "action";
      const skillSlug = m.skillSlug && skillBySlug.has(m.skillSlug) ? m.skillSlug : "";
      items.push({
        stage: stageName,
        title: m.title.slice(0, 190),
        description: (m.description ?? "").slice(0, 900),
        type,
        skillSlug,
        week: Math.min(52, Math.max(1, Math.round(m.week ?? fallbackWeek))),
      });
      fallbackWeek = Math.max(fallbackWeek + 1, Math.round(m.week ?? fallbackWeek) + 1);
    }
  }
  if (items.length < 4) return fallback;
  items.sort((a, b) => a.week - b.week);
  return {
    title: (parsed.title ?? `${targetName} roadmap`).slice(0, 170),
    summary: (parsed.summary ?? fallback.summary).slice(0, 1200),
    items: items.slice(0, 16),
  };
}

export const discoveryRouter = router({
  latest: protectedProcedure.query(async ({ ctx }) => latestDiscovery(ctx.user.id)),

  run: protectedProcedure.input(assessmentInputSchema).mutation(async ({ ctx, input }) => {
    const [profile, skills] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id)]);
    const traits = traitScores(input.answers, assessmentQuestions);
    const results = rankCareers(traits, skills, 6);
    const topTraits = Object.entries(traits)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([t]) => t)
      .join(", ");
    const fallbackSummary = `Your answers lean toward ${topTraits.replace(/,/g, ", ")} patterns. The top match is ${results[0]?.name ?? "still unclear"}, driven mostly by interest fit rather than existing skills. Treat these as hypotheses to test with small projects, not fixed labels.`;
    const aiSummary = await aiText(
      "Write a 3–4 sentence interpretation of a career-interest assessment. Be concrete about the student's strongest work preferences and name one experiment to test the top recommendation. Do not overclaim certainty.",
      `${profileContext(profile, skills)}\n\nTrait scores: ${JSON.stringify(traits)}\nTop recommendations: ${results.map(r => `${r.name} (${r.fit}% interest-skill blend; matched: ${r.matched.join(", ") || "none"})`).join("; ")}`,
      400,
    );
    const summary = aiSummary ?? fallbackSummary;
    const id = await saveDiscovery(ctx.user.id, input.answers, traits, results, summary);
    return { id, traits, results, summary };
  }),
});

export const roadmapRouter = router({
  get: protectedProcedure.query(async ({ ctx }) => {
    const [roadmap, all] = await Promise.all([getActiveRoadmap(ctx.user.id), getMilestones(ctx.user.id)]);
    const items = roadmap ? all.filter(m => m.roadmapId === roadmap.id) : [];
    const done = items.filter(m => m.status === "done").length;
    return { roadmap, milestones: items, progress: items.length ? Math.round((done / items.length) * 100) : 0 };
  }),

  generate: protectedProcedure.mutation(async ({ ctx }) => {
    const [profile, skills] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id)]);
    if (!profile) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Complete your profile first." });
    if (!profile.targetCareerSlug) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Choose a target career before generating a roadmap." });
    const career = careerBySlug.get(profile.targetCareerSlug);
    if (!career) throw new TRPCError({ code: "BAD_REQUEST", message: "Target career not found in the catalog." });

    const gaps = gapAnalysis(career, skills);
    const match = matchCareer(career, skills);
    const fallback = fallbackRoadmap(career.name, gaps, profile.weeklyHours);

    const ai = await aiJson<unknown>(
      "roadmap",
      schemas.roadmap,
      "You are a career planner. Build a realistic, sequenced roadmap. Use only skills from the provided gap list (exact slugs). Keep 3–5 milestones per stage, ordered by week, and tie projects to the target role. Never promise a job outcome.",
      `${profileContext(profile, skills)}\n\nTarget career: ${career.name} — ${career.summary}\nRequired skills: ${career.requiredSkills.map(r => `${r.slug} (weight ${r.weight})`).join(", ")}\nMissing skills with priorities: ${gaps.map(g => `${g.slug} (${g.priority}, prerequisites: ${g.prerequisites.join("/") || "none"})`).join("; ") || "none — focus on projects and evidence"}\nCurrent coverage: ${match.covered}/${match.total} core skills.\nBuild a 10–16 week plan for ${profile.weeklyHours} hours/week. Milestone types: skill, project, certification, action. Use skillSlug "" when not a skill.`,
      3000,
    );

    const plan = normalizeRoadmap(ai, career.name, profile.weeklyHours, gaps);
    await createRoadmap(ctx.user.id, career.slug, plan.title, plan.summary, plan.items);
    const roadmap = await getActiveRoadmap(ctx.user.id);
    const items = (await getMilestones(ctx.user.id)).filter(m => m.roadmapId === roadmap?.id);
    return { roadmap, milestones: items, aiGenerated: Boolean(ai) };
  }),

  toggle: protectedProcedure
    .input(z.object({ milestoneId: z.coerce.number().int().positive(), done: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const items = await toggleMilestone(ctx.user.id, input.milestoneId, input.done);
      const roadmap = await getActiveRoadmap(ctx.user.id);
      const filtered = roadmap ? items.filter(m => m.roadmapId === roadmap.id) : [];
      return { milestones: filtered, progress: filtered.length ? Math.round((filtered.filter(m => m.status === "done").length / filtered.length) * 100) : 0 };
    }),

  clear: protectedProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
    const roadmap = await getActiveRoadmap(ctx.user.id);
    if (roadmap) {
      await db.delete(milestonesTable).where(and(eq(milestonesTable.roadmapId, roadmap.id), eq(milestonesTable.userId, ctx.user.id)));
    }
    return { ok: true };
  }),
});

export const learningRouter = router({
  plan: protectedProcedure.query(async ({ ctx }) => {
    const [profile, skills] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id)]);
    const career = profile?.targetCareerSlug ? careerBySlug.get(profile.targetCareerSlug) : undefined;
    if (!profile || !career) return { career: null, modules: [], owned: skills };
    const gaps = gapAnalysis(career, skills);
    // Sequence: skills whose prerequisites are owned or absent come first.
    const owned = new Set(skills.map(s => s.skillSlug));
    const ordered = [...gaps].sort((a, b) => {
      const aReady = a.prerequisites.filter(p => !owned.has(p)).length;
      const bReady = b.prerequisites.filter(p => !owned.has(p)).length;
      return aReady - bReady || b.weight - a.weight;
    });
    return {
      career: { slug: career.slug, name: career.name },
      modules: ordered.map((gap, index) => ({
        ...gap,
        order: index + 1,
        blockedBy: gap.prerequisites.filter(p => !owned.has(p)).map(p => skillName(p)),
      })),
      owned: skills,
    };
  }),
});

export const goalsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => listGoals(ctx.user.id)),

  create: protectedProcedure.input(goalInputSchema).mutation(async ({ ctx, input }) => {
    const goals = await createGoal(ctx.user.id, input);
    return { goals };
  }),

  toggle: protectedProcedure
    .input(z.object({ id: z.coerce.number().int().positive(), done: z.boolean() }))
    .mutation(async ({ ctx, input }) => ({ goals: await toggleGoal(ctx.user.id, input.id, input.done) })),

  remove: protectedProcedure
    .input(z.object({ id: z.coerce.number().int().positive() }))
    .mutation(async ({ ctx, input }) => ({ goals: await deleteGoal(ctx.user.id, input.id) })),

  review: protectedProcedure.mutation(async ({ ctx }) => {
    const snap = await dashboardSnapshot(ctx.user.id);
    const done = snap.goals.filter(g => g.status === "done").length;
    const overdue = snap.goals.filter(g => g.status === "todo" && g.weekStart < new Date().toISOString().slice(0, 10));
    const fallback = `${done} of ${snap.goals.length} goals completed. ${overdue.length ? `${overdue.length} goal${overdue.length > 1 ? "s are" : " is"} past its week — pick the smallest one and finish it today.` : "Nothing is overdue."} Next best action: ${snap.milestones.find(m => m.status === "todo")?.title ?? "add one roadmap milestone this week"}.`;
    const text = await aiText(
      "Write a short, direct weekly progress review (max 120 words). Celebrate specifics, name what slipped without shaming, and give exactly one next action. Use only the supplied data.",
      `${profileContext(snap.profile, snap.skills)}\nGoals this period: ${snap.goals.map(g => `${g.title} [${g.status}]`).join("; ") || "none"}\nRoadmap milestones done: ${snap.milestones.filter(m => m.status === "done").length}/${snap.milestones.length}\nProjects: ${snap.projects.map(p => `${p.title} [${p.status}]`).join("; ") || "none"}\nInterviews completed: ${snap.interviews.filter(i => i.status === "completed").length}`,
      400,
    );
    return { review: text ?? fallback };
  }),
});
