import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "./db";
import {
  chatMessages,
  discoveries,
  interviews,
  jobAnalyses,
  milestones,
  opportunityTracking,
  profiles,
  projectIdeas,
  resumes,
  roadmaps,
  userProjects,
  userSkills,
  weeklyGoals,
  type Profile,
} from "../drizzle/schema";
import type { ProfileInput } from "@shared/validation";

async function db() {
  const instance = await getDb();
  if (!instance) throw new Error("Database is not available");
  return instance;
}

/* ------------------------------- profile ------------------------------- */

export async function getProfile(userId: number): Promise<Profile | null> {
  const conn = await db();
  const rows = await conn.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return rows[0] ?? null;
}

export async function saveProfile(userId: number, input: ProfileInput, targetTitle: string | null): Promise<Profile> {
  const conn = await db();
  const existing = await getProfile(userId);
  const values = {
    fullName: input.fullName,
    phone: input.phone || null,
    country: input.country || null,
    city: input.city || null,
    educationLevel: input.educationLevel,
    degree: input.degree,
    specialization: input.specialization || null,
    institution: input.institution,
    academicYear: input.academicYear,
    graduationYear: input.graduationYear,
    cgpa: input.cgpa === "" || input.cgpa === undefined ? null : String(input.cgpa),
    percentage: input.percentage === "" || input.percentage === undefined ? null : String(input.percentage),
    targetCareerSlug: input.targetCareerSlug || null,
    targetCareerTitle: targetTitle,
    careerGoal: input.careerGoal,
    weeklyHours: input.weeklyHours,
    linkedinUrl: input.linkedinUrl || null,
    githubUrl: input.githubUrl || null,
    onboardingComplete: true,
  };
  if (existing) {
    await conn.update(profiles).set(values).where(eq(profiles.userId, userId));
  } else {
    await conn.insert(profiles).values({ userId, ...values });
  }
  const saved = await getProfile(userId);
  if (!saved) throw new Error("Profile could not be saved");
  return saved;
}

/* -------------------------------- skills -------------------------------- */

export async function listSkills(userId: number) {
  const conn = await db();
  return conn.select().from(userSkills).where(eq(userSkills.userId, userId)).orderBy(desc(userSkills.proficiency));
}

export async function upsertSkill(userId: number, input: { skillSlug: string; proficiency: number; evidence: string; note?: string }) {
  const conn = await db();
  await conn
    .insert(userSkills)
    .values({
      userId,
      skillSlug: input.skillSlug,
      proficiency: input.proficiency,
      evidence: input.evidence as "self_declared",
      note: input.note ?? null,
    })
    .onDuplicateKeyUpdate({
      set: {
        proficiency: input.proficiency,
        evidence: input.evidence as "self_declared",
        note: input.note ?? null,
      },
    });
  return listSkills(userId);
}

export async function removeSkill(userId: number, skillSlug: string) {
  const conn = await db();
  await conn.delete(userSkills).where(and(eq(userSkills.userId, userId), eq(userSkills.skillSlug, skillSlug)));
  return listSkills(userId);
}

/* ------------------------------- roadmap ------------------------------- */

