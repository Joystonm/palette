import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { CatalogSnapshot, Intent, RankedSkill, SkillDocument, SkillMeta } from "./types.js";

const MCP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadLocalEnv() {
  const envPath = path.join(MCP_ROOT, ".env");
  if (!existsSync(envPath)) return;
  const contents = readFileSync(envPath, "utf8");
  for (const line of contents.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const index = trimmed.indexOf("=");
    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

loadLocalEnv();

const CACHE_TTL_MS = Math.max(1000, Number(process.env.PALATE_CACHE_TTL_MS ?? 60_000));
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

function dataDirectories() {
  const primary = process.env.PALATE_DATA_DIR || path.join(MCP_ROOT, "data");
  const downloads =
    process.env.PALATE_DOWNLOADS_DIR ||
    (existsSync(path.join(primary, "downloads"))
      ? path.join(primary, "downloads")
      : path.resolve(MCP_ROOT, "..", "public", "skill-downloads"));
  return { primary, downloads };
}

function readLocalCatalog(): SkillMeta[] {
  const { primary } = dataDirectories();
  const candidates = [
    path.join(primary, "skills.json"),
    path.resolve(MCP_ROOT, "..", "src", "data", "skills.json"),
  ];
  const file = candidates.find((candidate) => existsSync(candidate));
  if (!file) throw new Error("Local skill snapshot not found. Run `npm run snapshot` inside mcp/.");

  const parsed = JSON.parse(readFileSync(file, "utf8")) as { skills?: SkillMeta[] } | SkillMeta[];
  const records = Array.isArray(parsed) ? parsed : parsed.skills;
  if (!Array.isArray(records)) throw new Error("Local skill snapshot has an invalid shape.");
  return records.map(normalizeMeta);
}

function normalizeMeta(record: Partial<SkillMeta>): SkillMeta {
  const slug = String(record.slug ?? record.id ?? "");
  return {
    id: String(record.id ?? slug),
    slug,
    name: String(record.name ?? slug),
    summary: String(record.summary ?? ""),
    description: String(record.description ?? record.summary ?? ""),
    category: String(record.category ?? "other"),
    domain: String(record.domain ?? "Other"),
    niche: record.niche ? String(record.niche) : null,
    link: record.link ? String(record.link) : null,
    installCommand: record.installCommand ? String(record.installCommand) : null,
    tags: Array.isArray(record.tags) ? record.tags.map(String) : [],
    hasFullSkill: Boolean(record.hasFullSkill),
    contentStatus: String(record.contentStatus ?? (record.hasFullSkill ? "downloaded" : "catalog-only")),
    downloadUrl: record.downloadUrl ? String(record.downloadUrl) : `/skill-downloads/${slug}.md`,
  };
}

function rowToMeta(row: Record<string, unknown>): SkillMeta {
  const slug = String(row.slug ?? row.id ?? "");
  const tags = Array.isArray(row.tags)
    ? row.tags.map(String)
    : typeof row.tags === "string"
      ? row.tags.replace(/^\{|\}$/g, "").split(",").map((item) => item.trim()).filter(Boolean)
      : [];
  return normalizeMeta({
    id: String(row.id ?? slug),
    slug,
    name: row.name ? String(row.name) : slug,
    summary: row.summary ? String(row.summary) : "",
    description: row.description ? String(row.description) : String(row.summary ?? ""),
    category: row.category ? String(row.category) : "other",
    domain: row.domain ? String(row.domain) : "Other",
    niche: row.niche ? String(row.niche) : null,
    link: row.link ? String(row.link) : null,
    installCommand: row.install_command ? String(row.install_command) : null,
    tags,
    hasFullSkill: Boolean(row.has_full_skill),
    contentStatus: row.content_status ? String(row.content_status) : row.has_full_skill ? "downloaded" : "catalog-only",
    downloadUrl: row.download_url ? String(row.download_url) : `/skill-downloads/${slug}.md`,
  });
}

function supabaseConfig() {
  const url = process.env.PALATE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.PALATE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

let supabaseClient: SupabaseClient | null = null;

function getSupabase() {
  if (supabaseClient) return supabaseClient;
  const config = supabaseConfig();
  if (!config) return null;
  supabaseClient = createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return supabaseClient;
}

export function backendMode(): "supabase" | "local" {
  return supabaseConfig() ? "supabase" : "local";
}

async function fetchSupabaseCatalog(): Promise<SkillMeta[]> {
  const client = getSupabase();
  if (!client) throw new Error("Supabase is not configured.");
  const { data, error } = await client
    .from("palate_skills")
    .select(
      "id,slug,name,summary,description,category,domain,niche,tags,link,install_command,has_full_skill,content_status,download_url,published",
    )
    .eq("published", true)
    .order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => rowToMeta(row as Record<string, unknown>));
}

let cache: CatalogSnapshot | null = null;

export async function getCatalog(force = false): Promise<CatalogSnapshot> {
  const now = Date.now();
  if (!force && cache && now - cache.fetchedAt < CACHE_TTL_MS) return cache;

  if (supabaseConfig()) {
    try {
      const skills = await fetchSupabaseCatalog();
      cache = { skills, source: "supabase", fetchedAt: now };
      return cache;
    } catch (error) {
      console.error("[palate-mcp] Supabase catalog fetch failed; falling back to local snapshot.", error);
    }
  }

  const skills = readLocalCatalog();
  cache = { skills, source: "local", fetchedAt: now };
  return cache;
}

function safeSlug(slug: string) {
  return slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
}

function localContent(slug: string, meta?: SkillMeta): string {
  const { downloads } = dataDirectories();
  const safe = safeSlug(slug);
  const candidates = [
    path.join(downloads, `${safe}.md`),
    path.resolve(MCP_ROOT, "..", "public", "skill-downloads", `${safe}.md`),
  ];
  for (const file of candidates) {
    if (existsSync(file)) return readFileSync(file, "utf8");
  }
  return meta ? [meta.name, "", meta.description || meta.summary].join("\n") : "";
}

export async function getSkill(slug: string): Promise<SkillDocument | null> {
  const clean = safeSlug(slug);
  if (!clean) return null;

  if (supabaseConfig()) {
    try {
      const client = getSupabase();
      if (client) {
        const { data, error } = await client
          .from("palate_skills")
          .select("*")
          .eq("slug", clean)
          .eq("published", true)
          .maybeSingle();
        if (error) throw error;
        if (data) {
          const meta = rowToMeta(data as Record<string, unknown>);
          const stored = typeof (data as Record<string, unknown>).content === "string"
            ? String((data as Record<string, unknown>).content)
            : "";
          return {
            skill: meta,
            content: stored || localContent(clean, meta) || meta.description,
            source: "supabase",
          };
        }
      }
    } catch (error) {
      console.error("[palate-mcp] Supabase skill fetch failed; falling back to local snapshot.", error);
    }
  }

  const catalog = await getCatalog();
  const skill = catalog.skills.find((item) => item.slug === clean);
  if (!skill) return null;
  return { skill, content: localContent(clean, skill), source: "local" };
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

export async function recommendSkills(
  task: string,
  intent: Intent = "general",
  limit = 5,
): Promise<{ ranked: RankedSkill[]; source: "supabase" | "local" }> {
  const catalog = await getCatalog();
  const tokens = tokenize(task);
  const phrase = task.trim().toLowerCase();
  const ranked = catalog.skills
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

  return { ranked, source: catalog.source };
}

export async function searchSkills(
  query: string,
  category?: string,
  limit = 8,
): Promise<{ results: RankedSkill[]; source: "supabase" | "local"; total: number }> {
  const catalog = await getCatalog();
  const tokens = tokenize(query);
  const phrase = query.trim().toLowerCase();
  const categoryFilter = category?.trim().toLowerCase();
  const filtered = categoryFilter
    ? catalog.skills.filter(
        (skill) =>
          skill.category.toLowerCase() === categoryFilter ||
          skill.domain.toLowerCase() === categoryFilter,
      )
    : catalog.skills;

  const scored = filtered.map((skill) => {
    const { score, matchedTerms } = scoreSkill(skill, tokens, phrase, "general");
    const why = matchedTerms.length ? `Matches on ${matchedTerms.slice(0, 4).join(", ")}.` : "Category match.";
    return { ...skill, score, matchedTerms, why };
  });
  const hasQuery = tokens.length > 0 || phrase.length > 0;
  const candidates = hasQuery ? scored.filter((item) => item.matchedTerms.length > 0) : scored;
  const results = candidates
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, Math.max(1, Math.min(limit, 20)));

  return { results, source: catalog.source, total: candidates.length };
}

export function compactSkill(skill: SkillMeta) {
  return {
    slug: skill.slug,
    name: skill.name,
    summary: skill.summary,
    category: skill.category,
    domain: skill.domain,
    tags: skill.tags.slice(0, 8),
    contentStatus: skill.contentStatus,
    hasFullSkill: skill.hasFullSkill,
  };
}
