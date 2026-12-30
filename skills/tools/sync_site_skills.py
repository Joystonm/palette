"""Build the compact skills dataset used by the Palette homepage.

Reads skills/manifest.json, merges local Claude imports with the skill-issue.in
catalog by slug, removes duplicates, and writes src/data/skills.json.
"""

from __future__ import annotations

import json
import re
import shutil
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

SKILLS_ROOT = Path(__file__).resolve().parents[1]
PROJECT_ROOT = SKILLS_ROOT.parent
MANIFEST_PATH = SKILLS_ROOT / "manifest.json"
OUTPUT_PATH = PROJECT_ROOT / "src" / "data" / "skills.json"
DOWNLOADS_DIR = SKILLS_ROOT / "downloads"
BUNDLES_DIR = PROJECT_ROOT / "public" / "skill-bundles"
BUNDLE_COUNT = 48

LOCAL_DOMAIN_LABELS = {
    "design": "Design",
    "video": "Motion Graphics",
    "code": "Frontend",
    "workflow": "Automation Tools",
    "research": "Research",
    "writing": "Writing",
    "security": "Security",
    "other": "Other",
}

LOCAL_SOURCES = {"claude-personal", "claude-plugin", "aisa-github"}
CATEGORY_ORDER = ["design", "video", "code", "workflow", "research", "security", "writing", "other"]
CATEGORY_LABELS = {
    "design": "Design",
    "video": "Motion",
    "code": "Code",
    "workflow": "Workflow",
    "research": "Research",
    "security": "Security",
    "writing": "Writing",
    "other": "Other",
}


def first_sentence(text: str, limit: int = 170) -> str:
    cleaned = re.sub(r"\s+", " ", text or "").strip()
    if not cleaned:
        return ""
    sentence = re.split(r"(?<=[.!?])\s+", cleaned)[0]
    if len(sentence) > limit:
        sentence = sentence[: limit - 1].rstrip() + "…"
    return sentence


def public_link(url: str | None) -> str | None:
    if not url:
        return None
    host = urlparse(url).netloc.lower()
    if host.endswith("skillselion.com") or host.endswith("officialskills.sh"):
        return None
    return url


