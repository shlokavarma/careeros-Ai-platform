import {
  boolean,
  decimal,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing the Manus OAuth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** One career profile per user — the single source of truth for every module. */
export const profiles = mysqlTable("profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  fullName: varchar("fullName", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 24 }),
  country: varchar("country", { length: 80 }),
  city: varchar("city", { length: 80 }),
  educationLevel: mysqlEnum("educationLevel", [
    "high_school",
    "diploma",
    "undergraduate",
    "postgraduate",
    "graduate",
  ]).notNull(),
  degree: varchar("degree", { length: 120 }),
  specialization: varchar("specialization", { length: 120 }),
  institution: varchar("institution", { length: 160 }),
  academicYear: int("academicYear"),
  graduationYear: int("graduationYear"),
  cgpa: decimal("cgpa", { precision: 4, scale: 2 }),
  percentage: decimal("percentage", { precision: 5, scale: 2 }),
  targetCareerSlug: varchar("targetCareerSlug", { length: 80 }),
  targetCareerTitle: varchar("targetCareerTitle", { length: 120 }),
  careerGoal: text("careerGoal"),
  weeklyHours: int("weeklyHours").default(8).notNull(),
  linkedinUrl: varchar("linkedinUrl", { length: 255 }),
  githubUrl: varchar("githubUrl", { length: 255 }),
  bio: text("bio"),
  onboardingComplete: boolean("onboardingComplete").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Profile = typeof profiles.$inferSelect;

/** Skills a user claims or has evidenced. Skill metadata lives in the curated catalog. */
export const userSkills = mysqlTable(
  "userSkills",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    skillSlug: varchar("skillSlug", { length: 80 }).notNull(),
    proficiency: int("proficiency").default(2).notNull(),
    evidence: mysqlEnum("evidence", [
      "self_declared",
      "project",
      "certification",
      "interview",
      "work",
    ])
      .default("self_declared")
      .notNull(),
    note: varchar("note", { length: 255 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [uniqueIndex("user_skill_unique").on(table.userId, table.skillSlug)],
);

export type UserSkill = typeof userSkills.$inferSelect;

/** Generated career roadmap for a user and target career. */
export const roadmaps = mysqlTable("roadmaps", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  careerSlug: varchar("careerSlug", { length: 80 }).notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  summary: text("summary"),
  status: mysqlEnum("status", ["active", "archived"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Roadmap = typeof roadmaps.$inferSelect;

export const milestones = mysqlTable("milestones", {
  id: int("id").autoincrement().primaryKey(),
  roadmapId: int("roadmapId").notNull(),
  userId: int("userId").notNull(),
  stage: mysqlEnum("stage", ["beginner", "intermediate", "advanced"]).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  type: mysqlEnum("type", ["skill", "project", "certification", "action"]).notNull(),
  skillSlug: varchar("skillSlug", { length: 80 }),
  week: int("week").default(1).notNull(),
  status: mysqlEnum("status", ["todo", "done"]).default("todo").notNull(),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Milestone = typeof milestones.$inferSelect;

/** Portfolio projects the user is building or has finished. */
export const userProjects = mysqlTable("userProjects", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  summary: text("summary"),
  level: mysqlEnum("level", ["beginner", "intermediate", "advanced"]).default("beginner").notNull(),
  status: mysqlEnum("status", ["idea", "building", "completed"]).default("idea").notNull(),
  techStack: json("techStack").$type<string[]>(),
  skills: json("skills").$type<string[]>(),
  highlights: text("highlights"),
  githubUrl: varchar("githubUrl", { length: 255 }),
  demoUrl: varchar("demoUrl", { length: 255 }),
  origin: mysqlEnum("origin", ["ai_suggested", "academic", "personal"]).default("personal").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserProject = typeof userProjects.$inferSelect;

/** Cached AI project ideas so regeneration is explicit, not automatic. */
export const projectIdeas = mysqlTable("projectIdeas", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  careerSlug: varchar("careerSlug", { length: 80 }),
  level: mysqlEnum("level", ["beginner", "intermediate", "advanced"]).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  summary: text("summary"),
  stack: json("stack").$type<string[]>(),
  steps: json("steps").$type<string[]>(),
  skills: json("skills").$type<string[]>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ProjectIdea = typeof projectIdeas.$inferSelect;

/** Saved career discovery assessment results. */
export const discoveries = mysqlTable("discoveries", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  answers: json("answers").$type<Record<string, string>>(),
  traits: json("traits").$type<Record<string, number>>(),
  results: json("results").$type<unknown>(),
  summary: text("summary"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Discovery = typeof discoveries.$inferSelect;

/** Tracking status for curated opportunities (slug references the catalog). */
export const opportunityTracking = mysqlTable(
  "opportunityTracking",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    opportunitySlug: varchar("opportunitySlug", { length: 100 }).notNull(),
    status: mysqlEnum("status", ["saved", "applied", "interviewing", "accepted", "rejected"])
      .default("saved")
      .notNull(),
    notes: text("notes"),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [uniqueIndex("opportunity_tracking_unique").on(table.userId, table.opportunitySlug)],
);

export type OpportunityTracking = typeof opportunityTracking.$inferSelect;

/** Mock interview sessions with generated questions and stored evaluations. */
export const interviews = mysqlTable("interviews", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  role: varchar("role", { length: 140 }).notNull(),
  interviewType: mysqlEnum("interviewType", ["technical", "hr", "behavioral", "mixed"]).notNull(),
  difficulty: mysqlEnum("difficulty", ["beginner", "intermediate", "advanced"]).notNull(),
  questions: json("questions").$type<unknown>(),
  answers: json("answers").$type<string[]>(),
  feedback: json("feedback").$type<unknown>(),
  overallScore: int("overallScore"),
  status: mysqlEnum("status", ["in_progress", "completed"]).default("in_progress").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type Interview = typeof interviews.$inferSelect;

/** AI Career Agent conversation (single continuous thread per user). */
export const chatMessages = mysqlTable("chatMessages", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  role: mysqlEnum("role", ["user", "assistant"]).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ChatMessage = typeof chatMessages.$inferSelect;

/** Weekly accountability goals set by the user or suggested by the AI. */
export const weeklyGoals = mysqlTable("weeklyGoals", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  weekStart: varchar("weekStart", { length: 10 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  detail: text("detail"),
  module: varchar("module", { length: 40 }),
  status: mysqlEnum("status", ["todo", "done"]).default("todo").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type WeeklyGoal = typeof weeklyGoals.$inferSelect;

/** Resume drafts generated from the unified profile. */
export const resumes = mysqlTable("resumes", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  content: json("content").$type<unknown>(),
  atsScore: int("atsScore"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Resume = typeof resumes.$inferSelect;

/** Pasted job descriptions and their match analysis. */
export const jobAnalyses = mysqlTable("jobAnalyses", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  role: varchar("role", { length: 160 }).notNull(),
  company: varchar("company", { length: 160 }),
  jobDescription: text("jobDescription").notNull(),
  analysis: json("analysis").$type<unknown>(),
  matchScore: int("matchScore"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type JobAnalysis = typeof jobAnalyses.$inferSelect;
