import { invokeLLM } from "./_core/llm";
import type { Profile, UserSkill } from "../drizzle/schema";
import { skillName } from "@shared/catalog/skills";
import { careerBySlug } from "@shared/catalog/careers";

/** Small, fast model for in-app structured features and chat. */
export const AI_MODEL = "gpt-5-mini";

const SYSTEM_BASE =
  "You are the intelligence layer of CareerOS, a career development platform for students. " +
  "Be specific, practical and evidence-led. Never invent statistics, salaries, employers, deadlines or credentials. " +
  "If information is missing, say what is missing instead of guessing. Keep recommendations proportionate to the student's stated level. " +
  "Distinguish facts, estimates and suggestions. Write in clear, direct English.";

function textFrom(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map(part => (part && typeof part === "object" && "text" in part ? String((part as { text?: unknown }).text ?? "") : ""))
      .join("");
  }
  return "";
}

function stripFences(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenced ? fenced[1] : trimmed;
}

export async function aiText(system: string, user: string, maxTokens = 900): Promise<string | null> {
  try {
    const res = await invokeLLM({
      model: AI_MODEL,
      messages: [
        { role: "system", content: `${SYSTEM_BASE}\n${system}` },
        { role: "user", content: user },
      ],
      // Reasoning tokens count toward the budget on this model; keep headroom so content is not truncated to empty.
      maxTokens: Math.max(maxTokens, 1400),
      reasoning: { effort: "low" },
    });
    const text = textFrom(res.choices?.[0]?.message?.content).trim();
    return text || null;
  } catch (error) {
    console.error("[AI] text call failed:", (error as Error).message);
    return null;
  }
}

export async function aiJson<T>(
  name: string,
  schema: Record<string, unknown>,
  system: string,
  user: string,
  maxTokens = 2600,
): Promise<T | null> {
  try {
    const res = await invokeLLM({
      model: AI_MODEL,
      messages: [
        { role: "system", content: `${SYSTEM_BASE}\nReturn only JSON matching the provided schema.\n${system}` },
        { role: "user", content: user },
      ],
      maxTokens: Math.max(maxTokens, 2200),
      reasoning: { effort: "low" },
      response_format: { type: "json_schema", json_schema: { name, strict: true, schema } },
    });
    const raw = textFrom(res.choices?.[0]?.message?.content).trim();
    if (!raw) throw new Error("empty completion");
    return JSON.parse(stripFences(raw)) as T;
  } catch (error) {
    console.warn("[AI] structured call failed, retrying without schema:", (error as Error).message);
    try {
      const res = await invokeLLM({
        model: AI_MODEL,
        messages: [
          { role: "system", content: `${SYSTEM_BASE}\nReply with a single JSON object and no prose.\n${system}` },
          { role: "user", content: `${user}\n\nJSON shape:\n${JSON.stringify(schema)}` },
        ],
        maxTokens,
        reasoning: { effort: "low" },
      });
      const raw = stripFences(textFrom(res.choices?.[0]?.message?.content));
      const start = raw.indexOf("{");
      const end = raw.lastIndexOf("}");
      if (start === -1 || end === -1) throw new Error("no JSON object in completion");
      return JSON.parse(raw.slice(start, end + 1)) as T;
    } catch (second) {
      console.error("[AI] structured retry failed:", (second as Error).message);
      return null;
    }
  }
}

/** Compact, factual profile context for every AI prompt. */
export function profileContext(profile: Profile | null, skills: UserSkill[]): string {
  if (!profile) return "The student has not completed a profile. Ask for the missing details rather than assuming them.";
  const career = profile.targetCareerSlug ? careerBySlug.get(profile.targetCareerSlug) : undefined;
  const skillList = skills.length
    ? skills.map(s => `${skillName(s.skillSlug)} (${s.proficiency}/5, ${s.evidence.replace("_", " ")})`).join(", ")
    : "none recorded";
  return [
    `Name: ${profile.fullName}`,
    `Education: ${profile.educationLevel.replace("_", " ")}, ${profile.degree}${profile.specialization ? ` in ${profile.specialization}` : ""} at ${profile.institution}`,
    `Academic year: ${profile.academicYear}; expected graduation: ${profile.graduationYear}`,
    profile.cgpa ? `CGPA: ${profile.cgpa}/10` : "CGPA: not provided",
    profile.percentage ? `Percentage: ${profile.percentage}%` : "Percentage: not provided",
    `Target career: ${career ? career.name : profile.targetCareerSlug || "not set"}`,
    `Career goal: ${profile.careerGoal || "not described"}`,
    `Weekly study time available: ${profile.weeklyHours} hours`,
    `Tracked skills: ${skillList}`,
  ].join("\n");
}

