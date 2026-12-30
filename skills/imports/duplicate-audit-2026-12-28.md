# Duplicate skill audit — 2026-12-28

Scope: all 456 entries in `skills/manifest.json` (134 personal Claude skills, 9 Renoise plugin skills, 313 skill-issue.in records) and the generated `src/data/skills.json` dataset.

## Result

- **12 duplicate pairs found and merged**
- **444 unique skills remain**: 143 local, 313 ranked, 264 with locally available skill content
- **No duplicate content files remain unmerged** inside the local library after normalization

## Duplicate groups

### Exact slug duplicates (10)

These entries existed in both the local library and skill-issue.in under the same slug:

| Canonical slug | Local path | Ranked source |
| --- | --- | --- |
| `animation-vocabulary` | `library/claude/animation-vocabulary` | skill-issue.in |
| `design-critique` | `library/claude/design-critique` | skill-issue.in |
| `design-motion-principles` | `library/claude/design-motion-principles` | skill-issue.in |
| `ffmpeg-skill` | `library/claude/ffmpeg-skill` | skill-issue.in |
| `find-animation-opportunities` | `library/claude/find-animation-opportunities` | skill-issue.in |
| `hyperframes` | `library/claude/hyperframes` | skill-issue.in |
| `impeccable` | `library/claude/impeccable` | skill-issue.in |
| `improve-animations` | `library/claude/improve-animations` | skill-issue.in |
| `kill-ai-slop` | `library/claude/kill-ai-slop` | skill-issue.in |
| `video-shotcraft` | `library/claude/video-shotcraft` | skill-issue.in |

Two of these also had byte-identical `SKILL.md` files: `design-critique` and `design-motion-principles`.

### Suffix aliases (2)

These had different slugs but described the same skill. The suffix `-skill` was normalized to the local canonical slug:

| Canonical record | Alias record | Merge result |
| --- | --- | --- |
| `motion-design` | `motion-design-skill` (LottieFiles) | Local skill content + 529 stars, creator, upstream link, install command, extra tags |
| `product-film` | `product-film-skill` (Rieranthony) | Local skill content + 284 stars, creator, upstream link, install command, extra tags |

## Similar names reviewed and kept separate

These share words or a template but are distinct skills, companions, or platform-specific variants:

- `bb-local-toolkit` / `bug-bounty` — companion local-tooling variant, not a duplicate record
- `launch-video` / `product-launch-video` — separate local workflows with different formats
- `motion-brief-writer` / `motion-prompt-writer` — brief-writing vs prompt-writing stages
- `hyperframes` / `hyperframes-cli` / `hyperframes-registry` / `hyperframes-animation` — main workflow, CLI, registry, and animation specializations
- `hunt-*` skills — one skill per vulnerability class, intentionally sharing a description template
- `baoyu-post-to-x` / `baoyu-post-to-wechat` — different publishing platforms
- `canvas` (Renoise annotation) / `canvas-design` (design workflow) — unrelated

## Upgrade applied

`skills/tools/sync_site_skills.py` now normalizes `-skill` / `-skills` suffix aliases before merging. Each merged record keeps local content and full description, and adds the ranked description, creator, upstream link, install command, metric signal, and combined tags. The two suffix aliases are now `source: "both"` with `hasLocalSkill: true`.
