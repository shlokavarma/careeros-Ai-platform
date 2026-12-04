import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { aiJson, aiText, profileContext, schemas } from "../ai";
import {
  addMessage,
  clearMessages,
  completeInterview,
  createInterview,
  dashboardSnapshot,
  getInterview,
  getProfile,
  listInterviews,
  listMessages,
  listSkills,
} from "../queries";
import { careerBySlug } from "@shared/catalog/careers";
import { skillName } from "@shared/catalog/skills";
import { chatInputSchema, interviewAnswerSchema, interviewStartSchema } from "@shared/validation";

interface Question {
  question: string;
  focus: string;
  guidance: string;
}

function fallbackQuestions(role: string, type: string, difficulty: string, skills: string[]): Question[] {
  const base: Question[] = [
    { question: `Walk me through a project that best prepares you for a ${role} role.`, focus: "Project depth", guidance: "Use situation–action–result; name your specific contribution." },
    { question: `Which of your skills is strongest for this role, and what evidence supports it?`, focus: "Self-awareness", guidance: "Name a skill, then a concrete artefact: repo, demo or result." },
    { question: `Describe a time you were stuck on a technical problem. How did you get unstuck?`, focus: "Problem solving", guidance: "Show the diagnosis process, not just the fix." },
    { question: "Tell me about a time you disagreed with a teammate. What happened?", focus: "Collaboration", guidance: "Focus on the decision process and the outcome." },
    { question: `What would you do in your first month as a ${role}?`, focus: "Role understanding", guidance: "Prioritise listening, small wins and asking good questions." },
  ];
  if (type === "technical" || type === "mixed") {
    base[2] = { question: `Explain a technical concept central to ${skills[0] ?? role} as if I were a new teammate.`, focus: "Technical communication", guidance: "Define it, give an example, then name one limitation." };
    base[4] = { question: `How would you design a small system for ${role.toLowerCase()} work? State your assumptions.`, focus: "Design reasoning", guidance: "Clarify requirements first, then components and trade-offs." };
  }
  if (difficulty === "advanced") {
    base.push({ question: "What is a failure mode in your area that beginners overlook?", focus: "Depth", guidance: "Be specific and explain the consequence." });
  }
  return base;
}

export const interviewRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => listInterviews(ctx.user.id)),

  get: protectedProcedure.input(z.object({ id: z.coerce.number().int().positive() })).query(async ({ ctx, input }) => {
    const interview = await getInterview(ctx.user.id, input.id);
    if (!interview) throw new TRPCError({ code: "NOT_FOUND", message: "Interview not found" });
    return interview;
  }),

  start: protectedProcedure.input(interviewStartSchema).mutation(async ({ ctx, input }) => {
    const [profile, skills] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id)]);
    if (!profile) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Complete your profile first." });
    const skillNames = skills.map(s => skillName(s.skillSlug));
    const fallback = fallbackQuestions(input.role, input.interviewType, input.difficulty, skillNames);
    const ai = await aiJson<{ questions: Question[] }>(
      "questions",
      schemas.questions,
      "Write exactly five interview questions. Ground technical questions in the student's actual projects and skills. Match the requested type and difficulty. No trivia dumps; each question should reveal how the candidate thinks.",
      `${profileContext(profile, skills)}\nRole: ${input.role}. Type: ${input.interviewType}. Difficulty: ${input.difficulty}.`,
      1800,
    );
    const questions = ai?.questions?.length ? ai.questions.slice(0, 6) : fallback;
    const id = await createInterview(ctx.user.id, input.role, input.interviewType, input.difficulty, questions);
    return { id, questions };
  }),

  submit: protectedProcedure.input(interviewAnswerSchema).mutation(async ({ ctx, input }) => {
    const interview = await getInterview(ctx.user.id, input.interviewId);
    if (!interview) throw new TRPCError({ code: "NOT_FOUND", message: "Interview not found" });
    if (interview.status === "completed") throw new TRPCError({ code: "BAD_REQUEST", message: "This interview is already completed." });
    const questions = (interview.questions ?? []) as Question[];
    const answers = input.answers.slice(0, questions.length);
    const [profile, skills] = await Promise.all([getProfile(ctx.user.id), listSkills(ctx.user.id)]);

    const nonEmpty = answers.filter(a => a.trim().length > 20).length;
    const avgLength = answers.reduce((sum, a) => sum + a.trim().split(/\s+/).filter(Boolean).length, 0) / Math.max(answers.length, 1);
    const fallback = {
      overallScore: Math.max(20, Math.min(85, Math.round(nonEmpty * 12 + Math.min(avgLength, 90) * 0.25))),
      summary: `${nonEmpty} of ${questions.length} answers had enough substance to evaluate. This heuristic score reflects answer completeness, not interview performance — run the AI evaluation when available for qualitative feedback.`,
      perAnswer: questions.map((q, i) => ({
        index: i,
        score: Math.max(10, Math.min(80, Math.round((answers[i]?.trim().split(/\s+/).length ?? 0) * 0.8))),
        strengths: (answers[i]?.trim().length ?? 0) > 40 ? "Attempted a complete answer." : "Answer started, but stayed short.",
        improvements: `Use a concrete example for: ${q.focus.toLowerCase()}. Structure it as context → action → result.`,
      })),
      communication: avgLength < 40 ? "Answers are brief. Aim for 60–120 words with one example each." : "Answers have reasonable length; tighten openings and lead with the result.",
      technicalGaps: [] as string[],
      practicePlan: [
        "Rewrite your weakest answer using the STAR structure.",
        "Prepare one 90-second project story with a measurable result.",
        "Run a second mock interview at the next difficulty level.",
      ],
    };

    const ai = await aiJson<typeof fallback>(
      "interviewEval",
      schemas.interviewEval,
      "Evaluate a mock interview. Score each answer 0–100 on relevance, structure, specificity and technical accuracy. Be direct about weak answers. Reference the candidate's actual words where useful. Never invent experience they did not mention.",
      `${profileContext(profile, skills)}\n\nRole: ${interview.role}. Type: ${interview.interviewType}. Difficulty: ${interview.difficulty}.\n\n${questions.map((q, i) => `Q${i + 1} (${q.focus}): ${q.question}\nAnswer: ${answers[i] ?? "(no answer)"}`).join("\n\n")}`,
      3000,
    );
    const feedback = ai ?? fallback;
    const score = Math.max(0, Math.min(100, feedback.overallScore));
    const saved = await completeInterview(ctx.user.id, input.interviewId, answers, feedback, score);
    return saved;
  }),
});

