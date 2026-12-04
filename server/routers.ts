import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { profileRouter } from "./routers/profile";
import { discoveryRouter, goalsRouter, learningRouter, roadmapRouter } from "./routers/career";
import { identityRouter, projectsRouter } from "./routers/build";
import { jobsRouter, opportunitiesRouter } from "./routers/opportunities";
import { agentRouter, interviewRouter } from "./routers/interview";
import { dashboardRouter, explorationRouter, twinRouter } from "./routers/twin";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  profile: profileRouter,
  discovery: discoveryRouter,
  roadmap: roadmapRouter,
  learning: learningRouter,
  goals: goalsRouter,
  projects: projectsRouter,
  identity: identityRouter,
  opportunities: opportunitiesRouter,
  jobs: jobsRouter,
  interview: interviewRouter,
  agent: agentRouter,
  twin: twinRouter,
  dashboard: dashboardRouter,
  exploration: explorationRouter,
});

export type AppRouter = typeof appRouter;
