import { careers, careerBySlug } from "@shared/catalog/careers";
import { clusterTraits, traitLabels } from "@shared/catalog/exploration";
import { skillBySlug, skillName } from "@shared/catalog/skills";
import type { Career, Opportunity } from "@shared/catalog/types";
import type { Profile, UserSkill } from "../drizzle/schema";

export interface SkillGap {
  slug: string;
  name: string;
  weight: number;
  priority: "critical" | "important" | "helpful";
  owned: boolean;
  proficiency: number;
  prerequisites: string[];
  resources: { title: string; provider: string; url: string; free: boolean }[];
  projectIdeas: string[];
}

export interface MatchResult {
  fit: number;
  covered: number;
  total: number;
  matched: { slug: string; name: string }[];
  missing: { slug: string; name: string; weight: number }[];
}

/** Weighted coverage of a career's required skills. */
export function matchCareer(career: Career, skills: UserSkill[]): MatchResult {
  const owned = new Map(skills.map(s => [s.skillSlug, s]));
  let achieved = 0;
  let total = 0;
  const matched: MatchResult["matched"] = [];
  const missing: MatchResult["missing"] = [];

  for (const req of career.requiredSkills) {
    total += req.weight * 3;
    const skill = owned.get(req.slug);
    if (skill) {
      achieved += Math.min(skill.proficiency, 3) * req.weight;
      matched.push({ slug: req.slug, name: skillName(req.slug) });
    } else {
      missing.push({ slug: req.slug, name: skillName(req.slug), weight: req.weight });
    }
  }

  const preferredCovered = career.preferredSkills.filter(s => owned.has(s)).length;
  const preferredBonus = Math.min(preferredCovered * 2, 6);
  const fit = Math.min(100, Math.round((achieved / Math.max(total, 1)) * 94 + preferredBonus));
  return { fit, covered: matched.length, total: career.requiredSkills.length, matched, missing };
}

export function gapAnalysis(career: Career, skills: UserSkill[]): SkillGap[] {
  const owned = new Map(skills.map(s => [s.skillSlug, s]));
  return career.requiredSkills
    .filter(req => !owned.has(req.slug))
    .map(req => {
      const meta = skillBySlug.get(req.slug);
      return {
        slug: req.slug,
        name: skillName(req.slug),
        weight: req.weight,
        priority: req.weight === 3 ? ("critical" as const) : req.weight === 2 ? ("important" as const) : ("helpful" as const),
        owned: false,
        proficiency: 0,
        prerequisites: meta?.prerequisites ?? [],
        resources: meta?.resources ?? [],
        projectIdeas: meta?.projectIdeas ?? [],
      };
    })
    .sort((a, b) => b.weight - a.weight);
}

/** Skills missing from a user's top-three target careers, useful for "what to learn next". */
export function crossCareerGaps(skills: UserSkill[], targetSlug: string | null): SkillGap[] {
  const owned = new Set(skills.map(s => s.skillSlug));
  const target = targetSlug ? careerBySlug.get(targetSlug) : undefined;
  const pool = target ? [target] : careers.slice(0, 8);
  const counts = new Map<string, { weight: number; careers: string[] }>();
  for (const career of pool) {
    for (const req of career.requiredSkills) {
      if (owned.has(req.slug)) continue;
      const entry = counts.get(req.slug) ?? { weight: 0, careers: [] };
      entry.weight += req.weight;
      entry.careers.push(career.name);
      counts.set(req.slug, entry);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1].weight - a[1].weight)
    .slice(0, 8)
    .map(([slug, info]) => {
      const meta = skillBySlug.get(slug);
      return {
        slug,
        name: skillName(slug),
        weight: Math.min(3, info.weight),
        priority: info.weight >= 6 ? ("critical" as const) : info.weight >= 3 ? ("important" as const) : ("helpful" as const),
        owned: false,
        proficiency: 0,
        prerequisites: meta?.prerequisites ?? [],
        resources: meta?.resources ?? [],
        projectIdeas: meta?.projectIdeas ?? [],
      };
    });
}

