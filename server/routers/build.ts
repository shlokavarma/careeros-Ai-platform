import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { aiJson, aiText, profileContext, schemas } from "../ai";
import { gapAnalysis, matchCareer } from "../intelligence";
import {
  createProject,
  deleteProject,
  getProfile,
  listProjectIdeas,
  listProjects,
  listResumes,
  listSkills,
  replaceProjectIdeas,
  saveResume,
  updateProject,
} from "../queries";
import { careerBySlug } from "@shared/catalog/careers";
import { skillBySlug, skillName } from "@shared/catalog/skills";
import { projectInputSchema, resumeSchema } from "@shared/validation";
import type { UserProject, UserSkill } from "../../drizzle/schema";

const LEVELS = ["beginner", "intermediate", "advanced"] as const;

function fallbackIdeas(level: "beginner" | "intermediate" | "advanced", gaps: ReturnType<typeof gapAnalysis>, targetName: string) {
  const pool = gaps.length ? gaps : [];
  const source = pool.length
    ? pool.flatMap(g => g.projectIdeas.map((idea, i) => ({ idea, skill: g.name, slug: g.slug, rank: g.weight - i * 0.1 })))
    : [
        { idea: "Build a small tool that solves a problem you personally have", skill: "General engineering", slug: "", rank: 1 },
        { idea: "Recreate a feature you admire and document the trade-offs", skill: "General engineering", slug: "", rank: 1 },
      ];
  source.sort((a, b) => b.rank - a.rank);
  return source.slice(0, 3).map((item, index) => ({
    title: item.idea,
    summary: `${level === "beginner" ? "A scoped first build" : level === "intermediate" ? "A portfolio-grade build" : "A capstone-level build"} that demonstrates ${item.skill} for ${targetName}. Keep the scope small enough to finish and document.`,
    stack: item.slug ? [skillName(item.slug), "Git", "README with setup steps"] : ["Your preferred stack", "Git"],
    steps: [
      "Write a one-paragraph problem statement and three acceptance criteria.",
      "Build the smallest working version, then add one meaningful feature.",
      "Add tests or a manual test log, a README, and a short demo video.",
      index === 0 ? "Publish the repository and link it in your passport." : "Ask one person to try it and note what confused them.",
    ],
    skills: item.slug ? [item.slug] : [],
  }));
}

export const projectsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const [projects, ideas] = await Promise.all([listProjects(ctx.user.id), listProjectIdeas(ctx.user.id)]);
    return { projects, ideas };
  }),

  create: protectedProcedure.input(projectInputSchema).mutation(async ({ ctx, input }) => {
    const projects = await createProject(ctx.user.id, input);
    return { projects };
  }),

  update: protectedProcedure
    .input(z.object({
      id: z.coerce.number().int().positive(),
      patch: z.object({
        title: z.string().trim().min(3).max(160).optional(),
        summary: z.string().trim().max(2000).optional(),
        level: z.enum(LEVELS).optional(),
        status: z.enum(["idea", "building", "completed"]).optional(),
        techStack: z.array(z.string().max(40)).max(15).optional(),
        skills: z.array(z.string().max(80)).max(15).optional(),
        highlights: z.string().trim().max(2000).optional(),
        githubUrl: z.string().trim().max(255).optional(),
        demoUrl: z.string().trim().max(255).optional(),
      }),
    }))
    .mutation(async ({ ctx, input }) => ({ projects: await updateProject(ctx.user.id, input.id, input.patch) })),

  remove: protectedProcedure
    .input(z.object({ id: z.coerce.number().int().positive() }))
    .mutation(async ({ ctx, input }) => ({ projects: await deleteProject(ctx.user.id, input.id) })),

  generateIdeas: protectedProcedure
    .input(z.object({ level: z.enum(LEVELS) }))
    .mutation(async ({ ctx, input }) => {
      const [profile, skills] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id)]);
      const career = profile?.targetCareerSlug ? careerBySlug.get(profile.targetCareerSlug) : undefined;
      if (!profile || !career) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Set a target career before generating project ideas." });
      const gaps = gapAnalysis(career, skills);
      const fallback = fallbackIdeas(input.level, gaps, career.name);
      const ai = await aiJson<{ ideas: { title: string; summary: string; level: "beginner" | "intermediate" | "advanced"; stack: string[]; steps: string[]; skills: string[] }[] }>(
        "projectIdeas",
        schemas.projectIdeas,
        "Generate exactly three portfolio project ideas at the requested level for the student's target career. Each must be finishable by one student, use realistic free tools, include 4 concrete build steps, and list demonstrated skills. Do not invent awards or metrics.",
        `${profileContext(profile, skills)}\nTarget career: ${career.name}. Requested level: ${input.level}.\nGaps: ${gaps.map(g => g.name).join(", ") || "none"}.\nMake the three ideas distinct in scope and domain.`,
        2200,
      );
      const ideas = ai?.ideas?.length
        ? ai.ideas.slice(0, 3).map(i => ({ ...i, stack: i.stack.slice(0, 8), steps: i.steps.slice(0, 6), skills: i.skills.slice(0, 6) }))
        : fallback;
      const saved = await replaceProjectIdeas(ctx.user.id, career.slug, input.level, ideas);
      return { ideas: saved, aiGenerated: Boolean(ai?.ideas?.length) };
    }),
});

