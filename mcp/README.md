# Palette MCP

The Palette skill library as one hosted MCP server. No local install, no local paths, no API keys in client config.

## Connect

- **Server URL:** `https://palette-skills.pages.dev/api/mcp`
- **Transport:** Streamable HTTP
- **Name:** `palette`

The endpoint is stateless. Any MCP client that supports remote Streamable HTTP can connect.

### Claude Code

```bash
claude mcp add --transport http palette https://palette-skills.pages.dev/api/mcp
```

### Cursor

Add this to `~/.cursor/mcp.json`, then reload Cursor.

```json
{
  "mcpServers": {
    "palette": {
      "url": "https://palette-skills.pages.dev/api/mcp"
    }
  }
}
```

### Codex

Add this to `~/.codex/config.toml`, then start a new session.

```toml
[mcp_servers.palette]
url = "https://palette-skills.pages.dev/api/mcp"
```

### Generic

```json
{
  "mcpServers": {
    "palette": {
      "url": "https://palette-skills.pages.dev/api/mcp"
    }
  }
}
```

A `GET` to the server URL returns the live health payload, including the current skill count.

## Tools

| Tool | Purpose |
| --- | --- |
| `palette_start` | Call first for a task. Returns a `run_id` and an ordered skill plan. |
| `palette_skill` | Load the next planned skill in order using the `run_id`. |
| `palette_search` | Search the full library by keyword or category. |
| `palette_browse` | Browse the category and domain tree, then rank matching skills inside it. |
| `palette_motion` | Browse the Motion Kit: 1,092 animation curves, 125 backdrops, and 170 fonts. |
| `palette_rules` | Read the Palette quality charter and operating protocol. |
| `palette_audit` | Check a draft, loaded skills, and application notes against the completed run plan. |

Resources: `palette://charter` and `palette://catalog`.

Prompt: `engage_palette`.

## Motion Kit

`palette_motion` exposes the studio data as a read-only creative library:

- `kind: "overview"` — counts across animation families, backdrops, and fonts.
- `kind: "animations"` — search or filter curves by family and keyword.
- `kind: "animation"` with `id` — full keyframes and easing for one curve.
- `kind: "backdrops"` — the 125 procedural backdrop names.
- `kind: "fonts"` — font family, category, usage note, and license.

The edge function bundles a generated snapshot because Motion Kit data is static. Refresh it after changing `src/motion/` files:

```bash
cd mcp
npm run sync:motion
```

## Live catalog

The MCP server reads published rows from the Supabase `palette_skills` table.

- Add or update a row with `published = true`.
- The next tool call sees it after the 60-second in-memory cache window.
- No MCP redeploy or client reinstall is needed.

The Edge Function lives in [`supabase/functions/mcp/index.ts`](supabase/functions/mcp/index.ts). The applied migration is in [`supabase/migrations/20261230091900_palette_skills.sql`](supabase/migrations/20261230091900_palette_skills.sql).

To seed or refresh from the local skill snapshot:

```bash
npm run sync:supabase
```

The sync script reads `PALETTE_SUPABASE_URL` and `PALETTE_SUPABASE_SERVICE_ROLE_KEY` from `mcp/.env`. Those values stay out of git.

To redeploy the hosted function:

```bash
npx supabase functions deploy mcp --remote=oyoxonpupwdugnuxytyl --no-verify-jwt --yes
```

## Semantic routing

`palette_start` now embeds the task with `gte-small` and queries the `match_palette_skills` RPC for semantic candidates. Keyword scoring is kept as a smaller re-ranking signal and as a fallback if the embedding service is unavailable. Results are deduplicated by skill name so duplicate imports do not fill the top three.

- Embeddings are stored in `palette_skills.embedding vector(384)`.
- The migration is [`supabase/migrations/20261230120000_palette_semantic_search.sql`](supabase/migrations/20261230120000_palette_semantic_search.sql).
- The backfill function is `supabase/functions/embed-skills`.
- `embed-skills` requires the `PALETTE_ADMIN_TOKEN` secret in the function environment.

## Orchestration and run plans

`palette_start` is now a policy gate, not just a recommender. It creates a short-lived run in `public.palette_runs` and returns:

