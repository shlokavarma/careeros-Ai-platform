export type ResourceKind = "course" | "docs" | "practice" | "book" | "community";

export interface Resource {
  title: string;
  provider: string;
  url: string;
  free: boolean;
  kind: ResourceKind;
}

export interface Skill {
  slug: string;
  name: string;
  category: string;
  description: string;
  /** 1 = foundation, 2 = intermediate, 3 = advanced */
  difficulty: 1 | 2 | 3;
  prerequisites: string[];
  related: string[];
  industries: string[];
  careers: string[];
  resources: Resource[];
  projectIdeas: string[];
}

export interface CareerSkill {
  slug: string;
  /** Relative importance 1–3 used by the match engine. */
  weight: 1 | 2 | 3;
}

export interface Career {
  slug: string;
  name: string;
  cluster: string;
  summary: string;
  responsibilities: string[];
  requiredSkills: CareerSkill[];
  preferredSkills: string[];
  qualifications: string[];
  education: string;
  paths: string[];
  alternatives: string[];
  emerging?: boolean;
  /** Public page used to sanity-check the description. */
  sourceUrl: string;
  dayInLife: {
    rhythm: string;
    blocks: { time: string; activity: string; detail: string }[];
    tools: string[];
    challenges: string[];
  };
}

export interface Industry {
  slug: string;
  name: string;
  blurb: string;
  whatTheyDo: string;
  roles: string[];
  skills: string[];
  qualifications: string;
  opportunities: string[];
  challenges: string[];
  trends: string[];
  sourceUrl: string;
}

export interface Myth {
  id: string;
  myth: string;
  reality: string;
  explanation: string;
  action: string;
  sources: { label: string; url: string }[];
}

export interface AlternativePath {
  id: string;
  fromDegree: string;
  title: string;
  summary: string;
  transferable: string[];
  toLearn: string[];
  firstStep: string;
}

export interface Opportunity {
  slug: string;
  title: string;
  organization: string;
  type:
    | "hackathon"
    | "scholarship"
    | "workshop"
    | "competition"
    | "certification"
    | "training"
    | "program"
    | "event"
    | "challenge";
  summary: string;
  eligibility: string[];
  requiredSkills: string[];
  educationLevels: ("high_school" | "diploma" | "undergraduate" | "postgraduate" | "graduate")[];
  location: string;
  /** Annual cycle window, e.g. "Applications usually open Feb–Apr". */
  cycle: string;
  deadlineNote: string;
  /** ISO date when a concrete deadline is known; null for rolling/annual cycles. */
  deadline: string | null;
  sourceUrl: string;
  sourceName: string;
  verifiedAt: string;
  free: boolean;
  remote: boolean;
}