interface ResumeContent {
  headline: string;
  summary: string;
  experience: { title: string; org: string; period: string; points: string[] }[];
  education: string;
  skills: string[];
  projects: { title: string; points: string[] }[];
}

function buildDraft(profile: NonNullable<Awaited<ReturnType<typeof getProfile>>>, skills: UserSkill[], projects: UserProject[], targetName: string): ResumeContent {
  const topSkills = skills.slice(0, 12).map(s => skillName(s.skillSlug));
  const completed = projects.filter(p => p.status === "completed");
  return {
    headline: `${profile.degree}${profile.specialization ? ` (${profile.specialization})` : ""} student targeting ${targetName}`,
    summary: `${profile.academicYear ? `Year ${profile.academicYear} ` : ""}${profile.degree} student at ${profile.institution} with a focus on ${targetName}. ${profile.careerGoal ?? ""} Comfortable learning quickly and documenting work.`.slice(0, 600),
    experience: [],
    education: `${profile.degree}${profile.specialization ? `, ${profile.specialization}` : ""} — ${profile.institution} (expected ${profile.graduationYear})${profile.cgpa ? ` · CGPA ${profile.cgpa}/10` : ""}`,
    skills: topSkills,
    projects: completed.slice(0, 4).map(p => ({
      title: p.title,
      points: [
        p.summary ?? "Describe the problem, your approach and the result.",
        p.techStack?.length ? `Built with ${p.techStack.join(", ")}.` : "List the tools and languages you used.",
        p.highlights ?? "Add one measurable or verifiable outcome.",
      ],
    })),
  };
}