def catalog_markdown(record: dict[str, Any]) -> str:
    lines = [
        f"# {record['name']}",
        "",
        record.get("summary") or "",
        "",
    ]
    if record.get("description") and record["description"] != record.get("summary"):
        lines.extend([record["description"], ""])
    if record.get("tags"):
        lines.extend(["Tags: " + ", ".join(record["tags"]), ""])
    if record.get("installCommand"):
        lines.extend(["Install command:", "", "```bash", record["installCommand"], "```", ""])
    return "\n".join(lines).strip() + "\n"


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    entries: list[dict[str, Any]] = manifest["skills"]

    local_by_slug: dict[str, dict[str, Any]] = {}
    issue_by_slug: dict[str, dict[str, Any]] = {}

    local_slugs = {
        entry.get("slug") or ""
        for entry in entries
        if entry.get("source") in LOCAL_SOURCES
    }

    def canonical_slug(slug: str) -> str:
        if slug in local_slugs:
            return slug
        for suffix in ("-skill", "-skills"):
            if slug.endswith(suffix) and slug[: -len(suffix)] in local_slugs:
                return slug[: -len(suffix)]
        return slug

    for entry in entries:
        slug = entry.get("slug") or ""
        if not slug:
            continue
        if entry.get("source") == "skill-issue":
            slug = canonical_slug(slug)
            current = issue_by_slug.get(slug)
            if current is None or (entry.get("metric_value") or 0) > (current.get("metric_value") or 0):
                issue_by_slug[slug] = entry
        elif entry.get("source") in LOCAL_SOURCES:
            local_by_slug[slug] = entry

    merged: list[dict[str, Any]] = []
    downloads: dict[str, str] = {}
    bundle_members: dict[int, dict[str, str]] = {i: {} for i in range(BUNDLE_COUNT)}
    all_slugs = sorted(set(local_by_slug) | set(issue_by_slug))

    for slug in all_slugs:
        local = local_by_slug.get(slug)
        issue = issue_by_slug.get(slug)
        safe_slug = re.sub(r"[^a-z0-9-]+", "-", slug.lower()).strip("-") or "skill"
        download_content = ""
        if local:
            local_file = SKILLS_ROOT / (local.get("skill_file") or "")
            if local_file.is_file():
                download_content = local_file.read_text(encoding="utf-8", errors="replace")
        elif issue and issue.get("content_status") == "downloaded":
            issue_file = SKILLS_ROOT / (issue.get("skill_file") or "")
            if issue_file.is_file():
                download_content = issue_file.read_text(encoding="utf-8", errors="replace")

        if local:
            category = local.get("category", "other")
            description = local.get("description") or issue.get("description") or ""
            summary = (issue.get("description") if issue else None) or first_sentence(description)
            record = {
                "id": slug,
                "slug": slug,
                "name": local.get("name") or (issue.get("name") if issue else None) or slug,
                "summary": summary,
                "description": description,
                "category": category,
                "domain": (issue.get("domain") if issue else None) or LOCAL_DOMAIN_LABELS.get(category, "Other"),
                "niche": issue.get("niche") if issue else None,
                "link": public_link(issue.get("upstream_url") if issue else None),
                "installCommand": issue.get("install_command") if issue else None,
                "tags": sorted(set((local.get("tags") or [])[:4] + ((issue.get("tags") or [])[:4] if issue else [])))[:8],
                "hasFullSkill": True,
                "contentStatus": "downloaded",
            }
        else:
            assert issue is not None
            category = issue.get("category", "other")
            record = {
                "id": slug,
                "slug": slug,
                "name": issue.get("name") or slug,
                "summary": issue.get("description") or "",
                "description": issue.get("description") or "",
                "category": category,
                "domain": issue.get("domain") or LOCAL_DOMAIN_LABELS.get(category, "Other"),
                "niche": issue.get("niche"),
                "link": public_link(issue.get("upstream_url")),
                "installCommand": issue.get("install_command"),
                "tags": (issue.get("tags") or [])[:8],
                "hasFullSkill": issue.get("content_status") == "downloaded",
                "contentStatus": issue.get("content_status") or "catalog-only",
            }
        content = download_content or catalog_markdown(record)
        record["bundle"] = len(merged) % BUNDLE_COUNT
        bundle_members[record["bundle"]][safe_slug] = content
        downloads[safe_slug] = content
        merged.append(record)

    merged.sort(key=lambda s: s["name"].lower())

    category_counts = Counter(record["category"] for record in merged)
    present_categories = [c for c in CATEGORY_ORDER if category_counts.get(c, 0) > 0]
    categories = [{"id": "all", "label": "All skills", "count": len(merged)}]
    categories += [
        {"id": c, "label": CATEGORY_LABELS[c], "count": category_counts[c]} for c in present_categories
    ]

    payload = {
        "generatedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "attribution": "A curated skill collection for Palette. Each skill remains the work of its creator.",
        "totals": {
            "all": len(merged),
            "withFullSkill": sum(1 for r in merged if r["hasFullSkill"]),
        },
        "categories": categories,
        "skills": merged,
    }

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    if DOWNLOADS_DIR.exists():
        shutil.rmtree(DOWNLOADS_DIR)
    DOWNLOADS_DIR.mkdir(parents=True, exist_ok=True)
    for name, content in downloads.items():
        (DOWNLOADS_DIR / f"{name}.md").write_text(content, encoding="utf-8")

    if BUNDLES_DIR.exists():
        shutil.rmtree(BUNDLES_DIR)
    BUNDLES_DIR.mkdir(parents=True, exist_ok=True)
    for index in range(BUNDLE_COUNT):
        (BUNDLES_DIR / f"bundle-{index}.json").write_text(
            json.dumps(bundle_members[index], ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )

    print(f"Wrote {OUTPUT_PATH} with {len(merged)} unique skills.")
    print(f"Wrote {len(downloads)} skill downloads to {DOWNLOADS_DIR}.")
    print(f"Wrote {BUNDLE_COUNT} deployable skill bundles to {BUNDLES_DIR}.")
    print("Category counts:", dict(category_counts))
    print("Totals:", payload["totals"])


if __name__ == "__main__":
    main()
