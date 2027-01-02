import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { McpServer } from "npm:@modelcontextprotocol/sdk@1.32.3/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "npm:@modelcontextprotocol/sdk@1.32.3/server/webStandardStreamableHttp.js";
import { z } from "npm:zod@3.24.1";
import { MOTION_KIT } from "./motion-kit-data.ts";

declare const Supabase: {
  ai: {
    Session: new (model: string) => {
      run(
        input: string,
        options?: { mean_pool?: boolean; normalize?: boolean },
      ): Promise<ArrayLike<number>>;
    };
  };
};

type EdgeRuntimeLike = {
  waitUntil?: (promise: Promise<unknown>) => void;
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? Deno.env.get("PALATE_SUPABASE_URL");
const SUPABASE_KEY =
  Deno.env.get("SUPABASE_ANON_KEY") ??
  Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
  Deno.env.get("PALATE_SUPABASE_ANON_KEY");
const SUPABASE_SERVICE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("PALATE_SUPABASE_SERVICE_ROLE_KEY");
const PROXY_SECRET = Deno.env.get("PALETTE_PROXY_SECRET");

if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error("Palette MCP needs SUPABASE_URL and SUPABASE_ANON_KEY in the function environment.");
}
if (!PROXY_SECRET) {
  throw new Error("Palette MCP needs PALETTE_PROXY_SECRET in the function environment.");
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const adminSupabase = SUPABASE_SERVICE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

const CACHE_TTL_MS = Math.max(1000, Number(Deno.env.get("PALETTE_CACHE_TTL_MS") ?? 60_000));

type RateLimitResult = {
  allowed: boolean;
  retryAfter: number;
  remaining: number;
};

async function clientHashFromRequest(request: Request): Promise<string> {
  const ip =
    request.headers.get("x-palette-client-ip") ||
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for") ||
    "unknown";
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip)),
  );
  return Array.from(digest)
    .slice(0, 16)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function consumeRateLimit(
  clientHash: string,
  action: string,
  limit: number,
  windowSeconds = 60,
): Promise<RateLimitResult> {
  if (!adminSupabase) {
    return { allowed: true, retryAfter: 0, remaining: limit };
  }
  try {
    const { data, error } = await adminSupabase.rpc("consume_palette_rate_limit", {
      p_client: `${clientHash}:${action}`,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data)
      ? (data[0] as { allowed?: boolean; retry_after?: number; remaining?: number } | undefined)
      : (data as { allowed?: boolean; retry_after?: number; remaining?: number } | null);
    return {
      allowed: Boolean(row?.allowed),
      retryAfter: Number(row?.retry_after ?? windowSeconds),
      remaining: Number(row?.remaining ?? 0),
    };
  } catch (error) {
    console.error(
      "Palette rate limiter unavailable:",
      error instanceof Error ? error.message : String(error),
    );
    return { allowed: true, retryAfter: 0, remaining: limit };
  }
}

async function requestRateLimitAction(request: Request): Promise<{ action: string; limit: number }> {
  if (request.method === "GET") return { action: "health", limit: 30 };
  if (request.method !== "POST") return { action: "other", limit: 60 };

  try {
    const text = await request.clone().text();
    if (!text) return { action: "discover", limit: 30 };
    const payload = JSON.parse(text) as Record<string, unknown> | Record<string, unknown>[];
    const messages = Array.isArray(payload) ? payload : [payload];
    const toolNames = messages
      .filter((message) => message?.method === "tools/call")
      .map((message) => {
        const params = message?.params as { name?: unknown } | undefined;
        return typeof params?.name === "string" ? params.name : "";
      })
      .filter(Boolean);

    if (toolNames.length > 0) {
      const tool = toolNames[0];
      const limit =
        tool === "palette_skill" || tool === "palette_search" || tool === "palette_browse"
          ? 30
          : 60;
      return { action: `tool:${tool}`, limit };
    }
    if (messages.some((message) => message?.method === "tools/list")) {
      return { action: "tools_list", limit: 30 };
    }
    return { action: "discover", limit: 30 };
  } catch {
    return { action: "unknown", limit: 30 };
  }
}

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
  similarity?: number;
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

const INTENT_PATTERNS: Record<Exclude<Intent, "general">, RegExp> = {
  security: /\b(security|secure|vulnerability|exploit|threat|pentest|owasp|injection|xss|csrf|malware|encrypt)\b/i,
  design: /\b(design|ui|ux|landing|brand|logo|layout|typography|poster|website|web page|page|pricing|hero|visual|interface|figma|css)\b/i,
  motion: /\b(video|motion|animate|animation|reel|subtitle|b-roll|film|sound|audio)\b/i,
  writing: /\b(write|writing|copy|article|email|blog|script|copywriting|newsletter|story|edit|proofread|caption|content|draft|essay|post|posts|social|transcript|documentation)\b/i,
  research: /\b(research|analyze|analysis|report|market|competitor|study|synthesis|synthesize|interview|interviews|transcript|transcripts|survey)\b/i,
  code: /\b(code|program|function|api|bug|debug|react|typescript|javascript|python|node|sql|database|postgres|query|queries|backend|frontend|app|application|auth|authentication|next\.js|implement|refactor|build|ship|service|pipeline)\b/i,
  workflow: /\b(workflow|plan|launch|strategy|automation|process|checklist|roadmap|operations|productivity|go-to-market|gtm|qualification)\b/i,
};

type PlanStep = {
  step: number;
  slug: string;
  name: string;
  role: "primary" | "support" | "integration";
  required: boolean;
  category: string;
  domain: string;
  why: string;
};

type LoadedStep = {
  step: number;
  slug: string;
  loaded_at: string;
};

type PaletteRun = {
  id: string;
  task: string;
  intent: string;
  confidence: string | null;
  strategy: string | null;
  plan: PlanStep[];
  loaded_steps: LoadedStep[];
  status: string;
  expires_at: string | null;
};

const RUN_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function detectIntents(task: string): Array<Exclude<Intent, "general">> {
  const detected = (Object.keys(INTENT_PATTERNS) as Array<Exclude<Intent, "general">>).filter(
    (intent) => INTENT_PATTERNS[intent].test(task),
  );
  if (/\b(go-to-market|gtm)\b/i.test(task) && detected.includes("workflow")) {
    return ["workflow", ...detected.filter((intent) => intent !== "workflow")];
  }
  return detected;
}

function inferIntent(task: string): Intent {
  return detectIntents(task)[0] ?? "general";
}

function normalizeSlug(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
}

function normalizeCategory(value: string | undefined) {
  const key = value?.trim().toLowerCase() ?? "";
  return CATEGORY_ALIASES[key] ?? key;
}

function normalizeDomain(value: string | undefined) {
  const key = value?.trim().toLowerCase() ?? "";
  return DOMAIN_ALIASES[key] ?? key;
}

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
    "Follow the returned run plan. Load every planned skill in order with palette_skill using its run_id.",
    "Do not pick a skill at random from the catalog. If palette_start returns NEEDS_ROUTING, call palette_browse or ask one clarifying question.",
    "Apply the loaded skill's instructions literally; do not silently replace them with generic habits.",
    "Use palette_search or palette_browse only to refine a route, then start a new run.",
    "Call palette_audit with the same run_id, your draft, and one application note per loaded skill. Missing skills or unevidenced application notes fail the audit.",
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
1. Call palette_start with a precise summary of the task before you design, write, code, research, plan, critique, or execute it. This is required, not optional. It returns a run_id and an ordered skill plan.
2. If palette_start returns NEEDS_ROUTING, do not choose a skill at random. Call palette_browse to inspect the category tree, or ask one clarifying question, then call palette_start again with the category/domain or a sharper task description.
3. Load each planned skill one at a time with palette_skill and the same run_id. The server rejects out-of-order loads. Apply the current skill before requesting the next one.
4. Apply the loaded instructions literally. If a skill conflicts with an explicit user request, follow the user and state the conflict.
5. Before final delivery, call palette_audit with the same run_id, your draft, and one application note per loaded skill. The audit fails if any planned skill is missing or an application note does not reference the skill's instructions.
6. Never claim to have used Palette unless you actually loaded every planned skill with palette_skill in this turn.
7. For motion work, call palette_motion to search the Motion Kit animation curves, backdrops, and fonts. Motion Kit results are optional supplements to the skill plan and do not replace palette_skill.`;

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

async function fetchSkillRow(slug: string): Promise<Record<string, unknown> | null> {
  const { data, error } = await supabase
    .from("palette_skills")
    .select("*")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (error) throw new Error(`Palette skill query failed: ${error.message}`);
  return (data as Record<string, unknown> | null) ?? null;
}

async function getSkill(slug: string): Promise<{ skill: SkillMeta; content: string } | null> {
  const clean = normalizeSlug(slug);
  if (!clean) return null;
  let row = await fetchSkillRow(clean);
  if (!row) {
    const { data: alias, error: aliasError } = await supabase
      .from("palette_skill_aliases")
      .select("canonical_slug")
      .eq("alias_slug", clean)
      .maybeSingle();
    if (aliasError) throw new Error(`Palette alias query failed: ${aliasError.message}`);
    if (!alias) return null;
    row = await fetchSkillRow(String(alias.canonical_slug));
  }
  if (!row) return null;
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

function extractSkillChecklist(content: string) {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 20 && line.length <= 280);
  const listLines = lines.filter((line) => /^([-*]|\d+[.)])\s+/.test(line));
  const ruleLines = lines.filter((line) =>
    /\b(must|never|always|avoid|require|rule|checklist)\b/i.test(line),
  );
  const combined = [...new Set([...ruleLines, ...listLines])].slice(0, 6);
  if (combined.length > 0) return combined;
  return content
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(
      (sentence) =>
        sentence.length >= 20 &&
        sentence.length <= 280 &&
        !sentence.startsWith("---") &&
        !sentence.startsWith("#"),
    )
    .slice(0, 3);
}

function sharedTokenCount(a: string, b: string, exclude?: Set<string>) {
  const left = new Set(tokenize(a));
  const right = new Set(tokenize(b));
  let count = 0;
  for (const token of left) {
    if (exclude?.has(token)) continue;
    if (right.has(token)) count += 1;
  }
  return count;
}

let embeddingSession: {
  run(
    input: string,
    options?: { mean_pool?: boolean; normalize?: boolean },
  ): Promise<ArrayLike<number>>;
} | null = null;

async function embedQuery(text: string): Promise<number[]> {
  if (!text.trim()) return [];
  if (!embeddingSession) {
    embeddingSession = new Supabase.ai.Session("gte-small");
  }
  const output = await embeddingSession.run(text, { mean_pool: true, normalize: true });
  const vector = Array.from(output);
  if (vector.length !== 384) {
    throw new Error(`Expected 384-dim query embedding, got ${vector.length}.`);
  }
  return vector;
}

async function semanticSkills(
  query: string,
  limit: number,
  category?: string,
  domain?: string,
): Promise<SkillMeta[]> {
  if (!query.trim()) return [];
  try {
    const embedding = await embedQuery(query);
    if (embedding.length === 0) return [];
    const matchCount = Math.max(1, Math.min(limit, 50));
    const { data, error } = domain
      ? await supabase.rpc("match_palette_skills_filtered", {
          query_embedding: embedding,
          match_count: matchCount,
          match_category: category?.trim().toLowerCase() || null,
          match_domain: domain.trim().toLowerCase(),
        })
      : await supabase.rpc("match_palette_skills", {
          query_embedding: embedding,
          match_count: matchCount,
          match_category: category?.trim().toLowerCase() || null,
        });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
      ...normalizeMeta(row),
      similarity: Number(row.similarity ?? 0),
    }));
  } catch (error) {
    console.error(
      "Palette semantic search unavailable:",
      error instanceof Error ? error.message : String(error),
    );
    return [];
  }
}

function skillNameKey(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function dedupeByName<T extends SkillMeta>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = skillNameKey(item.name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function scoreSkill(skill: SkillMeta, tokens: string[], phrase: string) {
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

  if (skill.hasFullSkill) score += 0.5;

  return { score, matchedTerms: [...matched] };
}

function rankCandidates(
  pool: SkillMeta[],
  semanticBySlug: Map<string, number>,
  tokens: string[],
  phrase: string,
  intent: Intent,
) {
  const intentBias = INTENT_CATEGORY[intent];
  return pool
    .map((skill) => {
      const keyword = scoreSkill(skill, tokens, phrase);
      const similarity = semanticBySlug.get(skill.slug) ?? 0;
      const intentBonus = intentBias && skill.category === intentBias ? 8 : 0;
      const score = similarity * 100 + keyword.score * 0.35 + intentBonus;
      const reasonParts: string[] = [];
      if (similarity > 0) reasonParts.push(`semantic match ${Math.round(similarity * 100)}%`);
      if (keyword.matchedTerms.length > 0) {
        reasonParts.push(`terms ${keyword.matchedTerms.slice(0, 3).join(", ")}`);
      }
      const why =
        reasonParts.length > 0
          ? `Matches on ${reasonParts.join(" + ")}.`
          : intent !== "general"
            ? `Relevant to the ${intent} direction.`
            : "General library pick.";
      return {
        ...skill,
        score,
        similarity,
        matchedTerms: keyword.matchedTerms,
        why,
      };
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

const compactSkill = (skill: SkillMeta) => ({
  slug: skill.slug,
  name: skill.name,
  summary: skill.summary,
  preview: (skill.description || skill.summary || "").trim().slice(0, 320),
  category: skill.category,
  domain: skill.domain,
  tags: skill.tags.slice(0, 8),
  contentStatus: skill.contentStatus,
  hasFullSkill: skill.hasFullSkill,
  page_url: `https://palette-skills.pages.dev/skills?skill=${encodeURIComponent(skill.slug)}`,
});