export const identityRouter = router({
  resumes: protectedProcedure.query(async ({ ctx }) => listResumes(ctx.user.id)),

  draft: protectedProcedure.mutation(async ({ ctx }) => {
    const [profile, skills, projects] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id), listProjects(ctx.user.id)]);
    if (!profile) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Complete your profile first." });
    const target = profile.targetCareerSlug ? careerBySlug.get(profile.targetCareerSlug)?.name ?? profile.targetCareerSlug : "a technical role";
    return { draft: buildDraft(profile, skills, projects, target) };
  }),

  save: protectedProcedure.input(resumeSchema.extend({ id: z.coerce.number().int().positive().optional(), atsScore: z.number().int().min(0).max(100).nullable().optional() })).mutation(async ({ ctx, input }) => {
    const resumes = await saveResume(ctx.user.id, input);
    return { resumes };
  }),

  critique: protectedProcedure.input(resumeSchema.shape.content).mutation(async ({ ctx, input }) => {
    const [profile, skills] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id)]);
    const fallback = {
      score: Math.min(90, 40 + input.skills.length * 3 + input.projects.length * 6 + (input.experience.length ? 10 : 0)),
      strengths: [
        input.skills.length ? `Lists ${input.skills.length} relevant skills.` : "Has a clear target role in the headline.",
        input.projects.length ? `Includes ${input.projects.length} project${input.projects.length > 1 ? "s" : ""} with detail.` : "Summary states a direction.",
      ],
      gaps: [
        input.experience.length ? "" : "No internship or work experience section yet — add research, freelance or campus work if you have it.",
        input.projects.some(p => p.points.some(pt => /\d/.test(pt))) ? "" : "Project bullets contain no numbers — add scale, users, time saved or accuracy.",
      ].filter(Boolean),
      atsTips: [
        "Use standard section headings (Education, Projects, Skills, Experience).",
        "Mirror the exact skill terms used in the job description you are targeting.",
        "Keep the file to one page and export as a text-based PDF, not an image.",
      ],
      rewrites: [] as { original: string; suggested: string }[],
    };
    const ai = await aiJson<typeof fallback>(
      "resumeCritique",
      schemas.resumeCritique,
      "Critique a student resume draft. Be specific and honest. Score 0–100 for clarity, relevance and evidence. Only suggest rewrites of text that actually exists in the draft. Never invent achievements.",
      `${profileContext(profile, skills)}\n\nResume draft JSON:\n${JSON.stringify(input).slice(0, 9000)}`,
      2200,
    );
    return ai ?? fallback;
  }),

  linkedin: protectedProcedure.mutation(async ({ ctx }) => {
    const [profile, skills, projects] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id), listProjects(ctx.user.id)]);
    if (!profile) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Complete your profile first." });
    const target = profile.targetCareerSlug ? careerBySlug.get(profile.targetCareerSlug)?.name ?? profile.targetCareerSlug : "software";
    const fallback = {
      headline: `${profile.degree} student at ${profile.institution} · Aspiring ${target}`,
      about: `I am a ${profile.degree} student at ${profile.institution} building toward ${target}. I work with ${skills.slice(0, 4).map(s => skillName(s.skillSlug)).join(", ") || "foundational tools"} and document my projects publicly. Currently looking for internships and collaborative projects where I can contribute and learn.`,
      tips: [
        "Use a real photo and a headline that names your target role, not just 'Student'.",
        "Pin one project post with a demo link at the top of your profile.",
        "Write about what you built and what you learned — not just that you are 'passionate'.",
      ],
    };
    const ai = await aiJson<typeof fallback>(
      "linkedin",
      schemas.linkedin,
      "Write a LinkedIn headline (under 220 characters) and an About section (under 150 words) grounded strictly in the supplied profile. No invented employers, metrics or awards.",
      `${profileContext(profile, skills)}\nProjects: ${projects.map(p => `${p.title}: ${p.summary ?? ""}`).join(" | ") || "none"}\nTarget role: ${target}`,
      1200,
    );
    return ai ?? fallback;
  }),

  passport: protectedProcedure.query(async ({ ctx }) => {
    const [profile, skills, projects] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id), listProjects(ctx.user.id)]);
    const career = profile?.targetCareerSlug ? careerBySlug.get(profile.targetCareerSlug) : undefined;
    const evidenceMap = new Map<string, string[]>();
    for (const project of projects) {
      if (project.status !== "completed") continue;
      for (const slug of project.skills ?? []) {
        evidenceMap.set(slug, [...(evidenceMap.get(slug) ?? []), project.title]);
      }
    }
    for (const skill of skills) {
      if (skill.evidence !== "self_declared" && !evidenceMap.has(skill.skillSlug)) {
        evidenceMap.set(skill.skillSlug, [skill.evidence.replace("_", " ")]);
      }
    }
    const entries = skills.map(skill => ({
      slug: skill.skillSlug,
      name: skillName(skill.skillSlug),
      proficiency: skill.proficiency,
      evidenceType: skill.evidence,
      verified: evidenceMap.has(skill.skillSlug),
      evidence: evidenceMap.get(skill.skillSlug) ?? [],
    }));
    const targetSkills = career?.requiredSkills.map(r => r.slug) ?? [];
    return {
      profile,
      career: career ? { slug: career.slug, name: career.name } : null,
      entries,
      verifiedCount: entries.filter(e => e.verified).length,
      total: entries.length,
      targetCoverage: targetSkills.length
        ? Math.round((targetSkills.filter(s => evidenceMap.has(s)).length / targetSkills.length) * 100)
        : 0,
      projects,
      match: career ? matchCareer(career, skills) : null,
    };
  }),
});
