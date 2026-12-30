import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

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

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? Deno.env.get("PALATE_SUPABASE_URL");
const serviceKey =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  Deno.env.get("PALATE_SUPABASE_SERVICE_ROLE_KEY");

if (!supabaseUrl || !serviceKey) {
  throw new Error("embed-skills needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const model = new Supabase.ai.Session("gte-small");
const adminToken = Deno.env.get("PALETTE_ADMIN_TOKEN");

type SkillRow = {
  id: string;
  slug: string;
  name: string;
  summary: string | null;
  description: string | null;
  category: string | null;
  domain: string | null;
  niche: string | null;
  tags: string[] | null;
};

function documentFor(row: SkillRow): string {
  return [
    `Skill: ${row.name}`,
    row.summary ? `Summary: ${row.summary}` : "",
    row.description ? `Description: ${row.description}` : "",
    row.category ? `Category: ${row.category}` : "",
    row.domain ? `Domain: ${row.domain}` : "",
    row.niche ? `Niche: ${row.niche}` : "",
    row.tags?.length ? `Tags: ${row.tags.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return json({ error: "Use POST to embed the next batch." }, 405);
  }

  if (!adminToken || request.headers.get("x-palette-admin") !== adminToken) {
    return json({ error: "Unauthorized" }, 401);
  }

  let requestedLimit = 2;
  let requestedSlugs: string[] = [];
  try {
    const payload = (await request.json()) as { limit?: number; slugs?: unknown };
    if (Number.isFinite(payload?.limit)) requestedLimit = Number(payload.limit);
    if (Array.isArray(payload?.slugs)) requestedSlugs = payload.slugs.map(String);
  } catch {
    // An empty body is fine; use the default batch size.
  }
  const limit = Math.min(Math.max(requestedLimit, 1), 3);

  let query = supabase
    .from("palette_skills")
    .select("id,slug,name,summary,description,category,domain,niche,tags")
    .is("embedding", null);
  query = requestedSlugs.length
    ? query.in("slug", requestedSlugs.slice(0, limit))
    : query.order("slug").limit(limit);
  const { data, error } = await query;

  if (error) return json({ error: error.message }, 500);

  const rows = (data ?? []) as SkillRow[];
  let processed = 0;
  const failures: { slug: string; error: string }[] = [];

  for (const row of rows) {
    try {
      const output = await model.run(documentFor(row), { mean_pool: true, normalize: true });
      const embedding = Array.from(output);
      if (embedding.length !== 384) {
        throw new Error(`Expected 384 dimensions, got ${embedding.length}.`);
      }
      const { error: updateError } = await supabase
        .from("palette_skills")
        .update({ embedding })
        .eq("id", row.id);
      if (updateError) throw new Error(updateError.message);
      processed += 1;
    } catch (embedError) {
      failures.push({
        slug: row.slug,
        error: embedError instanceof Error ? embedError.message : String(embedError),
      });
    }
  }

  const { count } = await supabase
    .from("palette_skills")
    .select("id", { count: "exact", head: true })
    .is("embedding", null);

  return json({
    processed,
    failed: failures.length,
    failures: failures.slice(0, 5),
    remaining: count ?? null,
  });
});
