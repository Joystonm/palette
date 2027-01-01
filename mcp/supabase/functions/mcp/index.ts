import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { McpServer } from "npm:@modelcontextprotocol/sdk@1.32.3/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "npm:@modelcontextprotocol/sdk@1.32.3/server/webStandardStreamableHttp.js";
import { z } from "npm:zod@3.24.1";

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
    "Call palette_audit with your draft and loaded skill slugs before the final response.",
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
1. Call palette_start with a precise summary of the task before you design, write, code, research, plan, critique, or execute it. This is required, not optional.
2. If the task could span several disciplines, call palette_browse to inspect the category tree, then drill down with a category/domain and the task query. Use palette_search for extra matches.
3. Load the chosen skills one at a time with palette_skill. Apply one skill before requesting the next; do not skip the middle of the sequence.
4. Apply the loaded instructions literally. If a skill conflicts with an explicit user request, follow the user and state the conflict.
5. Before final delivery, call palette_audit with your draft and the slugs you loaded.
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
  category: skill.category,
  domain: skill.domain,
  tags: skill.tags.slice(0, 8),
  contentStatus: skill.contentStatus,
  hasFullSkill: skill.hasFullSkill,
});

async function recommendSkills(task: string, intent: Intent, limit: number) {
  const tokens = tokenize(task);
  const phrase = task.trim().toLowerCase();
  const semantic = await semanticSkills(task, 30);
  const catalog = await getCatalog();
  const semanticBySlug = new Map(semantic.map((skill) => [skill.slug, skill.similarity ?? 0]));
  let pool = semantic;

  if (!semantic.length) {
    pool = catalog;
  } else {
    const extras = catalog
      .filter((skill) => !semanticBySlug.has(skill.slug))
      .map((skill) => ({ skill, keyword: scoreSkill(skill, tokens, phrase).score }))
      .filter((item) => item.keyword > 0)
      .sort((a, b) => b.keyword - a.keyword)
      .slice(0, 10)
      .map((item) => item.skill);
    pool = [...semantic, ...extras];
  }

  const ranked = dedupeByName(
    rankCandidates(pool, semanticBySlug, tokens, phrase, intent),
  );
  const results = ranked.slice(0, Math.max(1, Math.min(limit, 8)));
  const topSimilarity = results[0]?.similarity ?? 0;
  const confidence = !semantic.length
    ? "keyword-fallback"
    : topSimilarity >= 0.58
      ? "high"
      : topSimilarity >= 0.45
        ? "medium"
        : "low";

  return {
    results,
    confidence,
    strategy: semantic.length ? "semantic+keyword" : "keyword",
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

const jsonResult = (payload: unknown) => ({
  content: [
    {
      type: "text" as const,
      text: typeof payload === "string" ? payload : JSON.stringify(payload, null, 2),
    },
  ],
});

function buildServer(context: { clientHash?: string; userAgent?: string } = {}) {
  const baseMeta = {
    client_hash: context.clientHash ?? null,
    user_agent: context.userAgent?.slice(0, 200) ?? null,
  };
  const server = new McpServer(
    { name: "palette-mcp", version: "1.2.0" },
    { instructions: SERVER_INSTRUCTIONS },
  );

  server.registerTool(
    "palette_start",
    {
      title: "Start a Palette task",
      description:
        "REQUIRED FIRST CALL before any design, writing, coding, research, planning, critique, or editing task. Returns the best semantic matches from the live Palette library.",
      inputSchema: {
        task: z.string().min(2).max(4000).describe("A precise summary of what the user is asking you to do."),
        intent: intentSchema
          .optional()
          .describe("Optional discipline filter: design, code, writing, motion, research, security, workflow, or general."),
        limit: z.number().int().min(1).max(8).optional().describe("How many recommended skills to return. Defaults to 3."),
      },
    },
    async ({ task, intent = "general", limit = 3 }) => {
      const ranked = await recommendSkills(task, intent as Intent, limit);
      logEvent({
        tool: "palette_start",
        intent,
        query: task,
        slugs: ranked.results.map((skill) => skill.slug),
        confidence: ranked.confidence,
        meta: { ...baseMeta, strategy: ranked.strategy },
      });
      return jsonResult({
        protocol: "PALETTE",
        backend: "supabase",
        task,
        intent,
        routing: {
          strategy: ranked.strategy,
          confidence: ranked.confidence,
          catalog_size: (await getCatalog()).length,
        },
        directive:
          "NEXT STEP: call palette_skill for the first recommended slug. Apply that skill, then call palette_skill for the next slug one by one. Do not produce the deliverable until the skill instructions are loaded and applied.",
        warning:
          ranked.confidence === "low"
            ? "Low semantic confidence. Ask a clarifying question or call palette_search or palette_browse with a category before loading a skill."
            : null,
        sequence: ranked.results.map((skill, index) => ({
          step: index + 1,
          slug: skill.slug,
          name: skill.name,
        })),
        loading_protocol:
          "Load one skill at a time with palette_skill. Finish applying the current skill before requesting the next.",
        recommended_skills: ranked.results.map((skill) => ({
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
        slug: z.string().min(2).max(200).describe("Skill slug from palette_start or palette_search."),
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
      logEvent({ tool: "palette_skill", slugs: [document.skill.slug], meta: baseMeta });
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
        query: z.string().max(1000).optional().describe("Keywords describing what the agent needs."),
        category: z
          .string()
          .max(64)
          .optional()
          .describe("Optional category or domain filter, such as design, code, video, writing, research, security."),
        limit: z.number().int().min(1).max(20).optional().describe("Maximum number of results. Defaults to 8."),
      },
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
      return jsonResult({
        protocol: "PALETTE",
        backend: "supabase",
        ...result,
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
        "REQUIRED before final delivery. Supply your draft and the skill slugs you loaded to verify that the workflow is complete.",
      inputSchema: {
        draft: z.string().min(1).max(8000).describe("The planned final response or a detailed summary of it."),
        loaded_skills: z
          .array(z.string().max(200))
          .max(12)
          .optional()
          .describe("Skill slugs loaded with palette_skill."),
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
      logEvent({
        tool: "palette_audit",
        slugs: loaded_skills,
        confidence: passed ? "verified" : "incomplete",
        meta: { ...baseMeta, passed, critical_issues: critical.length },
      });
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
        version: "1.2.0",
        transport: "streamable-http",
        backend: "supabase",
        semantic_search: true,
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
