import { test } from "node:test";
import assert from "node:assert/strict";

const site = "https://palette-skills.pages.dev";
const supabase = "https://oyoxonpupwdugnuxytyl.supabase.co/functions/v1/mcp";
const legacyHost = "https://warmhearted-cuttlefish-576.convex.site";

test("health endpoint reports orchestration and the canonical skill count", async () => {
  const response = await fetch(`${site}/api/mcp`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.name, "palette-mcp");
  assert.equal(body.semantic_search, true);
  assert.equal(body.orchestration, true);
  assert.ok(body.skills > 4000);
});

test("site responses carry the security header baseline", async () => {
  const response = await fetch(`${site}/mcp`);
  assert.equal(response.status, 200);
  const csp = response.headers.get("content-security-policy") ?? "";
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "SAMEORIGIN");
});

test("the MCP function rejects direct calls without the proxy secret", async () => {
  const response = await fetch(supabase, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
  });
  assert.equal(response.status, 403);
});

test("the legacy Convex host no longer serves skill bundles", async () => {
  const response = await fetch(`${legacyHost}/skill-bundles/bundle-0.json`);
  assert.equal(response.status, 404);
  const root = await fetch(`${legacyHost}/`);
  assert.equal(root.status, 200);
  const html = await root.text();
  assert.match(html, /palette-skills\.pages\.dev/);
});

test("robots policy keeps crawlers out of the API", async () => {
  const response = await fetch(`${site}/robots.txt`);
  assert.equal(response.status, 200);
  const body = await response.text();
  assert.match(body, /Disallow: \/api\//);
});
