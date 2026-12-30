# Palette MCP

The Palette skill library as a single MCP server, plus a mandatory skill-first workflow for agents.

## What it does

- Serves the entire Palette skill catalog through one MCP server.
- Reads the live catalog from Supabase, with a bundled local snapshot as fallback.
- New published rows in Supabase appear automatically after the cache TTL (default 60s). No MCP re-install or redeploy is needed.
- Enforces an internal protocol gate: every skill/search/audit tool requires a ticket from `palate_start`.

## Tools

| Tool | Purpose |
| --- | --- |
| `palate_start` | **Mandatory first call.** Accepts a task and returns a ticket, charter, and ranked skill recommendations. |
| `palate_skill` | Loads the full instructions for a skill. Requires a ticket from `palate_start`. |
| `palate_search` | Searches the expanded skill library. Requires a ticket. |
| `palate_rules` | Returns the Palette charter and quality bar. |
| `palate_audit` | **Mandatory pre-delivery check.** Confirms a skill was loaded and checks for outline failures. |

Resources: `palate://charter` and `palate://catalog`.

Prompt: `engage_palate` for starting a task under the protocol.

## Local setup

```bash
cd F:\palate\mcp
npm install
npm run snapshot
npm run build
node dist/index.js
```

The server speaks MCP over stdio. It should be launched by your MCP client, not run by hand for normal use.

## Dynamic skills with Supabase

1. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL editor.
2. Copy `.env.example` to `.env` and fill in:
   - `PALATE_SUPABASE_URL`
   - `PALATE_SUPABASE_ANON_KEY` — safe read-only key for the MCP server
   - `PALATE_SUPABASE_SERVICE_ROLE_KEY` — only for the sync script, never expose in a client
3. Seed/update the catalog:
   ```bash
   cd F:\palate\mcp
   npm run sync:supabase
   ```

After that, the MCP server will read from Supabase. To add a skill later, insert a new row into `public.palate_skills` with `published = true` (or update the local snapshot and rerun the sync). The MCP server picks it up automatically.

If Supabase is unreachable, the MCP server logs the error to stderr and falls back to `mcp/data/skills.json` and `mcp/data/downloads/`.

## Client configuration

### Claude Code

```bash
claude mcp add palate \
  --env PALATE_SUPABASE_URL=https://your-project.supabase.co \
  --env PALATE_SUPABASE_ANON_KEY=your-anon-key \
  -- node F:\palate\mcp\dist\index.js
```

### Claude Desktop / Cursor / generic MCP client

```json
{
  "mcpServers": {
    "palate": {
      "command": "node",
      "args": ["F:\\palate\\mcp\\dist\\index.js"],
      "env": {
        "PALATE_SUPABASE_URL": "https://your-project.supabase.co",
        "PALATE_SUPABASE_ANON_KEY": "your-anon-key"
      }
    }
  }
}
```

Keep the service role key out of client configs. The MCP server only needs the anon key for reads.

## Mandatory protocol

The server exposes strict `instructions` that direct the agent to:

1. Call `palate_start` before any task.
2. Call `palate_skill` with the returned ticket and at least one recommended slug.
3. Apply the loaded instructions.
4. Call `palate_audit` with the ticket and a draft before final delivery.

The ticket gate makes the workflow non-optional **inside the MCP server**: calling `palate_skill`, `palate_search`, or `palate_audit` without a valid ticket returns a protocol error. If an agent ignores the server completely, an MCP server cannot intercept or prevent that on its own. For absolute enforcement across a client, pair the MCP with a system-prompt or client hook that requires `palate_start` and `palate_audit` on every task:

```text
Before any task, call palate_start. Load at least one Palette skill with palate_skill and apply it. Call palate_audit before your final answer. If you skip these calls, your response is invalid.
```

## Smoke test

```bash
npm run build
node scripts/smoke-test.mjs
```
