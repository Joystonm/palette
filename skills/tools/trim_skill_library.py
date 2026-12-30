#!/usr/bin/env python3
"""Remove catalog-only and empty/placeholder skills from the Palate library."""

from __future__ import annotations

import json
import re
import shutil
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

SKILLS_ROOT = Path(__file__).resolve().parents[1]
MANIFEST_PATH = SKILLS_ROOT / "manifest.json"
SKILL_FILE_RE = re.compile(r"日本語翻訳進行中|このファイルの翻訳は実装中です")


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def body_of(path: Path) -> str:
    text = path.read_text(encoding="utf-8", errors="replace")
    if text.startswith("---"):
        parts = text.split("---", 2)
        if len(parts) == 3:
            text = parts[2]
    return re.sub(r"\s+", " ", text).strip()


def is_useless(entry: dict, skill_file: Path | None) -> tuple[bool, str]:
    if entry.get("source") == "skill-issue" and entry.get("content_status") == "catalog-only":
        return True, "catalog-only"
    if not skill_file or not skill_file.is_file():
        return False, ""
    body = body_of(skill_file)
    if not body:
        return True, "empty"
    if len(body) < 80:
        return True, "too short"
    if SKILL_FILE_RE.search(body):
        return True, "translation placeholder"
    if "Insert instructions below" in body:
        return True, "template placeholder"
    if "Development skill skill." in body:
        return True, "generated placeholder"
    if body == "Not pinned.":
        return True, "stub"
    return False, ""


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    kept: list[dict] = []
    removed: list[tuple[str, str]] = []
    reasons: Counter[str] = Counter()
    for entry in manifest.get("skills", []):
        skill_file = SKILLS_ROOT / entry["skill_file"] if entry.get("skill_file") else None
        useless, reason = is_useless(entry, skill_file)
        if useless:
            removed.append((entry.get("id") or entry.get("slug") or "?", reason))
            reasons[reason] += 1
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

    imports_dir = SKILLS_ROOT / "imports"
    imports_dir.mkdir(parents=True, exist_ok=True)
    report = imports_dir / f"remove-empty-skills-{utc_now()[:10]}.md"
    lines = [
        f"# Empty skill cleanup — {utc_now()[:10]}",
        "",
        f"Removed **{len(removed)}** useless skills from the manifest and library.",
        "",
        "| Reason | Count |",
        "| --- | ---: |",
    ]
    for reason, count in reasons.most_common():
        lines.append(f"| {reason} | {count} |")
    lines += ["", f"Remaining skills: **{len(kept)}**"]
    report.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Removed {len(removed)} skills; {len(kept)} remain.")
    print("Reasons:", dict(reasons))
    print(f"Wrote {report}")


if __name__ == "__main__":
    main()
