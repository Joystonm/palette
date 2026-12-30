# Palette

A production-quality homepage for **Palette** — a creative education for AI agents.

Palette helps agents develop judgment rather than blindly generate output. The homepage presents six creative disciplines, an agent field kit, a three-step method, and a searchable skills index.

## Run locally

Requires Node.js 20+.

```bash
cd F:\palate
npm install
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173).

```bash
npm run build     # typecheck + production build
npm run preview   # serve the production build
```

## What is included

- **Editorial hero** with an original CSS still-life composition
- **Creative skills gallery** with working discipline filters and study-detail dialogs
- **Skill index page** — a searchable, filterable directory of 444 unique skills at `/skills`, with discipline filters plus a browsable type row (Game Dev, Finance, Social Media, Frontend, Backend, AI & ML, 3D & WebGL, Data & Analytics, Databases, DevOps & Cloud, Marketing, Mobile, Agents, Web Scraping, UI & UX, Accessibility), format, tests, and sort controls, backed by the Palette manifest. Every skill has a readable instruction preview and a downloadable Markdown file.
- **Agent skills / field kit** showing how references, rules, palette, and type are packaged
- **How it works** in three steps
- **Start modal**, mobile navigation, smooth scrolling, and scroll-reveal motion
- Responsive layouts for desktop, tablet, and mobile
- Self-hosted Lora and Manrope variable fonts
- Semantic HTML, keyboard-operable slider, modal focus handling, and reduced-motion support

## Stack

React 19, TypeScript, Vite, hand-written CSS, inline SVG artwork. No UI or animation libraries.

## A note on contact and data

The contact address is a placeholder `mailto:` link and should be replaced with the production inbox. Both the library and the `/skills` page use local static data and require no backend.

## Skill library

`F:\palate\skills` contains the source library, a searchable manifest, a JSON schema, a privacy audit, and a ready-to-use prompt for auditing and importing skills from the `E:\` and `F:\` drives.

The site merges duplicate slugs and suffix aliases into **444 unique skills**. The index lives on its own `/skills` page and loads as a separate code-split chunk so the homepage stays light.

- Start with [`skills/README.md`](skills/README.md)
- Copy the audit prompt from [`skills/audit-prompt.md`](skills/audit-prompt.md)
- Rebuild the site dataset with `cd skills && python tools/sync_site_skills.py`
- Re-import Claude skills with `cd skills && python tools/import_claude_skills.py`
- Read the privacy audit at [`skills/imports/privacy-audit-2026-12-28.md`](skills/imports/privacy-audit-2026-12-28.md)

## Structure

```text
src/
  App.tsx
  art/ArtPlates.tsx          # six original SVG study plates
  components/                # page sections and interactions
  styles/                    # design tokens, sections, comparison scenes, responsive rules
public/favicon.svg
src/data/skills.json        # compact, deduplicated skill index for the /skills page
skills/                      # skill library, manifest, privacy audit, and drive-audit prompt
```
