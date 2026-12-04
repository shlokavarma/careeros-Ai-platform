/**
 * End-to-end smoke test: calls every router through a tRPC caller with a test user.
 * Run with: pnpm tsx scripts/smoke.ts
 * Uses the configured database and AI proxy; never touches real users.
 */
import { appRouter } from "../server/routers";
import { upsertUser, getUserByOpenId } from "../server/db";

const openId = `smoke-${Date.now()}`;
const results: { name: string; ok: boolean; note?: string }[] = [];

async function step<T>(name: string, fn: () => Promise<T>, note?: (r: T) => string) {
  const started = Date.now();
  try {
    const r = await fn();
    results.push({ name, ok: true, note: note ? note(r) : `${Date.now() - started}ms` });
    return r;
  } catch (error) {
    results.push({ name, ok: false, note: (error as Error).message.slice(0, 200) });
    return null;
  }
}

async function main() {
  await upsertUser({ openId, name: "Smoke Tester", email: `${openId}@example.com`, loginMethod: "manus", role: "user" });
  const user = await getUserByOpenId(openId);
  if (!user) throw new Error("test user was not created");

  const caller = appRouter.createCaller({
    user,
    req: { protocol: "http", headers: {} } as never,
    res: { clearCookie: () => undefined, cookie: () => undefined } as never,
  });

  await step("profile.save (valid)", () =>
    caller.profile.save({
      fullName: "Ana María O'Connor-Smith",
      phone: "+91 98765 43210",
      country: "India",
      city: "Hyderabad",
      educationLevel: "undergraduate",
      degree: "B.Tech Computer Science",
      specialization: "AI",
      institution: "Test Institute of Technology",
      academicYear: 3,
      graduationYear: new Date().getFullYear() + 1,
      cgpa: 8.4,
      percentage: "",
      targetCareerSlug: "software-engineer",
      careerGoal: "I want a backend engineering internship by next summer.",
      weeklyHours: 10,
      linkedinUrl: "",
      githubUrl: "",
    }),
  );

  await step("profile.save (invalid CGPA rejected)", async () => {
    try {
      await caller.profile.save({
        fullName: "Test User", phone: "", country: "", city: "", educationLevel: "undergraduate",
        degree: "B.Tech", specialization: "", institution: "Test", academicYear: 2,
        graduationYear: new Date().getFullYear() + 2, cgpa: 12, percentage: "", targetCareerSlug: "",
        careerGoal: "I want to explore software engineering roles broadly.", weeklyHours: 8, linkedinUrl: "", githubUrl: "",
      });
      throw new Error("invalid CGPA was accepted");
    } catch (e) {
      if ((e as Error).message === "invalid CGPA was accepted") throw e;
      return "rejected as expected";
    }
  }, r => String(r));

  await step("profile.addSkill", () => caller.profile.addSkill({ skillSlug: "python", proficiency: 3, evidence: "project", note: "" }));
  await step("profile.addSkill (git)", () => caller.profile.addSkill({ skillSlug: "git", proficiency: 2, evidence: "self_declared", note: "" }));
  await step("discovery.run", () => caller.discovery.run({ answers: { weekend: "a", problem: "a", "team-role": "a", learning: "a", tools: "a", impact: "a", ambiguity: "a", detail: "a", stress: "a", explore: "a", "work-env": "a", success: "a" } }), r => `${r.results.length} careers, top ${r.results[0]?.name}`);
  await step("roadmap.generate", () => caller.roadmap.generate(), r => `${r.milestones.length} milestones`);
  await step("learning.plan", () => caller.learning.plan(), r => `${r.modules.length} modules`);
  await step("twin.snapshot", () => caller.twin.snapshot(), r => `readiness ${r.readiness.score}`);
  await step("twin.simulate", () => caller.twin.simulate({ addSkills: ["sql", "testing"], addProjects: 1 }), r => `${r?.before.score} -> ${r?.after.score}`);
  await step("twin.gapFor", () => caller.twin.gapFor({ careerSlug: "frontend-developer" }), r => `${r?.gaps.length} gaps`);
  await step("projects.generateIdeas", () => caller.projects.generateIdeas({ level: "beginner" }), r => `${r.ideas.length} ideas, ai=${r.aiGenerated}`);
  const project = await step("projects.create", () => caller.projects.create({
    title: "Smoke test task tracker", summary: "A small CLI task tracker built while learning.", level: "beginner", status: "completed",
    techStack: ["Python"], skills: ["python", "git"], highlights: "Handles 50 tasks with tests.", githubUrl: "", demoUrl: "", origin: "personal",
  }));
  await step("projects.update", () => caller.projects.update({ id: project!.projects[0].id, patch: { status: "completed" } }));
  await step("identity.draft", () => caller.identity.draft(), r => r.draft.headline);
  await step("identity.passport", () => caller.identity.passport(), r => `${r.verifiedCount}/${r.total} verified`);
  await step("identity.critique", () => caller.identity.critique({ headline: "CS student", summary: "Building toward backend.", experience: [], education: "B.Tech", skills: ["Python"], projects: [{ title: "Tracker", points: ["Handled 50 tasks."] }] }), r => `score ${r.score}`);
  await step("opportunities.list", () => caller.opportunities.list(), r => `${Array.isArray(r) ? r.length : "object"} entries`);
  const interview = await step("interview.start", () => caller.interview.start({ role: "Backend Engineer Intern", interviewType: "mixed", difficulty: "beginner" }), r => `${r.questions.length} questions`);
  await step("interview.submit", () => caller.interview.submit({ interviewId: interview!.id, answers: Array.from({ length: interview!.questions.length }, () => "In my task tracker project I designed a small SQLite schema, wrote tests for the add and complete flows, and documented the trade-offs in the README so a teammate could extend it.") }), r => `score ${r?.overallScore}`);
  await step("goals.create", () => caller.goals.create({ title: "Finish SQLBolt lessons 1-6", detail: "", module: "learning", weekStart: new Date().toISOString().slice(0, 10) }));
  await step("goals.review", () => caller.goals.review(), r => r.review.slice(0, 80));
  await step("exploration.hiddenCareers", () => caller.exploration.hiddenCareers(), r => `${r.careers.length} careers`);
  await step("jobs.analyze", () => caller.jobs.analyze({ role: "Backend Engineer Intern", company: "Example", jobDescription: "We are looking for a backend engineering intern with Python, SQL and Git experience. You will build REST APIs, write tests and work with senior engineers on production services. Familiarity with Docker and Linux is a plus." }), r => JSON.stringify(r).slice(0, 80));
  await step("agent.send", () => caller.agent.send({ message: "What should I do this week?" }), r => `fallback=${r.usedFallback}`);
  await step("dashboard.summary", () => caller.dashboard.summary(), r => `readiness ${r.readiness.score}`);

  console.table(results);
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
