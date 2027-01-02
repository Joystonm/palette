import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const mcpRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(mcpRoot, "..");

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
  process.env.PALATE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) throw new Error("Missing Supabase URL or service role key in mcp/.env.");

const skills = [
  {
    slug: "motion-lower-thirds",
    name: "Motion Lower Thirds",
    summary: "Design and animate lower thirds that identify speakers cleanly and pace themselves with speech.",
    description: "A compact layout and motion system for interview, demo, podcast, and social-video lower thirds, including timing curves, Canvas 2D fallback, and safe-zone checks.",
    tags: ["motion", "graphics", "lower-thirds", "video", "overlay", "ident", "canvas-2d"],
  },
  {
    slug: "motion-title-cards",
    name: "Motion Title Cards",
    summary: "Build title cards and openers as a three-beat shot: frame, reveal, hold.",
    description: "A practical system for episode openers, section titles, brand reveals, and social-video title cards with timing, hierarchy, and composition rules.",
    tags: ["motion", "graphics", "title-cards", "video", "opener", "kinetic-type", "canvas-2d"],
  },
  {
    slug: "motion-video-callouts",
    name: "Motion Video Callouts",
    summary: "Design callouts and annotations that point to a feature without covering it.",
    description: "A motion and layout system for tutorial and product-demo callouts with leader lines, spotlight cards, rail chips, sequencing, and Canvas 2D fallback.",
    tags: ["motion", "graphics", "callouts", "video", "tutorial", "annotation", "canvas-2d"],
  },
  {
    slug: "motion-video-overlays",
    name: "Motion Video Overlays",
    summary: "Build cohesive overlay systems for talking-head footage, product demos, and social explainers.",
    description: "A repeatable visual language for stat cards, chapter markers, progress rails, speaker idents, and overlay timing that stays consistent across an edit.",
    tags: ["motion", "graphics", "overlays", "video", "data", "video-overlays", "canvas-2d"],
  },
  {
    slug: "motion-cursor-click-graphics",
    name: "Motion Cursor and Click Graphics",
    summary: "Make clicks, drags, and keyboard actions obvious in screen recordings.",
    description: "A cursor and click-graphic kit for software demos with pulse timing, selection boxes, drag trails, keyboard chips, and Canvas 2D rendering guidance.",
    tags: ["motion", "graphics", "cursor", "clicks", "screen-recording", "video", "canvas-2d"],
  },
  {
    slug: "motion-kinetic-type",
    name: "Motion Kinetic Type",
    summary: "Animate typography for title sequences, social video, ads, and sound-off explainers.",
    description: "A reading-first approach to kinetic typography: line breaks, timing, emphasis, composition, and one-motion-idea rules for video and social.",
    tags: ["motion", "graphics", "kinetic-type", "typography", "video", "titles", "canvas-2d"],
  },
  {
    slug: "motion-audio-beat-lock",
    name: "Motion Audio Beat Lock",
    summary: "Lock a video edit to a music bed with a real BPM-to-frame grid, SFX placement, and audio checks.",
    description: "A practical beat-lock system for video: BPM-to-frame math, cut grammar, music sourcing including model-generative audio, SFX on cuts, loudness targets, and a deliverable beat map.",
    tags: ["motion", "audio", "beat-lock", "bpm", "sound", "sfx", "music", "video", "gmi-cloud"],
  },
  {
    slug: "motion-canvas-2d-fallback",
    name: "Motion Canvas 2D Fallback",
    summary: "Downgrade procedural motion to Canvas 2D with clear performance budgets.",
    description: "A decision guide and performance contract for Canvas 2D motion: when to skip WebGL, DPR caps, offscreen loops, thumbnail strategy, reduced-motion stills, and Palette colour discipline.",
    tags: ["motion", "performance", "canvas-2d", "webgl", "fallback", "procedural-backgrounds"],
  },
].map((skill) => {
  const contentPath = path.join(repoRoot, "skills/downloads", `${skill.slug}.md`);
  const content = readFileSync(contentPath, "utf8");
  return {
    id: skill.slug,
    slug: skill.slug,
    name: skill.name,
    summary: skill.summary,
    description: skill.description,
    category: "video",
    domain: "Motion Graphics",
    niche: "Motion Graphics",
    tags: skill.tags,
    link: null,
    install_command: null,
    has_full_skill: true,
    content_status: "downloaded",
    download_url: `/skill-downloads/${skill.slug}.md`,
    content,
    published: true,
    updated_at: new Date().toISOString(),
  };
});

const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const { error } = await supabase.from("palette_skills").upsert(skills, { onConflict: "slug" });
if (error) {
  console.error("Failed to publish motion skills:", error.message);
  process.exit(1);
}
console.log(`Published ${skills.length} Palette motion-graphics skills.`);
