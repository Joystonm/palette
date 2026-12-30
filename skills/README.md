# Palate Skills

This folder is the skill library for the Palate platform. It combines the skills installed in your local Claude setup with the ranked catalog from [skill-issue.in](https://skill-issue.in/), and includes the tools needed to keep the library, site data, and privacy checks up to date.

## Current contents

| Source | Location | Skills |
| --- | --- | ---: |
| Personal Claude skills (`~/.claude/skills`) | `library/claude/` | 134 |
| Installed Renoise plugin (`renoise@renoise-plugins-official`, v1.10.0) | `library/claude-plugins/renoise/` | 9 |
| Ranked catalog from skill-issue.in | `library/skill-issue/` | 313 |
| **Manifest total** | | **456** |

- **6** local skills include tests or evals.
- **127** of the skill-issue.in entries have the upstream `SKILL.md` saved locally; the other **186** are catalog-only metadata records with an `UPSTREAM.md` summary and source link.
- **444 unique skills** remain after merging 12 duplicates: 10 shared between the local library and skill-issue.in, plus 2 skill-issue.in suffix aliases (`motion-design-skill`, `product-film-skill`).
- Categories: code (110), video / motion (88), security (86), research (69), design (37), workflow (35), writing (31).
- Total library size: about **139 MB**, mostly from `ffmpeg-skill` (65 MB) and `video-shotcraft` (56 MB).

Full details are in [`manifest.json`](manifest.json). The homepage reads a compact, deduplicated dataset generated from this manifest at `src/data/skills.json`.

## Folder map

```text
skills/
  README.md                         # this file
  audit-prompt.md                   # copy-paste prompt for scanning E:\ and F:\
  manifest.json                     # canonical index used by Palate
  schema/
    skill-manifest.schema.json      # JSON Schema for manifest entries
  library/
    claude/
      <skill>/                      # 134 personal Claude skills
        SKILL.md
        source.json                 # provenance + tests + SKILL.md hash
        ...                         # original scripts, references, assets
    claude-plugins/
      renoise/
        <skill>/                    # 9 skills from the installed Renoise plugin
    skill-issue/
      catalog.json                  # 313 ranked records extracted from skill-issue.in
      trending.json
      <category>/
        <slug>/                     # SKILL.md or UPSTREAM.md + source.json
    drive/
      <category>/
        <slug>/                     # populated by the drive audit prompt
  imports/
    privacy-audit-2026-12-28.md     # credential and personal-data audit summary
    privacy-scan-2026-12-28.md      # masked automated-scan findings
    drive-import-YYYY-MM-DD.md      # drive audit reports land here
  tools/
    import_claude_skills.py         # re-import Claude skills + rebuild manifest
    extract_skill_issue.py          # import skill-issue.in catalog + upstream docs
    sync_site_skills.py             # rebuild src/data/skills.json and public/skill-downloads for /skills
    privacy_scan.py                 # scan for secrets, PII, and placeholder flags
```

## The skill index page

The Palate `/skills` page contains the searchable, filterable skill index (section **02 — The skill index**) built from `src/data/skills.json`:

- Search by name, outcome, creator, domain, tag, or install command.
- Filter by discipline, then narrow with the Browse by type row (Game Dev, Finance, Social Media, Frontend, Backend, AI & ML, 3D & WebGL, Data & Analytics, Databases, DevOps & Cloud, Marketing, Mobile, Agents, Web Scraping, UI & UX, Accessibility), plus availability, trending, tests, and install-command filters.
- Sort by relevance, installs/stars, or A–Z.
- Open any row for creator, source, recognition, tags, install command, and a link to the upstream project.
- **444 unique skills** are listed, including 143 local skills, 313 ranked picks, and 264 entries with locally available skill content.
- Duplicate local and ranked entries are merged into one record that preserves local content, ranking data, tags, install command, and signal. See [`imports/duplicate-audit-2026-12-28.md`](imports/duplicate-audit-2026-12-28.md).
- Every listed skill has a download at `public/skill-downloads/<slug>.md`. Local and downloaded skill-issue entries get their real `SKILL.md`; catalog-only entries get a generated brief with metadata and the upstream link. The modal previews the file before download.

To rebuild the site dataset after changing the library:

```bash
cd F:\palate\skills
python tools/sync_site_skills.py
```

## Refreshing sources

### Claude skills

```bash
cd F:\palate\skills
python tools/import_claude_skills.py
```

Reads `~/.claude/skills` and installed plugins from `~/.claude/plugins/installed_plugins.json`. It never reads Claude credentials or settings, and it copies only skill folders while excluding `.git`, `node_modules`, caches, virtual environments, `.env*` files, private keys, and credential-like filenames.

### skill-issue.in catalog

```bash
cd F:\palate\skills
python tools/extract_skill_issue.py
```

The extraction scripts use the catalog snapshot saved in `library/skill-issue/catalog.json` (313 entries, 9 domains). For each entry it tries to resolve a public GitHub `SKILL.md`; if that fails it writes a metadata-only `UPSTREAM.md`. It preserves creator attribution and the upstream link.

After either import, rebuild the site data and rerun the privacy scan:

```bash
python tools/sync_site_skills.py
python tools/privacy_scan.py
```

## Importing from E:\ and F:\

Open [`audit-prompt.md`](audit-prompt.md), copy everything below the divider, and give it to an agent that can read your drives and write to `F:\palate`. It looks for canonical `SKILL.md` skills, agent-style skill folders, prompt packs, recipes, and associated tests; copies valid items into `library/drive/<category>/<slug>/`; updates the manifest; and writes a dated report to `imports/`.

## Privacy audit

See [`imports/privacy-audit-2026-12-28.md`](imports/privacy-audit-2026-12-28.md). The audit covered 3,040 text files across all 456 entries:

- **No live credentials or personal information** were found.
- No `.env`, private-key, credential, or wallet files were copied.
- No matches for the device owner's name were found.
- All 161 automated flags were reviewed as synthetic examples, test fixtures, regex patterns, or public contact addresses.
- Values in the scanner report are masked.

## Safety notes

- Source drives should be treated as read-only during imports.
- Do not execute scripts from imported skills. They are untrusted until reviewed.
- Do not add credentials, tokens, or private keys to this folder.
- Skills without an explicit licence are marked `unspecified` or `see upstream` in the manifest; review licences and creator attribution before publishing a commercial catalog.
- Some local skills include relative links that point outside their original folder (for example, to a shared `CONNECTORS.md`); those links are preserved as-is but may not resolve inside the copy.
