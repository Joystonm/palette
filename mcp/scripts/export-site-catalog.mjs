import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(join(dirname(fileURLToPath(import.meta.url)), "../.env"));
} catch {
  // Environment variables may already be present.
}

const url = process.env.PALATE_SUPABASE_URL;
const key = process.env.PALATE_SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  throw new Error("Set PALATE_SUPABASE_URL and PALATE_SUPABASE_SERVICE_ROLE_KEY before exporting.");
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");
const dataDir = join(repoRoot, "src/data");
const bundleDir = join(repoRoot, "public/skill-bundles");

const rows = [];
for (let from = 0; ; from += 1000) {
  const { data, error } = await supabase
    .from("palette_skills")
    .select(
      "id,slug,name,summary,description,category,domain,niche,tags,link,install_command,has_full_skill,content_status,content,published",
    )
    .eq("published", true)
    .order("slug", { ascending: true })
    .range(from, from + 999);
  if (error) throw new Error(error.message);
  rows.push(...(data ?? []));
  if ((data ?? []).length < 1000) break;
}

const categoryLabels = {
  code: "Code",
  design: "Design",
  video: "Motion",
  writing: "Writing",
  research: "Research",
  security: "Security",
  workflow: "Workflow",
};
const categoryOrder = ["design", "video", "code", "workflow", "research", "security", "writing"];
const categoryCounts = new Map();
const bundles = [];
const bundleSize = 100;

const skills = rows.map((row, index) => {
  const bundle = Math.floor(index / bundleSize);
  if (!bundles[bundle]) bundles[bundle] = {};
  bundles[bundle][row.slug] = String(row.content ?? "");
  categoryCounts.set(row.category, (categoryCounts.get(row.category) ?? 0) + 1);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    summary: row.summary ?? "",
    description: row.description ?? row.summary ?? "",
    category: row.category,
    domain: row.domain,
    niche: row.niche,
    link: row.link,
    installCommand: row.install_command,
    tags: Array.isArray(row.tags) ? row.tags : [],
    hasFullSkill: Boolean(row.has_full_skill),
    contentStatus: row.content_status ?? (row.has_full_skill ? "downloaded" : "catalog-only"),
    bundle,
  };
});

rmSync(bundleDir, { recursive: true, force: true });
mkdirSync(bundleDir, { recursive: true });
for (const [index, bundle] of bundles.entries()) {
  writeFileSync(join(bundleDir, `bundle-${index}.json`), JSON.stringify(bundle));
}

const categories = [
  { id: "all", label: "All skills", count: skills.length },
  ...categoryOrder
    .filter((id) => categoryCounts.has(id))
    .map((id) => ({ id, label: categoryLabels[id], count: categoryCounts.get(id) })),
];

writeFileSync(
  join(dataDir, "skills.json"),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      attribution: "A curated skill collection for Palette. Each skill remains the work of its creator.",
      totals: { all: skills.length, withFullSkill: skills.filter((skill) => skill.hasFullSkill).length },
      categories,
      skills,
    },
    null,
    2,
  ),
);

console.log(`Exported ${skills.length} canonical skills across ${bundles.length} bundles.`);
