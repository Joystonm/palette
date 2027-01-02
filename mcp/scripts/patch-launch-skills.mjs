import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const mcpRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(mcpRoot, ".env");
if (existsSync(envPath)) {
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

const supabase = createClient(
  process.env.PALATE_SUPABASE_URL || process.env.SUPABASE_URL,
  process.env.PALATE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const portableNote = `> **Portable execution (MCP-safe):** this skill may mention companion scripts, model roles, or local reference files that are not present in every caller. Use the craft workflow directly. If a named script or model endpoint is unavailable: (1) fetch the Palette Remotion starter with \`palette_starter\` (id \`remotion-launch-video\`), or use your own project folder; (2) use one strong coding model for all build/render work; (3) review sampled frames or a contact sheet and iterate. State the substitution and keep going rather than stalling on a missing optional tool.`;

const patches = {
  "product-launch-video": (content) => content
    .replace(
      "This repo ships with a minimal Remotion scaffold. Start from `src/LaunchVideo.tsx` and customize:",
      "Fetch the Palette Remotion starter with `palette_starter` (id: `remotion-launch-video`) and write its files into a new project folder. Start from `src/LaunchVideo.tsx` and customize:",
    )
    .replace("- This repo cloned and `npm install` run", "- The Palette Remotion starter (`palette_starter`, id: `remotion-launch-video`) written to a folder, with `npm install` run")
    .replace("npm run studio", "npm run start"),
  "launch-film": (content) => {
    const marker = "# Launch Film";
    return content.includes("Portable execution (MCP-safe)")
      ? content
      : content.replace(marker, `${marker}\n\n${portableNote}`);
  },
  "product-film": (content) => {
    const marker = "# Product film";
    return content.includes("Portable execution (MCP-safe)")
      ? content
      : content.replace(marker, `${marker}\n\n${portableNote}`);
  },
};

let changed = 0;
for (const [slug, patch] of Object.entries(patches)) {
  const { data, error } = await supabase.from("palette_skills").select("content").eq("slug", slug).maybeSingle();
  if (error) throw new Error(`${slug}: ${error.message}`);
  if (!data?.content) {
    console.log(`skip ${slug}: no content`);
    continue;
  }
  const next = patch(data.content);
  if (next === data.content) {
    console.log(`unchanged ${slug}`);
    continue;
  }
  const { error: updateError } = await supabase
    .from("palette_skills")
    .update({ content: next, updated_at: new Date().toISOString() })
    .eq("slug", slug);
  if (updateError) throw new Error(`${slug}: ${updateError.message}`);
  changed += 1;
  console.log(`patched ${slug}`);
}
console.log(`Patched ${changed} launch skills.`);
