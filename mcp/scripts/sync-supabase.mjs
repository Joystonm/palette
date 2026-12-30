import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const mcpRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvFile() {
  const envPath = path.join(mcpRoot, ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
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
loadEnvFile();

const url = process.env.PALATE_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceKey =
  process.env.PALATE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  console.error("Add them to mcp/.env or pass them as environment variables.");
  process.exit(1);
}

const dataPath = path.join(mcpRoot, "data", "skills.json");
const downloadsPath = path.join(mcpRoot, "data", "downloads");
if (!existsSync(dataPath) || !existsSync(downloadsPath)) {
  console.error("Local snapshot missing. Run `npm run snapshot` inside mcp/ first.");
  process.exit(1);
}

const payload = JSON.parse(readFileSync(dataPath, "utf8"));
const skills = Array.isArray(payload) ? payload : payload.skills;
if (!Array.isArray(skills)) {
  console.error("data/skills.json is not a valid skill catalog.");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function cleanText(value) {
  if (typeof value === "string") return value.toWellFormed().replace(/\u0000/g, "");
  if (Array.isArray(value)) return value.map(cleanText);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, cleanText(item)]));
  }
  return value;
}

const NOISE_TAGS = new Set([
  "affaan",
  "ecc",
  "davila7",
  "alirezarezvani",
  "koolamusic",
  "claudefiles",
  "poteto",
  "noodle",
  "baoyu",
  "hunt",
  "boraoztunc",
  "backnotprop",
  "cafe3310",
  "cc10x",
  "gstack",
  "pstack",
  "hyperframes",
  "skills",
  "skill",
]);

const TAG_STOPWORDS = new Set([
  "to",
  "and",
  "it",
  "on",
  "with",
  "from",
  "for",
  "the",
  "a",
  "an",
  "of",
  "in",
  "at",
  "by",
  "or",
  "if",
  "is",
  "as",
  "be",
  "add",
  "new",
  "first",
  "better",
  "short",
  "run",
  "use",
]);

function cleanTags(tags) {
  if (!Array.isArray(tags)) return [];
  const seen = new Set();
  return tags
    .map((tag) => String(tag).trim().toLowerCase())
    .filter((tag) => tag.length > 0 && !NOISE_TAGS.has(tag) && !TAG_STOPWORDS.has(tag))
    .filter((tag) => {
      if (seen.has(tag)) return false;
      seen.add(tag);
      return true;
    })
    .slice(0, 8);
}

const rows = skills.map((skill) => {
  const slug = String(skill.slug);
  const contentPath = path.join(downloadsPath, `${slug}.md`);
  const content = existsSync(contentPath) ? readFileSync(contentPath, "utf8") : "";
  return cleanText({
    id: String(skill.id ?? slug),
    slug,
    name: String(skill.name ?? slug),
    summary: String(skill.summary ?? ""),
    description: String(skill.description ?? ""),
    category: String(skill.category ?? "other"),
    domain: String(skill.domain ?? "Other"),
    niche: skill.niche ? String(skill.niche) : null,
    tags: cleanTags(skill.tags),
    link: skill.link ? String(skill.link) : null,
    install_command: skill.installCommand ? String(skill.installCommand) : null,
    has_full_skill: Boolean(skill.hasFullSkill),
    content_status: String(skill.contentStatus ?? (skill.hasFullSkill ? "downloaded" : "catalog-only")),
    download_url: skill.downloadUrl ? String(skill.downloadUrl) : `/skill-downloads/${slug}.md`,
    content,
    published: true,
    updated_at: new Date().toISOString(),
  });
});

const BATCH_SIZE = 100;
let written = 0;
for (let index = 0; index < rows.length; index += BATCH_SIZE) {
  const batch = rows.slice(index, index + BATCH_SIZE);
  const { error } = await supabase.from("palette_skills").upsert(batch, { onConflict: "slug" });
  if (error) {
    console.error(`Supabase upsert failed at batch ${index / BATCH_SIZE + 1}:`, error.message.slice(0, 300));
    process.exit(1);
  }
  written += batch.length;
  console.log(`Synced ${written}/${rows.length} skills`);
}
console.log(`Done. ${rows.length} skills are now available to Palette MCP.`);