async function recommendSkills(
  task: string,
  intent: Intent,
  limit: number,
  category?: string,
  domain?: string,
) {
  const detectedIntents = intent === "general" ? detectIntents(task) : [intent];
  const multiIntent = intent === "general" && detectedIntents.length > 1;
  const inferredIntent: Intent =
    intent === "general" ? (detectedIntents[0] ?? "general") : intent;
  const catalog = await getCatalog();
  const knownCategories = new Set(catalog.map((skill) => skill.category.toLowerCase()));
  const knownDomains = new Set(catalog.map((skill) => skill.domain.toLowerCase()));

  let categoryFilter =
    normalizeCategory(category) || (multiIntent ? "" : INTENT_CATEGORY[inferredIntent] || "");
  let domainFilter = normalizeDomain(domain);

  if (categoryFilter && !knownCategories.has(categoryFilter)) {
    if (knownDomains.has(categoryFilter)) {
      domainFilter = domainFilter || categoryFilter;
      categoryFilter = "";
    } else {
      categoryFilter = "";
    }
  }
  if (domainFilter && !knownDomains.has(domainFilter)) domainFilter = "";

  const tokens = tokenize(task);
  const phrase = task.trim().toLowerCase();
  const intentCategorySet = new Set(
    detectedIntents
      .map((detected) => INTENT_CATEGORY[detected])
      .filter((value): value is string => Boolean(value)),
  );
  const semanticAll = await semanticSkills(
    task,
    40,
    categoryFilter || undefined,
    domainFilter || undefined,
  );
  const semantic = multiIntent
    ? semanticAll.filter((skill) => intentCategorySet.has(skill.category.toLowerCase()))
    : semanticAll;
  const allowed = catalog.filter(
    (skill) =>
      (!categoryFilter || skill.category.toLowerCase() === categoryFilter) &&
      (!domainFilter || skill.domain.toLowerCase() === domainFilter) &&
      (!multiIntent || intentCategorySet.has(skill.category.toLowerCase())),
  );
  const semanticBySlug = new Map(semantic.map((skill) => [skill.slug, skill.similarity ?? 0]));
  let pool = semantic;

  if (!semantic.length) {
    pool = allowed;
  } else {
    const extras = allowed
      .filter((skill) => !semanticBySlug.has(skill.slug))
      .map((skill) => ({ skill, keyword: scoreSkill(skill, tokens, phrase).score }))
      .filter((item) => item.keyword > 0)
      .sort((a, b) => b.keyword - a.keyword)
      .slice(0, 20)
      .map((item) => item.skill);
    pool = [...semantic, ...extras];
  }

  let ranked = dedupeByName(rankCandidates(pool, semanticBySlug, tokens, phrase, inferredIntent));
  const primary = ranked[0];
  const maxResults = Math.max(1, Math.min(limit, 5));
  if (!categoryFilter && primary) {
    const primaryCategory = primary.category.toLowerCase();
    if (multiIntent) {
      const sameCategory = ranked.filter((skill) => skill.category.toLowerCase() === primaryCategory);
      const crossCategory = ranked.filter(
        (skill) =>
          skill.category.toLowerCase() !== primaryCategory &&
          (skill.similarity ?? 0) >= 0.58 &&
          skill.matchedTerms.length >= 1,
      );
      const chosen = sameCategory.slice(
        0,
        Math.max(1, maxResults - (crossCategory.length > 0 ? 1 : 0)),
      );
      if (crossCategory.length > 0 && chosen.length < maxResults) chosen.push(crossCategory[0]);
      ranked = chosen;
    } else {
      ranked = ranked.filter((skill) => skill.category.toLowerCase() === primaryCategory);
    }
  }
  let results = ranked.slice(0, maxResults);
  if (multiIntent) {
    const primaryCategory = INTENT_CATEGORY[detectedIntents[0]];
    if (primaryCategory) {
      results = [
        ...results.filter((skill) => skill.category.toLowerCase() === primaryCategory),
        ...results.filter((skill) => skill.category.toLowerCase() !== primaryCategory),
      ].slice(0, maxResults);
    }
  }
  const top = results[0];
  const topSimilarity = top?.similarity ?? 0;
  const topKeywordMatches = top?.matchedTerms.length ?? 0;
  const confidence = !top
    ? "low"
    : semantic.length
      ? topKeywordMatches >= 1 && topSimilarity >= 0.58
        ? "high"
        : topKeywordMatches >= 1 && topSimilarity >= 0.45
          ? "medium"
          : "low"
      : topKeywordMatches >= 2
        ? "keyword-fallback"
        : "low";

  return {
    results,
    confidence,
    strategy: semantic.length ? "semantic+keyword" : "keyword",
    inferredIntent,
    detectedIntents,
    multiIntent,
    category: categoryFilter || null,
    domain: domainFilter || null,
  };
}