export const schemas = {
  roadmap: {
    type: "object",
    additionalProperties: false,
    required: ["title", "summary", "stages"],
    properties: {
      title: { type: "string" },
      summary: { type: "string" },
      stages: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["stage", "focus", "milestones"],
          properties: {
            stage: { type: "string", enum: ["beginner", "intermediate", "advanced"] },
            focus: { type: "string" },
            milestones: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: ["title", "description", "type", "skillSlug", "week"],
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  type: { type: "string", enum: ["skill", "project", "certification", "action"] },
                  skillSlug: { type: "string" },
                  week: { type: "integer" },
                },
              },
            },
          },
        },
      },
    },
  },
  projectIdeas: {
    type: "object",
    additionalProperties: false,
    required: ["ideas"],
    properties: {
      ideas: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["title", "summary", "level", "stack", "steps", "skills"],
          properties: {
            title: { type: "string" },
            summary: { type: "string" },
            level: { type: "string", enum: ["beginner", "intermediate", "advanced"] },
            stack: { type: "array", items: { type: "string" } },
            steps: { type: "array", items: { type: "string" } },
            skills: { type: "array", items: { type: "string" } },
          },
        },
      },
    },
  },
  questions: {
    type: "object",
    additionalProperties: false,
    required: ["questions"],
    properties: {
      questions: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["question", "focus", "guidance"],
          properties: {
            question: { type: "string" },
            focus: { type: "string" },
            guidance: { type: "string" },
          },
        },
      },
    },
  },
  interviewEval: {
    type: "object",
    additionalProperties: false,
    required: ["overallScore", "summary", "perAnswer", "communication", "technicalGaps", "practicePlan"],
    properties: {
      overallScore: { type: "integer" },
      summary: { type: "string" },
      perAnswer: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["index", "score", "strengths", "improvements"],
          properties: {
            index: { type: "integer" },
            score: { type: "integer" },
            strengths: { type: "string" },
            improvements: { type: "string" },
          },
        },
      },
      communication: { type: "string" },
      technicalGaps: { type: "array", items: { type: "string" } },
      practicePlan: { type: "array", items: { type: "string" } },
    },
  },
  resumeCritique: {
    type: "object",
    additionalProperties: false,
    required: ["score", "strengths", "gaps", "atsTips", "rewrites"],
    properties: {
      score: { type: "integer" },
      strengths: { type: "array", items: { type: "string" } },
      gaps: { type: "array", items: { type: "string" } },
      atsTips: { type: "array", items: { type: "string" } },
      rewrites: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["original", "suggested"],
          properties: { original: { type: "string" }, suggested: { type: "string" } },
        },
      },
    },
  },
  jobAnalysis: {
    type: "object",
    additionalProperties: false,
    required: ["matchScore", "summary", "requiredSkills", "missingSkills", "qualificationGaps", "prepPlan", "questions"],
    properties: {
      matchScore: { type: "integer" },
      summary: { type: "string" },
      requiredSkills: { type: "array", items: { type: "string" } },
      missingSkills: { type: "array", items: { type: "string" } },
      qualificationGaps: { type: "array", items: { type: "string" } },
      prepPlan: { type: "array", items: { type: "string" } },
      questions: { type: "array", items: { type: "string" } },
    },
  },
  hiddenCareers: {
    type: "object",
    additionalProperties: false,
    required: ["careers"],
    properties: {
      careers: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["name", "why", "skills", "firstStep", "caution"],
          properties: {
            name: { type: "string" },
            why: { type: "string" },
            skills: { type: "array", items: { type: "string" } },
            firstStep: { type: "string" },
            caution: { type: "string" },
          },
        },
      },
    },
  },
  linkedin: {
    type: "object",
    additionalProperties: false,
    required: ["headline", "about", "tips"],
    properties: {
      headline: { type: "string" },
      about: { type: "string" },
      tips: { type: "array", items: { type: "string" } },
    },
  },
};
