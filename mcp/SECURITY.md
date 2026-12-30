# Palette Security Review

Scope: the hosted Palette MCP (`supabase/functions/mcp`), the Cloudflare Pages proxy (`functions/api/mcp.ts`), the Pages middleware, and the public skill assets.

Skills applied from Palette:

- `mcp-implementation-security-review`
- `mcp-security-audit`
- `api-security-best-practices`

## Hardening applied

- **Origin gate:** the Supabase MCP function requires `PALETTE_PROXY_SECRET` on every non-OPTIONS request. Direct hits on the `*.supabase.co` function return `403`; the Cloudflare Pages proxy injects the secret. See `mcp/supabase/functions/mcp/index.ts:911` and `functions/api/mcp.ts:17`.
- **Rate limits:** atomic per-IP buckets are stored in `palette_rate_limits`. Discovery/health, `palette_start`, `palette_search`, `palette_skill`, and `palette_audit` have separate budgets. Exceeded requests return `429` with `Retry-After` before the tool runs. See `mcp/supabase/functions/mcp/index.ts:71`, `:104`, `:915`, and `mcp/supabase/migrations/20261230130000_palette_security.sql`.
- **Input bounds:** task, slug, query, category, draft, and loaded-skill arrays now have explicit maximum lengths/counts. See `mcp/supabase/functions/mcp/index.ts:608`, `:658`, `:691`, `:745`.
- **Audit identity:** events now include a hashed client IP and user agent rather than a raw IP. See `mcp/supabase/functions/mcp/index.ts:56`, `:592`, `:623`.
- **Static asset abuse controls:** skill bundles require a same-site referer/origin and reject common scraper user agents. See `functions/_middleware.ts:6`, `:51`, `:54`.
- **Response headers:** CSP, `X-Content-Type-Options`, `X-Frame-Options`, referrer policy, HSTS, and `X-Robots-Tag` are set in `public/_headers`.
- **Crawler policy:** `public/robots.txt` disallows API, bundle, and guard paths and blocks known AI crawlers; `Content-Signal` opts out of AI training/input.

## Control summary

| Control | Name | Status | Evidence |
| --- | --- | --- | --- |
| MCP-01 | Auth & identity isolation | ⚠️ PARTIAL | All callers must pass the shared proxy origin secret (`mcp/supabase/functions/mcp/index.ts:911`); end-user OAuth/API-key auth is not enabled yet. |
| MCP-02 | Secure session management | N/A | The server is stateless; no session IDs are issued by application code. |
| MCP-03 | Rate limiting & abuse protection | ✅ PASS | Atomic server-side limiter at `mcp/supabase/functions/mcp/index.ts:917`, budgets in `:104`, `429` + `Retry-After` at `:920`. |
| MCP-04 | Input schema validation | ✅ PASS | Official SDK schemas plus explicit upper bounds at `mcp/supabase/functions/mcp/index.ts:608`, `:658`, `:691`, `:745`. |
| MCP-05 | Production SDK usage | ✅ PASS | Official MCP SDK is pinned in `mcp/supabase/functions/mcp/index.ts:3`. |

## RCE vectors

| Vector | Status | Justification |
| --- | --- | --- |
| Command injection | SAFE | No shell execution or child process APIs in the MCP function. |
| Dynamic code evaluation | SAFE | No `eval`, `Function`, or template rendering from tool input. |
| Unsafe deserialization | SAFE | Inputs are JSON parsed through MCP/Zod; `palette_skill` slug is sanitized. |
| Path traversal | SAFE | The server only queries Supabase by slug; no filesystem reads from input. |
| SSTI | SAFE | No server-side template renderer. |
| Dependency hijacking | SAFE | Function imports pin exact package versions; local SDK uses a lock file. |
| SSRF | SAFE | No user-controlled URLs are fetched. |

## OWASP MCP Top 10 checks

- **MCP01 Secret exposure:** secrets live in function/Pages environment variables; no credentials are committed.
- **MCP02 Scope creep:** tools are read-only except audit; no runtime capability expansion.
- **MCP03 Tool poisoning:** tool definitions are static and server-controlled; catalog content is data, not tool metadata.
- **MCP04 Supply chain:** exact function imports and lockfile-backed local dependencies; no user-controlled package selection.
- **MCP05 Command injection:** no command execution paths.
- **MCP06 Prompt injection:** skill content is treated as instructions by design; catalog writes require service-role access.
- **MCP07 Auth/authz:** origin gating is implemented; user-level auth remains the main open control.
- **MCP08 Audit:** tool events are logged with tool name, signal, hashed client id, and user agent.
- **MCP09 Shadow servers:** one hosted MCP function plus the Cloudflare proxy; no undocumented endpoints.
- **MCP10 Context over-sharing:** start/search return bounded top-K metadata; full content requires a specific `palette_skill` call.

## Residual risk

- The public MCP is still accessible to anyone with the public URL. Rate limiting slows bulk extraction, but the only complete anti-scraping/AI-crawler guarantee is end-user authentication plus removing the full skill catalog from public assets.
- The Convex backup deployment still serves the static skill bundles without the Cloudflare middleware. To close that bypass completely, redirect or retire the Convex mirror.
- The static `SkillIndex` chunk still contains catalog metadata. True anti-scraping requires moving that data behind an authenticated API.
- The current posture is appropriate for a public catalog but should not be described as unbypassable.
