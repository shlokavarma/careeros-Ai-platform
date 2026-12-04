import { z } from "zod";

export const EDUCATION_LEVELS = [
  "high_school",
  "diploma",
  "undergraduate",
  "postgraduate",
  "graduate",
] as const;

export type EducationLevel = (typeof EDUCATION_LEVELS)[number];

export const educationLabels: Record<EducationLevel, string> = {
  high_school: "High school",
  diploma: "Diploma",
  undergraduate: "Undergraduate",
  postgraduate: "Postgraduate",
  graduate: "Graduated",
};

/** Letters (any script), marks, spaces, hyphens, apostrophes and dots — no digits-only input. */
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s'.-]*$/u;

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Enter at least 2 characters")
  .max(120, "Keep it under 120 characters")
  .refine(v => NAME_PATTERN.test(v), "Use letters, spaces, hyphens or apostrophes only")
  .refine(v => (v.match(/\p{L}/gu) ?? []).length >= 2, "Enter a real name");

export const emailSchema = z
  .string()
  .trim()
  .min(5, "Enter an email address")
  .max(320)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Enter a valid email like name@example.com");

export const phoneSchema = z
  .string()
  .trim()
  .refine(v => v === "" || /^\+?[\d\s()-]{7,20}$/.test(v), "Use digits, spaces, +, - or parentheses")
  .refine(v => v === "" || (v.replace(/\D/g, "").length >= 7 && v.replace(/\D/g, "").length <= 15), "Phone must have 7–15 digits");

export const currentYear = () => new Date().getFullYear();

export const profileInputSchema = z.object({
  fullName: nameSchema,
  phone: phoneSchema.optional().default(""),
  country: z.string().trim().max(80).optional().default(""),
  city: z.string().trim().max(80).optional().default(""),
  educationLevel: z.enum(EDUCATION_LEVELS),
  degree: z.string().trim().min(2, "Enter your degree or programme").max(120),
  specialization: z.string().trim().max(120).optional().default(""),
  institution: z.string().trim().min(2, "Enter your institution").max(160),
  academicYear: z.coerce.number().int().min(1, "Year must be 1–6").max(6, "Year must be 1–6"),
  graduationYear: z.coerce
    .number()
    .int()
    .min(currentYear() - 6, "Graduation year is too far in the past")
    .max(currentYear() + 8, "Graduation year is too far in the future"),
  cgpa: z
    .union([z.coerce.number().min(0, "CGPA cannot be negative").max(10, "CGPA is on a 10-point scale"), z.literal("")])
    .optional(),
  percentage: z
    .union([z.coerce.number().min(0, "Percentage cannot be negative").max(100, "Percentage cannot exceed 100"), z.literal("")])
    .optional(),
  targetCareerSlug: z.string().trim().max(80).optional().default(""),
  careerGoal: z.string().trim().min(10, "Describe your goal in at least 10 characters").max(1000),
  weeklyHours: z.coerce.number().int().min(1, "At least 1 hour").max(60, "Keep it realistic (≤60)"),
  linkedinUrl: z.string().trim().max(255).optional().default(""),
  githubUrl: z.string().trim().max(255).optional().default(""),
});

export type ProfileInput = z.infer<typeof profileInputSchema>;

export const assessmentInputSchema = z.object({
  answers: z.record(z.string(), z.string()),
});

export const skillInputSchema = z.object({
  skillSlug: z.string().trim().min(2).max(80),
  proficiency: z.coerce.number().int().min(1).max(5),
  evidence: z.enum(["self_declared", "project", "certification", "interview", "work"]).default("self_declared"),
  note: z.string().trim().max(255).optional(),
});

export const projectInputSchema = z.object({
  title: z.string().trim().min(3, "Give the project a title").max(160),
  summary: z.string().trim().max(2000).optional().default(""),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  status: z.enum(["idea", "building", "completed"]),
  techStack: z.array(z.string().trim().max(40)).max(15).default([]),
  skills: z.array(z.string().trim().max(80)).max(15).default([]),
  highlights: z.string().trim().max(2000).optional().default(""),
  githubUrl: z.string().trim().max(255).optional().default(""),
  demoUrl: z.string().trim().max(255).optional().default(""),
  origin: z.enum(["ai_suggested", "academic", "personal"]).default("personal"),
});

export const goalInputSchema = z.object({
  title: z.string().trim().min(3, "Describe the goal").max(200),
  detail: z.string().trim().max(500).optional().default(""),
  module: z.string().trim().max(40).optional().default("general"),
  weekStart: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const interviewStartSchema = z.object({
  role: z.string().trim().min(2, "Enter the role").max(140),
  interviewType: z.enum(["technical", "hr", "behavioral", "mixed"]),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
});

export const interviewAnswerSchema = z.object({
  interviewId: z.coerce.number().int().positive(),
  answers: z.array(z.string().max(4000)).min(1),
});

export const chatInputSchema = z.object({
  message: z.string().trim().min(1, "Type a message").max(2000),
});

export const jobAnalysisSchema = z.object({
  role: z.string().trim().min(2, "Enter the role").max(160),
  company: z.string().trim().max(160).optional().default(""),
  jobDescription: z.string().trim().min(80, "Paste at least a few lines of the description").max(12000),
});

export const resumeSchema = z.object({
  title: z.string().trim().min(2).max(160),
  content: z.object({
    headline: z.string().max(200),
    summary: z.string().max(2000),
    experience: z.array(z.object({ title: z.string().max(160), org: z.string().max(160), period: z.string().max(80), points: z.array(z.string().max(300)).max(8) })).max(10),
    education: z.string().max(1000),
    skills: z.array(z.string().max(80)).max(40),
    projects: z.array(z.object({ title: z.string().max(160), points: z.array(z.string().max(300)).max(6) })).max(10),
  }),
});

export const opportunityStatusSchema = z.object({
  opportunitySlug: z.string().trim().min(2).max(100),
  status: z.enum(["saved", "applied", "interviewing", "accepted", "rejected"]),
  notes: z.string().trim().max(1000).optional().default(""),
});

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input";
}
