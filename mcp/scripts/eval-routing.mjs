import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const endpoint = process.env.PALETTE_MCP_URL ?? "https://palette-skills.pages.dev/api/mcp";
const scriptDir = dirname(fileURLToPath(import.meta.url));
const tasks = JSON.parse(await readFile(join(scriptDir, "../eval/routing-tasks.json"), "utf8"));

function parse(result) {
  const text = result.content?.find((item) => item.type === "text")?.text ?? "";
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

const client = new Client({ name: "palette-routing-eval", version: "0.1.0" });
await client.connect(new StreamableHTTPClientTransport(new URL(endpoint)));

const rows = [];
for (const task of tasks) {
  const response = parse(
    await client.callTool({
      name: "palette_start",
      arguments: { task: task.task, intent: "general", limit: 3 },
    }),
  );
  const plan = response.sequence ?? [];
  const categories = plan.map((step) => String(step.category ?? "").toLowerCase());
  const intents = response.routing?.intents ?? [];
  const expectedIntents = task.expectedIntents ?? [];
  const top1Hit = Boolean(categories[0] && categories[0] === task.primaryCategory);
  const inPlan = categories.includes(task.primaryCategory);
  const multiIntentCovered = task.multiIntent
    ? new Set(categories).size >= 2
    : true;
  const intentCoverage = expectedIntents.every((intent) => intents.includes(intent));
  rows.push({
    id: task.id,
    status: response.status,
    primaryCategory: task.primaryCategory,
    topCategory: categories[0] ?? null,
    top1Hit,
    inPlan,
    multiIntent: Boolean(task.multiIntent),
    multiIntentCovered,
    expectedIntents,
    detectedIntents: intents,
    intentCoverage,
    plan: plan.map((step) => ({ slug: step.slug, category: step.category, role: step.role })),
  });
}

await client.close();

const total = rows.length;
const planReady = rows.filter((row) => row.status === "PLAN_READY");
const top1Hits = planReady.filter((row) => row.top1Hit).length;
const inPlanHits = planReady.filter((row) => row.inPlan).length;
const multiRows = planReady.filter((row) => row.multiIntent);
const multiHits = multiRows.filter((row) => row.multiIntentCovered).length;
const intentRows = rows.filter((row) => row.expectedIntents?.length);
const intentHits = intentRows.filter((row) => row.intentCoverage).length;
const summary = {
  tasks: total,
  planReady: planReady.length,
  needsRouting: total - planReady.length,
  top1Accuracy: planReady.length ? Number((top1Hits / planReady.length).toFixed(3)) : 0,
  planCoverage: planReady.length ? Number((inPlanHits / planReady.length).toFixed(3)) : 0,
  multiIntentCoverage: multiRows.length ? Number((multiHits / multiRows.length).toFixed(3)) : 0,
  intentDetectionAccuracy: intentRows.length ? Number((intentHits / intentRows.length).toFixed(3)) : 0,
};

if (process.env.EVAL_VERBOSE) {
  for (const row of rows) {
    console.log(
      JSON.stringify({
        id: row.id,
        status: row.status,
        top1Hit: row.top1Hit,
        inPlan: row.inPlan,
        multiIntentCovered: row.multiIntentCovered,
        intentCoverage: row.intentCoverage,
        plannedCategories: [...new Set(row.plan.map((step) => step.category))],
      }),
    );
  }
}
console.log("EVAL", JSON.stringify(summary, null, 2));

const minTop1 = Number(process.env.EVAL_MIN_TOP1 ?? 0.85);
const minPlan = Number(process.env.EVAL_MIN_PLAN ?? 0.95);
const minMulti = Number(process.env.EVAL_MIN_MULTI ?? 0.8);
const minIntent = Number(process.env.EVAL_MIN_INTENT ?? 0.9);
if (
  summary.top1Accuracy < minTop1 ||
  summary.planCoverage < minPlan ||
  summary.multiIntentCoverage < minMulti ||
  summary.intentDetectionAccuracy < minIntent
) {
  console.error(
    `Routing eval below threshold: top1>=${minTop1}, plan>=${minPlan}, multi>=${minMulti}, intent>=${minIntent}`,
  );
  process.exitCode = 1;
}
