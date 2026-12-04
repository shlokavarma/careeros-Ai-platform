# CareerOS — Delivery Tracker

## [x] Foundation: unified profile, auth, validation
- Manus OAuth login works; all user data behind protected procedures.
- One profile record (name, phone, education level, degree, specialization, institution, academic year, graduation year, CGPA 0–10, percentage 0–100, target career, weekly hours) is the single source used by every module.
- Frontend and backend validation: names allow international letters/spaces/hyphens/apostrophes and reject digits-only; valid email format; phone 7–15 digits; CGPA ≤ 10; percentage ≤ 100; graduation year realistic; empty/meaningless input rejected with inline field errors.
- Onboarding is resumable and marks profile complete only when valid.

## [x] Curated knowledge catalogs
- Skills catalog with category, description, difficulty, prerequisites, related skills, industries, careers and real learning links.
- Careers catalog with required/preferred skills, qualifications, responsibilities, education pathways and alternatives; industries, myths with sources, emerging careers, alternative paths, day-in-the-life.
- Opportunities are real programs only, each with official source URL, eligibility text, required skills and last-verified date; expired cycles are not shown as active.

## [x] Module 1 — Discover
- 12-question interest/work-style assessment produces trait scores and ranked career recommendations with fit %, matching skills, gaps and a specific "why".
- Recommendations are derived from the stored profile (education, skills, interests), not generic copy; results persist and are revisitable.

## [x] Module 2 — Roadmap
- Three-stage (beginner/intermediate/advanced) personalized roadmap with week ranges, skill/project/certification milestones and progress tracking.
- Milestones can be completed/uncompleted; progress and weekly/monthly goals update; roadmap can be regenerated after profile/target changes.

## [x] Module 3 — Learn & Upskill
- Missing skills for the target career are ranked with prerequisites and sequenced learning order; each links free/accessible resources and projects.
- Learning a skill updates the twin, gap analysis and recommendations; recommendations stay tied to the target career.

## [x] Module 4 — Build & Showcase
- AI project ideas by beginner/intermediate/advanced with stack, build steps and demonstrated skills; ideas reference target career.
- Projects can be saved with status, tech stack, GitHub link; completed projects appear in the showcase and passport evidence.

## [x] Module 5 — Opportunities
- Each opportunity shows title, organization, type, eligibility, required skills, location, deadline/cycle, source link and last-verified date.
- Match analysis explains existing skills, missing skills, missing qualifications and eligibility verdict (eligible / not yet eligible / unclear); tracking statuses saved/applied/interviewing/accepted/rejected persist.

## [x] Module 6 — Professional identity
- Resume generated from the profile with editable sections, AI critique (strengths, gaps, ATS tips), LinkedIn headline/about generator and print/export.

## [x] Module 7 — Internships & Jobs
- Target-role matching against profile shows fit, matching/missing skills and preparation steps; paste-a-JD analysis extracts requirements and returns match, gaps and prep plan.
- Curated internship programs link to official pages and are filtered by education level.

## [x] Module 8 — AI Career Agent
- Context-aware chat grounded in profile, skills, projects, roadmap progress and interviews; suggests next best actions; not a generic chatbot; conversation persists.

## [x] Digital Twin & Career Gap Simulator
- Twin dashboard shows current profile, readiness index, skill network, target career, gap visualization, timeline and progress.
- "What if" simulations (learn a skill, add N projects, switch target) show impact on readiness, gaps and eligibility, clearly labeled SIMULATED — not guaranteed.
- Gap simulator compares any chosen career to the profile with priority-ranked missing skills, qualifications, projects and resources.

## [x] Proof-of-Skill Passport
- Distinguishes self-declared skills from evidence-backed skills (projects, certifications, completed interviews) and lists the evidence inventory.

## [x] AI Interview Simulator
- Generates role/type/difficulty-specific questions from profile; evaluates answers with score, strengths, improvements and practice recommendations; history and trend persist.

## [x] Career exploration ecosystem
- Skill explorer, industry explorer, myth buster + interactive myth battles, emerging careers, alternative paths beyond degree, day-in-the-life and hidden-career discovery; claims carry sources, opinions are not presented as facts.

## [x] Accountability partner
- Weekly goals can be created/completed/deleted; overdue items are surfaced; AI weekly review summarizes progress and next steps.

## [x] Quality, delivery and responsive polish
- All routes responsive on mobile/desktop, no broken navigation, consistent profile context across modules.
- `pnpm check` passes; smoke tests of key API paths; route manifest served; checkpoint saved to origin/main.
