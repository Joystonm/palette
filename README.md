# Palette

**Agents with taste, not just output.**

[![Live site](https://img.shields.io/badge/live-palette--skills.pages.dev-e24a2a?style=for-the-badge)](https://palette-skills.pages.dev)
[![Remote MCP](https://img.shields.io/badge/MCP-palette--skills.pages.dev%2Fapi%2Fmcp-24231f?style=for-the-badge)](https://palette-skills.pages.dev/api/mcp)
[![Skills](https://img.shields.io/badge/catalog-4%2C100%2B%20unique%20skills-4f7c51?style=for-the-badge)](https://palette-skills.pages.dev/skills)

Every model can generate something. Palette makes it generate the right thing.

Palette is a quality layer for AI agents. It routes each task through a curated body of practical skill, creates an explicit plan, enforces that the right instructions are loaded before work begins, and verifies the result before delivery. Instead of a blank prompt and a default answer, the agent works from a chosen method, a clear quality bar, and a repeatable process.

Under the hood, Palette combines a live semantic skill catalog, hierarchical category and domain discovery, stateful run orchestration, and a verification protocol. Developers can connect through a hosted MCP endpoint, embed the workflow with the SDK, or enforce it in Claude Code with the guard hook.

## Why Palette

A large skill catalog is only useful if an agent finds the right skill and actually uses it. Palette solves both problems.

- **Routing** — semantic search, intent inference, and a category/domain hierarchy turn a task into a short, relevant skill plan.
- **Orchestration** — `palette_start` creates a run with a `run_id` and an ordered plan. `palette_skill` validates the next step and records it. There is no silent browsing through thousands of near-duplicate entries.
- **Multi-discipline routing** — when a task spans two areas, the plan can add an integration step from a second category without losing the primary route.
- **Verification** — `palette_audit` refuses to pass while a planned skill is missing or an application note cannot be tied back to the skill's instructions, so the protocol is checked by the server rather than left to the model's discretion.
- **Guardrails** — the Claude Code hook blocks other tools until the plan is loaded and blocks the final reply until the audit passes.
- **Low-confidence handling** — when the route is unclear, Palette returns `NEEDS_ROUTING` instead of guessing. The agent must browse the hierarchy or ask a clarifying question first.

The result is a repeatable workflow:

1. Route the task.
2. Negotiate the category and domain when the task is ambiguous.
3. Load one skill at a time.
4. Apply the instructions.
5. Audit the result.

## Architecture

```mermaid
flowchart LR
  Task[Agent task] --> Start[palette_start]
  Start --> Confidence{Route confidence}
  Confidence -->|high| Plan[Create run plan]
  Confidence -->|low| Route[NEEDS_ROUTING]
  Route --> Browse[palette_browse / clarifying question]
  Browse --> Start
  Plan --> Step1[palette_skill: step 1]
  Step1 --> Step2[palette_skill: step 2 ...]
  Step2 --> Audit[palette_audit]
  Audit -->|passed| Deliver[Agent delivers work]
  Audit -->|missing skills| Step1
```

The hosted MCP server is the control plane: it owns the skill catalog, semantic routing, run state, and protocol validation. The Cloudflare Pages function is the public endpoint and proxy. The React site documents and indexes the catalog. The SDK embeds the same protocol in application code.

## Live services

| Service | URL |
| --- | --- |
| Website | https://palette-skills.pages.dev |
| Remote MCP | `https://palette-skills.pages.dev/api/mcp` |
| Convex deployment | https://warmhearted-cuttlefish-576.convex.site |

The MCP endpoint is public and requires no local installation or API key.

## Quick start

### Connect an agent

Claude Code:

```bash
claude mcp add --transport http palette https://palette-skills.pages.dev/api/mcp
```

Cursor (`~/.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "palette": {
      "url": "https://palette-skills.pages.dev/api/mcp"
    }
  }
}
```

Codex (`~/.codex/config.toml`):

```toml
[mcp_servers.palette]
url = "https://palette-skills.pages.dev/api/mcp"
```

Restart the client after adding the server. The agent then sees six tools:

| Tool | Purpose |
| --- | --- |
| `palette_start` | Route a task and create a stateful run plan. Returns a `run_id`, ordered skills, and the next gate. |
| `palette_skill` | Load the next planned skill in order with its full instructions. |
| `palette_search` | Search the catalog by semantic similarity, keyword, category, or domain. |
| `palette_browse` | Inspect the category/domain hierarchy and rank skills inside it. |
| `palette_rules` | Read the Palette quality charter. |
| `palette_audit` | Verify that every planned skill was loaded before delivery. |

### Use the SDK

The SDK is the Palette-first wrapper for applications that control their own model call:

```bash
npm install ./sdk
```

```js
import { Palette } from "palette-skill-sdk";

const palette = new Palette();

const { result, audit } = await palette.run(
  "Design a bold editorial landing page for a creative education platform",
  ({ messages }) => callYourModel(messages),
  { intent: "design", maxSkills: 3 },
);

console.log(audit.passed, audit.status);
```

`run()` carries the `run_id` through the whole lifecycle: it starts the plan, loads every planned skill in order, injects the instructions into the system context, and audits the result afterward. See [`sdk/README.md`](sdk/README.md) for the full API.

### Run the site locally

Requires Node.js 20+.

```bash
npm install
npm run dev
```

The local site runs at `http://127.0.0.1:5173`.

```bash
npm run build     # typecheck and production build
npm run preview   # serve the production build
```

## Motion kit

The site also hosts the Papergrid Motion Kit at `/motion-kit` — a Palette-native studio for previewing the 1,092 original curves, 125 procedural backgrounds, and 170 free fonts. It uses Palette's page shell, typography, and palette rather than a separate microsite.

## How a run works

`palette_start` returns a high-confidence plan as a concrete contract:

```json
{
  "status": "PLAN_READY",
  "run_id": "0f3e2a5c-7b27-4e5a-9e73-0d2c1d1e9a11",
  "sequence": [
    { "step": 1, "slug": "design-neoclassical-pages", "status": "pending" },
    { "step": 2, "slug": "split-layout-technical", "status": "pending" }
  ],
  "gate": {
    "status": "awaiting_skill_load",
    "next_step": { "step": 1, "slug": "design-neoclassical-pages" },
    "next_call": {
      "tool": "palette_skill",
      "arguments": {
        "run_id": "0f3e2a5c-7b27-4e5a-9e73-0d2c1d1e9a11",
        "slug": "design-neoclassical-pages"
      }
    }
  }
}
```

The server rejects out-of-order loads, records each committed skill in `palette_runs`, and returns the next gate on every response. `palette_audit` only passes when every required step has been loaded and each loaded skill has an application note grounded in that skill's instructions.

If the task is too vague to route safely, `palette_start` returns `NEEDS_ROUTING`. The agent must call `palette_browse` or ask one clarifying question, then start a new run with a category, domain, or sharper description.

## Skill catalog

The live catalog currently contains **4,100+ canonical skills** across seven top-level categories. Duplicate imports are resolved to one canonical slug, with legacy slugs retained as aliases:

| Category | Domains |
| --- | --- |
| Code | Frontend, Backend, Game Dev |
| Workflow | Automation Tools |
| Research | Research, Finance |
| Security | Security |
| Design | Design, Game Dev, Frontend |
| Writing | Writing, Social Media |
| Motion & Video | Motion Graphics, Social Media |

Catalog data lives in Supabase and is served live through the MCP server. New skills become available without redeploying the MCP function or reinstalling clients. Use `palette_browse` to inspect the current hierarchy.

## Always-on enforcement

An MCP server cannot force an arbitrary client to call its tools. Palette provides two enforcement paths.

- **Claude Code hook** — installs hooks that block other tools until the plan is loaded, track `run_id` and loaded skills, and block the final reply until `palette_audit` passes. Files: [`mcp/client/palette-hook.mjs`](mcp/client/palette-hook.mjs) and [`mcp/client/claude-code-settings.json`](mcp/client/claude-code-settings.json).
- **SDK** — controls the model loop directly, so skill loading happens before the model call and auditing happens before the result is returned.

The protocol pack is also available at [`/palette-guard/`](https://palette-skills.pages.dev/palette-guard/README.md) and [`/palette-protocol.md`](https://palette-skills.pages.dev/palette-protocol.md).

## Security

Palette is a public catalog with server-side abuse controls:

- The Supabase MCP function is proxy-only and rejects direct requests without the Cloudflare proxy secret.
- Per-IP rate limits are enforced in Supabase; excess requests receive `429` with `Retry-After`.
- Tool inputs are length-bounded and validated with Zod.
- Cloudflare Pages applies a Content Security Policy and security headers from [`public/_headers`](public/_headers).
- Scraper user agents are blocked, and skill bundles require same-site access.
- `robots.txt` opts out of AI crawler access and blocks API and bundle paths.

The full review and residual risk are documented in [`mcp/SECURITY.md`](mcp/SECURITY.md).

## Deployment

### Cloudflare Pages

```bash
npm run build
npx wrangler pages deploy dist --project-name palette-skills --branch main
```

The Pages project hosts the site, the MCP proxy at `/api/mcp`, and the guard files at `/palette-guard/`.

### Supabase Edge Function

```bash
cd mcp
npx supabase functions deploy mcp --remote=oyoxonpupwdugnuxytyl --no-verify-jwt --yes
```

The function requires `PALATE_SUPABASE_URL`, `PALATE_SUPABASE_ANON_KEY`, `PALATE_SUPABASE_SERVICE_ROLE_KEY`, and `PALETTE_PROXY_SECRET` in its environment. Secrets stay outside the repository.

### Convex static hosting

```bash
npm run build
npx @convex-dev/static-hosting upload --prod
```

## Repository layout

```text
src/                          React site
  components/                 Pages and UI sections
  styles/                     Hand-written CSS
  data/                       Skill metadata used by the index
public/                       Static assets, protocol pack, robots, headers
functions/                    Cloudflare Pages Functions and middleware
mcp/                          Hosted MCP source, migrations, docs, security review
sdk/                          Palette-first SDK
convex/                       Convex static-hosting deployment config
```

Core implementation files:

- [`mcp/supabase/functions/mcp/index.ts`](mcp/supabase/functions/mcp/index.ts) — MCP server, routing, orchestration, audit, and run state.
- [`mcp/supabase/migrations/20270101060000_palette_browse.sql`](mcp/supabase/migrations/20270101060000_palette_browse.sql) — domain-filtered semantic search.
- [`mcp/supabase/migrations/20270101070000_palette_orchestration.sql`](mcp/supabase/migrations/20270101070000_palette_orchestration.sql) — `palette_runs` state table.
- [`mcp/supabase/migrations/20270101080000_palette_canonical_skills.sql`](mcp/supabase/migrations/20270101080000_palette_canonical_skills.sql) — duplicate resolution and alias table.
- [`mcp/scripts/eval-routing.mjs`](mcp/scripts/eval-routing.mjs) — reproducible routing evaluation harness.
- [`sdk/src/index.js`](sdk/src/index.js) — SDK lifecycle.
- [`mcp/client/palette-hook.mjs`](mcp/client/palette-hook.mjs) — Claude Code guard.

## Verification

```bash
npm run build
cd mcp && npm test
cd mcp && npm run smoke:remote
cd mcp && node scripts/eval-routing.mjs
cd sdk && npm test
cd sdk && node test/smoke.mjs
```

The remote smoke test exercises routing, sequential skill loading, the out-of-order rejection guard, category browsing, and the audit gate against the live endpoint. The routing evaluation scores top-1 category accuracy, plan coverage, multi-intent coverage, and intent detection across a labeled task set.

## Contributing

Issues and focused pull requests are welcome. For changes to routing, run state, or security controls, include the behavior being changed, the failure case, and the verification command or live request that proves the fix.

Do not add local embedding workloads to the primary contribution path. The hosted MCP and CI-friendly smoke tests are the supported verification route.

## License

The Palette codebase is released under the [MIT License](LICENSE.md). Individual skill files may carry source-specific license metadata.
