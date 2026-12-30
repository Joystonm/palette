# Palette MCP

The Palette skill library as one hosted MCP server. No local install, no local paths, no API keys in client config.

## Connect

- **Server URL:** `https://oyoxonpupwdugnuxytyl.supabase.co/functions/v1/mcp`
- **Transport:** Streamable HTTP
- **Name:** `palette`

The endpoint is stateless. Any MCP client that supports remote Streamable HTTP can connect.

### Claude Code

```bash
claude mcp add --transport http palette https://oyoxonpupwdugnuxytyl.supabase.co/functions/v1/mcp
```

### Cursor

Add this to `~/.cursor/mcp.json`, then reload Cursor.

```json
{
  "mcpServers": {
    "palette": {
      "url": "https://oyoxonpupwdugnuxytyl.supabase.co/functions/v1/mcp"
    }
  }
}
```

### Codex

Add this to `~/.codex/config.toml`, then start a new session.

```toml
[mcp_servers.palette]
url = "https://oyoxonpupwdugnuxytyl.supabase.co/functions/v1/mcp"
```

### Generic

```json
{
  "mcpServers": {
    "palette": {
      "url": "https://oyoxonpupwdugnuxytyl.supabase.co/functions/v1/mcp"
    }
  }
}
```

A `GET` to the server URL returns the live health payload, including the current skill count.

## Tools

| Tool | Purpose |
| --- | --- |
| `palette_start` | Call first for a task. Returns the most relevant skills from the live library. |
| `palette_skill` | Load the full instructions for one skill by slug. |
| `palette_search` | Search the full library by keyword or category. |
| `palette_rules` | Read the Palette quality charter and operating protocol. |
| `palette_audit` | Check a draft and loaded skills before delivery. |

Resources: `palette://charter` and `palette://catalog`.

Prompt: `engage_palette`.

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
npx supabase functions deploy mcp --project-ref oyoxonpupwdugnuxytyl --no-verify-jwt
```

## Mandatory workflow

The server instructions direct an agent to:

1. Call `palette_start` with a precise summary of the task.
2. Call `palette_skill` with at least one recommended slug.
3. Apply the loaded instructions literally.
4. Call `palette_audit` before final delivery.

For stricter enforcement, add this to the client's system prompt or project instructions:

```text
Before any task, call palette_start. Load at least one Palette skill with palette_skill and apply it. Call palette_audit before your final answer. If you skip these calls, your response is invalid.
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
