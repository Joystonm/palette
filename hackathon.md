# Hackathon log

- **Project:** Palette
- **Event:** Build Break
- **What it does:** A creative-education site and searchable skill library that helps AI agents develop judgment instead of blindly generating output.
- **Live app:** https://warmhearted-cuttlefish-576.convex.site
- **Repo:** https://github.com/Joystonm/palette
- **Frontend:** Convex static hosting
- **Convex deployment:** https://warmhearted-cuttlefish-576.convex.cloud
- **Components:** @convex-dev/static-hosting
- **Partner stack:** convex
- **Convex features:** static hosting, HTTP actions, file storage
- **Auth:** none
- **AI models:** none
- **Started:** 2026-12-28T19:19:32Z
- **Last updated:** 2026-12-30T09:48:39Z

## Partner evidence

- **Convex:** static hosting component serves the built Vite site and stores its assets (`convex/convex.config.ts`, `package.json`, `convex/_generated/api.d.ts`)

## Log

### 2026-12-28
Scaffolded the Palette React 19 and Vite site with the editorial type system, paper-and-ink palette, and initial scene components. No Git history is available, so this date is the earliest source-file modification time (`package.json`, `vite.config.ts`, `src/main.tsx`, `index.html`).

### 2026-12-28
Built the Palette homepage: hero, creative skills gallery, field kit, method, field guide, rule board, and final CTA, plus responsive layouts, modal and navigation interactions, and reduced-motion support (`src/App.tsx`, `src/components/`, `src/styles/`).
Added the searchable `/skills` index and `/mcp` setup page. The MCP server serves the local skill catalog and has an optional Supabase sync path (`src/components/SkillIndex.tsx`, `src/components/McpPage.tsx`, `mcp/`).

### 2026-12-29
Curated the skill library by importing external skill collections, removing duplicate and low-value entries, and keeping downloadable Markdown for every listed skill (`skills/tools/import_aisa_skills.py`, `skills/tools/prune_skill_library.py`, `skills/tools/trim_skill_library.py`). Category classification followed on the next work session.

### 2026-12-30
Classified the catalog into seven categories, generated the 4,929-skill site dataset, and refreshed the MCP catalog snapshot (`skills/tools/classify_skill_categories.py`, `src/data/skills.json`, `mcp/scripts/snapshot-local.mjs`).
Rebuilt the footer with a dark editorial treatment, rotating back-to-top seal, line-by-line headline reveal, and staggered wordmark entrance (`src/components/Footer.tsx`, `src/components/Reveal.tsx`, `src/styles/sections.css`).
Renamed the product to Palette and deployed the production build to Convex static hosting at `https://warmhearted-cuttlefish-576.convex.site`. Bundled the 4,929 downloadable skill files into 48 static bundles so the deployment stays within Convex's 1,800-file limit (`skills/tools/sync_site_skills.py`, `src/components/SkillIndex.tsx`, `public/skill-bundles/`, `convex/convex.config.ts`).

No app-specific Convex schema, auth, or AI model integration is present yet.