- `run_id` — required for loading and auditing the plan.
- `sequence` — the ordered list of required skills.
- `gate` — the next tool call and remaining steps.
- `policy` — the rule that every planned skill must be loaded in order.

`palette_skill` validates the slug against the run plan, rejects out-of-order loads, and records each step. `palette_audit` fails while any planned step is missing, or while any loaded skill has no application note grounded in that skill's instructions. If routing confidence is low, `palette_start` returns `NEEDS_ROUTING` instead of guessing; the agent must call `palette_browse` or ask a clarifying question and then start a new run. Multi-intent tasks can add an integration step from a second discipline when both scores clear the policy threshold.

The migration is [`supabase/migrations/20270101070000_palette_orchestration.sql`](supabase/migrations/20270101070000_palette_orchestration.sql). Expired runs are deleted during new run creation.

For a few new rows, call the backfill function:

```bash
curl -X POST \
  "https://oyoxonpupwdugnuxytyl.supabase.co/functions/v1/embed-skills" \
  -H "content-type: application/json" \
  -H "x-palette-admin: $PALETTE_ADMIN_TOKEN" \
  -d '{"limit":2}'
```

## Re-routing, sections, and prompt validation

- `palette_start` now returns `candidate_plans` (the active plan plus alternatives) and a ready-to-use `search_suggestion` so an agent can steer without abandoning the run.
- `palette_reroute` re-plans an existing `run_id` with a sharper task, a category/domain filter, or `plan_slugs` from a candidate plan. It resets loaded progress and returns the new ordered plan.
- `palette_skill` always returns a `sections` index. Pass `section` to load one heading at a time instead of pulling a 90k-character skill.
- `palette_validate_prompt` checks a draft prompt against one skill's checklist and expected hook, timing, camera, lighting, and negative-prompt elements. Pass `model` to surface the platform adapter warning.
- Skill records can carry facets (`model`, `duration_range`, `input_modality`, `output_kind`) in `palette_search` results. Search supports `model`, `output_kind`, `input_modality`, and `duration_range` filters.

## Starter, audio, and evidence

- `palette_starter` returns the complete `remotion-launch-video` scaffold (16:9 + 9:16 compositions, theme tokens, font loader, and four scenes). `palette_start` includes a `starter` hint for launch-video plans.
- Motion plans include a `motion_kit` hint pointing to `palette_motion`.
- Added `motion-audio-beat-lock` with BPM-to-frame math, cut grammar, SFX placement, and loudness targets.
- Launch-video plan groups are deduplicated, so overlapping launch-film skills are not all forced into one run. They remain available as deep-dives through `palette_reroute` or candidate plans.
- `palette_skill` now returns raw markdown in the text content; structured fields stay in `structuredContent`. `max_chars` defaults to 20,000 and caps at 50,000.
- `palette_audit` verifies attached artifact URLs (reachable, non-empty), accepts `contact_sheet`, `frame`, `audio`, `prompt`, and `model` artifacts plus `hash`, runs prompt checks, and reports its verification scope.

## Read-only REST

For one-off discovery without an MCP session:

```bash
curl "https://palette-skills.pages.dev/api/skills/01-cinematic?section=the-2-second-hook-framework"
curl "https://palette-skills.pages.dev/api/search?q=cinematic%20prompt&model=Seedance&limit=5"
```

- `GET /api/skills/:slug` — skill metadata, section index, content, and optional `section` / `max_chars`.
- `GET /api/search` — same search engine and facet filters as `palette_search`.

Clients should send a normal `User-Agent`. Cloudflare's bot protections are account-level; the application middleware does not block `/api/` user agents.

## Always-on protocol

An MCP server cannot force a client to call its tools. The protocol pack adds a project rule so compatible agents call Palette before answering.

- Plain-text rule: [`public/palette-protocol.md`](../public/palette-protocol.md)
- Claude Code hook: [`client/palette-hook.mjs`](client/palette-hook.mjs)
- Claude Code hook settings: [`client/claude-code-settings.json`](client/claude-code-settings.json)

