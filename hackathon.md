# Hackathon log

- **Project:** Palette
- **Event:** Build Break
- **What it does:** A skill orchestration and quality layer for AI agents. Palette routes a task into an enforced plan, loads the right skill instructions in order, and audits the result before delivery.
- **Live app:** https://palette-skills.pages.dev
- **Remote MCP:** https://palette-skills.pages.dev/api/mcp
- **Repo:** https://github.com/Joystonm/palette
- **Frontend:** Cloudflare Pages (React 19 + Vite)
- **Legacy Convex host:** https://warmhearted-cuttlefish-576.convex.site (redirect-only)
- **Convex deployment:** https://warmhearted-cuttlefish-576.convex.cloud
- **Components:** @convex-dev/static-hosting (legacy redirect deployment)
- **Partner stack:** convex, entire, firecrawl
- **Convex features:** static hosting for the legacy redirect deployment
- **Auth:** none
- **AI models:** Supabase `gte-small` embeddings for semantic routing; no generative model
- **Skill catalog:** 4,118 canonical skills across 7 categories, with 515 duplicate-name groups collapsed and 811 rows retained as aliases
- **Started:** 2026-12-28T19:19:32Z
- **Last updated:** 2027-01-01T13:40:01Z

## Partner evidence

- **Convex:** The `@convex-dev/static-hosting` component served the earlier Vite deployment (`convex/convex.config.ts`, `convex/_generated/api.d.ts`). The legacy Convex host is now a redirect-only deployment in `convex-dist/index.html`, and the public app runs on Cloudflare Pages.
- **Entire:** Included in the selected partner stack. There is no direct Entire code path in the current build.
- **Firecrawl:** Included in the selected partner stack. There is no direct Firecrawl integration in this build. Skill discovery for the catalog used AIsa's Twitter/X and GitHub search endpoints, followed by blobless shallow Git clones.

## Log

### 2026-12-28
Scaffolded the Palette React 19 and Vite site with the editorial type system, paper-and-ink palette, and initial scene components. No Git history is available, so this date is the earliest source-file modification time (`package.json`, `vite.config.ts`, `src/main.tsx`, `index.html`).

### 2026-12-28
Built the Palette homepage: hero, creative skills gallery, field kit, method, field guide, rule board, and final CTA, plus responsive layouts, modal and navigation interactions, and reduced-motion support (`src/App.tsx`, `src/components/`, `src/styles/`).
Added the searchable `/skills` index and `/mcp` setup page. The MCP server serves the local skill catalog and has an optional Supabase sync path (`src/components/SkillIndex.tsx`, `src/components/McpPage.tsx`, `mcp/`).

### 2026-12-29
Curated the skill library by importing external skill collections, removing duplicate and low-value entries, and keeping downloadable Markdown for every listed skill (`skills/tools/import_aisa_skills.py`, `skills/tools/prune_skill_library.py`, `skills/tools/trim_skill_library.py`). Category classification followed on the next work session.

### 2026-12-30
Classified the catalog into seven categories, generated the initial 4,929-row site dataset, and refreshed the MCP catalog snapshot (`skills/tools/classify_skill_categories.py`, `src/data/skills.json`, `mcp/scripts/snapshot-local.mjs`).
Rebuilt the footer with a dark editorial treatment, rotating back-to-top seal, line-by-line headline reveal, and staggered wordmark entrance (`src/components/Footer.tsx`, `src/components/Reveal.tsx`, `src/styles/sections.css`).
Renamed the product to Palette and deployed the production build to Convex static hosting at `https://warmhearted-cuttlefish-576.convex.site`. Bundled the downloadable skill files into 48 static bundles so the deployment stays within Convex's 1,800-file limit (`skills/tools/sync_site_skills.py`, `src/components/SkillIndex.tsx`, `public/skill-bundles/`, `convex/convex.config.ts`).

### 2027-01-01
Moved the public site to Cloudflare Pages and deployed the MCP as a Supabase Edge Function behind the Cloudflare proxy (`functions/api/mcp.ts`, `functions/_middleware.ts`, `mcp/supabase/functions/mcp/index.ts`). Added the proxy-only trust boundary, per-IP rate limits, CSP and security headers, and crawler policy.
Implemented semantic routing plus the `palette_browse` category/domain browser, then added stateful run plans with ordered `palette_skill` loading, evidence-based `palette_audit`, and multi-intent integration steps. Added a Claude Code guard, the Palette SDK, the routing evaluation harness, MCP edge/security tests, and CI.
Canonicalized the catalog from 4,929 rows to 4,118 skills, collapsed 515 duplicate-name groups, retained 811 rows as legacy aliases, and regenerated the site catalog and skill bundles. Reduced the legacy Convex deployment to a redirect so it no longer serves skill bundles outside the Cloudflare middleware.
The production path is Cloudflare Pages plus Supabase. Convex remains available as the legacy redirect host; no app-specific Convex schema, auth, or generative model integration is present.
