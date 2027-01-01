import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { Palette, PaletteAuditError, PaletteError } from "../src/index.js";

let palette;

before(() => {
  palette = new Palette();
});

after(async () => {
  await palette.close();
});

test("start validates server-side inputs and returns a run plan", async () => {
  const plan = await palette.start("Design a technical documentation page", {
    intent: "design",
    limit: 2,
  });
  assert.equal(plan.status, "PLAN_READY");
  assert.equal(plan.sequence.length, 2);
  assert.ok(plan.run_id);

  await assert.rejects(
    () => palette.start("Design a website", { intent: "not-a-real-intent" }),
    PaletteError,
  );
});

test("prepare loads the returning run plan in order", async () => {
  const prepared = await palette.prepare("Design a technical documentation page", {
    intent: "design",
    maxSkills: 2,
    maxChars: 2000,
  });
  assert.ok(prepared.runId);
  assert.equal(prepared.plan.length, 2);
  assert.deepEqual(prepared.loadedSlugs, prepared.plan.map((step) => step.slug));
  assert.match(prepared.systemPrompt, /PALETTE PROTOCOL/);
});

test("prepare throws on NEEDS_ROUTING instead of picking randomly", async () => {
  await assert.rejects(
    () => palette.prepare("qzxv blorf wuggle", { maxSkills: 1 }),
    (error) => error instanceof PaletteError && /could not route/i.test(error.message),
  );
});

test("prepare clamps maxSkills to the server limit", async () => {
  const prepared = await palette.prepare("Design a technical documentation page", {
    intent: "design",
    maxSkills: 6,
    maxChars: 1000,
  });
  assert.ok(prepared.plan.length <= 5);
  assert.ok(prepared.loadedSlugs.length <= 5);

  const zero = await palette.prepare("Design a technical documentation page", {
    intent: "design",
    maxSkills: 0,
    maxChars: 1000,
  });
  assert.equal(zero.plan.length, 1);
});

test("prepare honors category filters", async () => {
  const prepared = await palette.prepare("Build an accessible React dashboard", {
    category: "design",
    maxSkills: 2,
    maxChars: 1500,
  });
  assert.ok(prepared.plan.every((step) => step.category === "design"));
});

test("audit without application evidence fails", async () => {
  const prepared = await palette.prepare("Design a technical documentation page", {
    intent: "design",
    maxSkills: 1,
    maxChars: 1000,
  });
  const audit = await palette.audit(
    "A complete draft response with a clear hierarchy and a concrete next action.",
    prepared.loadedSlugs,
    prepared.runId,
  );
  assert.equal(audit.passed, false);
  assert.ok(audit.critical_issues.some((issue) => issue.includes("Missing application note")));
});

test("run rejects an unrelated draft through the evidence-based audit", async () => {
  await assert.rejects(
    () =>
      palette.run(
        "Design a technical documentation page",
        async () => "qqqq zzzz xxxx yyyy wwww vvvv uuuu tttt ssss rrrr pppp oooo nnnn mmmm llll kkkk jjjj.",
        { intent: "design", maxSkills: 1 },
      ),
    PaletteAuditError,
  );
});

test("run can return a failed audit when throwOnAuditFailure is false", async () => {
  const outcome = await palette.run(
    "Design a technical documentation page",
    async () => "qqqq zzzz xxxx yyyy wwww vvvv uuuu tttt ssss rrrr pppp oooo nnnn mmmm llll kkkk jjjj.",
    { intent: "design", maxSkills: 1, throwOnAuditFailure: false },
  );
  assert.equal(outcome.audit.passed, false);
  assert.ok(outcome.audit.critical_issues.length > 0);
});

test("run accepts a custom application evidence callback", async () => {
  const outcome = await palette.run(
    "Design a technical documentation page",
    async ({ prepared }) =>
      `Applied ${prepared.loadedSlugs.join(", ")} to produce a clear hierarchy, a deliberate visual direction, and a concrete next step.`,
    {
      intent: "design",
      maxSkills: 1,
      applications: ({ prepared }) =>
        prepared.skills.map((skill) => ({
          slug: skill.slug,
          applied: String(skill.instructions ?? "").replace(/\s+/g, " ").slice(0, 300),
        })),
    },
  );
  assert.equal(outcome.audit.passed, true);
  assert.equal(outcome.audit.status, "PROTOCOL_VERIFIED");
});

test("search and buildMessages keep their public shapes", async () => {
  const search = await palette.search("motion animation for a product launch", { limit: 3 });
  assert.ok(search.results.length > 0);

  const prepared = await palette.prepare("Design a technical documentation page", {
    intent: "design",
    maxSkills: 1,
    maxChars: 1000,
  });
  const messages = palette.buildMessages(prepared, { system: "You are a precise design partner." });
  assert.equal(messages[0].role, "system");
  assert.equal(messages.at(-1).role, "user");
});
