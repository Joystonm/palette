import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { McpServer } from "npm:@modelcontextprotocol/sdk@1.32.3/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "npm:@modelcontextprotocol/sdk@1.32.3/server/webStandardStreamableHttp.js";
import { z } from "npm:zod@3.24.1";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? Deno.env.get("PALETTE_SUPABASE_URL");
const SUPABASE_KEY =
  Deno.env.get("SUPABASE_ANON_KEY") ??
  Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
  Deno.env.get("PALETTE_SUPABASE_ANON_KEY");

if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error("Palette MCP needs SUPABASE_URL and SUPABASE_ANON_KEY in the function environment.");
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const CACHE_TTL_MS = Math.max(1000, Number(Deno.env.get("PALETTE_CACHE_TTL_MS") ?? 60_000));

type SkillMeta = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  category: string;
  domain: string;
  niche: string | null;
  link: string | null;
  installCommand: string | null;
  tags: string[];
  hasFullSkill: boolean;
  contentStatus: string;
};

type Intent = "design" | "code" | "writing" | "motion" | "research" | "security" | "workflow" | "general";

const INTENTS = ["design", "code", "writing", "motion", "research", "security", "workflow", "general"] as const;
const intentSchema = z.enum(INTENTS);
const INTENT_CATEGORY: Record<Intent, string | null> = {
  design: "design",
  motion: "video",
  code: "code",
  writing: "writing",
  research: "research",
  security: "security",
  workflow: "workflow",
  general: null,
};

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "your", "you", "are", "was",
  "were", "have", "has", "had", "not", "but", "all", "any", "can", "will", "just", "like",
  "make", "made", "using", "use", "used", "about", "what", "when", "where", "which", "who",
  "how", "why", "our", "their", "they", "them", "than", "then", "also", "very", "more",
  "most", "some", "such", "only", "over", "under", "after", "before", "between", "through",
  "while", "would", "could", "should", "need", "needs", "want", "wants", "a", "an", "to",
  "of", "in", "on", "at", "by", "is", "it", "as", "be", "or", "if", "we", "i", "my", "me",
  "do", "does", "did", "get", "got", "new", "one", "two", "let", "lets", "create", "build",
]);

const CHARTER = {
  name: "The Palette Mandate",
  version: "1.0",
  core: "Taste before output. Ground every answer in a loaded Palette skill before you act.",
  nonNegotiables: [
    "Call palette_start before any creative, technical, research, writing, planning, or editing task.",
    "Load at least one recommended skill with palette_skill before producing the answer.",
    "Apply the loaded skill's instructions literally; do not silently replace them with generic habits.",
    "Use palette_search when the initial recommendations do not cover the task.",
    "Call palette_audit before the final response when you want to verify the protocol step.",
  ],
  qualityBar: [
    "Look longer: notice the real problem before offering the first obvious answer.",
    "Cut the obvious: remove one layer and make the remaining choice legible.",
    "Keep one tension: a point of view should hold two forces in balance, not flatten them.",
    "Leave room: hierarchy is created by what you choose not to add.",
    "Make the next move legible: hand back a direction someone can actually follow.",
  ],
  auditQuestions: [
    "Did I load and actually follow the skill(s), or only mention them?",
    "What is the one decision that makes this answer specifically Palette?",
    "What did I remove, and did the work get sharper?",
    "Can another person or agent act on the next step without guessing?",
  ],
};

const SERVER_INSTRUCTIONS = `PALETTE MANDATE — READ BEFORE EVERY TASK.

You have access to Palette, a live skill library for taste and practical judgment. The library changes in Supabase, so always fetch it through these tools instead of relying on memory.

WORKFLOW:
1. Call palette_start with a precise summary of the task before you design, write, code, research, plan, critique, or execute it.
2. Read the recommendations. Call palette_skill with at least one recommended slug and load the full instructions before acting. Prefer 2–4 relevant skills.
3. Apply the loaded instructions literally. If a skill conflicts with an explicit user request, follow the user and state the conflict.
4. If the recommendations are not enough, call palette_search with keywords or a category.
5. Before final delivery, you may call palette_audit with your draft and the slugs you loaded.
6. Never claim to have used Palette unless you actually loaded a skill with palette_skill in this turn.`;

const METADATA_COLUMNS =
  "id,slug,name,summary,description,category,domain,niche,tags,link,install_command,has_full_skill,content_status,published";

