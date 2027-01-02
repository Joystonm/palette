import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const endpoint = process.env.PALETTE_MCP_URL ?? "https://palette-skills.pages.dev/api/mcp";
const transport = new StreamableHTTPClientTransport(new URL(endpoint));
const client = new Client({ name: "palette-live-feature-check", version: "0.1.0" });
await client.connect(transport);

function parse(result) {
  if (result.structuredContent) return result.structuredContent;
  const text = result.content?.find((item) => item.type === "text")?.text ?? "";
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
function expectOk(result, label) {
  if (result.isError) {
    throw new Error(`${label} failed: ${result.content?.map((item) => item.text).join(" ")}`);
  }
  return parse(result);
}
async function call(name, args) {
  return client.callTool({ name, arguments: args });
}

const listed = await client.listTools();
const toolMap = new Map(listed.tools.map((tool) => [tool.name, tool]));
for (const name of ["palette_start", "palette_reroute", "palette_skill", "palette_search", "palette_browse", "palette_motion", "palette_starter", "palette_rules", "palette_audit", "palette_validate_prompt"]) {
  assert.ok(toolMap.has(name), `missing tool ${name}`);
  assert.ok(toolMap.get(name).outputSchema, `missing output schema on ${name}`);
}
console.log("TOOLS", listed.tools.map((tool) => `${tool.name}${tool.outputSchema ? "+schema" : ""}`).join(", "));

const overviewResult = await call("palette_motion", { kind: "overview" });
const overview = expectOk(overviewResult, "motion overview");
assert.equal(overview.totals.animations, 1092);
assert.equal(overview.totals.families, 7);
assert.equal(overview.totals.backdrops, 125);
assert.equal(overview.totals.fonts, 170);
assert.ok(overviewResult.structuredContent, "motion overview missing structuredContent");
console.log("MOTION", JSON.stringify(overviewResult.structuredContent?.totals ?? overview.totals));

const guideResult = await call("palette_motion", { kind: "guide" });
const guide = expectOk(guideResult, "motion guide");
assert.ok(guide.performance?.budgets?.length >= 3);
assert.match(guide.performance?.canvas2d_fallback ?? "", /Canvas 2D/);
assert.ok(guideResult.structuredContent, "motion guide missing structuredContent");
console.log("GUIDE", JSON.stringify({ budgets: guide.performance.budgets.length, canvas2d: Boolean(guide.performance.canvas2d_fallback) }));

const startResult = await call("palette_start", {
  task: "Create lower-third motion graphics and click callouts for a product demo video",
  intent: "motion",
  limit: 3,
});
const started = expectOk(startResult, "motion start");
assert.ok(started.run_id, "start missing run_id");
assert.ok(Array.isArray(started.recommended_skills) && started.recommended_skills.length > 0, "start missing recommended skills");
for (const skill of started.recommended_skills) {
  assert.ok(skill.preview, `skill ${skill.slug} missing preview`);
  assert.ok(skill.page_url?.startsWith("https://palette-skills.pages.dev/skills?skill="), `skill ${skill.slug} missing page_url`);
}
console.log("START", JSON.stringify({
  run_id: started.run_id,
  strategy: started.routing?.strategy,
  skills: started.recommended_skills.map((skill) => ({ slug: skill.slug, preview: Boolean(skill.preview), page_url: skill.page_url })),
}));

const searchResult = await call("palette_search", {
  query: "lower thirds motion graphics video overlays",
  category: "video",
  limit: 5,
});
const search = expectOk(searchResult, "search");
const slugs = (search.results ?? []).map((skill) => skill.slug);
assert.ok(slugs.includes("motion-lower-thirds"), `search did not surface motion-lower-thirds; got ${slugs.join(", ")}`);
for (const skill of search.results ?? []) {
  assert.ok(skill.preview, `search skill ${skill.slug} missing preview`);
  assert.ok(skill.page_url, `search skill ${skill.slug} missing page_url`);
}
console.log("SEARCH", JSON.stringify({ total: search.total_matches, results: slugs }));

const skillResult = await call("palette_skill", {
  slug: "motion-lower-thirds",
  run_id: started.run_id,
  max_chars: 4000,
});
const skill = expectOk(skillResult, "load motion-lower-thirds");
assert.match(skill.instructions ?? "", /three-second contract/i);
assert.ok(skill.skill?.preview && skill.skill?.page_url, "loaded skill missing preview/page_url");
console.log("SKILL", JSON.stringify({ slug: skill.skill?.slug, chars: skill.instructions.length, preview: Boolean(skill.skill?.preview), page_url: skill.skill?.page_url }));

const runPlanResult = await call("palette_start", {
  task: "Design a lower-third lower thirds motion graphics package for a product demo",
  intent: "motion",
  limit: 1,
});
const runPlan = expectOk(runPlanResult, "audit run start");
assert.equal(runPlan.sequence?.length, 1, "expected a one-skill plan for audit check");
const loaded = expectOk(await call("palette_skill", {
  slug: runPlan.sequence[0].slug,
  run_id: runPlan.run_id,
  max_chars: 2500,
}), "audit skill load");
const auditResult = await call("palette_audit", {
  draft: "I created a lower-third motion graphics package with a paper panel, cobalt accent, a three-beat reveal and a live Motion Kit preview.",
  run_id: runPlan.run_id,
  loaded_skills: [loaded.skill.slug],
  applications: [{ slug: loaded.skill.slug, applied: `Used the layout, timing, and exit rules from ${loaded.skill.name} to shape the package.` }],
  artifacts: [{
    kind: "preview",
    url: "https://palette-skills.pages.dev/motion-kit",
    observation: "The Motion Kit preview shows the animation family and filmstrips used to choose the motion.",
  }],
});
const audit = expectOk(auditResult, "audit with artifact");
assert.ok(Array.isArray(audit.artifacts) && audit.artifacts.length === 1, "audit did not return artifacts");
assert.equal(audit.artifacts[0].kind, "preview");
assert.ok(auditResult.structuredContent, "audit missing structuredContent");
console.log("AUDIT", JSON.stringify({ passed: audit.passed, status: audit.status, artifacts: audit.artifacts, critical: audit.critical_issues }));

console.log("LIVE_FEATURE_CHECK_OK");
await client.close();