async function searchSkills(query: string, category: string | undefined, limit: number) {
  const cleanedQuery = query.trim();
  const tokens = tokenize(cleanedQuery);
  const phrase = cleanedQuery.toLowerCase();
  const categoryFilter = category?.trim().toLowerCase();
  const semantic =
    cleanedQuery.length >= 3
      ? await semanticSkills(cleanedQuery, 40, categoryFilter || undefined)
      : [];
  const skills = await getCatalog();
  const filtered = categoryFilter
    ? skills.filter(
        (skill) =>
          skill.category.toLowerCase() === categoryFilter ||
          skill.domain.toLowerCase() === categoryFilter,
      )
    : skills;
  const semanticBySlug = new Map(semantic.map((skill) => [skill.slug, skill.similarity ?? 0]));
  let pool = semantic;

  if (!cleanedQuery || !semantic.length) {
    pool = filtered;
  } else {
    const extras = filtered
      .filter((skill) => !semanticBySlug.has(skill.slug))
      .map((skill) => ({ skill, keyword: scoreSkill(skill, tokens, phrase).score }))
      .filter((item) => item.keyword > 0)
      .sort((a, b) => b.keyword - a.keyword)
      .slice(0, 20)
      .map((item) => item.skill);
    pool = [...semantic, ...extras];
  }

  const scored = rankCandidates(pool, semanticBySlug, tokens, phrase, "general");
  const hasQuery = tokens.length > 0 || phrase.length > 0;
  const candidates = hasQuery
    ? scored.filter((item) => (item.similarity ?? 0) > 0.35 || item.matchedTerms.length > 0)
    : scored;
  const results = dedupeByName(candidates)
    .slice(0, Math.max(1, Math.min(limit, 20)))
    .map((skill) => ({
      ...skill,
      why: skill.matchedTerms.length || (skill.similarity ?? 0) > 0 ? skill.why : "Category match.",
    }));
  return {
    results,
    total: candidates.length,
    strategy: semantic.length ? "semantic+keyword" : "keyword",
  };
}

const CATEGORY_LABELS: Record<string, string> = {
  code: "Code",
  design: "Design",
  video: "Motion & Video",
  writing: "Writing",
  research: "Research",
  security: "Security",
  workflow: "Workflow",
};

const CATEGORY_ALIASES: Record<string, string> = {
  motion: "video",
  "motion video": "video",
  "motion & video": "video",
  ui: "design",
};

const DOMAIN_ALIASES: Record<string, string> = {
  game: "game dev",
  games: "game dev",
  "game dev": "game dev",
  "game development": "game dev",
  "front end": "frontend",
  "front-end": "frontend",
  frontend: "frontend",
  "back end": "backend",
  "back-end": "backend",
  backend: "backend",
  motion: "motion graphics",
  "motion graphics": "motion graphics",
  video: "motion graphics",
  automation: "automation tools",
  "automation tools": "automation tools",
  "social media": "social media",
  finance: "finance",
};

function categoryLabel(category: string) {
  return CATEGORY_LABELS[category] ?? category.charAt(0).toUpperCase() + category.slice(1);
}

function buildCategoryTree(skills: SkillMeta[]) {
  const categories = new Map<
    string,
    {
      id: string;
      label: string;
      count: number;
      domains: Map<string, { id: string; label: string; count: number }>;
    }
  >();

  for (const skill of skills) {
    const categoryId = skill.category.toLowerCase();
    const domainId = skill.domain.toLowerCase();
    let category = categories.get(categoryId);
    if (!category) {
      category = {
        id: categoryId,
        label: categoryLabel(categoryId),
        count: 0,
        domains: new Map(),
      };
      categories.set(categoryId, category);
    }
    category.count += 1;
    const domain = category.domains.get(domainId);
    if (domain) domain.count += 1;
    else category.domains.set(domainId, { id: domainId, label: skill.domain, count: 1 });
  }

  const sorted = [...categories.values()]
    .map((category) => ({
      ...category,
      domains: [...category.domains.values()].sort((a, b) => b.count - a.count),
    }))
    .sort((a, b) => b.count - a.count);

  return {
    categories: sorted,
    domains: sorted.flatMap((category) =>
      category.domains.map((domain) => ({ ...domain, category: category.id })),
    ),
  };
}

