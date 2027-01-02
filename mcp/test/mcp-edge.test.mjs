import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const endpoint = process.env.PALETTE_MCP_URL ?? "https://palette-skills.pages.dev/api/mcp";
let client;

function parse(result) {
  if (result.structuredContent) return result.structuredContent;
  const text = result.content?.find((item) => item.type === "text")?.text ?? "";
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

async function call(name, args = {}) {
  return client.callTool({ name, arguments: args });
}

async function startAndLoad(limit = 1) {
  const start = parse(
    await call("palette_start", {
      task: "Design a technical documentation page",
      intent: "design",
      limit,
    }),
  );
  const documents = [];
  for (const step of start.sequence ?? []) {
    documents.push(
      parse(
        await call("palette_skill", {
          slug: step.slug,
          run_id: start.run_id,
          max_chars: 3000,
        }),
      ),
    );
  }
  return { start, documents };
}

function evidence(documents) {
  return documents.map((document) => ({
    slug: document.skill?.slug,
    applied: String(document.instructions ?? "")
      .replace(/\s+/g, " ")
      .slice(0, 300),
  }));
}

before(async () => {
  client = new Client({ name: "palette-edge-tests", version: "0.1.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(endpoint)));
});

after(async () => {
  await client.close();
});

test("tools/list exposes the full Palette tool surface", async () => {
  const tools = await client.listTools();
  const names = tools.tools.map((tool) => tool.name).sort();
  assert.deepEqual(names, [
    "palette_audit",
    "palette_browse",
    "palette_motion",
    "palette_reroute",
    "palette_rules",
    "palette_search",
    "palette_skill",
    "palette_start",
    "palette_starter",
    "palette_validate_prompt",
  ]);
  assert.ok(client.getInstructions?.().length > 100);
});

test("palette_motion exposes the Motion Kit library", async () => {
  const overview = parse(await call("palette_motion"));
  assert.equal(overview.backend, "motion-kit");
  assert.equal(overview.totals.animations, 1092);
  assert.equal(overview.totals.backdrops, 125);
  assert.equal(overview.totals.fonts, 170);

  const animations = parse(
    await call("palette_motion", { kind: "animations", category: "text", limit: 5 }),
  );
  assert.equal(animations.kind, "animations");
  assert.equal(animations.results.length, 5);
  assert.ok(animations.total_matches > 5);

  const detail = parse(
    await call("palette_motion", {
      kind: "animation",
      id: animations.results[0].id,
    }),
  );
  assert.ok(Array.isArray(detail.animation.keyframes));
  assert.ok(detail.animation.keyframes.length > 0);

  const backdrops = parse(await call("palette_motion", { kind: "backdrops", limit: 50 }));
  assert.equal(backdrops.total, 125);
  assert.equal(backdrops.results.length, 50);

  const fonts = parse(await call("palette_motion", { kind: "fonts", limit: 5 }));
  assert.equal(fonts.total, 170);
  assert.equal(fonts.results.length, 5);
});

test("palette_rules returns the charter", async () => {
  const result = parse(await call("palette_rules"));
  assert.equal(result.backend, "supabase");
  assert.ok(Array.isArray(result.charter.nonNegotiables));
  assert.ok(result.charter.nonNegotiables.length > 0);
});

test("palette_browse returns the category tree and validates filters", async () => {
  const tree = parse(await call("palette_browse"));
  assert.equal(tree.view, "categories");
  assert.ok(tree.categories.length >= 7);
  assert.ok(tree.total_skills > 4000);

  const category = parse(await call("palette_browse", { category: "code" }));
  assert.equal(category.view, "category");
  assert.ok(category.domains.some((domain) => domain.id === "frontend"));

  const skills = parse(
    await call("palette_browse", {
      category: "code",
      domain: "frontend",
      query: "build an accessible React dashboard",
      limit: 3,
    }),
  );
  assert.equal(skills.view, "skills");
  assert.ok(skills.skills.length > 0);
  assert.equal(skills.skills[0].step, 1);
  assert.match(skills.loading_protocol, /one at a time/i);

  const invalidCategory = await call("palette_browse", { category: "not-a-category" });
  assert.equal(invalidCategory.isError, true);
  const invalidDomain = await call("palette_browse", { domain: "not-a-domain" });
  assert.equal(invalidDomain.isError, true);
});

test("palette_search returns results and enforces its limit", async () => {
  const result = parse(await call("palette_search", { query: "react dashboard", limit: 3 }));
  assert.ok(result.results.length > 0);
  assert.ok(result.total_matches >= result.results.length);
  const rejected = await call("palette_search", { query: "react", limit: 21 });
  assert.equal(rejected.isError, true);
});

test("palette_start validates input and rejects unknown filters", async () => {
  const shortTask = await call("palette_start", { task: "a" });
  assert.equal(shortTask.isError, true);
  const longTask = await call("palette_start", { task: "x".repeat(4001) });
  assert.equal(longTask.isError, true);
  const badIntent = await call("palette_start", { task: "Design a website", intent: "nonsense" });
  assert.equal(badIntent.isError, true);
  const badCategory = await call("palette_start", {
    task: "Design a website",
    category: "not-a-category",
  });
  assert.equal(badCategory.isError, true);
  const badDomain = await call("palette_start", {
    task: "Design a website",
    domain: "not-a-domain",
  });
  assert.equal(badDomain.isError, true);
});

test("palette_start returns NEEDS_ROUTING instead of guessing", async () => {
  const result = parse(await call("palette_start", { task: "qzxv blorf wuggle" }));
  assert.equal(result.status, "NEEDS_ROUTING");
  assert.equal(result.run_id, undefined);
  assert.equal(result.routing.confidence, "low");
});

test("palette_start creates a multi-intent plan with an integration step", async () => {
  const result = parse(
    await call("palette_start", {
      task: "Design and ship a launch page for a new coffee subscription",
      limit: 3,
    }),
  );
  assert.equal(result.status, "PLAN_READY");
  assert.ok(result.run_id);
  const categories = [...new Set(result.sequence.map((step) => step.category))];
  assert.ok(categories.length >= 2);
  assert.ok(result.sequence.some((step) => step.role === "integration"));
});

test("palette_start honors category filters", async () => {
  const result = parse(
    await call("palette_start", {
      task: "Build an accessible React dashboard",
      category: "design",
      limit: 2,
    }),
  );
  assert.equal(result.status, "PLAN_READY");
  assert.ok(result.sequence.every((step) => step.category === "design"));
});

test("palette_skill rejects out-of-order and unplanned loads", async () => {
  const start = parse(
    await call("palette_start", {
      task: "Design a technical documentation page",
      intent: "design",
      limit: 2,
    }),
  );
  assert.equal(start.sequence.length, 2);
  const outOfOrder = await call("palette_skill", {
    slug: start.sequence[1].slug,
    run_id: start.run_id,
    max_chars: 1000,
  });
  assert.equal(outOfOrder.isError, true);
  const outOfOrderBody = parse(outOfOrder);
  assert.match(outOfOrderBody.error, /Load the plan in order/);

  const unknownSkill = await call("palette_skill", {
    slug: "not-a-real-skill-xyz",
    run_id: start.run_id,
  });
  assert.equal(unknownSkill.isError, true);
});

test("palette_skill is idempotent and preserves progress", async () => {
  const start = parse(
    await call("palette_start", {
      task: "Design a technical documentation page",
      intent: "design",
      limit: 1,
    }),
  );
  const slug = start.sequence[0].slug;
  const first = parse(
    await call("palette_skill", { slug, run_id: start.run_id, max_chars: 1000 }),
  );
  assert.equal(first.status, "STEP_LOADED");
  assert.ok(first.checklist.length > 0);
  const second = parse(
    await call("palette_skill", { slug, run_id: start.run_id, max_chars: 1000 }),
  );
  assert.equal(second.status, "STEP_ALREADY_LOADED");
  assert.equal(second.gate.status, "ready_for_audit");
});

test("legacy skill aliases resolve to the canonical skill", async () => {
  const result = parse(
    await call("palette_skill", { slug: "customer-billing-ops", max_chars: 1000 }),
  );
  assert.equal(result.skill.slug, "customer-billing-ops-affaan-m-ecc-2");
  assert.match(result.warning, /No run_id/);
});

test("palette_audit requires a run, the full plan, and grounded application notes", async () => {
  const { start, documents } = await startAndLoad(1);
  const draft = "A complete draft response with a clear hierarchy, one visual tension, and a concrete direction for the next step.";

  const noRun = parse(await call("palette_audit", { draft, loaded_skills: [documents[0].skill.slug] }));
  assert.equal(noRun.passed, false);

  const missingApps = parse(
    await call("palette_audit", { draft, run_id: start.run_id, loaded_skills: [documents[0].skill.slug] }),
  );
  assert.equal(missingApps.passed, false);
  assert.match(missingApps.critical_issues[0], /Missing application note/);

  const weakApps = parse(
    await call("palette_audit", {
      draft,
      run_id: start.run_id,
      loaded_skills: [documents[0].skill.slug],
      applications: [{ slug: documents[0].skill.slug, applied: "I used it to make the draft better and nicer." }],
    }),
  );
  assert.equal(weakApps.passed, false);
  assert.ok(weakApps.critical_issues.some((issue) => issue.includes("does not reference a concrete instruction")));

  const good = parse(
    await call("palette_audit", {
      draft,
      run_id: start.run_id,
      loaded_skills: [documents[0].skill.slug],
      applications: evidence(documents),
    }),
  );
  assert.equal(good.passed, true);
  assert.equal(good.status, "PROTOCOL_VERIFIED");
});

test("palette_audit rejects placeholders and warns on generic AI phrasing", async () => {
  const { start, documents } = await startAndLoad(1);
  const placeholder = parse(
    await call("palette_audit", {
      draft: "TODO: this is a placeholder draft that is long enough to pass length validation.",
      run_id: start.run_id,
      loaded_skills: [documents[0].skill.slug],
      applications: evidence(documents),
    }),
  );
  assert.equal(placeholder.passed, false);
  assert.ok(placeholder.critical_issues.some((issue) => issue.includes("placeholder")));

  const slop = parse(
    await call("palette_audit", {
      draft: "In today's fast-paced world we delve into the game-changer workflow. It gives teams a clear hierarchy and a concrete direction for the next step.",
      run_id: start.run_id,
      loaded_skills: [documents[0].skill.slug],
      applications: evidence(documents),
    }),
  );
  assert.equal(slop.passed, true);
  assert.ok(slop.quality_warnings.length > 0);
});

test("palette_reroute re-plans an existing run and resets loaded progress", async () => {
  const start = parse(
    await call("palette_start", {
      task: "Design a technical documentation page",
      intent: "design",
      limit: 2,
    }),
  );
  const first = parse(
    await call("palette_skill", {
      slug: start.sequence[0].slug,
      run_id: start.run_id,
      max_chars: 1000,
    }),
  );
  assert.equal(first.status, "STEP_LOADED");

  const rerouted = parse(
    await call("palette_reroute", {
      run_id: start.run_id,
      task: "Design an accessible technical documentation page",
      plan_slugs: [start.sequence[1].slug, start.sequence[0].slug],
    }),
  );
  assert.equal(rerouted.rerouted, true);
  assert.equal(rerouted.status, "PLAN_READY");
  assert.deepEqual(rerouted.sequence.map((step) => step.slug), [
    start.sequence[1].slug,
    start.sequence[0].slug,
  ]);
  assert.equal(rerouted.loaded_steps, 0);
  assert.equal(rerouted.gate.status, "awaiting_skill_load");
});

test("palette_skill returns a section index and can load one section", async () => {
  const full = parse(await call("palette_skill", { slug: "01-cinematic", max_chars: 1000 }));
  assert.ok(full.sections.length > 5);
  assert.ok(full.sections.some((section) => section.id === "the-2-second-hook-framework"));
  assert.equal(full.truncated, true);

  const section = parse(
    await call("palette_skill", {
      slug: "01-cinematic",
      section: "the-2-second-hook-framework",
    }),
  );
  assert.equal(section.section.id, "the-2-second-hook-framework");
  assert.match(section.instructions, /2-Second Hook Framework/i);
  assert.ok(section.char_count < full.document_chars);
});

test("palette_validate_prompt checks a prompt against a skill", async () => {
  const result = parse(
    await call("palette_validate_prompt", {
      skill: "01-cinematic",
      model: "Seedance 2.6 on GMI Cloud",
      prompt:
        "Opening hook (0-2s): macro push on a cracked marble bust, candlelight flickering across the face. 0-4s: slow push in, 35mm lens, volumetric shafts. 4-11s: wide shot, the bust turns as wax drips. 11-18s: orbit, golden backlight, deep shadow. 18-26s: close-up, soft rim light. 26-30s: pull back to a dark hall. Negative prompt: no text, no extra limbs, no modern objects.",
    }),
  );
  assert.ok(result.score >= 60);
  assert.equal(result.passed, true);
  assert.ok(result.checks.length > 0);
  assert.ok(result.model_note);
  assert.ok(result.platform_note);
});

test("palette_audit supports not_applicable skills and prompt artifacts", async () => {
  const start = parse(
    await call("palette_start", {
      task: "Design a technical documentation page",
      intent: "design",
      limit: 2,
    }),
  );
  const first = parse(
    await call("palette_skill", {
      slug: start.sequence[0].slug,
      run_id: start.run_id,
      max_chars: 3000,
    }),
  );
  const audit = parse(
    await call("palette_audit", {
      draft:
        "The rebuilt documentation page has a clear hierarchy, a compact navigation rail, and a concrete next step for readers.",
      run_id: start.run_id,
      loaded_skills: [first.skill.slug],
      applications: [
        {
          slug: first.skill.slug,
          applied: `Applied ${first.skill.name}: ${String(first.instructions ?? "").replace(/\s+/g, " ").slice(0, 300)}`,
        },
      ],
      not_applicable: [
        {
          slug: start.sequence[1].slug,
          reason: "This task has only one deliverable and does not need the second discipline.",
        },
      ],
      artifacts: [
        {
          kind: "code",
          text: "<main><h1>Documentation</h1></main>",
          observation: "The delivered page markup shows the heading hierarchy and navigation structure.",
        },
      ],
    }),
  );
  assert.equal(audit.passed, true);
  assert.equal(audit.status, "PROTOCOL_VERIFIED");
  assert.equal(audit.not_applicable.length, 1);
  assert.equal(audit.artifacts[0].kind, "code");
});

test("palette_starter returns a runnable Remotion launch-video starter", async () => {
  const starter = parse(await call("palette_starter", { id: "remotion-launch-video" }));
  assert.equal(starter.id, "remotion-launch-video");
  assert.ok(starter.files.length >= 8);
  const paths = starter.files.map((file) => file.path);
  assert.ok(paths.includes("package.json"));
  assert.ok(paths.includes("src/LaunchVideo.tsx"));
  assert.ok(paths.includes("src/Root.tsx"));
  assert.ok(starter.files.some((file) => file.path === "src/Root.tsx" && file.content.includes("LaunchVideo9x16")));
  assert.ok(starter.files.some((file) => file.path === "src/LaunchVideo.tsx" && file.content.includes("BeforeAfterScene")));

  const single = parse(await call("palette_starter", { id: "remotion-launch-video", path: "src/theme.ts" }));
  assert.equal(single.files.length, 1);
  assert.match(single.files[0].content, /cobalt/);
});

test("palette_skill returns raw markdown text content with structured fields", async () => {
  const result = await call("palette_skill", { slug: "01-cinematic", max_chars: 1200 });
  assert.notEqual(result.content[0].text.trimStart().charAt(0), "{");
  assert.ok(result.content[0].text.includes(String.fromCharCode(10) + "# "));
  assert.throws(() => JSON.parse(result.content[0].text));
  assert.equal(result.structuredContent.skill.slug, "01-cinematic");
  assert.ok(result.structuredContent.sections.length > 0);
});

test("motion plans surface palette_motion and launch plans surface the starter", async () => {
  const start = parse(
    await call("palette_start", {
      task: "Create a 30 second product launch video in Remotion",
      intent: "motion",
      limit: 3,
    }),
  );
  assert.equal(start.status, "PLAN_READY");
  assert.equal(start.motion_kit.tool, "palette_motion");
  assert.equal(start.starter.tool, "palette_starter");
  const launchSkills = start.sequence.filter((step) =>
    ["product-launch-video", "product-film", "launch-film"].includes(step.slug),
  );
  assert.ok(launchSkills.length <= 1);
});