export const agentRouter = router({
  history: protectedProcedure.query(async ({ ctx }) => listMessages(ctx.user.id)),

  clear: protectedProcedure.mutation(async ({ ctx }) => {
    await clearMessages(ctx.user.id);
    return { ok: true };
  }),

  send: protectedProcedure.input(chatInputSchema).mutation(async ({ ctx, input }) => {
    const snapshot = await dashboardSnapshot(ctx.user.id);
    if (!snapshot.profile) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Complete your profile so the agent has context." });
    await addMessage(ctx.user.id, "user", input.message);
    const history = await listMessages(ctx.user.id);
    const recent = history.slice(-12);

    const career = snapshot.profile.targetCareerSlug ? careerBySlug.get(snapshot.profile.targetCareerSlug) : undefined;
    const context = [
      profileContext(snapshot.profile, snapshot.skills),
      `Active roadmap: ${snapshot.roadmap?.title ?? "none"}; milestones done ${snapshot.milestones.filter(m => m.status === "done").length}/${snapshot.milestones.length}.`,
      `Projects: ${snapshot.projects.map(p => `${p.title} [${p.status}]`).join("; ") || "none"}.`,
      `Recent interviews: ${snapshot.interviews.slice(0, 3).map(i => `${i.role} ${i.overallScore ?? "in progress"}`).join("; ") || "none"}.`,
      `Weekly goals: ${snapshot.goals.slice(0, 6).map(g => `${g.title} [${g.status}]`).join("; ") || "none"}.`,
      career ? `Target career required skills: ${career.requiredSkills.map(r => skillName(r.slug)).join(", ")}.` : "",
    ].join("\n");

    const reply = await aiText(
      "You are the student's career agent. Answer using their profile and progress. Be specific and brief (max 180 words unless asked for depth). Give one next action when relevant. If they ask something requiring data you do not have, say so and point to the relevant module. Never invent opportunities, deadlines or credentials. Use markdown lists sparingly.",
      `Student context:\n${context}\n\nConversation:\n${recent.map(m => `${m.role.toUpperCase()}: ${m.content}`).join("\n")}\n\nRespond to the latest user message.`,
      800,
    );

    const nextMilestone = snapshot.milestones.find(m => m.status === "todo");
    const fallback = [
      "I could not reach the AI model just now, so here is a deterministic summary instead.",
      "",
      career ? `Your target is **${career.name}**.` : "You have not set a target career yet.",
      nextMilestone ? `Next roadmap step: **${nextMilestone.title}**.` : "Your roadmap has no open milestones — generate or review one in Roadmap.",
      snapshot.goals.filter(g => g.status === "todo").length
        ? `Open goals: ${snapshot.goals.filter(g => g.status === "todo").slice(0, 3).map(g => g.title).join(", ")}.`
        : "No open weekly goals — add one in Accountability.",
      "",
      "Try again in a moment, or use the module pages for the same guidance without chat.",
    ].join("\n");

    const content = reply ?? fallback;
    await addMessage(ctx.user.id, "assistant", content);
    return { reply: content, usedFallback: !reply };
  }),
});
