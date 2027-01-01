import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const endpoint = process.env.PALETTE_MCP_URL ?? "https://palette-skills.pages.dev/api/mcp";
const scriptDir = dirname(fileURLToPath(import.meta.url));
const scenarios = JSON.parse(await readFile(join(scriptDir, "../eval/scenarios.json"), "utf8"));

function parse(result) {
  const text = result.content?.find((item) => item.type === "text")?.text ?? "";
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

const client = new Client({ name: "palette-scenario-test", version: "0.1.0" });
await client.connect(new StreamableHTTPClientTransport(new URL(endpoint)));

const results = [];
for (const scenario of scenarios) {
  const started = parse(
    await client.callTool({
      name: "palette_start",
      arguments: { task: scenario.task, intent: "general", limit: scenario.limit ?? 2 },
    }),
  );
  const plan = started.sequence ?? [];
  const categories = plan.map((step) => String(step.category ?? "").toLowerCase());
  const expectedCovered = scenario.multiIntent
    ? new Set(categories).size >= 2
    : categories.includes(scenario.expectedCategory);
  const top1Match = categories[0] === scenario.expectedCategory;

  const startDirects =
    started.status === "PLAN_READY" &&
    started.gate?.next_call?.tool === "palette_skill" &&
    started.gate?.next_call?.arguments?.run_id === started.run_id &&
    started.gate?.next_call?.arguments?.slug === plan[0]?.slug &&
    String(started.directive ?? "").includes(plan[0]?.slug ?? "\u0000");

  const loaded = [];
  let stepDirections = 0;
  for (const [index, step] of plan.entries()) {
    const document = parse(
      await client.callTool({
        name: "palette_skill",
        arguments: { slug: step.slug, run_id: started.run_id, max_chars: 3000 },
      }),
    );
    loaded.push(document);
    const next = plan[index + 1];
    const gate = document.gate;
    const correctGate = next
      ? gate?.status === "awaiting_skill_load" &&
        gate?.next_call?.tool === "palette_skill" &&
        gate?.next_call?.arguments?.slug === next.slug
      : gate?.status === "ready_for_audit" &&
        gate?.next_call?.tool === "palette_audit" &&
        gate?.next_call?.arguments?.run_id === started.run_id;
    if (correctGate && String(document.next_step ?? "").length > 0) stepDirections += 1;
  }

  const draft = `${scenario.task}

Applied ${plan.map((step) => step.name).join(" and ")}. ${loaded
    .flatMap((document) => document.checklist ?? [])
    .slice(0, 3)
    .join(" ")} The final answer includes a concrete recommendation, the key tradeoff, and the next action.`;
  const audit = parse(
    await client.callTool({
      name: "palette_audit",
      arguments: {
        draft,
        run_id: started.run_id,
        loaded_skills: plan.map((step) => step.slug),
        applications: loaded.map((document) => ({
          slug: document.skill?.slug,
          applied: `${document.skill?.name}: ${(document.checklist ?? [])
            .slice(0, 2)
            .join(" ")}`.slice(0, 400),
        })),
      },
    }),
  );

  results.push({
    id: scenario.id,
    status: started.status,
    expectedCategory: scenario.expectedCategory,
    multiIntent: Boolean(scenario.multiIntent),
    expectedCovered,
    top1Match,
    plan: plan.map((step) => ({
      step: step.step,
      slug: step.slug,
      name: step.name,
      category: step.category,
      role: step.role,
    })),
    orchestration: {
      startDirects,
      stepDirections,
      totalSteps: plan.length,
      gatesValid: startDirects && stepDirections === plan.length,
      auditDirectsDelivery: /Protocol verified/i.test(audit.next_action ?? ""),
    },
    audit: {
      passed: audit.passed,
      status: audit.status,
      critical_issues: audit.critical_issues,
    },
  });
}

await client.close();

const summary = {
  scenarios: results.length,
  expectedSkillCovered: results.filter((row) => row.expectedCovered).length,
  top1CategoryMatched: results.filter((row) => row.top1Match).length,
  orchestrationGatesValid: results.filter((row) => row.orchestration.gatesValid).length,
  auditPassed: results.filter((row) => row.audit.passed).length,
};
console.log(JSON.stringify({ summary, results }, null, 2));

if (
  summary.expectedSkillCovered !== results.length ||
  summary.orchestrationGatesValid !== results.length ||
  summary.auditPassed !== results.length
) {
  process.exitCode = 1;
}
