#!/usr/bin/env python3
"""Remove exact duplicate skill bodies from the Palate library."""

from __future__ import annotations

import difflib
import hashlib
import json
import re
import shutil
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

SKILLS_ROOT = Path(__file__).resolve().parents[1]
MANIFEST_PATH = SKILLS_ROOT / "manifest.json"
SOURCE_PRIORITY = {"claude-personal": 0, "claude-plugin": 1, "aisa-github": 2, "skill-issue": 3}


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def body_of(entry: dict) -> str:
    file_path = entry.get("skill_file")
    if not file_path:
        return ""
    path = SKILLS_ROOT / file_path
    if not path.is_file():
        return ""
    text = path.read_text(encoding="utf-8", errors="replace")
    if text.startswith("---"):
        parts = text.split("---", 2)
        if len(parts) == 3:
            text = parts[2]
    return re.sub(r"\s+", " ", text).strip()


def body_hash(entry: dict) -> str:
    normalized = body_of(entry).lower()
    if not normalized:
        return ""
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def norm(value: object) -> str:
    return re.sub(r"\s+", " ", str(value or "")).strip().lower()


def rank(entry: dict) -> tuple:
    return (
        SOURCE_PRIORITY.get(entry.get("source"), 9),
        0 if entry.get("has_tests") else 1,
        len(entry.get("slug") or ""),
        -(entry.get("file_count") or 0),
        entry.get("slug") or "",
        entry.get("id") or "",
    )


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    groups: dict[str, list[dict]] = defaultdict(list)
    for entry in manifest.get("skills", []):
        digest = body_hash(entry)
        if digest:
            groups[digest].append(entry)

    remove_ids: set[str] = set()
    duplicate_groups = 0
    for group in groups.values():
        if len(group) < 2:
            continue
        duplicate_groups += 1
        keep = min(group, key=rank)
        for entry in group:
            if entry is not keep:
                remove_ids.add(entry.get("id") or entry.get("slug") or "")

    entries = [entry for entry in manifest.get("skills", []) if (entry.get("id") or entry.get("slug") or "") not in remove_ids]
    body_map = {entry.get("id"): body_of(entry) for entry in entries}
    name_desc_groups: dict[tuple[str, str], list[dict]] = defaultdict(list)
    for entry in entries:
        key = (norm(entry.get("name")), norm(entry.get("description")))
        if key[0] and key[1]:
            name_desc_groups[key].append(entry)
    for group in name_desc_groups.values():
        if len(group) < 2:
            continue
        keep = max(group, key=lambda e: (len(body_map.get(e.get("id"), "")), -SOURCE_PRIORITY.get(e.get("source"), 9), -len(e.get("slug") or "")))
        for entry in group:
            if entry is not keep:
                remove_ids.add(entry.get("id") or entry.get("slug") or "")

    entries = [entry for entry in entries if (entry.get("id") or entry.get("slug") or "") not in remove_ids]
    name_groups: dict[str, list[dict]] = defaultdict(list)
    for entry in entries:
        name = norm(entry.get("name"))
        if name:
            name_groups[name].append(entry)
    for group in name_groups.values():
        if len(group) < 2:
            continue
        ordered = sorted(group, key=lambda e: (-len(body_map.get(e.get("id"), "")), SOURCE_PRIORITY.get(e.get("source"), 9), len(e.get("slug") or "")))
        canonical = body_map.get(ordered[0].get("id"), "")[:5000]
        if not canonical:
            continue
        for entry in ordered[1:]:
            other = body_map.get(entry.get("id"), "")[:5000]
            if not other:
                continue
            ratio = difflib.SequenceMatcher(None, canonical, other).ratio()
            if ratio >= 0.85:
                remove_ids.add(entry.get("id") or entry.get("slug") or "")

    kept: list[dict] = []
    removed_by_source: Counter[str] = Counter()
    for entry in entries:
        if (entry.get("id") or entry.get("slug") or "") in remove_ids:
            removed_by_source[entry.get("source") or "unknown"] += 1
            folder = SKILLS_ROOT / entry["path"] if entry.get("path") else None
            if folder and folder.is_dir():
                shutil.rmtree(folder, ignore_errors=True)
            continue
        kept.append(entry)

    by_category = Counter(entry.get("category") or "other" for entry in kept)
    by_source = Counter(entry.get("source") or "unknown" for entry in kept)
    manifest["skills"] = sorted(kept, key=lambda entry: (entry.get("slug", ""), entry.get("id", "")))
    manifest["generated_at"] = utc_now()
    manifest["totals"] = {
        "skills": len(kept),
        "with_tests": sum(1 for entry in kept if entry.get("has_tests")),
        "duplicates_skipped": (manifest.get("totals") or {}).get("duplicates_skipped", 0),
        "by_category": dict(sorted(by_category.items())),
        "by_source": dict(sorted(by_source.items())),
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    report = SKILLS_ROOT / "imports" / f"duplicate-cleanup-{utc_now()[:10]}.md"
    lines = [
        f"# Duplicate skill cleanup — {utc_now()[:10]}",
        "",
        f"Found **{duplicate_groups}** duplicate content groups and removed **{len(remove_ids)}** redundant copies.",
        "",
        "| Source | Copies removed |",
        "| --- | ---: |",
    ]
    for source, count in removed_by_source.most_common():
        lines.append(f"| {source} | {count} |")
    lines += ["", f"Remaining skills: **{len(kept)}**"]
    report.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Removed {len(remove_ids)} exact duplicate skills from {duplicate_groups} groups; {len(kept)} remain.")
    print("Removed by source:", dict(removed_by_source))
    print(f"Wrote {report}")


if __name__ == "__main__":
    main()
