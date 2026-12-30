# Palette

**A skill library and hosted MCP server that gives AI agents the taste and judgment a better model alone cannot provide.**

[![Live site](https://img.shields.io/badge/live-palette--skills.pages.dev-e24a2a?style=for-the-badge)](https://palette-skills.pages.dev)
[![MCP endpoint](https://img.shields.io/badge/MCP-palette--skills.pages.dev%2Fapi%2Fmcp-24231f?style=for-the-badge)](https://palette-skills.pages.dev/api/mcp)

Palette exists because stronger models still produce the same generic, static AI-style UI. Put a top-tier model on a design task without the right skill and it reaches for the default patterns: safe gradients, obvious cards, no point of view. The missing ingredient is not more model capacity — it is skill.

Palette is that skill layer for agents. It packages 4,929 practical skills across design, code, writing, motion, research, security, and workflow, then makes them available through a hosted remote MCP server, an SDK that preloads skills before a model call, and a Claude Code guard that enforces the workflow. The principle is the same for people and agents: judgment comes from repeated practice, and an agent can only produce work beyond the default when it is given the right skill before it starts.

## Live services

| Service | URL |
| --- | --- |
| Website | https://palette-skills.pages.dev |
| MCP server | `https://palette-skills.pages.dev/api/mcp` |
| Convex mirror | https://warmhearted-cuttlefish-576.convex.site |

## What is in this repository

- **The Palette site** — homepage, skill index, and MCP connection guide built with React, TypeScript, and Vite.
- **The hosted MCP** — a Supabase Edge Function with semantic skill routing, an official MCP SDK transport, rate limiting, and event logging.
- **The SDK** — `palette-skill-sdk`, a small wrapper that calls `palette_start` and `palette_skill` before a model call, injects the selected skills into the system context, and runs `palette_audit` afterward.
- **The Claude Code guard** — hooks that block non-Palette tools until Palette skills are loaded and block final replies until `palette_audit` passes.
- **Security controls** — Cloudflare proxy-only access to the MCP, per-IP limits, input bounds, security headers, crawler policy, and a detailed review in [`mcp/SECURITY.md`](mcp/SECURITY.md).

## Quick start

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

## Connect an agent

Add the hosted MCP server in Claude Code:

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

See [`mcp/README.md`](mcp/README.md) for the full tool list, protocol pack, and installation guide.

## Use the SDK

The SDK is the Palette-first wrapper for apps that control their own model call:

```bash
npm install ./sdk
```

```js
import { Palette } from "palette-skill-sdk";

const palette = new Palette();

const { result, audit } = await palette.run(
  "Design a bold editorial landing page for a creative education platform",
  ({ messages }) => callYourModel(messages),
  { intent: "design" },
);

console.log(audit.passed, audit.status);
```

`run()` loads the selected skills before the model call and audits the result afterward. See [`sdk/README.md`](sdk/README.md) for the complete API.

## Deployment

### Cloudflare Pages

```bash
npm run build
npx wrangler pages deploy dist --project-name palette-skills --branch main
```

The Pages project also hosts the MCP proxy at `/api/mcp` and the Claude Code guard files under `/palette-guard/`.

### Convex static mirror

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

## Verification

```bash
npm run build
cd mcp && npm run smoke:remote
cd sdk && npm run smoke
```

## Security

Palette is designed as a public catalog, with abuse controls layered on top:

- The MCP origin is proxy-only and rejects direct Supabase requests.
- Discovery and tool calls are rate-limited per client, with `429` and `Retry-After` on excess.
- Tool inputs are length-bounded and validated with Zod.
- The Cloudflare site sets CSP and security headers, blocks common scraper user agents, and requires same-site access for skill bundles.
- `robots.txt` opts out of AI crawler access.

Read the full review and residual risk in [`mcp/SECURITY.md`](mcp/SECURITY.md).