export interface Readiness {
  score: number;
  label: string;
  components: { key: string; label: string; score: number; max: number; detail: string }[];
}

export function readiness(input: {
  profile: Profile | null;
  skills: UserSkill[];
  projects: { status: string; skills: string[] | null }[];
  milestones: { status: string }[];
  interviews: { overallScore: number | null; status: string }[];
}): Readiness {
  const target = input.profile?.targetCareerSlug ? careerBySlug.get(input.profile.targetCareerSlug) : undefined;
  const match = target ? matchCareer(target, input.skills) : null;
  const skillScore = match ? Math.round((match.fit / 100) * 40) : Math.min(40, input.skills.length * 5);

  const completedProjects = input.projects.filter(p => p.status === "completed").length;
  const projectScore = Math.min(20, completedProjects * 7 + Math.max(0, input.projects.length - completedProjects) * 2);

  const doneMilestones = input.milestones.filter(m => m.status === "done").length;
  const milestoneScore = Math.min(20, doneMilestones * 4);

  const completedInterviews = input.interviews.filter(i => i.status === "completed" && i.overallScore != null);
  const avgInterview = completedInterviews.length
    ? completedInterviews.reduce((sum, i) => sum + (i.overallScore ?? 0), 0) / completedInterviews.length
    : 0;
  const interviewScore = Math.round((avgInterview / 100) * 15);

  const profileScore = input.profile
    ? (input.profile.onboardingComplete ? 3 : 0) +
      (input.profile.targetCareerSlug ? 1 : 0) +
      (input.profile.careerGoal && input.profile.careerGoal.length > 20 ? 1 : 0)
    : 0;

  const score = Math.min(100, skillScore + projectScore + milestoneScore + interviewScore + profileScore);
  const label = score >= 75 ? "Interview-ready foundations" : score >= 50 ? "Building momentum" : score >= 25 ? "Early foundations" : "Getting started";

  return {
    score,
    label,
    components: [
      { key: "skills", label: "Skill coverage", score: skillScore, max: 40, detail: target ? `${match?.covered ?? 0} of ${match?.total ?? 0} core skills` : `${input.skills.length} skills tracked` },
      { key: "projects", label: "Projects", score: projectScore, max: 20, detail: `${completedProjects} completed, ${input.projects.length - completedProjects} in progress` },
      { key: "milestones", label: "Roadmap milestones", score: milestoneScore, max: 20, detail: `${doneMilestones} completed` },
      { key: "interviews", label: "Interview practice", score: interviewScore, max: 15, detail: completedInterviews.length ? `${Math.round(avgInterview)} average across ${completedInterviews.length}` : "No completed mock interviews" },
      { key: "profile", label: "Profile depth", score: profileScore, max: 5, detail: input.profile?.onboardingComplete ? "Complete profile" : "Profile incomplete" },
    ],
  };
}

export function traitScores(answers: Record<string, string>, questions: { id: string; options: { value: string; traits: Record<string, number> }[] }[]) {
  const scores: Record<string, number> = { build: 0, analyze: 0, protect: 0, create: 0, organize: 0, influence: 0, explore: 0, lead: 0 };
  for (const q of questions) {
    const chosen = q.options.find(o => o.value === answers[q.id]);
    if (!chosen) continue;
    for (const [trait, weight] of Object.entries(chosen.traits)) {
      scores[trait] = (scores[trait] ?? 0) + weight;
    }
  }
  return scores;
}

function cosine(a: Record<string, number>, b: Record<string, number>): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    dot += (a[key] ?? 0) * (b[key] ?? 0);
    na += (a[key] ?? 0) ** 2;
    nb += (b[key] ?? 0) ** 2;
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export interface CareerRecommendation {
  slug: string;
  name: string;
  cluster: string;
  fit: number;
  traitFit: number;
  skillFit: number;
  why: string;
  matched: string[];
  missing: string[];
  summary: string;
}