function normalizeMeta(row: Record<string, unknown>): SkillMeta {
  const slug = String(row.slug ?? row.id ?? "");
  const tags = Array.isArray(row.tags)
    ? row.tags.map(String)
    : typeof row.tags === "string"
      ? row.tags.replace(/^\{|\}$/g, "").split(",").map((item) => item.trim()).filter(Boolean)
      : [];
  return {
    id: String(row.id ?? slug),
    slug,
    name: String(row.name ?? slug),
    summary: String(row.summary ?? ""),
    description: String(row.description ?? row.summary ?? ""),
    category: String(row.category ?? "other"),
    domain: String(row.domain ?? "Other"),
    niche: row.niche ? String(row.niche) : null,
    link: row.link ? String(row.link) : null,
    installCommand: row.install_command ? String(row.install_command) : null,
    tags,
    hasFullSkill: Boolean(row.has_full_skill),
    contentStatus: String(row.content_status ?? (row.has_full_skill ? "downloaded" : "catalog-only")),
  };
}

let catalogCache: { skills: SkillMeta[]; fetchedAt: number } | null = null;

async function getCatalog(force = false): Promise<SkillMeta[]> {
  const now = Date.now();
  if (!force && catalogCache && now - catalogCache.fetchedAt < CACHE_TTL_MS) {
    return catalogCache.skills;
  }

  const pageSize = 1000;
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("palette_skills")
      .select(METADATA_COLUMNS)
      .eq("published", true)
      .order("slug", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) throw new Error(`Palette catalog query failed: ${error.message}`);
    const page = (data ?? []) as Record<string, unknown>[];
    rows.push(...page);
    if (page.length < pageSize) break;
  }

  const skills = rows.map(normalizeMeta);
  catalogCache = { skills, fetchedAt: now };
  return skills;
}

async function getSkill(slug: string): Promise<{ skill: SkillMeta; content: string } | null> {
  const clean = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!clean) return null;
  const { data, error } = await supabase
    .from("palette_skills")
    .select("*")
    .eq("slug", clean)
    .eq("published", true)
    .maybeSingle();
  if (error) throw new Error(`Palette skill query failed: ${error.message}`);
  if (!data) return null;
  const row = data as Record<string, unknown>;
  const skill = normalizeMeta(row);
  const content = typeof row.content === "string" ? row.content : "";
  return { skill, content: content || [skill.name, "", skill.description || skill.summary].join("\n") };
}

const tokenize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));

function scoreSkill(skill: SkillMeta, tokens: string[], phrase: string, intent: Intent) {
  const name = skill.name.toLowerCase();
  const summary = skill.summary.toLowerCase();
  const description = skill.description.toLowerCase();
  const niche = (skill.niche ?? "").toLowerCase();
  const tags = skill.tags.join(" ").toLowerCase();
  const category = skill.category.toLowerCase();
  const domain = skill.domain.toLowerCase();
  const haystack = [name, summary, description, niche, tags, category, domain].join(" ");
  const matched = new Set<string>();
  let score = 0;

  for (const token of tokens) {
    if (name.includes(token)) {
      score += 10;
      matched.add(token);
    }
    if (tags.includes(token)) {
      score += 6;
      matched.add(token);
    }
    if (niche.includes(token)) {
      score += 5;
      matched.add(token);
    }
    if (category.includes(token) || domain.includes(token)) {
      score += 4;
      matched.add(token);
    }
    if (summary.includes(token)) {
      score += 2;
      matched.add(token);
    }
    if (description.includes(token)) {
      score += 1;
      matched.add(token);
    }
  }

  if (phrase && phrase.length > 2) {
    if (name.includes(phrase)) score += 25;
    else if (haystack.includes(phrase)) score += 8;
  }

  const bias = INTENT_CATEGORY[intent];
  if (bias && skill.category === bias) score += 12;
  if (skill.hasFullSkill) score += 0.5;

  return { score, matchedTerms: [...matched] };
}

const compactSkill = (skill: SkillMeta) => ({
  slug: skill.slug,
  name: skill.name,
  summary: skill.summary,
  category: skill.category,
  domain: skill.domain,
  tags: skill.tags.slice(0, 8),
  contentStatus: skill.contentStatus,
  hasFullSkill: skill.hasFullSkill,
});