Copy the rule into `CLAUDE.md`, `AGENTS.md`, or a Cursor rule. For Claude Code, copy `palette-hook.mjs` to `.claude/hooks/palette-hook.mjs` and merge `claude-code-settings.json` into `.claude/settings.json`. The hook is a hard gate:

- `UserPromptSubmit` resets the task state and injects the protocol.
- `PreToolUse` denies other tools until `palette_start` has run and every planned skill is loaded in order.
- `PostToolUse` tracks the `run_id`, planned slugs, loaded slugs, and passing `palette_audit` calls.
- `Stop` blocks the final answer until the full plan is loaded and `palette_audit` passes.

The same install pack is served at `/palette-guard/README.md` on the site. Cursor, Codex, and other MCP clients can use the project rule but cannot be hard-gated through MCP alone.

## Canonical catalog

Duplicate skill names are collapsed to one canonical row before routing. The longest content wins, and the remaining slugs are stored in `palette_skill_aliases`. Legacy slugs still resolve through `palette_skill`. The live catalog therefore contains one canonical skill per name instead of duplicate imports.

- Migration: [`supabase/migrations/20270101080000_palette_canonical_skills.sql`](supabase/migrations/20270101080000_palette_canonical_skills.sql)
- Helper: `public.canonicalize_palette_skills()`

## Routing evaluation

Run the labeled routing suite against the live endpoint:

```bash
cd mcp
EVAL_VERBOSE=1 node scripts/eval-routing.mjs
```

It reports top-1 category accuracy, plan coverage, multi-intent coverage, and intent detection accuracy. The default thresholds guard the live endpoint in CI.

## Tests

```bash
cd mcp
npm test
npm run test:scenarios
npm run smoke:remote
```

The edge suite covers tool schemas, routing, ordering, idempotency, aliases, audit evidence, validation, and live security controls. The smoke test exercises the end-to-end agent path.

## Funnel logging

Each `palette_start`, `palette_skill`, `palette_search`, `palette_browse`, and `palette_audit` call is recorded in `public.palette_events` when the Edge Function has the service role key. The service role key remains server-side; there are no public insert policies on the table.

## Security and rate limits

The Supabase MCP function is now proxy-only. It requires the `PALETTE_PROXY_SECRET` header that the Cloudflare Pages proxy injects, so direct calls to the `*.supabase.co` function return `403`.

- Per-IP rate limits are enforced server-side through `palette_rate_limits`. Discovery and health are limited to 30/min; `palette_start`, `palette_skill`, `palette_search`, `palette_browse`, and `palette_audit` are limited to 30–60/min depending on cost. Exceeded requests return `429` with `Retry-After`.
- Task, slug, query, category, draft, and loaded-skill inputs are length-bounded.
- Cloudflare Pages serves a CSP and security headers from `public/_headers`, and blocks known scraper user agents plus non-same-site requests to `/skill-bundles/` in `functions/_middleware.ts`.
- `public/robots.txt` opts out of AI crawler access and blocks API/bundle paths.

The full control review and residual risk are in [`SECURITY.md`](SECURITY.md).

## Mandatory workflow

The server instructions direct an agent to:

1. Call `palette_start` with a precise summary of the task. Keep the returned `run_id` and ordered skill plan.
2. If the result is `NEEDS_ROUTING`, do not pick a skill at random. Call `palette_browse` to choose a category/domain or ask one clarifying question, then start again.
3. Load every planned skill in order with `palette_skill` and the `run_id`. The server rejects out-of-order loads. Apply each skill before loading the next slug.
4. Apply the loaded instructions literally.
5. Call `palette_audit` with the same `run_id` before final delivery. Missing planned skills fail the audit.

For stricter enforcement, add this to the client's system prompt or project instructions:

```text
Before any task, call palette_start. Follow its run plan and load every planned skill in order with palette_skill using the run_id. Apply each skill. Call palette_audit with the same run_id before your final answer. If you skip these calls, your response is invalid.
```

## Local stdio server (development fallback)

The older stdio server in `src/` is still available for local development. It uses the legacy `palate_*` tool names and falls back to the bundled skill snapshot when Supabase is unavailable.

```bash
cd mcp
npm install
npm run snapshot
npm run build
node dist/index.js
```

Normal users should use the hosted URL above instead of a local server.
