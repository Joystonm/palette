"""Import the skill-issue.in catalog into the Palate skill library.

The public catalog JSON is stored in library/skill-issue/catalog.json. For every
record this script creates a cataloged skill folder. Where a public GitHub
SKILL.md can be resolved from the listed upstream link, the canonical document
is saved as SKILL.md; otherwise an UPSTREAM.md summary is written and the entry
is marked cataloged.

Usage:
    python extract_skill_issue.py
    python extract_skill_issue.py --metadata-only
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SKILLS_ROOT = Path(__file__).resolve().parents[1]
CATALOG_DIR = SKILLS_ROOT / "library" / "skill-issue"
CATALOG_PATH = CATALOG_DIR / "catalog.json"
TRENDING_PATH = CATALOG_DIR / "trending.json"
MANIFEST_PATH = SKILLS_ROOT / "manifest.json"

MAX_SKILL_BYTES = 500_000
USER_AGENT = "PalateSkillLibrary/1.0 (+https://palate.local)"
DOMAIN_TO_CATEGORY = {
    "Design": "design",
    "Frontend": "code",
    "Backend": "code",
    "Motion Graphics": "video",
    "Automation Tools": "workflow",
    "Research": "research",
    "Finance": "research",
    "Social Media": "writing",
    "Game Dev": "code",
}
TRENDING_IDS: list[str] = []
FETCH_CACHE: dict[str, str | None] = {}


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return (slug or "skill")[:64].strip("-")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def fetch_text(url: str, timeout: int = 6) -> str | None:
    if url in FETCH_CACHE:
        return FETCH_CACHE[url]
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/plain, text/markdown, text/html;q=0.8, */*;q=0.5",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            if getattr(response, "status", 200) != 200:
                FETCH_CACHE[url] = None
                return None
            raw = response.read(MAX_SKILL_BYTES + 1)
            if len(raw) > MAX_SKILL_BYTES:
                raw = raw[:MAX_SKILL_BYTES]
            text = raw.decode("utf-8", errors="replace")
            FETCH_CACHE[url] = text
            return text
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, OSError):
        FETCH_CACHE[url] = None
        return None


def raw_url(owner: str, repo: str, branch: str, path: str) -> str:
    return f"https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{path.lstrip('/')}"


def github_raw_candidates(link: str, name: str) -> list[str]:
    parsed = urllib.parse.urlparse(link)
    if parsed.netloc.lower() not in {"github.com", "www.github.com"}:
        return []
    parts = [p for p in parsed.path.split("/") if p]
    if len(parts) < 2:
        return []

    owner, repo = parts[0], parts[1]
    kind = parts[2] if len(parts) > 2 else ""
    name_slug = slugify(name)
    candidates: list[str] = []

    if kind == "blob" and len(parts) >= 5:
        return [raw_url(owner, repo, parts[3], "/".join(parts[4:]))]

    base = ""
    branches: list[str] = ["main", "master"]
    if kind == "tree" and len(parts) >= 4:
        branches = [parts[3]] + [b for b in ("main", "master") if b != parts[3]]
        base = "/".join(parts[4:])

    path_candidates = []
    if base:
        path_candidates += [
            f"{base}/SKILL.md",
            f"{base}/skills/{name_slug}/SKILL.md",
            f"{base}/{name_slug}/SKILL.md",
        ]
    else:
        path_candidates += [
            "SKILL.md",
            f"skills/{name_slug}/SKILL.md",
            f"{name_slug}/SKILL.md",
            f".claude/skills/{name_slug}/SKILL.md",
            f".agents/skills/{name_slug}/SKILL.md",
        ]
    path_candidates += [
        f"skills/{name_slug}/skill.md",
        "skill.md",
    ]

    seen: set[str] = set()
    for branch in branches:
        for path in path_candidates:
            candidate = raw_url(owner, repo, branch, path)
            if candidate not in seen:
                seen.add(candidate)
                candidates.append(candidate)
    return candidates[:8]


def page_github_candidates(link: str, name: str) -> list[str]:
    html = fetch_text(link, timeout=12)
    if not html:
        return []
    matches = re.findall(r"https?://github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+)", html)
    for owner, repo in matches:
        if owner.lower() in {"palakonweb"}:
            continue
        return github_raw_candidates(f"https://github.com/{owner}/{repo}", name)
    return []


def looks_like_skill_doc(text: str | None) -> bool:
    if not text:
        return False
    stripped = text.strip()
    if len(stripped) < 80:
        return False
    lower = stripped[:400].lower()
    if lower.startswith("<!doctype html") or lower.startswith("<html"):
        return False
    if "404: not found" in lower:
        return False
    return True


def fetch_skill_content(record: dict[str, Any]) -> tuple[str | None, str | None]:
    link = record.get("link") or ""
    name = record.get("name") or record.get("id", "")
    candidates = github_raw_candidates(link, name)

    for url in candidates:
        text = fetch_text(url)
        if looks_like_skill_doc(text):
            return text, url
    return None, None


def upstream_markdown(record: dict[str, Any], category: str) -> str:
    lines = [
        f"# {record.get('name', 'Untitled skill')}",
        "",
        f"> Cataloged from [skill-issue.in](https://skill-issue.in/). "
        f"The upstream `SKILL.md` could not be downloaded automatically, so this entry is metadata-only.",
        "",
        f"- **Creator:** {record.get('creator') or 'unknown'}",
        f"- **Domain:** {record.get('domain') or 'unknown'}",
        f"- **Niche:** {record.get('niche') or '—'}",
        f"- **Palate category:** {category}",
        f"- **What it does:** {record.get('useCase') or '—'}",
        f"- **Upstream:** {record.get('link') or '—'}",
        f"- **Install command:** `{record.get('installCommand')}`" if record.get("installCommand") else "- **Install command:** not listed",
        f"- **Signal:** {record.get('signal') or '—'}",
        "",
    ]
    return "\n".join(lines)


def tags_for(record: dict[str, Any], category: str) -> list[str]:
    candidates = [category, record.get("domain", ""), record.get("niche", ""), record.get("name", "")]
    words = re.findall(r"[a-z0-9]+", " ".join(candidates).lower())
    stop = {"and", "the", "for", "with", "tools", "graphics", "skills", "skill", "design", "general"}
    tags: list[str] = []
    for word in words:
        if len(word) < 3 or word in stop:
            continue
        if word not in tags:
            tags.append(word)
    return tags[:8]


def prepare_record(record: dict[str, Any], index: int, fetch_content: bool) -> dict[str, Any]:
    # A tiny stagger reduces the chance of triggering upstream rate limits.
    time.sleep((index % 5) * 0.02)
    content: str | None = None
    downloaded_from: str | None = None
    if fetch_content:
        content, downloaded_from = fetch_skill_content(record)
    return {"content": content, "downloaded_from": downloaded_from}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--metadata-only", action="store_true", help="Do not try to download SKILL.md content.")
    args = parser.parse_args()

    global TRENDING_IDS
    catalog: list[dict[str, Any]] = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    trending = json.loads(TRENDING_PATH.read_text(encoding="utf-8")) if TRENDING_PATH.is_file() else []
    TRENDING_IDS = list(trending)
    trending_set = set(TRENDING_IDS)

    prepared: list[tuple[dict[str, Any], dict[str, Any]]] = []
    if args.metadata_only:
        prepared = [(record, {"content": None, "downloaded_from": None}) for record in catalog]
    else:
        with ThreadPoolExecutor(max_workers=16) as pool:
            futures = {
                pool.submit(prepare_record, record, i, True): record
                for i, record in enumerate(catalog)
            }
            done = 0
            for future in as_completed(futures):
                record = futures[future]
                try:
                    prepared.append((record, future.result()))
                except Exception:
                    prepared.append((record, {"content": None, "downloaded_from": None}))
                done += 1
                if done % 30 == 0:
                    print(f"  resolved {done}/{len(catalog)} upstream skills…", flush=True)

    order = {record["id"]: index for index, record in enumerate(catalog)}
    prepared.sort(key=lambda item: order[item[0]["id"]])

    # Rebuild only the skill-issue portion of the manifest; leave other imports intact.
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    other_entries = [entry for entry in manifest["skills"] if not entry["id"].startswith("skill-issue/")]
    catalog_dir = SKILLS_ROOT / "library" / "skill-issue"

    now = utc_now()
    new_entries: list[dict[str, Any]] = []
    used_paths: set[str] = set()
    downloaded_count = 0
    catalog_only_count = 0

    for record, resolved in prepared:
        domain = record.get("domain") or "Other"
        category = DOMAIN_TO_CATEGORY.get(domain, "other")
        slug = slugify(record.get("name") or record.get("id") or "skill")
        rel = f"{category}/{slug}"
        suffix = 2
        while rel in used_paths:
            rel = f"{category}/{slug}-{suffix}"
            suffix += 1
        used_paths.add(rel)
        dest_dir = catalog_dir / rel
        if dest_dir.exists():
            shutil.rmtree(dest_dir)
        dest_dir.mkdir(parents=True, exist_ok=True)

        content = resolved.get("content")
        content_status = "downloaded" if content else "catalog-only"
        if content:
            skill_file_name = "SKILL.md"
            (dest_dir / skill_file_name).write_text(content, encoding="utf-8")
            downloaded_count += 1
        else:
            skill_file_name = "UPSTREAM.md"
            (dest_dir / skill_file_name).write_text(upstream_markdown(record, category), encoding="utf-8")
            catalog_only_count += 1

        source_record = {
            "id": f"skill-issue/{rel}",
            "name": record.get("name"),
            "source": "skill-issue",
            "source_catalog": "https://skill-issue.in/",
            "skill_issue_id": record.get("id"),
            "domain": domain,
            "niche": record.get("niche"),
            "description": record.get("useCase"),
            "creator": record.get("creator"),
            "upstream_url": record.get("link"),
            "install_command": record.get("installCommand"),
            "signal": record.get("signal"),
            "metric": record.get("metric"),
            "trending": record.get("id") in trending_set,
            "content_status": content_status,
            "downloaded_from": resolved.get("downloaded_from"),
            "imported_at": now,
        }
        (dest_dir / "source.json").write_text(json.dumps(source_record, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

        skill_bytes = (dest_dir / skill_file_name).read_bytes()
        total_size = sum(p.stat().st_size for p in dest_dir.rglob("*") if p.is_file())
        file_count = sum(1 for p in dest_dir.rglob("*") if p.is_file())
        notes: list[str] = []
        if content_status == "catalog-only":
            notes.append("Catalog-only entry; upstream SKILL.md not retrieved")
        if record.get("id") in trending_set:
            notes.append("Trending on skill-issue.in")
        metric = record.get("metric") or {}

        new_entries.append(
            {
                "id": f"skill-issue/{rel}",
                "slug": slug,
                "name": record.get("name") or record.get("id"),
                "description": record.get("useCase") or f"{record.get('name')} by {record.get('creator')}",
                "category": category,
                "tags": tags_for(record, category),
                "source": "skill-issue",
                "plugin": None,
                "source_path": record.get("link") or "https://skill-issue.in/",
                "path": f"library/skill-issue/{rel}",
                "skill_file": f"library/skill-issue/{rel}/{skill_file_name}",
                "has_tests": False,
                "tests": [],
                "file_count": file_count,
                "size_bytes": total_size,
                "sha256": sha256_bytes(skill_bytes),
                "license": "see upstream",
                "status": "imported" if content else "cataloged",
                "imported_at": now,
                "duplicate_of": None,
                "notes": "; ".join(notes),
                "upstream_url": record.get("link"),
                "creator": record.get("creator"),
                "domain": domain,
                "niche": record.get("niche"),
                "signal": record.get("signal"),
                "metric_kind": metric.get("kind"),
                "metric_value": metric.get("value"),
                "install_command": record.get("installCommand"),
                "content_status": content_status,
                "trending": record.get("id") in trending_set,
            }
        )

    # Remove empty category directories left over from earlier runs.
    for child in catalog_dir.iterdir():
        if child.is_dir() and not any(child.iterdir()):
            child.rmdir()

    skills = other_entries + new_entries
    skills.sort(key=lambda entry: entry["id"])
    by_category = Counter(entry["category"] for entry in skills)
    by_source = Counter(entry["source"] for entry in skills)

    manifest["generated_at"] = now
    manifest["totals"] = {
        "skills": len(skills),
        "with_tests": sum(1 for entry in skills if entry.get("has_tests")),
        "duplicates_skipped": manifest.get("totals", {}).get("duplicates_skipped", 0),
        "by_category": dict(sorted(by_category.items())),
        "by_source": dict(sorted(by_source.items())),
    }
    manifest["skills"] = skills
    manifest["roots"]["skill_issue"] = "library/skill-issue"
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"Catalog entries: {len(new_entries)}")
    print(f"With downloaded SKILL.md: {downloaded_count}")
    print(f"Catalog-only: {catalog_only_count}")
    print("Totals:", manifest["totals"])


if __name__ == "__main__":
    main()