async function browseSkills(
  category: string | undefined,
  domain: string | undefined,
  query: string | undefined,
  limit: number,
) {
  const skills = await getCatalog();
  const knownCategories = new Set(skills.map((skill) => skill.category.toLowerCase()));
  const knownDomains = new Set(skills.map((skill) => skill.domain.toLowerCase()));

  let categoryKey = category?.trim().toLowerCase() ?? "";
  let domainKey = domain?.trim().toLowerCase() ?? "";
  categoryKey = CATEGORY_ALIASES[categoryKey] ?? categoryKey;
  domainKey = DOMAIN_ALIASES[domainKey] ?? domainKey;

  if (categoryKey && !knownCategories.has(categoryKey)) {
    if (knownDomains.has(categoryKey)) {
      domainKey = domainKey || categoryKey;
      categoryKey = "";
    } else {
      return {
        error: `Unknown category '${category}'.`,
        available_categories: [...knownCategories].sort(),
        available_domains: [...knownDomains].sort(),
      };
    }
  }
  if (domainKey && !knownDomains.has(domainKey)) {
    return {
      error: `Unknown domain '${domain}'.`,
      available_domains: [...knownDomains].sort(),
    };
  }

  const tree = buildCategoryTree(skills);
  const queryText = query?.trim() ?? "";
  if (!categoryKey && !domainKey && !queryText) {
    return {
      view: "categories",
      total_skills: skills.length,
      categories: tree.categories,
      domains: tree.domains,
      next_step:
        "Pick a category and domain, then call palette_browse with a task query. Load the selected skills one at a time with palette_skill.",
    };
  }

  const filtered = skills.filter(
    (skill) =>
      (!categoryKey || skill.category.toLowerCase() === categoryKey) &&
      (!domainKey || skill.domain.toLowerCase() === domainKey),
  );

  if (!queryText && !domainKey) {
    const categoryNode = tree.categories.find((node) => node.id === categoryKey);
    return {
      view: "category",
      category: categoryKey,
      count: filtered.length,
      domains: categoryNode?.domains ?? [],
      next_step:
        "Choose a domain and add a task query to get ranked skills. Load the chosen skills one at a time with palette_skill.",
    };
  }

  let results;
  if (queryText) {
    const semantic = await semanticSkills(queryText, 50, categoryKey || undefined, domainKey || undefined);
    const semanticBySlug = new Map(semantic.map((skill) => [skill.slug, skill.similarity ?? 0]));
    const tokens = tokenize(queryText);
    const phrase = queryText.toLowerCase();
    const extras = filtered
      .filter((skill) => !semanticBySlug.has(skill.slug))
      .map((skill) => ({ skill, keyword: scoreSkill(skill, tokens, phrase).score }))
      .filter((item) => item.keyword > 0)
      .sort((a, b) => b.keyword - a.keyword)
      .slice(0, 20)
      .map((item) => item.skill);
    const pool = semantic.length ? [...semantic, ...extras] : filtered;
    results = dedupeByName(rankCandidates(pool, semanticBySlug, tokens, phrase, "general")).slice(
      0,
      limit,
    );
  } else {
    results = [...filtered]
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, limit)
      .map((skill) => ({
        ...skill,
        score: 1,
        similarity: 0,
        matchedTerms: [],
        why: "Listed within the selected domain.",
      }));
  }

  return {
    view: "skills",
    category: categoryKey || null,
    domain: domainKey || null,
    query: queryText || null,
    total_matches: results.length,
    skills: results.map((skill, index) => ({
      step: index + 1,
      slug: skill.slug,
      name: skill.name,
      summary: skill.summary || skill.description,
      category: skill.category,
      domain: skill.domain,
      why: skill.why,
    })),
    loading_protocol:
      "Load and apply the selected skills one at a time, in order. Call palette_skill for step 1, finish applying it, then call palette_skill for the next step.",
    next_step:
      results.length > 0
        ? "Call palette_skill with the first slug, then repeat for the next slug after it is applied."
        : "No skills matched. Try a broader query or choose another domain.",
  };
}

function buildRunProgress(run: PaletteRun) {
  const steps = [...run.plan].sort((a, b) => a.step - b.step);
  const loaded = new Set(run.loaded_steps.map((item) => item.slug));
  const next = steps.find((step) => !loaded.has(step.slug));
  const complete = !next;
  return {
    run_id: run.id,
    plan: steps.map((step) => ({
      step: step.step,
      slug: step.slug,
      name: step.name,
      role: step.role,
      required: step.required,
      category: step.category,
      domain: step.domain,
      status: loaded.has(step.slug) ? "loaded" : "pending",
    })),
    loaded_steps: run.loaded_steps.length,
    required_steps: steps.length,
    gate: {
      status: complete ? "ready_for_audit" : "awaiting_skill_load",
      next_step: next ? { step: next.step, slug: next.slug, name: next.name } : null,
      next_call: next
        ? { tool: "palette_skill", arguments: { run_id: run.id, slug: next.slug } }
        : {
            tool: "palette_audit",
            arguments: {
              run_id: run.id,
              draft: "<your complete draft>",
              loaded_skills: steps.map((step) => step.slug),
              applications: steps.map((step) => ({
                slug: step.slug,
                applied: "<how this skill changed the draft>",
              })),
            },
          },
    },
  };
}

async function createRun(input: {
  task: string;
  intent: Intent;
  confidence: string;
  strategy: string;
  plan: PlanStep[];
}): Promise<PaletteRun | null> {
  if (!adminSupabase) return null;
  void adminSupabase
    .from("palette_runs")
    .delete()
    .lt("expires_at", new Date().toISOString())
    .then(({ error }) => {
      if (error) console.error("Palette run cleanup failed:", error.message);
    });
  const { data, error } = await adminSupabase
    .from("palette_runs")
    .insert({
      task: input.task.slice(0, 4000),
      intent: input.intent,
      confidence: input.confidence,
      strategy: input.strategy,
      plan: input.plan,
      loaded_steps: [],
      status: "active",
    })
    .select("*")
    .single();
  if (error) {
    console.error("Palette run create failed:", error.message);
    return null;
  }
  return getRun(String(data.id));
}

async function getRun(runId: string): Promise<PaletteRun | null> {
  if (!adminSupabase || !RUN_ID_PATTERN.test(runId)) return null;
  const { data, error } = await adminSupabase
    .from("palette_runs")
    .select("*")
    .eq("id", runId)
    .maybeSingle();
  if (error) {
    console.error("Palette run lookup failed:", error.message);
    return null;
  }
  if (!data) return null;
  const row = data as Record<string, unknown>;
  const expiresAt = row.expires_at ? String(row.expires_at) : null;
  if (expiresAt && Date.parse(expiresAt) < Date.now()) return null;
  return {
    id: String(row.id),
    task: String(row.task ?? ""),
    intent: String(row.intent ?? "general"),
    confidence: row.confidence ? String(row.confidence) : null,
    strategy: row.strategy ? String(row.strategy) : null,
    plan: Array.isArray(row.plan) ? (row.plan as PlanStep[]) : [],
    loaded_steps: Array.isArray(row.loaded_steps)
      ? (row.loaded_steps as LoadedStep[])
      : [],
    status: String(row.status ?? "active"),
    expires_at: expiresAt,
  };
}