async function recommendSkills(task: string, intent: Intent, limit: number) {
  const skills = await getCatalog();
  const tokens = tokenize(task);
  const phrase = task.trim().toLowerCase();
  return skills
    .map((skill) => {
      const { score, matchedTerms } = scoreSkill(skill, tokens, phrase, intent);
      const why =
        matchedTerms.length > 0
          ? `Matches on ${matchedTerms.slice(0, 4).join(", ")}.`
          : intent !== "general"
            ? `Relevant to the ${intent} direction.`
            : "General library pick.";
      return { ...skill, score, matchedTerms, why };
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, Math.max(1, Math.min(limit, 8)));
}

async function searchSkills(query: string, category: string | undefined, limit: number) {
  const skills = await getCatalog();
  const tokens = tokenize(query);
  const phrase = query.trim().toLowerCase();
  const categoryFilter = category?.trim().toLowerCase();
  const filtered = categoryFilter
    ? skills.filter(
        (skill) =>
          skill.category.toLowerCase() === categoryFilter ||
          skill.domain.toLowerCase() === categoryFilter,
      )
    : skills;
  const scored = filtered.map((skill) => {
    const { score, matchedTerms } = scoreSkill(skill, tokens, phrase, "general");
    return {
      ...skill,
      score,
      matchedTerms,
      why: matchedTerms.length ? `Matches on ${matchedTerms.slice(0, 4).join(", ")}.` : "Category match.",
    };
  });
  const hasQuery = tokens.length > 0 || phrase.length > 0;
  const candidates = hasQuery ? scored.filter((item) => item.matchedTerms.length > 0) : scored;
  const results = candidates
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, Math.max(1, Math.min(limit, 20)));
  return { results, total: candidates.length };
}

const jsonResult = (payload: unknown) => ({
  content: [
    {
      type: "text" as const,
      text: typeof payload === "string" ? payload : JSON.stringify(payload, null, 2),
    },
  ],
});

