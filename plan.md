# CareerOS — Implementation Plan

## 1. Product intent

CareerOS is an AI-powered career operating system for students. It answers six questions — where am I, what fits me, what am I missing, what should I learn/build next, how do I prove it, and how do I get ready — through one unified profile shared by every module. This is a new build on the Manus web-db-user template (React 19 / Express / tRPC / Drizzle / MySQL).

## 2. Architecture

- **Single profile source of truth.** `profiles` + `userSkills` feed every module. All AI prompts are assembled server-side from this stored profile; the client never supplies identity fields to the model.
- **Hybrid intelligence.** Deterministic logic (match scoring, skill-gap analysis, readiness index, eligibility rules) runs in TypeScript so results are explainable and stable. The built-in LLM (`invokeLLM`, model `gpt-5-mini`) adds generation and reasoning: assessment synthesis, roadmap authoring, project ideas, resume critique, interview questions/evaluation, agent chat. Every AI call has a validated JSON schema and a deterministic fallback so the app never shows a blank or fabricated result.
- **Catalog as curated knowledge.** Skills, careers, industries, myths, emerging careers, alternative paths and day-in-life profiles live in `shared/catalog/` as typed data with source links. Opportunities are curated real programs with official URLs, cycle windows and "last verified" dates — never invented listings.
- **Auth.** Manus OAuth (starter `sdk`), `protectedProcedure` for all user data. Server-side zod validation mirrors client validation.
- **Persistence.** Managed MySQL via Drizzle; additive migration.

### Module map

| Layer | Files |
| --- | --- |
| Catalog data | `shared/catalog/{skills,careers,industries,exploration,opportunities}.ts` |
| Validation | `shared/validation.ts` |
| Schema / queries | `drizzle/schema.ts`, `server/db.ts`, `server/queries/*.ts` |
| AI | `server/ai.ts` (client, JSON helper, fallbacks) |
| Routers | `server/routers/{profile,discovery,roadmap,learning,projects,opportunities,identity,interview,agent,twin,exploration,goals}.ts` |
| UI shell | `client/src/components/app-shell.tsx`, `client/src/components/ui-kit.tsx` |
| Pages | `client/src/pages/*` (landing, onboarding, 16 module pages) |

## 3. Design

Three candidate styles (sampled):

1. Neo-editorial "campus broadsheet" — serif headlines, paper texture, dense columns. (p < 0.10)
2. Dark "mission control" — deep navy, glowing data viz, mono labels. (p < 0.10)
3. Warm Swiss-tech with an electric accent — editorial grid, hairline rules, oversized numerals, one acid signal color. (p < 0.10) — **chosen**

- **Design Movement**: Swiss International Typographic Style crossed with contemporary editorial data journalism ("Signal Archive").
- **Core Principles**: information first; one accent, used like a highlighter; hairlines instead of shadows; asymmetry over centered grids.
- **Color Philosophy**: warm paper (`#F6F3EC`) keeps long reading sessions calm; ink (`#15140F`) carries authority; "Arc Violet" (`#4B3BFF`) is the single ownable signal for progress and action; acid lime (`#D8FF4F`) marks live/verified states only. Dark ink rail frames the workspace like a desk blotter.
- **Layout Paradigm**: a fixed 76px ink rail with expandable labels, a command bar with profile completeness and target career, then asymmetric 12-column content where section numbers ("01 / DISCOVER") hang in the left margin and cards bleed to different column spans.
- **Signature Elements**: oversized outlined section numerals; dotted paper background; "stamp" badges (VERIFIED, SIMULATED, AI) with mono uppercase text.
- **Interaction Philosophy**: every recommendation carries a "why" disclosure; simulations are visibly labeled simulated; nothing is hidden behind generic CTAs.
- **Animation**: 180–320ms ease-out reveals, staggered 40ms on card lists, number counters on progress figures, no bounce; reduced-motion respected.
- **Typography System**: Space Grotesk (display, tight tracking), Inter (body, 15px/1.6), JetBrains Mono (labels, scores, dates) in uppercase 11px with 0.12em tracking.
- **Brand Essence**: the operating system for a student's career, for people who refuse to guess — rigorous, candid, momentum-giving.
- **Brand Voice**: direct, evidence-led, never hype. "Your gap is specific. So is the plan." / "Show the work, not the wishlist."
- **Wordmark & Logo**: "CAREEROS" set in Space Grotesk with the O drawn as a violet ring with a lime node on its orbit — a career in motion.
- **Signature Brand Color**: Arc Violet `#4B3BFF`.

## 4. Module implementation

1. **Discover** — 12-item interest/work-style assessment → deterministic trait scoring + AI synthesis → ranked careers from the catalog with fit %, matching skills, gaps and a why. Stored as `discoveries`.
2. **Roadmap** — AI-generated 3-stage plan (beginner/intermediate/advanced) with week ranges, milestone types (skill/project/certification) and checkboxes; regeneration when profile/target changes; progress derived from completed milestones.
3. **Learn** — gap list from target career vs owned skills, sequenced with prerequisites; curated free resources per skill; mark-skill-learned action updates the twin.
4. **Build** — AI project ideas by level with stack, steps and skills demonstrated; saved projects, status tracking, GitHub links; "convert academic project" prompt.
5. **Opportunities** — curated real programs with eligibility text, required skills, official source and last-verified date; deadline/cycle status computed; match score + eligibility verdict (eligible / not yet / unclear) + missing skills; tracking statuses.
6. **Identity** — resume builder from profile (sections, ATS tips, AI critique, print/export), LinkedIn headline/bio generator, passport link.
7. **Internships & Jobs** — role/company target matching against the profile; paste-a-JD analyser that extracts requirements and returns match, missing skills, prep plan; curated internship programs with official links.
8. **AI Career Agent** — chat grounded in the full profile snapshot, recent progress, and next-best actions; suggested prompts; markdown rendering.
9. **Digital Twin** — readiness index (skills, projects, evidence, interview), skill network by category, gap bars, timeline, and "what if" simulations (learn skill, add projects, switch target) with honest SIMULATED labeling.
10. **Gap simulator** — any target career vs profile; priority-ranked missing skills, projects, resources, milestones.
11. **Proof-of-Skill Passport** — self-declared vs evidence-backed skills, evidence inventory (projects, certifications, interviews), shareable summary.
12. **Interview simulator** — role/type/difficulty setup, AI question set, answer submission, per-answer scoring + feedback + practice plan, history and trend.
13. **Exploration ecosystem** — skill explorer (prerequisites, related, careers unlocked), industry explorer, myth buster + myth battles, emerging careers, alternative paths beyond degree, day-in-the-life, hidden-career discovery from profile.
14. **Accountability partner** — weekly goals CRUD, completion tracking, AI weekly review.

## 5. Validation and honesty rules

- Shared zod schemas: names (Unicode letters, spaces, hyphens, apostrophes; no digits-only), email, phone (7–15 digits, optional +), CGPA 0–10, percentage 0–100, graduation year within current±8, academic year 1–6, required skills/goals min length.
- Errors render inline per field; the server re-validates and rejects.
- AI prompts forbid invented statistics, employers or deadlines; UI labels AI output, and simulations are marked "SIMULATED — not a guarantee".

## 6. Delivery

- Route manifest `client/public/manus-routes.json`.
- Dev server declared through `runtime/dev-commands`; typecheck (`pnpm check`), tests, HTTP smoke checks; checkpoint to `origin/main`.
