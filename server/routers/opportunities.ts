import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import { aiJson, profileContext, schemas } from "../ai";
import { eligibilityFor } from "../intelligence";
import {
  clearOpportunityTracking,
  getProfile,
  listJobAnalyses,
  listOpportunityTracking,
  listSkills,
  saveJobAnalysis,
  setOpportunityStatus,
} from "../queries";
import { opportunities, internshipPrograms } from "@shared/catalog/opportunities";
import { skills, skillName } from "@shared/catalog/skills";
import { careerBySlug } from "@shared/catalog/careers";
import { jobAnalysisSchema, opportunityStatusSchema } from "@shared/validation";

function scoreOpportunity(requiredSkills: string[], owned: Set<string>) {
  if (!requiredSkills.length) return 70;
  const covered = requiredSkills.filter(s => owned.has(s)).length;
  return Math.round((covered / requiredSkills.length) * 90 + 10);
}

export const opportunitiesRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const [profile, skillsOwned, tracking] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id), listOpportunityTracking(ctx.user.id)]);
    const owned = new Set(skillsOwned.map(s => s.skillSlug));
    const trackingMap = new Map(tracking.map(t => [t.opportunitySlug, t]));
    return opportunities.map(op => {
      const eligibility = eligibilityFor(op, profile, skillsOwned);
      return {
        ...op,
        eligibilityCheck: eligibility,
        matchScore: scoreOpportunity(op.requiredSkills, owned),
        requiredSkillNames: op.requiredSkills.map(skillName),
        tracking: trackingMap.get(op.slug) ?? null,
      };
    });
  }),

  track: protectedProcedure.input(opportunityStatusSchema).mutation(async ({ ctx, input }) => {
    const tracking = await setOpportunityStatus(ctx.user.id, input.opportunitySlug, input.status, input.notes);
    return { tracking };
  }),

  untrack: protectedProcedure.input(opportunityStatusSchema.pick({ opportunitySlug: true })).mutation(async ({ ctx, input }) => {
    const tracking = await clearOpportunityTracking(ctx.user.id, input.opportunitySlug);
    return { tracking };
  }),

  programs: protectedProcedure.query(async ({ ctx }) => {
    const profile = await getProfile(ctx.user.id);
    return internshipPrograms.map(p => ({
      ...p,
      eligible: profile ? p.educationLevels.includes(profile.educationLevel) : null,
    }));
  }),
});

export const jobsRouter = router({
  analyses: protectedProcedure.query(async ({ ctx }) => listJobAnalyses(ctx.user.id)),

  analyze: protectedProcedure.input(jobAnalysisSchema).mutation(async ({ ctx, input }) => {
    const [profile, skillsOwned] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id)]);
    if (!profile) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Complete your profile first." });
    const ownedNames = skillsOwned.map(s => skillName(s.skillSlug));
    const jdLower = input.jobDescription.toLowerCase();
    const mentioned = skills.filter(s => jdLower.includes(s.name.toLowerCase()) || jdLower.includes(s.slug.replace(/-/g, " ")));
    const mentionedSlugs = mentioned.map(s => s.slug);
    const owned = new Set(skillsOwned.map(s => s.skillSlug));
    const missing = mentioned.filter(s => !owned.has(s.slug));
    const coverage = mentionedSlugs.length ? (mentionedSlugs.filter(s => owned.has(s)).length / mentionedSlugs.length) * 100 : 50;

    const fallback = {
      matchScore: Math.round(coverage * 0.85 + Math.min(owned.size, 6) * 2.5),
      summary: `The description names ${mentioned.length} skills from the catalog; you track ${mentionedSlugs.filter(s => owned.has(s)).length} of them. ${missing.length ? `Biggest gaps: ${missing.slice(0, 3).map(s => s.name).join(", ")}.` : "No catalogued skill gaps were detected — focus on evidence and impact."} Treat this as a keyword-based first pass, not a hiring prediction.`,
      requiredSkills: mentioned.map(s => s.name),
      missingSkills: missing.map(s => s.name),
      qualificationGaps: [
        "Compare the posting's stated degree/experience requirement with your profile — keyword matching cannot assess it.",
        "Check whether the posting requires work authorization, a portfolio link, or a minimum CGPA.",
      ],
      prepPlan: missing.slice(0, 3).map(s => `Build one small project using ${s.name} and document it.`),
      questions: [
        `Walk me through a project relevant to ${input.role}.`,
        "Describe a technical decision you made and the trade-off.",
        "How would you approach a task you have never done before?",
      ],
    };

    const ai = await aiJson<typeof fallback>(
      "jobAnalysis",
      schemas.jobAnalysis,
      "Analyse a job description against the student's profile. Extract the genuinely required skills and qualifications, distinguish must-haves from nice-to-haves where the text does, and give a realistic match score. Never claim the student is guaranteed an interview. Do not invent requirements not present in the description.",
      `${profileContext(profile, skillsOwned)}\n\nRole: ${input.role}${input.company ? ` at ${input.company}` : ""}\nJob description:\n${input.jobDescription.slice(0, 9000)}`,
      2400,
    );
    const analysis = ai ?? fallback;
    const saved = await saveJobAnalysis(ctx.user.id, {
      role: input.role,
      company: input.company,
      jobDescription: input.jobDescription,
      analysis,
      matchScore: Math.max(0, Math.min(100, analysis.matchScore)),
    });
    return { analysis, analyses: saved, ownedSkills: ownedNames };
  }),
});
