import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const endpoint = process.env.PALETTE_MCP_URL ?? "https://palette-skills.pages.dev/api/mcp";
const transport = new StreamableHTTPClientTransport(new URL(endpoint));
const client = new Client({ name: "palette-remote-smoke-test", version: "0.1.0" });
await client.connect(transport);

function parse(result) {
  const text = result.content?.find((item) => item.type === "text")?.text ?? "";
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

const tools = await client.listTools();
console.log("TOOLS", tools.tools.map((tool) => tool.name).join(", "));
console.log("INSTRUCTIONS_PRESENT", Boolean(client.getInstructions?.()));

const tasks = [
  { task: "Fix a SQL injection vulnerability in a Node API", intent: "security" },
  { task: "Design a bold editorial landing page for a creative education platform", intent: "design" },
  { task: "Write a product launch email for a new developer tool", intent: "writing" },
];

for (const item of tasks) {
  const started = parse(await client.callTool({ name: "palette_start", arguments: item }));
  console.log(
    "START",
    JSON.stringify({
      intent: item.intent,
      strategy: started.routing?.strategy,
      confidence: started.routing?.confidence,
      skills: started.recommended_skills?.map((skill) => ({ slug: skill.slug, why: skill.why })),
      warning: started.warning,
    }),
  );
}

const first = parse(
  await client.callTool({
    name: "palette_start",
    arguments: { task: "Design a technical documentation page", intent: "design", limit: 2 },
  }),
);
const slug = first.recommended_skills?.[0]?.slug;
const loaded = slug
  ? parse(await client.callTool({ name: "palette_skill", arguments: { slug, max_chars: 4000 } }))
  : null;
console.log(
  "LOADED",
  JSON.stringify({ slug, chars: loaded?.instructions?.length ?? 0 }),
);

const search = parse(
  await client.callTool({
    name: "palette_search",
    arguments: { query: "motion animation for a product launch", limit: 3 },
  }),
);
console.log(
  "SEARCH",
  JSON.stringify({
    strategy: search.strategy,
    total: search.total_matches,
    results: search.results?.map((skill) => skill.slug),
  }),
);

const browseTree = parse(await client.callTool({ name: "palette_browse", arguments: {} }));
console.log(
  "BROWSE_TREE",
  JSON.stringify({
    view: browseTree.view,
    total: browseTree.total_skills,
    categories: browseTree.categories?.length,
  }),
);

const browseCategory = parse(
  await client.callTool({ name: "palette_browse", arguments: { category: "code" } }),
);
console.log(
  "BROWSE_CATEGORY",
  JSON.stringify({
    view: browseCategory.view,
    category: browseCategory.category,
    domains: browseCategory.domains?.map((item) => item.id ?? item.name ?? item.domain),
  }),
);

const browseSkills = parse(
  await client.callTool({
    name: "palette_browse",
    arguments: {
      category: "code",
      domain: "frontend",
      query: "build an accessible React dashboard",
      limit: 4,
    },
  }),
);
console.log(
  "BROWSE_SKILLS",
  JSON.stringify({
    view: browseSkills.view,
    total: browseSkills.total_matches,
    steps: browseSkills.skills?.map((skill) => ({ step: skill.step, slug: skill.slug })),
    loading_protocol: browseSkills.loading_protocol,
  }),
);

const audit = parse(
  await client.callTool({
    name: "palette_audit",
    arguments: {
      draft: "A complete draft response with a clear hierarchy, one visual tension, and a concrete direction for the next step.",
      loaded_skills: slug ? [slug] : [],
    },
  }),
);
console.log("AUDIT", JSON.stringify({ passed: audit.passed, status: audit.status }));

await client.close();
