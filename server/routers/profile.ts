import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { getProfile, listSkills, removeSkill, saveProfile, upsertSkill } from "../queries";
import { profileInputSchema, skillInputSchema } from "@shared/validation";
import { careerBySlug } from "@shared/catalog/careers";

export const profileRouter = router({
  get: protectedProcedure.query(async ({ ctx }) => {
    const [profile, skills] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id)]);
    return { profile, skills };
  }),

  save: protectedProcedure.input(profileInputSchema).mutation(async ({ ctx, input }) => {
    const career = input.targetCareerSlug ? careerBySlug.get(input.targetCareerSlug) : undefined;
    if (input.targetCareerSlug && !career) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Choose a target career from the catalog." });
    }
    const profile = await saveProfile(ctx.user.id, input, career?.name ?? null);
    return { profile };
  }),

  addSkill: protectedProcedure.input(skillInputSchema).mutation(async ({ ctx, input }) => {
    const skills = await upsertSkill(ctx.user.id, input);
    return { skills };
  }),

  removeSkill: protectedProcedure
    .input(z.object({ skillSlug: z.string().trim().min(2).max(80) }))
    .mutation(async ({ ctx, input }) => {
      const skills = await removeSkill(ctx.user.id, input.skillSlug);
      return { skills };
    }),
});
