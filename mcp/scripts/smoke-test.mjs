import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const mcpRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function parse(result) {
  const text = result.content?.find((item) => item.type === "text")?.text ?? "";
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

const transport = new StdioClientTransport({
  command: "node",
  args: [path.join(mcpRoot, "dist", "index.js")],
  cwd: mcpRoot,
  env: { ...process.env, PALATE_SUPABASE_URL: "", PALATE_SUPABASE_ANON_KEY: "" },
});
const client = new Client({ name: "palate-smoke-test", version: "0.1.0" });
await client.connect(transport);

const tools = await client.listTools();
console.log("TOOLS", tools.tools.map((tool) => tool.name).join(", "));
console.log("INSTRUCTIONS_PRESENT", Boolean(client.getInstructions?.()));

const started = parse(
  await client.callTool({
    name: "palate_start",
    arguments: {
      task: "Design a bold editorial landing page for a creative education platform",
      intent: "design",
      limit: 4,
    },
  }),
);
console.log("START", JSON.stringify({ backend: started.backend, ticket: Boolean(started.ticket), skills: started.recommended_skills?.map((s) => s.slug) }));

const ticket = started.ticket;
const search = parse(
  await client.callTool({
    name: "palate_search",
    arguments: { ticket, query: "motion animation", limit: 3 },
  }),
);
console.log("SEARCH", JSON.stringify({ total: search.total_matches, results: search.results?.map((s) => s.slug) }));

const slug = started.recommended_skills?.[0]?.slug;
const loaded = parse(
  await client.callTool({ name: "palate_skill", arguments: { ticket, slug, max_chars: 6000 } }),
);
console.log("LOADED", JSON.stringify({ slug: loaded.skill?.slug, contentChars: loaded.instructions?.length, loaded: loaded.loaded_skills }));

const audit = parse(
  await client.callTool({
    name: "palate_audit",
    arguments: { ticket, draft: "A complete draft response with a clear hierarchy, one visual tension, and a concrete direction for the next step." },
  }),
);
console.log("AUDIT", JSON.stringify({ passed: audit.passed, status: audit.status }));

const started2 = parse(
  await client.callTool({
    name: "palate_start",
    arguments: { task: "Write a product launch email", intent: "writing", limit: 2 },
  }),
);
const failAudit = parse(
  await client.callTool({
    name: "palate_audit",
    arguments: { ticket: started2.ticket, draft: "A complete enough draft to check whether the protocol requires a loaded skill before delivery." },
  }),
);
console.log("UNLOADED_AUDIT", JSON.stringify({ passed: failAudit.passed, issues: failAudit.critical_issues }));

let invalid = await client.callTool({ name: "palate_search", arguments: { ticket: "nope", query: "design" } });
console.log("INVALID_TICKET", JSON.stringify({ isError: invalid.isError, text: invalid.content?.[0]?.text?.slice(0, 120) }));

const rules = parse(await client.callTool({ name: "palate_rules", arguments: {} }));
console.log("RULES", JSON.stringify({ name: rules.charter?.name, nonNegotiables: rules.charter?.nonNegotiables?.length }));

const resources = await client.listResources();
const charterResource = await client.readResource({ uri: "palate://charter" });
const catalogResource = await client.readResource({ uri: "palate://catalog" });
const catalog = JSON.parse(catalogResource.contents?.[0]?.text ?? "{}");
console.log("RESOURCES", JSON.stringify({ listed: resources.resources.map((r) => r.uri), charter: Boolean(charterResource.contents?.length), catalogTotal: catalog.total, backend: catalog.backend }));

const prompt = await client.getPrompt({ name: "engage_palate", arguments: { task: "Test task" } });
console.log("PROMPT", JSON.stringify({ messages: prompt.messages?.length }));

await client.close();