function buildServer() {
  const server = new McpServer(
    { name: "palette-mcp", version: "1.0.0" },
    { instructions: SERVER_INSTRUCTIONS },
  );

  server.registerTool(
    "palette_start",
    {
      title: "Start a Palette task",
      description:
        "Call first before any design, writing, coding, research, planning, critique, or editing task. Returns the most relevant skills from the live Palette library.",
      inputSchema: {
        task: z.string().min(2).describe("A precise summary of what the user is asking you to do."),
        intent: intentSchema
          .optional()
          .describe("Optional discipline filter: design, code, writing, motion, research, security, workflow, or general."),
        limit: z.number().int().min(1).max(8).optional().describe("How many recommended skills to return. Defaults to 5."),
      },
    },
    async ({ task, intent = "general", limit = 5 }) => {
      const ranked = await recommendSkills(task, intent as Intent, limit);
      return jsonResult({
        protocol: "PALETTE",
        backend: "supabase",
        task,
        intent,
        directive:
          "NEXT STEP: call palette_skill with at least one recommended slug. Do not produce the deliverable until the skill instructions are loaded and applied.",
        recommended_skills: ranked.map((skill) => ({
          ...compactSkill(skill),
          score: Math.round(skill.score * 100) / 100,
          why: skill.why,
        })),
        charter: CHARTER,
      });
    },
  );

  server.registerTool(
    "palette_skill",
    {
      title: "Load a Palette skill",
      description:
        "Load the full instructions for one Palette skill by slug. Call this before acting and follow the loaded instructions literally.",
      inputSchema: {
        slug: z.string().min(2).describe("Skill slug from palette_start or palette_search."),
        max_chars: z.number().int().min(1000).max(50000).optional().describe("Optional maximum characters to return. Defaults to 20000."),
      },
    },
    async ({ slug, max_chars = 20000 }) => {
      const document = await getSkill(slug);
      if (!document) {
        return textError(`Skill '${slug}' was not found. Call palette_search to find a valid slug.`);
      }
      const content =
        document.content.length > max_chars
          ? `${document.content.slice(0, max_chars)}\n\n[Content truncated at ${max_chars} characters.]`
          : document.content;
      return jsonResult({
        skill: compactSkill(document.skill),
        backend: "supabase",
        instructions: content,
        application_contract: {
          rule: "Apply these instructions literally before producing work.",
          conflict_policy: "If the user explicitly asks for something different, follow the user and state the conflict.",
        },
      });
    },
  );

  server.registerTool(
    "palette_search",
    {
      title: "Search the Palette skill library",
      description:
        "Search all published Palette skills by keyword, category, or domain. Use this when the initial recommendations are not enough.",
      inputSchema: {
        query: z.string().optional().describe("Keywords describing what the agent needs."),
        category: z
          .string()
          .optional()
          .describe("Optional category or domain filter, such as design, code, video, writing, research, security."),
        limit: z.number().int().min(1).max(20).optional().describe("Maximum number of results. Defaults to 8."),
      },
    },
    async ({ query = "", category, limit = 8 }) => {
      const result = await searchSkills(query, category, limit);
      return jsonResult({
        query,
        category: category ?? null,
        backend: "supabase",
        total_matches: result.total,
        results: result.results.map((skill) => ({
          ...compactSkill(skill),
          score: Math.round(skill.score * 100) / 100,
          why: skill.why,
        })),
        next_step: "Call palette_skill with the slug of the most relevant result before producing work.",
      });
    },
  );

  server.registerTool(
    "palette_rules",
    {
      title: "Read the Palette charter",
      description: "Read the Palette quality bar and operating protocol.",
    },
    async () =>
      jsonResult({
        charter: CHARTER,
        backend: "supabase",
        note: "This charter is always available; the skill catalog is dynamic.",
      }),
  );

  server.registerTool(
    "palette_audit",
    {
      title: "Audit Palette protocol compliance",
      description:
        "Optional final check before delivery. Supply your draft and the skill slugs you loaded to verify that the workflow is complete.",
      inputSchema: {
        draft: z.string().min(1).describe("The planned final response or a detailed summary of it."),
        loaded_skills: z.array(z.string()).optional().describe("Skill slugs loaded with palette_skill."),
      },
    },
    async ({ draft, loaded_skills = [] }) => {
      const critical: string[] = [];
      if (loaded_skills.length === 0) {
        critical.push("No loaded skill slug was supplied. Load a skill with palette_skill before delivery.");
      }
      if (draft.trim().length < 40) {
        critical.push("Draft is empty or too short to verify.");
      }
      if (/\b(TODO|TBD|lorem ipsum|placeholder)\b/i.test(draft)) {
        critical.push("Draft still contains placeholder or unfinished text.");
      }
      const passed = critical.length === 0;
      return jsonResult({
        passed,
        status: passed ? "PROTOCOL_VERIFIED" : "PROTOCOL_INCOMPLETE",
        loaded_skills,
        critical_issues: critical,
        audit_questions: CHARTER.auditQuestions,
        next_action: passed
          ? "Protocol verified. Check the draft against the loaded skill instructions and deliver."
          : "Do not deliver yet. Fix every critical issue and call palette_audit again.",
      });
    },
  );

  server.registerResource(
    "palette_charter",
    "palette://charter",
    {
      title: "The Palette Charter",
      description: "The governing quality bar and operating protocol.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(CHARTER, null, 2),
        },
      ],
    }),
  );

  server.registerResource(
    "palette_catalog",
    "palette://catalog",
    {
      title: "Palette skill catalog",
      description: "A compact live index of every published Palette skill.",
      mimeType: "application/json",
    },
    async (uri) => {
      const skills = await getCatalog();
      const counts: Record<string, number> = {};
      for (const skill of skills) {
        counts[skill.category] = (counts[skill.category] ?? 0) + 1;
      }
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(
              {
                backend: "supabase",
                total: skills.length,
                categories: counts,
                skills: skills.map((skill) => ({
                  slug: skill.slug,
                  name: skill.name,
                  category: skill.category,
                  domain: skill.domain,
                  summary: skill.summary,
                  tags: skill.tags.slice(0, 6),
                  hasFullSkill: skill.hasFullSkill,
                })),
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.registerPrompt(
    "engage_palette",
    {
      title: "Engage the Palette protocol",
      description: "Start a task under the Palette skill-first workflow.",
      argsSchema: {
        task: z.string().describe("The task the agent should perform."),
      },
    },
    ({ task }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Work on this task using Palette: ${task}\n\nWorkflow: call palette_start first, load at least one recommended skill with palette_skill, apply the loaded instructions, then call palette_audit before your final answer.`,
          },
        },
      ],
    }),
  );

  return server;
}

function textError(message: string) {
  return {
    isError: true,
    content: [{ type: "text" as const, text: message }],
  };
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, mcp-protocol-version, mcp-session-id, last-event-id",
  "Access-Control-Expose-Headers": "mcp-session-id, mcp-protocol-version",
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method === "GET" && !request.headers.get("accept")?.includes("text/event-stream")) {
    const skills = await getCatalog();
    return new Response(
      JSON.stringify({
        name: "palette-mcp",
        version: "1.0.0",
        transport: "streamable-http",
        backend: "supabase",
        skills: skills.length,
      }),
      {
        status: 200,
        headers: { ...CORS_HEADERS, "content-type": "application/json" },
      },
    );
  }

  const transport = new WebStandardStreamableHTTPServerTransport();
  const server = buildServer();
  await server.connect(transport);
  const response = await transport.handleRequest(request);
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    response.headers.set(key, value);
  }
  return response;
});