export function rankCareers(traits: Record<string, number>, skills: UserSkill[], limit = 6): CareerRecommendation[] {
  const ownedNames = skills.map(s => skillName(s.skillSlug));
  const scored = careers.map(career => {
    const cluster = clusterTraits[career.cluster] ?? {};
    const traitFit = cosine(traits, cluster);
    const match = matchCareer(career, skills);
    const skillFit = match.fit / 100;
    const fit = Math.round(traitFit * 70 + skillFit * 30);
    const topTraits = Object.entries(cluster)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([t]) => traitLabels[t] ?? t);
    const why = [
      `Your strongest work preferences map to ${topTraits.join(" and ").toLowerCase()} patterns, which this role uses daily.`,
      match.matched.length
        ? `You already track ${match.matched.slice(0, 3).map(m => m.name).join(", ")}.`
        : "No core skills tracked yet — the roadmap will start from foundations.",
      match.missing.length
        ? `Next gaps: ${match.missing.slice(0, 3).map(m => m.name).join(", ")}.`
        : "Your tracked skills cover the core list; focus on evidence and depth.",
    ].join(" ");
    return {
      slug: career.slug,
      name: career.name,
      cluster: career.cluster,
      fit,
      traitFit: Math.round(traitFit * 100),
      skillFit: Math.round(skillFit * 100),
      why,
      matched: match.matched.map(m => m.name),
      missing: match.missing.map(m => m.name),
      summary: career.summary,
    } satisfies CareerRecommendation;
  });
  scored.sort((a, b) => b.fit - a.fit);
  // Avoid returning six near-identical software roles: keep at most two per cluster.
  const perCluster = new Map<string, number>();
  const diversified: CareerRecommendation[] = [];
  for (const rec of scored) {
    const count = perCluster.get(rec.cluster) ?? 0;
    if (count >= 2) continue;
    perCluster.set(rec.cluster, count + 1);
    diversified.push(rec);
    if (diversified.length >= limit) break;
  }
  return diversified.length >= limit ? diversified : diversified.concat(scored.filter(s => !diversified.includes(s)).slice(0, limit - diversified.length));
}

export interface Eligibility {
  verdict: "eligible" | "not_yet" | "unclear";
  reason: string;
  matchedSkills: string[];
  missingSkills: string[];
}

export function eligibilityFor(opportunity: Opportunity, profile: Profile | null, skills: UserSkill[]): Eligibility {
  const owned = new Set(skills.map(s => s.skillSlug));
  const matchedSkills = opportunity.requiredSkills.filter(s => owned.has(s));
  const missingSkills = opportunity.requiredSkills.filter(s => !owned.has(s));
  if (!profile) {
    return { verdict: "unclear", reason: "Complete your profile to assess eligibility.", matchedSkills, missingSkills };
  }
  const levelOk = opportunity.educationLevels.includes(profile.educationLevel);
  if (!levelOk) {
    return {
      verdict: "not_yet",
      reason: `This programme targets ${opportunity.educationLevels.map(l => l.replace("_", " ")).join(", ")} students; you are recorded as ${profile.educationLevel.replace("_", " ")}.`,
      matchedSkills,
      missingSkills,
    };
  }
  if (missingSkills.length === 0) {
    return { verdict: "eligible", reason: "Your education level and all listed skills match the published criteria. Confirm other conditions on the official page.", matchedSkills, missingSkills };
  }
  return {
    verdict: "not_yet",
    reason: `Education level matches, but ${missingSkills.length} listed skill${missingSkills.length > 1 ? "s are" : " is"} not yet tracked. Learning them may strengthen your application — it does not guarantee selection.`,
    matchedSkills,
    missingSkills,
  };
}

export function educationStage(profile: Profile | null): string {
  if (!profile) return "unknown";
  if (profile.educationLevel === "graduate") return "graduate";
  if (profile.academicYear && profile.academicYear <= 2) return "early";
  if (profile.academicYear && profile.academicYear >= 3) return "final";
  return "mid";
}