async function markStepLoaded(run: PaletteRun, slug: string) {
  const clean = normalizeSlug(slug);
  const steps = [...run.plan].sort((a, b) => a.step - b.step);
  const planned = steps.find((step) => step.slug === clean);
  if (!planned) {
    return {
      error: `Skill '${clean}' is not in this run's approved plan. Load the next planned step or start a new run.`,
    };
  }
  const loaded = new Set(run.loaded_steps.map((item) => item.slug));
  if (loaded.has(clean)) {
    return { run, alreadyLoaded: true };
  }
  const next = steps.find((step) => !loaded.has(step.slug));
  if (!next) {
    return { error: "Every planned skill is already loaded. Call palette_audit." };
  }
  if (next.slug !== clean) {
    return {
      error: `Load the plan in order. Next step is ${next.step}: ${next.slug}.`,
      next_step: { step: next.step, slug: next.slug, name: next.name },
    };
  }
  if (!adminSupabase) {
    return { error: "Palette run storage is unavailable." };
  }
  const loadedSteps: LoadedStep[] = [
    ...run.loaded_steps,
    { step: planned.step, slug: planned.slug, loaded_at: new Date().toISOString() },
  ];
  const complete = steps.every((step) => loadedSteps.some((item) => item.slug === step.slug));
  const status = complete ? "ready_for_audit" : "loading";
  const { error } = await adminSupabase
    .from("palette_runs")
    .update({
      loaded_steps: loadedSteps,
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", run.id);
  if (error) {
    console.error("Palette run update failed:", error.message);
    return { error: "Palette could not record this skill load. Retry once." };
  }
  return { run: { ...run, loaded_steps: loadedSteps, status } };
}

type PaletteEvent = {
  tool: string;
  intent?: string | null;
  query?: string | null;
  slugs?: string[];
  confidence?: string | null;
  meta?: Record<string, unknown>;
};

function logEvent(event: PaletteEvent) {
  if (!adminSupabase) return;
  const promise = (async () => {
    try {
      const { error } = await adminSupabase.from("palette_events").insert({
        tool: event.tool,
        intent: event.intent ?? null,
        query: event.query ? event.query.slice(0, 500) : null,
        slugs: event.slugs ?? [],
        confidence: event.confidence ?? null,
        meta: event.meta ?? {},
      });
      if (error) throw new Error(error.message);
    } catch (error) {
      console.error(
        "Palette event log failed:",
        error instanceof Error ? error.message : String(error),
      );
    }
  })();
  const runtime = (globalThis as { EdgeRuntime?: EdgeRuntimeLike }).EdgeRuntime;
  if (runtime?.waitUntil) runtime.waitUntil(promise);
}

const asStructured = (payload: unknown) =>
  payload && typeof payload === "object" && !Array.isArray(payload)
    ? { structuredContent: payload as Record<string, unknown> }
    : {};

const jsonResult = (payload: unknown) => ({
  content: [
    {
      type: "text" as const,
      text: typeof payload === "string" ? payload : JSON.stringify(payload, null, 2),
    },
  ],
  ...asStructured(payload),
});

const jsonError = (payload: unknown) => ({
  isError: true,
  content: [
    {
      type: "text" as const,
      text: typeof payload === "string" ? payload : JSON.stringify(payload, null, 2),
    },
  ],
  ...asStructured(payload),
});

const startOutput = z
  .object({
    protocol: z.string().optional(),
    backend: z.string().optional(),
    status: z.string().optional(),
    task: z.string().optional(),
    intent: z.string().optional(),
    run_id: z.string().optional(),
    sequence: z.array(z.unknown()).optional(),
    plan: z.array(z.unknown()).optional(),
    routing: z.unknown().optional(),
    policy: z.unknown().optional(),
    directive: z.string().optional(),
    next_step: z.unknown().optional(),
    candidates: z.array(z.unknown()).optional(),
    recommended_skills: z.array(z.unknown()).optional(),
    charter: z.unknown().optional(),
    gate: z.unknown().optional(),
    progress: z.unknown().optional(),
    loading_protocol: z.string().optional(),
    error: z.string().optional(),
  })
  .passthrough();

const skillOutput = z
  .object({
    skill: z.unknown().optional(),
    backend: z.string().optional(),
    instructions: z.string().optional(),
    checklist: z.unknown().optional(),
    warning: z.string().optional(),
    run_id: z.string().optional(),
    status: z.string().optional(),
    sequence: z.array(z.unknown()).optional(),
    plan: z.array(z.unknown()).optional(),
    gate: z.unknown().optional(),
    progress: z.unknown().optional(),
    application_contract: z.unknown().optional(),
    next_step: z.string().optional(),
    error: z.string().optional(),
  })
  .passthrough();

const searchOutput = z
  .object({
    query: z.string().optional(),
    category: z.string().nullable().optional(),
    backend: z.string().optional(),
    strategy: z.string().optional(),
    total_matches: z.number().optional(),
    results: z.array(z.unknown()).optional(),
    next_step: z.string().optional(),
  })
  .passthrough();

const browseOutput = z
  .object({
    protocol: z.string().optional(),
    backend: z.string().optional(),
    view: z.string().optional(),
    total_skills: z.number().optional(),
    categories: z.array(z.unknown()).optional(),
    category: z.string().optional(),
    domains: z.array(z.unknown()).optional(),
    skills: z.array(z.unknown()).optional(),
    query: z.string().optional(),
    loading_protocol: z.string().optional(),
    error: z.string().optional(),
    usage: z.unknown().optional(),
  })
  .passthrough();

const motionOutput = z
  .object({
    backend: z.string().optional(),
    kind: z.string().optional(),
    name: z.string().optional(),
    version: z.string().optional(),
    license: z.string().optional(),
    note: z.string().optional(),
    totals: z.unknown().optional(),
    families: z.array(z.unknown()).optional(),
    how_to_use: z.array(z.string()).optional(),
    performance: z.unknown().optional(),
    query: z.string().nullable().optional(),
    category: z.string().nullable().optional(),
    total_matches: z.number().optional(),
    total: z.number().optional(),
    returned: z.number().optional(),
    results: z.array(z.unknown()).optional(),
    animation: z.unknown().optional(),
    family: z.string().optional(),
    family_label: z.string().optional(),
    kit: z.unknown().optional(),
    preview: z.string().optional(),
    next_step: z.string().optional(),
    theme: z.string().optional(),
    versions: z.string().optional(),
    error: z.string().optional(),
  })
  .passthrough();

const rulesOutput = z
  .object({
    charter: z.unknown().optional(),
    backend: z.string().optional(),
    note: z.string().optional(),
  })
  .passthrough();

const auditOutput = z
  .object({
    passed: z.boolean().optional(),
    status: z.string().optional(),
    run_id: z.string().nullable().optional(),
    loaded_skills: z.array(z.string()).optional(),
    critical_issues: z.array(z.string()).optional(),
    quality_warnings: z.array(z.string()).optional(),
    applications: z.array(z.unknown()).optional(),
    artifacts: z.array(z.unknown()).optional(),
    plan_progress: z.unknown().optional(),
    audit_questions: z.array(z.string()).optional(),
    next_action: z.string().optional(),
    note: z.string().optional(),
  })
  .passthrough();

function buildServer(context: { clientHash?: string; userAgent?: string } = {}) {
  const baseMeta = {
    client_hash: context.clientHash ?? null,
    user_agent: context.userAgent?.slice(0, 200) ?? null,
  };
  const server = new McpServer(
    { name: "palette-mcp", version: "1.5.0" },
    { instructions: SERVER_INSTRUCTIONS },
  );

  server.registerTool(
    "palette_start",
    {
      title: "Start a Palette task",
      description:
        "REQUIRED FIRST CALL before any design, writing, coding, research, planning, critique, or editing task. Returns a run_id and an ordered skill plan from the live Palette library.",
      inputSchema: {
        task: z.string().min(2).max(4000).describe("A precise summary of what the user is asking you to do."),
        intent: intentSchema
          .optional()
          .describe("Optional discipline filter: design, code, writing, motion, research, security, workflow, or general."),
        category: z
          .string()
          .max(64)
          .optional()
          .describe("Optional top-level category from palette_browse, such as design, code, video, writing, research, security, workflow."),
        domain: z
          .string()
          .max(100)
          .optional()
          .describe("Optional domain from palette_browse, such as Frontend, Backend, Game Dev, Architecture, Writing, Research."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(5)
          .optional()
          .describe("How many skills the run plan should contain. Defaults to 3."),
      },
      outputSchema: startOutput,
    },
    async ({ task, intent = "general", category, domain, limit = 3 }) => {
      if (category || domain) {
        const catalog = await getCatalog();
        const knownCategories = new Set(catalog.map((skill) => skill.category.toLowerCase()));
        const knownDomains = new Set(catalog.map((skill) => skill.domain.toLowerCase()));
        const categoryKey = normalizeCategory(category);
        const domainKey = normalizeDomain(domain);
        if (
          categoryKey &&
          !knownCategories.has(categoryKey) &&
          !knownDomains.has(categoryKey)
        ) {
          return jsonError({
            error: `Unknown category '${category}'.`,
            available_categories: [...knownCategories].sort(),
            available_domains: [...knownDomains].sort(),
          });
        }
        if (domainKey && !knownDomains.has(domainKey)) {
          return jsonError({
            error: `Unknown domain '${domain}'.`,
            available_domains: [...knownDomains].sort(),
          });
        }
      }
      const ranked = await recommendSkills(
        task,
        intent as Intent,
        limit,
        category,
        domain,
      );
      const resolvedIntent = ranked.inferredIntent;
      const primaryCategory = ranked.results[0]?.category.toLowerCase() ?? "";
      const plan: PlanStep[] = ranked.results.map((skill, index) => ({
        step: index + 1,
        slug: skill.slug,
        name: skill.name,
        role:
          index === 0
            ? "primary"
            : skill.category.toLowerCase() === primaryCategory
              ? "support"
              : "integration",
        required: true,
        category: skill.category,
        domain: skill.domain,
        why: skill.why,
      }));
      const catalogSize = (await getCatalog()).length;
      const needsRouting =
        plan.length === 0 ||
        (ranked.confidence === "low" && !category && !domain);

      if (needsRouting) {
        logEvent({
          tool: "palette_start",
          intent: resolvedIntent,
          query: task,
          slugs: [],
          confidence: "low",
          meta: { ...baseMeta, strategy: ranked.strategy, status: "needs_routing" },
        });
        return jsonResult({
          protocol: "PALETTE",
          backend: "supabase",
          task,
          intent: resolvedIntent,
          status: "NEEDS_ROUTING",
          routing: {
            strategy: ranked.strategy,
            confidence: ranked.confidence,
            catalog_size: catalogSize,
            category: ranked.category,
            domain: ranked.domain,
            intents: ranked.detectedIntents,
          },
          directive:
            "Do not pick a skill at random. Ask one clarifying question or call palette_browse with a category/domain, then call palette_start again with that category/domain or a sharper task.",
          next_step: {
            tool: "palette_browse",
            arguments: {
              ...(ranked.category ? { category: ranked.category } : {}),
              ...(ranked.domain ? { domain: ranked.domain } : {}),
              query: task,
            },
          },
          candidates: ranked.results.slice(0, 3).map((skill) => ({
            ...compactSkill(skill),
            score: Math.round(skill.score * 100) / 100,
            why: skill.why,
          })),
          charter: CHARTER,
        });
      }

      const run = await createRun({
        task,
        intent: resolvedIntent,
        confidence: ranked.confidence,
        strategy: ranked.strategy,
        plan,
      });
      logEvent({
        tool: "palette_start",
        intent: resolvedIntent,
        query: task,
        slugs: plan.map((step) => step.slug),
        confidence: ranked.confidence,
        meta: { ...baseMeta, strategy: ranked.strategy, run_id: run?.id ?? null },
      });

      if (!run) {
        return jsonError({
          protocol: "PALETTE",
          backend: "supabase",
          status: "ORCHESTRATION_UNAVAILABLE",
          error: "Palette could not create a run plan. Retry once or call palette_browse.",
          plan,
          routing: {
            strategy: ranked.strategy,
            confidence: ranked.confidence,
            catalog_size: catalogSize,
          },
        });
      }

      const progress = buildRunProgress(run);
      return jsonResult({
        protocol: "PALETTE",
        backend: "supabase",
        task,
        intent: resolvedIntent,
        status: "PLAN_READY",
        routing: {
          strategy: ranked.strategy,
          confidence: ranked.confidence,
          catalog_size: catalogSize,
          category: ranked.category,
          domain: ranked.domain,
          intents: ranked.detectedIntents,
        },
        policy: {
          name: "palette-plan-v1",
          enforce_sequence: true,
          multi_intent: ranked.multiIntent,
          required_skills: plan.length,
          rule: "Load every planned skill in order with palette_skill and this run_id. palette_audit will fail while any step is missing.",
        },
        ...progress,
        directive: `NEXT STEP: call palette_skill with run_id '${run.id}' and slug '${plan[0].slug}'. Load each step one at a time, apply it, then load the next. Do not use other tools or produce the deliverable until the full plan is loaded.`,
        sequence: progress.plan,
        loading_protocol:
          "Load one skill at a time with palette_skill, passing run_id on every call. Finish applying the current skill before requesting the next.",
        recommended_skills: ranked.results.map((skill, index) => ({
          ...compactSkill(skill),
          step: index + 1,
          role:
            index === 0
              ? "primary"
              : skill.category.toLowerCase() === primaryCategory
                ? "support"
                : "integration",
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
        "Load the full instructions for one planned Palette skill by slug. Pass the run_id from palette_start. Load the plan in order and apply each skill before loading the next.",
      inputSchema: {
        slug: z.string().min(2).max(200).describe("Skill slug from the palette_start plan."),
        run_id: z
          .string()
          .max(64)
          .optional()
          .describe("The run_id returned by palette_start. Required for the load to count toward a run."),
        max_chars: z.number().int().min(1000).max(50000).optional().describe("Optional maximum characters to return. Defaults to 20000."),
      },
      outputSchema: skillOutput,
    },
    async ({ slug, run_id, max_chars = 20000 }) => {
      const cleanSlug = normalizeSlug(slug);
      const document = await getSkill(cleanSlug);
      if (!document) {
        return textError(`Skill '${slug}' was not found. Call palette_start or palette_browse to find a valid slug.`);
      }

      let activeRun: PaletteRun | null = null;
      let loadedStep = false;
      if (run_id) {
        const current = await getRun(run_id);
        if (!current) {
          return jsonError({
            error: "Palette run not found or expired. Call palette_start again to get a fresh run_id and plan.",
            run_id,
          });
        }
        const advanced = await markStepLoaded(current, cleanSlug);
        if ("error" in advanced) {
          return jsonError({
            error: advanced.error,
            run_id,
            ...("next_step" in advanced ? { next_step: advanced.next_step } : {}),
            progress: buildRunProgress(current),
          });
        }
        activeRun = advanced.run;
        loadedStep = !advanced.alreadyLoaded;
      }

      const content =
        document.content.length > max_chars
          ? `${document.content.slice(0, max_chars)}\n\n[Content truncated at ${max_chars} characters.]`
          : document.content;
      const checklist = extractSkillChecklist(document.content);
      logEvent({
        tool: "palette_skill",
        slugs: [document.skill.slug],
        meta: { ...baseMeta, run_id: run_id ?? null },
      });

      if (!activeRun) {
        return jsonResult({
          skill: compactSkill(document.skill),
          backend: "supabase",
          instructions: content,
          checklist,
          warning:
            "No run_id was supplied, so this load is not part of a Palette run plan. Call palette_start, then reload with its run_id to satisfy the audit.",
          application_contract: {
            rule: "Apply these instructions literally before producing work.",
            conflict_policy: "If the user explicitly asks for something different, follow the user and state the conflict.",
          },
        });
      }

      const progress = buildRunProgress(activeRun);
      return jsonResult({
        skill: compactSkill(document.skill),
        backend: "supabase",
        instructions: content,
        checklist,
        run_id: activeRun.id,
        status: loadedStep ? "STEP_LOADED" : "STEP_ALREADY_LOADED",
        ...progress,
        application_contract: {
          rule: "Apply these instructions literally before producing work.",
          conflict_policy: "If the user explicitly asks for something different, follow the user and state the conflict.",
        },
        next_step:
          progress.gate.status === "ready_for_audit"
            ? "All planned skills are loaded. Apply them, then call palette_audit with this run_id, your draft, and one application note per skill."
            : `Next, call palette_skill for run_id ${activeRun.id} and slug '${progress.gate.next_step?.slug}'. Apply the current skill first.`,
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
        query: z.string().max(1000).optional().describe("Keywords describing what the agent needs."),
        category: z
          .string()
          .max(64)
          .optional()
          .describe("Optional category or domain filter, such as design, code, video, writing, research, security."),
        limit: z.number().int().min(1).max(20).optional().describe("Maximum number of results. Defaults to 8."),
      },
      outputSchema: searchOutput,
    },
    async ({ query = "", category, limit = 8 }) => {
      const result = await searchSkills(query, category, limit);
      logEvent({
        tool: "palette_search",
        query,
        slugs: result.results.map((skill) => skill.slug),
        meta: { ...baseMeta, category: category ?? null, strategy: result.strategy, total: result.total },
      });
      return jsonResult({
        query,
        category: category ?? null,
        backend: "supabase",
        strategy: result.strategy,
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
    "palette_browse",
    {
      title: "Browse Palette by category and domain",
      description:
        "Hierarchical skill browser. Call with no arguments to see the category tree. Add a category or domain and a task query to see ranked skills. Load the selected skills one at a time with palette_skill.",
      inputSchema: {
        category: z
          .string()
          .max(64)
          .optional()
          .describe("Top-level category: code, design, video, writing, research, security, workflow."),
        domain: z
          .string()
          .max(100)
          .optional()
          .describe("Domain inside a category: Frontend, Backend, Game Dev, Design, Motion Graphics, Writing, Research, Security, Automation Tools, Social Media, Finance."),
        query: z
          .string()
          .max(1000)
          .optional()
          .describe("The task description used to rank skills inside the selected category/domain."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(30)
          .optional()
          .describe("Maximum skills to return in the skills view. Defaults to 8."),
      },
      outputSchema: browseOutput,
    },
    async ({ category, domain, query = "", limit = 8 }) => {
      const result = await browseSkills(category, domain, query, limit);
      logEvent({
        tool: "palette_browse",
        query,
        slugs: "skills" in result ? result.skills.map((skill) => skill.slug) : [],
        meta: {
          ...baseMeta,
          category: category ?? null,
          domain: domain ?? null,
          view: "view" in result ? result.view : "error",
        },
      });
      if ("error" in result) {
        return jsonError({
          protocol: "PALETTE",
          backend: "supabase",
          ...result,
        });
      }
      return jsonResult({
        protocol: "PALETTE",
        backend: "supabase",
        ...result,
      });
    },
  );


  server.registerTool(
    "palette_motion",
    {
      title: "Browse the Palette Motion Kit",
      description:
        "Explore Palette's Motion Kit: 1,092 original animation curves, 125 procedural backdrops, and 170 open-source fonts. Use kind='overview' for counts, 'animations' to search a family, 'animation' with an id for the full keyframes, 'backdrops' to list scenes, or 'fonts' to compare typefaces.",
      inputSchema: {
        kind: z
          .enum(["overview", "animations", "animation", "backdrops", "fonts", "guide"])
          .optional()
          .describe("What to browse. Defaults to overview. Use guide for Canvas 2D fallback and performance limits."),
        query: z.string().max(200).optional().describe("Keyword filter."),
        category: z
          .string()
          .max(64)
          .optional()
          .describe("Animation family (text, zoom, transition, shake, click, ui, overlay) or font category."),
        id: z.string().max(120).optional().describe("Animation id when kind is 'animation'."),
        limit: z.number().int().min(1).max(50).optional().describe("Maximum results. Defaults to 10."),
      },
      outputSchema: motionOutput,
    },
    async ({ kind = "overview", query = "", category, id, limit = 10 }) => {
      const normalize = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
      const needle = query.trim().toLowerCase();
      const familyKeys = Object.keys(MOTION_KIT.categories);
      const familyLabels: Record<string, string> = {
        text: "Text",
        zoom: "Zoom",
        transition: "Transitions",
        shake: "Shake & drift",
        click: "Clicks",
        ui: "Interface",
        overlay: "Overlays",
      };
      const allCurves = familyKeys.flatMap((family) =>
        (MOTION_KIT.categories[family] ?? []).map((curve) => ({ family, curve })),
      );

      if (kind === "animation") {
        if (!id) {
          return jsonError({
            error: "Pass id with kind='animation' to load a curve.",
            example_ids: allCurves.slice(0, 5).map(({ curve }) => curve.id),
          });
        }
        const wanted = normalize(id);
        const found = allCurves.find(
          ({ family, curve }) =>
            (!category || normalize(category) === normalize(family)) &&
            (normalize(curve.id) === wanted || normalize(curve.name) === wanted),
        );
        if (!found) {
          return jsonError({
            error: `Animation '${id}' was not found.`,
            available_categories: familyKeys,
            hint: "Call palette_motion with kind='animations' to search available ids.",
          });
        }
        return jsonResult({
          backend: "motion-kit",
          kit: { name: MOTION_KIT.name, version: MOTION_KIT.version, license: MOTION_KIT.license },
          family: found.family,
          family_label: familyLabels[found.family] ?? found.family,
          animation: found.curve,
          preview: "https://palette-skills.pages.dev/motion-kit",
        });
      }

      if (kind === "animations") {
        const targetFamilies = category
          ? familyKeys.filter((key) => key === normalize(category))
          : familyKeys;
        if (category && targetFamilies.length === 0) {
          return jsonError({
            error: `Unknown animation family '${category}'.`,
            available_categories: familyKeys,
          });
        }
        const pool = allCurves.filter(({ family, curve }) => {
          if (!targetFamilies.includes(family)) return false;
          if (!needle) return true;
          return `${family} ${familyLabels[family] ?? ""} ${curve.id} ${curve.name} ${curve.group ?? ""} ${curve.source ?? ""}`
            .toLowerCase()
            .includes(needle);
        });
        const results = pool.slice(0, limit).map(({ family, curve }) => {
          const { keyframes, ...rest } = curve;
          return {
            family,
            family_label: familyLabels[family] ?? family,
            ...rest,
            keyframe_count: Array.isArray(keyframes) ? keyframes.length : 0,
          };
        });
        return jsonResult({
          backend: "motion-kit",
          kind: "animations",
          query: query || null,
          category: category ?? null,
          total_matches: pool.length,
          returned: results.length,
          results,
          next_step:
            "Call palette_motion with kind='animation' and the animation id for its full keyframes and easing.",
        });
      }

      if (kind === "guide") {
        return jsonResult({
          backend: "motion-kit",
          kind: "guide",
          performance: {
            canvas2d_fallback:
              "Use Canvas 2D for grids, dots, halftone, contour lines, and typographic overlays. Reach for WebGL only when you need a real perspective field, thousands of particles, or shader lighting — and keep a Canvas 2D or static fallback.",
            budgets: [
              "Animate no more than one or two large backdrop canvases at once.",
              "Pause off-screen canvases with IntersectionObserver; cap DPR at 2 for small canvases and 1 above ~2M pixels.",
              "Prefer requestAnimationFrame with a 30–60fps throttle and a static frame under prefers-reduced-motion.",
              "For 125 catalog previews, render once on demand rather than starting 125 animation loops.",
            ],
            overlays: [
              "Build video overlays on a fixed 1920×1080 stage and scale it with CSS transform.",
              "Use Canvas 2D for lower thirds, callouts, cursor marks, and kinetic type; use DOM/CSS when text selection or crisp scaling matters.",
              "Export by replaying the composition at a fixed time step, not by recording the live preview.",
            ],
          },
          related: "Call palette_start for design or motion tasks and load the returned skills before building.",
        });
      }

      if (kind === "backdrops") {
        const pool = MOTION_KIT.backdrops.filter((name) => !needle || name.includes(needle));
        return jsonResult({
          backend: "motion-kit",
          kind: "backdrops",
          query: query || null,
          total: pool.length,
          returned: Math.min(pool.length, limit),
          results: pool.slice(0, limit),
          theme:
            "Paper, Ink, Cobalt, Butter, Terracotta, Sage — the same palette as the Palette homepage.",
          preview: "https://palette-skills.pages.dev/motion-kit",
        });
      }

      if (kind === "fonts") {
        const fontCategory = category?.trim().toLowerCase();
        const pool = MOTION_KIT.fonts.filter((font) => {
          if (fontCategory && font.category.toLowerCase() !== fontCategory) return false;
          if (!needle) return true;
          return `${font.family} ${font.category} ${font.usedBy ?? ""} ${font.license}`
            .toLowerCase()
            .includes(needle);
        });
        return jsonResult({
          backend: "motion-kit",
          kind: "fonts",
          query: query || null,
          category: category ?? null,
          total: pool.length,
          returned: Math.min(pool.length, limit),
          results: pool.slice(0, limit),
          versions: "170 open-source fonts, OFL 1.1 or Apache 2.0.",
        });
      }

      return jsonResult({
        backend: "motion-kit",
        kind: "overview",
        name: MOTION_KIT.name,
        version: MOTION_KIT.version,
        license: MOTION_KIT.license,
        note: MOTION_KIT.note,
        totals: {
          animations: allCurves.length,
          families: familyKeys.length,
          backdrops: MOTION_KIT.backdrops.length,
          fonts: MOTION_KIT.fonts.length,
        },
        families: familyKeys.map((key) => ({
          key,
          label: familyLabels[key] ?? key,
          count: MOTION_KIT.categories[key]?.length ?? 0,
        })),
        how_to_use: [
          "kind='animations' with query or category to find an animation id.",
          "kind='animation' with id to get the full keyframes and easing.",
          "kind='backdrops' or kind='fonts' to browse visuals and type.",
          "kind='guide' for Canvas 2D fallback and performance budgets.",
        ],
        preview: "https://palette-skills.pages.dev/motion-kit",
      });
    },
  );

  server.registerTool(
    "palette_rules",
    {
      title: "Read the Palette charter",
      description: "Read the Palette quality bar and operating protocol.",
      outputSchema: rulesOutput,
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
        "REQUIRED before final delivery. Supply run_id, draft, and applications as [{ slug, applied }] with one note per loaded skill. Attach artifacts as [{ kind, url?, observation }] (screenshot, preview, video, or code) so the audit is grounded in real output. It fails if any planned skill is missing or unevidenced.",
      inputSchema: {
        draft: z.string().min(1).max(8000).describe("The planned final response or a detailed summary of it."),
        run_id: z
          .string()
          .max(64)
          .optional()
          .describe("The run_id returned by palette_start. Required for a passing audit."),
        loaded_skills: z
          .array(z.string().max(200))
          .max(12)
          .optional()
          .describe("Skill slugs loaded with palette_skill."),
        applications: z
          .array(
            z.object({
              slug: z.string().min(2).max(200),
              applied: z.string().min(10).max(2000),
            }),
          )
          .max(12)
          .optional()
          .describe("One note per loaded skill explaining how its instructions changed the draft."),
        artifacts: z
          .array(
            z.object({
              kind: z.enum(["screenshot", "preview", "video", "code", "other"]).describe("Artifact type."),
              url: z.string().url().max(2000).optional().describe("Preview or screenshot URL for the delivered result."),
              observation: z
                .string()
                .min(10)
                .max(1000)
                .describe("What this artifact shows and what the reviewer should inspect."),
            }),
          )
          .max(6)
          .optional()
          .describe("Real output evidence from the delivered work — attach a preview URL, screenshot, video, or code artifact."),
      },
      outputSchema: auditOutput,
    },
    async ({ draft, run_id, loaded_skills = [], applications = [], artifacts = [] }) => {
      const critical: string[] = [];
      const qualityWarnings: string[] = [];
      let run: PaletteRun | null = null;
      let effectiveLoaded = loaded_skills;

      if (!run_id) {
        critical.push(
          "No run_id supplied. Call palette_start, load every planned skill with palette_skill, then audit with that run_id.",
        );
      } else {
        run = await getRun(run_id);
        if (!run) {
          critical.push("Palette run not found or expired. Call palette_start again and follow the new plan.");
        } else {
          const planSlugs = run.plan
            .slice()
            .sort((a, b) => a.step - b.step)
            .map((step) => step.slug);
          const loaded = new Set(run.loaded_steps.map((step) => step.slug));
          const missing = planSlugs.filter((slug) => !loaded.has(slug));
          if (missing.length > 0) {
            critical.push(
              `Skill plan incomplete. Load these steps in order with palette_skill and run_id ${run.id}: ${missing.join(", ")}.`,
            );
          }
          effectiveLoaded = planSlugs.filter((slug) => loaded.has(slug));
          if (effectiveLoaded.length === 0) {
            critical.push("No planned skill has been loaded for this run yet.");
          }
        }
      }

      if (effectiveLoaded.length === 0 && !critical.some((issue) => issue.includes("No planned skill"))) {
        critical.push("No loaded skill slug was supplied. Load a skill with palette_skill before delivery.");
      }
      const applicationBySlug = new Map<string, string>();
      for (const item of applications) {
        const key = normalizeSlug(item.slug);
        if (key) applicationBySlug.set(key, item.applied.trim());
      }
      const applicationChecks: Array<{ slug: string; status: string; overlap?: number }> = [];
      for (const slug of effectiveLoaded) {
        const note = applicationBySlug.get(slug) ?? "";
        if (!note) {
          critical.push(
            `Missing application note for '${slug}'. In palette_audit, state how that skill's instructions changed the draft.`,
          );
          applicationChecks.push({ slug, status: "missing" });
          continue;
        }
        if (note.length < 20) {
          critical.push(`Application note for '${slug}' is too short to verify.`);
          applicationChecks.push({ slug, status: "too-short" });
          continue;
        }
        const document = await getSkill(slug);
        if (!document) {
          critical.push(`Could not load the instructions for '${slug}' during the audit.`);
          applicationChecks.push({ slug, status: "skill-unavailable" });
          continue;
        }
        const nameTokens = new Set(tokenize(document.skill.name));
        const overlap = sharedTokenCount(note, document.content, nameTokens);
        if (overlap < 2) {
          critical.push(
            `Application note for '${slug}' does not reference a concrete instruction from that skill. Quote or paraphrase the rule you applied.`,
          );
          applicationChecks.push({ slug, status: "weak-evidence", overlap });
        } else {
          applicationChecks.push({ slug, status: "evidenced", overlap });
        }
      }
      if (draft.trim().length < 40) {
        critical.push("Draft is empty or too short to verify.");
      }
      if (/\b(TODO|TBD|lorem ipsum|placeholder)\b/i.test(draft)) {
        critical.push("Draft still contains placeholder or unfinished text.");
      }
      const artifactChecks = artifacts.map((artifact) => ({
        kind: artifact.kind,
        url: artifact.url ?? null,
        observation: artifact.observation.trim(),
        status: "attached",
      }));
      if (artifactChecks.length === 0) {
        qualityWarnings.push(
          "No artifacts were attached. For visual, motion, or UI work, include a preview URL or screenshot so the audit is anchored to the delivered result.",
        );
      }
      const visualRun = run && ["design", "motion"].includes(run.intent);
      if (visualRun && artifactChecks.length === 0) {
        qualityWarnings.push(
          "This was a visual/motion run and no preview or screenshot was supplied. A passing procedural audit is not a visual review.",
        );
      }
      const SLOP_PATTERNS = [
        /\bdelve\b/i,
        /\bin today's fast-paced\b/i,
        /\bunlock the (full )?potential\b/i,
        /\bgame[- ]changer\b/i,
        /\bever[- ]evolving\b/i,
        /\bembark\b/i,
        /\bcutting[- ]edge\b/i,
        /\btransformative\b/i,
        /\bit'?s not just\b.+\bit'?s\b/i,
      ];
      for (const pattern of SLOP_PATTERNS) {
        if (pattern.test(draft)) {
          qualityWarnings.push(
            "Draft contains generic AI phrasing. Rewrite it through the loaded skill's point of view.",
          );
          break;
        }
      }

      const passed = critical.length === 0;
      if (passed && run && adminSupabase) {
        void adminSupabase
          .from("palette_runs")
          .update({ status: "completed", updated_at: new Date().toISOString() })
          .eq("id", run.id)
          .then(({ error }) => {
            if (error) console.error("Palette run completion failed:", error.message);
          });
      }
      logEvent({
        tool: "palette_audit",
        slugs: effectiveLoaded,
        confidence: passed ? "verified" : "incomplete",
        meta: {
          ...baseMeta,
          passed,
          critical_issues: critical.length,
          quality_warnings: qualityWarnings.length,
          artifacts: artifactChecks.length,
          run_id: run?.id ?? run_id ?? null,
        },
      });
      return jsonResult({
        passed,
        status: passed ? "PROTOCOL_VERIFIED" : "PROTOCOL_INCOMPLETE",
        run_id: run?.id ?? run_id ?? null,
        loaded_skills: effectiveLoaded,
        critical_issues: critical,
        quality_warnings: qualityWarnings,
        applications: applicationChecks,
        artifacts: artifactChecks,
        ...(run ? { plan_progress: buildRunProgress(run) } : {}),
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
            text: `Work on this task using Palette: ${task}\n\nWorkflow: call palette_start first and keep its run_id. Load every planned skill in order with palette_skill, applying each before loading the next. Then call palette_audit with the same run_id before your final answer. Do not choose a skill at random.`,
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

const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "cache-control": "no-store",
  "referrer-policy": "no-referrer",
};

const jsonResponse = (body: unknown, status: number, extraHeaders: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      ...SECURITY_HEADERS,
      "content-type": "application/json",
      ...extraHeaders,
    },
  });

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: { ...CORS_HEADERS, ...SECURITY_HEADERS },
    });
  }

  if (request.headers.get("x-palette-proxy") !== PROXY_SECRET) {
    return jsonResponse({ error: "Forbidden" }, 403);
  }

  const clientHash = await clientHashFromRequest(request);
  const limit = await requestRateLimitAction(request);
  const rate = await consumeRateLimit(clientHash, limit.action, limit.limit);
  if (!rate.allowed) {
    return jsonResponse(
      { error: "rate_limited", retry_after: rate.retryAfter },
      429,
      { "retry-after": String(rate.retryAfter) },
    );
  }

  if (request.method === "GET" && !request.headers.get("accept")?.includes("text/event-stream")) {
    const skills = await getCatalog();
    return jsonResponse(
      {
        name: "palette-mcp",
        version: "1.4.0",
        transport: "streamable-http",
        backend: "supabase",
        semantic_search: true,
        orchestration: true,
        skills: skills.length,
      },
      200,
    );
  }

  const transport = new WebStandardStreamableHTTPServerTransport();
  const server = buildServer({
    clientHash,
    userAgent: request.headers.get("user-agent") ?? "",
  });
  await server.connect(transport);
  const response = await transport.handleRequest(request);
  for (const [key, value] of [...Object.entries(CORS_HEADERS), ...Object.entries(SECURITY_HEADERS)]) {
    response.headers.set(key, value);
  }
  return response;
});