export async function getActiveRoadmap(userId: number) {
  const conn = await db();
  const rows = await conn
    .select()
    .from(roadmaps)
    .where(and(eq(roadmaps.userId, userId), eq(roadmaps.status, "active")))
    .orderBy(desc(roadmaps.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

export async function getMilestones(userId: number) {
  const conn = await db();
  return conn.select().from(milestones).where(eq(milestones.userId, userId)).orderBy(milestones.week, milestones.id);
}

export async function createRoadmap(
  userId: number,
  careerSlug: string,
  title: string,
  summary: string,
  items: { stage: "beginner" | "intermediate" | "advanced"; title: string; description: string; type: "skill" | "project" | "certification" | "action"; skillSlug?: string | null; week: number }[],
) {
  const conn = await db();
  await conn.update(roadmaps).set({ status: "archived" }).where(and(eq(roadmaps.userId, userId), eq(roadmaps.status, "active")));
  const [row] = await conn.insert(roadmaps).values({ userId, careerSlug, title, summary, status: "active" }).$returningId();
  if (items.length) {
    await conn.insert(milestones).values(
      items.map(item => ({
        roadmapId: row.id,
        userId,
        stage: item.stage,
        title: item.title,
        description: item.description,
        type: item.type,
        skillSlug: item.skillSlug || null,
        week: item.week,
        status: "todo" as const,
      })),
    );
  }
  return { roadmapId: row.id };
}

export async function toggleMilestone(userId: number, milestoneId: number, done: boolean) {
  const conn = await db();
  await conn
    .update(milestones)
    .set({ status: done ? "done" : "todo", completedAt: done ? new Date() : null })
    .where(and(eq(milestones.id, milestoneId), eq(milestones.userId, userId)));
  return getMilestones(userId);
}

/* ------------------------------- projects ------------------------------ */

export async function listProjects(userId: number) {
  const conn = await db();
  return conn.select().from(userProjects).where(eq(userProjects.userId, userId)).orderBy(desc(userProjects.updatedAt));
}

export async function createProject(userId: number, input: {
  title: string; summary?: string; level: "beginner" | "intermediate" | "advanced"; status: "idea" | "building" | "completed";
  techStack: string[]; skills: string[]; highlights?: string; githubUrl?: string; demoUrl?: string; origin: "ai_suggested" | "academic" | "personal";
}) {
  const conn = await db();
  await conn.insert(userProjects).values({
    userId,
    title: input.title,
    summary: input.summary ?? null,
    level: input.level,
    status: input.status,
    techStack: input.techStack,
    skills: input.skills,
    highlights: input.highlights ?? null,
    githubUrl: input.githubUrl ?? null,
    demoUrl: input.demoUrl ?? null,
    origin: input.origin,
  });
  return listProjects(userId);
}

export async function updateProject(userId: number, id: number, patch: Partial<{
  title: string; summary: string; level: "beginner" | "intermediate" | "advanced"; status: "idea" | "building" | "completed";
  techStack: string[]; skills: string[]; highlights: string; githubUrl: string; demoUrl: string;
}>) {
  const conn = await db();
  await conn.update(userProjects).set(patch).where(and(eq(userProjects.id, id), eq(userProjects.userId, userId)));
  return listProjects(userId);
}

export async function deleteProject(userId: number, id: number) {
  const conn = await db();
  await conn.delete(userProjects).where(and(eq(userProjects.id, id), eq(userProjects.userId, userId)));
  return listProjects(userId);
}

export async function listProjectIdeas(userId: number, level?: string) {
  const conn = await db();
  const rows = await conn.select().from(projectIdeas).where(eq(projectIdeas.userId, userId)).orderBy(desc(projectIdeas.createdAt));
  return level ? rows.filter(r => r.level === level) : rows;
}

export async function replaceProjectIdeas(userId: number, careerSlug: string | null, level: "beginner" | "intermediate" | "advanced", ideas: {
  title: string; summary: string; stack: string[]; steps: string[]; skills: string[];
}[]) {
  const conn = await db();
  await conn.delete(projectIdeas).where(and(eq(projectIdeas.userId, userId), eq(projectIdeas.level, level)));
  if (ideas.length) {
    await conn.insert(projectIdeas).values(ideas.map(i => ({
      userId,
      careerSlug,
      level,
      title: i.title,
      summary: i.summary,
      stack: i.stack,
      steps: i.steps,
      skills: i.skills,
    })));
  }
  return listProjectIdeas(userId, level);
}

/* ------------------------------ discovery ------------------------------ */

export async function latestDiscovery(userId: number) {
  const conn = await db();
  const rows = await conn.select().from(discoveries).where(eq(discoveries.userId, userId)).orderBy(desc(discoveries.createdAt)).limit(1);
  return rows[0] ?? null;
}

export async function saveDiscovery(userId: number, answers: Record<string, string>, traits: Record<string, number>, results: unknown, summary: string | null) {
  const conn = await db();
  const [row] = await conn.insert(discoveries).values({ userId, answers, traits, results, summary }).$returningId();
  return row.id;
}

/* ---------------------------- opportunities ---------------------------- */

export async function listOpportunityTracking(userId: number) {
  const conn = await db();
  return conn.select().from(opportunityTracking).where(eq(opportunityTracking.userId, userId));
}

export async function setOpportunityStatus(userId: number, opportunitySlug: string, status: "saved" | "applied" | "interviewing" | "accepted" | "rejected", notes: string) {
  const conn = await db();
  await conn
    .insert(opportunityTracking)
    .values({ userId, opportunitySlug, status, notes })
    .onDuplicateKeyUpdate({ set: { status, notes } });
  return listOpportunityTracking(userId);
}

export async function clearOpportunityTracking(userId: number, opportunitySlug: string) {
  const conn = await db();
  await conn.delete(opportunityTracking).where(and(eq(opportunityTracking.userId, userId), eq(opportunityTracking.opportunitySlug, opportunitySlug)));
  return listOpportunityTracking(userId);
}

/* ------------------------------ interviews ----------------------------- */

export async function listInterviews(userId: number) {
  const conn = await db();
  return conn.select().from(interviews).where(eq(interviews.userId, userId)).orderBy(desc(interviews.createdAt));
}

export async function getInterview(userId: number, id: number) {
  const conn = await db();
  const rows = await conn.select().from(interviews).where(and(eq(interviews.id, id), eq(interviews.userId, userId))).limit(1);
  return rows[0] ?? null;
}

export async function createInterview(userId: number, role: string, type: "technical" | "hr" | "behavioral" | "mixed", difficulty: "beginner" | "intermediate" | "advanced", questions: unknown) {
  const conn = await db();
  const [row] = await conn.insert(interviews).values({ userId, role, interviewType: type, difficulty, questions }).$returningId();
  return row.id;
}

export async function completeInterview(userId: number, id: number, answers: string[], feedback: unknown, score: number) {
  const conn = await db();
  await conn
    .update(interviews)
    .set({ answers, feedback, overallScore: score, status: "completed", completedAt: new Date() })
    .where(and(eq(interviews.id, id), eq(interviews.userId, userId)));
  return getInterview(userId, id);
}

/* --------------------------------- chat -------------------------------- */

export async function listMessages(userId: number) {
  const conn = await db();
  return conn.select().from(chatMessages).where(eq(chatMessages.userId, userId)).orderBy(chatMessages.id);
}

export async function addMessage(userId: number, role: "user" | "assistant", content: string) {
  const conn = await db();
  await conn.insert(chatMessages).values({ userId, role, content });
}

export async function clearMessages(userId: number) {
  const conn = await db();
  await conn.delete(chatMessages).where(eq(chatMessages.userId, userId));
}

/* -------------------------------- goals -------------------------------- */

export async function listGoals(userId: number) {
  const conn = await db();
  return conn.select().from(weeklyGoals).where(eq(weeklyGoals.userId, userId)).orderBy(desc(weeklyGoals.weekStart), desc(weeklyGoals.id));
}

export async function createGoal(userId: number, input: { title: string; detail?: string; module?: string; weekStart: string }) {
  const conn = await db();
  await conn.insert(weeklyGoals).values({ userId, title: input.title, detail: input.detail ?? null, module: input.module ?? "general", weekStart: input.weekStart });
  return listGoals(userId);
}

export async function toggleGoal(userId: number, id: number, done: boolean) {
  const conn = await db();
  await conn.update(weeklyGoals).set({ status: done ? "done" : "todo", completedAt: done ? new Date() : null }).where(and(eq(weeklyGoals.id, id), eq(weeklyGoals.userId, userId)));
  return listGoals(userId);
}

export async function deleteGoal(userId: number, id: number) {
  const conn = await db();
  await conn.delete(weeklyGoals).where(and(eq(weeklyGoals.id, id), eq(weeklyGoals.userId, userId)));
  return listGoals(userId);
}

/* -------------------------------- resumes ------------------------------ */

export async function listResumes(userId: number) {
  const conn = await db();
  return conn.select().from(resumes).where(eq(resumes.userId, userId)).orderBy(desc(resumes.updatedAt));
}

export async function saveResume(userId: number, input: { id?: number; title: string; content: unknown; atsScore?: number | null }) {
  const conn = await db();
  if (input.id) {
    await conn.update(resumes).set({ title: input.title, content: input.content, atsScore: input.atsScore ?? null }).where(and(eq(resumes.id, input.id), eq(resumes.userId, userId)));
  } else {
    await conn.insert(resumes).values({ userId, title: input.title, content: input.content, atsScore: input.atsScore ?? null });
  }
  return listResumes(userId);
}

/* ----------------------------- job analyses ---------------------------- */

export async function listJobAnalyses(userId: number) {
  const conn = await db();
  return conn.select().from(jobAnalyses).where(eq(jobAnalyses.userId, userId)).orderBy(desc(jobAnalyses.createdAt));
}

export async function saveJobAnalysis(userId: number, input: { role: string; company?: string; jobDescription: string; analysis: unknown; matchScore: number }) {
  const conn = await db();
  await conn.insert(jobAnalyses).values({ userId, role: input.role, company: input.company || null, jobDescription: input.jobDescription, analysis: input.analysis, matchScore: input.matchScore });
  return listJobAnalyses(userId);
}

/* ------------------------------- combined ------------------------------ */

export async function dashboardSnapshot(userId: number) {
  const conn = await db();
  const [profile, skills, projects, allMilestones, allInterviews] = await Promise.all([
    getProfile(userId),
    listSkills(userId),
    listProjects(userId),
    getMilestones(userId),
    listInterviews(userId),
  ]);
  const roadmap = await getActiveRoadmap(userId);
  const goals = await listGoals(userId);
  const discovery = await latestDiscovery(userId);
  return { profile, skills, projects, milestones: allMilestones, interviews: allInterviews, roadmap, goals, discovery };
}

export async function deleteInterviewsForUser(userId: number, ids: number[]) {
  if (!ids.length) return;
  const conn = await db();
  await conn.delete(interviews).where(and(eq(interviews.userId, userId), inArray(interviews.id, ids)));
}
