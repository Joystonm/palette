#!/usr/bin/env python3
"""Import agent skills from high-signal public GitHub repositories.

Repositories are discovered through AIsa's Twitter and GitHub search endpoints
(see `aisa_sources.json`). The importer does a blobless shallow clone, reads
only skill folders, and copies text/code files into `library/aisa/`.

Usage:
    python tools/import_aisa_skills.py
    python tools/import_aisa_skills.py --only mattpocock/skills
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath
from typing import Any

import yaml

TOOLS_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(TOOLS_DIR))
import import_claude_skills as base  # noqa: E402

SKILLS_ROOT = base.SKILLS_ROOT
LIBRARY = base.LIBRARY
MANIFEST_PATH = base.MANIFEST_PATH
SOURCES_PATH = TOOLS_DIR / "aisa_sources.json"
SOURCE_NAME = "aisa-github"
AISA_DIR = LIBRARY / "aisa"

MAX_FILE_BYTES = 400_000
MAX_SKILL_BYTES = 2_500_000
MAX_SKILL_MD_BYTES = 2_000_000
CLONE_TIMEOUT = 300

IGNORED_PARTS = {
    ".git",
    "node_modules",
    "__pycache__",
    ".pytest_cache",
    ".mypy_cache",
    ".ruff_cache",
    ".venv",
    "venv",
    "dist",
    "build",
    ".next",
    ".turbo",
    ".cache",
    "coverage",
}
BINARY_EXTENSIONS = {
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".webp",
    ".ico",
    ".icns",
    ".bmp",
    ".tiff",
    ".mp4",
    ".mov",
    ".webm",
    ".mkv",
    ".avi",
    ".wav",
    ".mp3",
    ".m4a",
    ".ogg",
    ".woff",
    ".woff2",
    ".ttf",
    ".otf",
    ".eot",
    ".pdf",
    ".zip",
    ".tar",
    ".gz",
    ".7z",
    ".rar",
    ".exe",
    ".dll",
    ".so",
    ".dylib",
    ".bin",
    ".psd",
    ".ai",
    ".fig",
    ".sketch",
    ".blend",
    ".fbx",
    ".glb",
    ".gltf",
    ".pkl",
    ".pt",
    ".onnx",
    ".h5",
    ".db",
    ".sqlite",
    ".sqlite3",
    ".class",
    ".jar",
    ".apk",
    ".ipa",
    ".dmg",
    ".iso",
}


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def run_git(cwd: Path, *args: str, timeout: int = 180) -> subprocess.CompletedProcess[bytes]:
    return subprocess.run(
        ["git", "-c", "core.longpaths=true", "-C", str(cwd), *args],
        capture_output=True,
        timeout=timeout,
    )


REPO_CATEGORY_FALLBACK = {
    "affaan-m/ECC": "workflow",
    "github/awesome-copilot": "code",
    "MengTo/Skills": "design",
    "cursor/plugins": "code",
    "wshobson/agents": "code",
    "garrytan/gstack": "code",
    "koolamusic/claudefiles": "code",
    "mattpocock/skills": "code",
    "openai/skills": "code",
    "cloudflare/skills": "code",
    "alchaincyf/nuwa-skill": "workflow",
    "JuliusBrussee/caveman": "workflow",
    "expo/skills": "code",
    "trailofbits/skills": "security",
    "poteto/noodle": "workflow",
    "hashicorp/agent-skills": "code",
    "ofershap/grok-bot-skills": "code",
    "eho/agent-skills": "workflow",
    "huggingface/skills": "code",
    "boraoztunc/skills": "writing",
    "JimLiu/baoyu-skills": "writing",
    "TheOrcDev/skills": "code",
    "elevenlabs/skills": "video",
    "addyosmani/agent-skills": "code",
    "udecode/ustack": "code",
    "obsidianmd/obsidian-skills": "workflow",
    "obra/superpowers": "workflow",
    "ninehills/skills": "workflow",
    "DietrichGebert/ponytail": "code",
    "browserbase/skills": "code",
    "backnotprop/pstack": "code",
    "KKKKhazix/khazix-skills": "workflow",
    "yan-labs/yan-skills": "workflow",
    "emilkowalski/skills": "design",
    "poteto/brainmaxxing": "workflow",
    "daniellockyer/dstack": "workflow",
    "janestreet/agent_skills": "code",
    "davila7/claude-code-templates": "code",
    "cafe3310/public-agent-skills": "workflow",
    "fabricioctelles/skills": "code",
    "nagi-studio/skills": "workflow",
    "romiluz13/cc10x": "workflow",
    "smallnest/goal-workflow": "workflow",
    "Fredasterehub/kiln": "workflow",
    "alirezarezvani/claude-skills": "code",
    "VoltAgent/claude-code-skills": "code",
    "sickn33/agentic-awesome-skills": "code",
    "Shubhamsaboo/awesome-llm-apps": "code",
}


def classify_skill(repo: str, folder: str, name: str, description: str, hint: str | None = None) -> str:
    category = base.classify(f"{folder} {name}", description)
    if category != "other":
        return category
    return hint or REPO_CATEGORY_FALLBACK.get(repo, "other")


def parse_frontmatter(text: str) -> tuple[dict[str, Any], bool]:
    if not text.startswith("---"):
        return {}, False
    lines = text.splitlines()
    end = None
    for index in range(1, len(lines)):
        if lines[index].strip() == "---":
            end = index
            break
    if end is None:
        return {}, False
    try:
        data = yaml.safe_load("\n".join(lines[1:end])) or {}
    except yaml.YAMLError:
        return {}, False
    return (data if isinstance(data, dict) else {}), True


def normalize_text(value: Any) -> str:
    if value is None:
        return ""
    return re.sub(r"\s+", " ", str(value)).strip()


def fallback_description(text: str) -> str:
    body = text
    if body.startswith("---"):
        parts = body.split("---", 2)
        if len(parts) == 3:
            body = parts[2]
    for block in re.split(r"\n\s*\n", body):
        lines = [
            line.strip()
            for line in block.splitlines()
            if line.strip() and not line.strip().startswith(("#", "```", "|", "-"))
        ]
        cleaned = " ".join(lines).strip()
        if cleaned:
            return cleaned[:240]
    return ""


def should_include_file(path: str) -> bool:
    parts = PurePosixPath(path).parts
    if any(part in IGNORED_PARTS for part in parts):
        return False
    name = parts[-1]
    if base.is_secret_file(name):
        return False
    if PurePosixPath(name).suffix.lower() in BINARY_EXTENSIONS:
        return False
    return True


def repo_short_name(repo: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", repo.lower()).strip("-")


def unique_slug(base_slug: str, repo: str, used: set[str]) -> str:
    candidate = base_slug or "skill"
    if candidate not in used:
        return candidate
    suffix = repo_short_name(repo)
    candidate = f"{base_slug}-{suffix}"
    index = 2
    while candidate in used:
        candidate = f"{base_slug}-{suffix}-{index}"
        index += 1
    return candidate


def load_sources() -> list[dict[str, Any]]:
    return json.loads(SOURCES_PATH.read_text(encoding="utf-8"))


def list_tree(repo_path: Path) -> list[tuple[str, str, str]]:
    result = run_git(repo_path, "ls-tree", "-r", "HEAD")
    if result.returncode != 0:
        raise RuntimeError(result.stderr.decode("utf-8", errors="replace")[:300])
    entries: list[tuple[str, str, str]] = []
    for line in result.stdout.decode("utf-8", errors="replace").splitlines():
        if "\t" not in line:
            continue
        meta, path = line.split("\t", 1)
        bits = meta.split()
        if len(bits) != 3:
            continue
        mode, kind, oid = bits
        if kind == "blob" and mode in {"100644", "100755"}:
            entries.append((path, oid, mode))
    return entries


def fetch_raw_files(repo: str, paths: list[str]) -> dict[str, bytes]:
    if not paths:
        return {}
    results: dict[str, bytes] = {}

    def fetch(path: str) -> tuple[str, bytes | None]:
        url = f"https://raw.githubusercontent.com/{repo}/HEAD/{urllib.parse.quote(path, safe='/')}"
        for attempt in range(2):
            try:
                request = urllib.request.Request(url, headers={"User-Agent": "PalateSkillImporter/1.0"})
                with urllib.request.urlopen(request, timeout=35) as response:
                    return path, response.read()
            except Exception:  # noqa: BLE001
                if attempt == 0:
                    time.sleep(0.5)
        return path, None

    with ThreadPoolExecutor(max_workers=10) as pool:
        futures = [pool.submit(fetch, path) for path in paths]
        for future in as_completed(futures):
            path, data = future.result()
            if data is not None:
                results[path] = data
    return results


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_existing_aisa_records() -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    if not AISA_DIR.is_dir():
        return records
    source_meta = {item["repo"]: item for item in load_sources()}
    for source_path in sorted(AISA_DIR.rglob("source.json")):
        skill_dir = source_path.parent
        skill_file = skill_dir / "SKILL.md"
        if not skill_file.is_file():
            continue
        try:
            source_record = json.loads(source_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        text = skill_file.read_text(encoding="utf-8", errors="replace")
        frontmatter, has_frontmatter = parse_frontmatter(text)
        folder_name = skill_dir.name
        name = normalize_text(frontmatter.get("name")) or folder_name
        description = normalize_text(frontmatter.get("description")) or fallback_description(text)
        if not description:
            description = "Agent skill imported from a public repository."
        repo = source_record.get("repo") or ""
        hint = source_meta.get(repo, {}).get("category")
        category = classify_skill(repo, folder_name, name, description, hint)
        digest = source_record.get("skill_sha256") or sha256_file(skill_file)
        tests = base.detect_tests(skill_dir)
        file_count, size_bytes = base.skill_inventory(skill_dir)
        rel_path = skill_dir.relative_to(SKILLS_ROOT).as_posix()
        slug = skill_dir.name
        license_value = source_record.get("license") or "see upstream"
        tags = sorted({part for part in re.split(r"[-_]+", slug) if len(part) > 1} | {category})[:8]
        notes = []
        if not has_frontmatter:
            notes.append("Missing or invalid YAML frontmatter")
        if not tests:
            notes.append("No tests found")
        records.append(
            {
                "id": source_record.get("id") or f"aisa/{source_record.get('creator', 'repo')}/{repo.split('/', 1)[-1] if '/' in repo else repo}/{slug}",
                "slug": slug,
                "name": name,
                "description": description,
                "category": category,
                "tags": tags,
                "source": SOURCE_NAME,
                "creator": source_record.get("creator") or (repo.split("/", 1)[0] if "/" in repo else ""),
                "repo": repo,
                "upstream_url": source_record.get("upstream_url") or f"https://github.com/{repo}",
                "source_path": source_record.get("source_path") or f"https://github.com/{repo}",
                "path": rel_path,
                "skill_file": f"{rel_path}/SKILL.md",
                "has_tests": bool(tests),
                "tests": tests,
                "file_count": file_count,
                "size_bytes": size_bytes,
                "sha256": digest,
                "license": license_value,
                "status": "imported",
                "imported_at": source_record.get("imported_at") or utc_now(),
                "duplicate_of": None,
                "notes": "; ".join(notes),
            }
        )
    return records


def import_repo(
    repo: str,
    meta: dict[str, Any],
    *,
    used_slugs: set[str],
    used_hashes: set[str],
    now: str,
    work_root: Path,
) -> tuple[list[dict[str, Any]], int, str]:
    owner, repo_name = repo.split("/", 1)
    tmp_parent = Path(tempfile.mkdtemp(prefix="aisa-", dir=str(work_root)))
    repo_path = tmp_parent / "repo"
    record_count = 0
    skipped_duplicates = 0
    try:
        clone = subprocess.run(
            [
                "git",
                "-c",
                "core.longpaths=true",
                "clone",
                "--depth",
                "1",
                "--filter=blob:none",
                "--no-checkout",
                "--quiet",
                f"https://github.com/{repo}.git",
                str(repo_path),
            ],
            capture_output=True,
            text=True,
            timeout=CLONE_TIMEOUT,
        )
        if clone.returncode != 0:
            return [], 0, f"clone failed: {clone.stderr.strip()[:180]}"

        entries = list_tree(repo_path)
        if not entries:
            return [], 0, "empty tree"

        dirs: dict[str, list[tuple[str, str]]] = {}
        for path, oid, _mode in entries:
            if not path.endswith("SKILL.md"):
                continue
            parts = PurePosixPath(path).parts
            if any(p in IGNORED_PARTS for p in parts):
                continue
            directory = str(PurePosixPath(path).parent)
            if directory == ".":
                directory = ""
            dirs.setdefault(directory, []).append((path, oid))

        if not dirs:
            return [], 0, "no SKILL.md"

        selected_by_dir: dict[str, list[tuple[str, str]]] = {}
        for directory in dirs:
            prefix = f"{directory}/" if directory else ""
            selected: list[tuple[str, str]] = []
            for path, _oid, _mode in entries:
                if directory:
                    if not path.startswith(prefix):
                        continue
                    relative = path[len(prefix):]
                else:
                    relative = path
                if not relative:
                    continue
                if relative == "SKILL.md":
                    selected.append((relative, path))
                    continue
                if path.endswith("SKILL.md") or not should_include_file(path):
                    continue
                selected.append((relative, path))
            if any(rel == "SKILL.md" for rel, _ in selected):
                selected_by_dir[directory] = selected

        all_paths = sorted({full_path for files in selected_by_dir.values() for _rel, full_path in files})
        raw_files = fetch_raw_files(repo, all_paths)

        records: list[dict[str, Any]] = []
        for directory, selected in selected_by_dir.items():
            skill_path = next((full_path for rel, full_path in selected if rel == "SKILL.md"), None)
            skill_bytes = raw_files.get(skill_path) if skill_path else None
            if not skill_bytes or len(skill_bytes) > MAX_SKILL_MD_BYTES:
                continue
            digest = hashlib.sha256(skill_bytes).hexdigest()
            if digest in used_hashes:
                skipped_duplicates += 1
                continue

            skill_text = skill_bytes.decode("utf-8", errors="replace")
            frontmatter, has_frontmatter = parse_frontmatter(skill_text)
            folder_name = PurePosixPath(directory).name if directory else repo_name
            name = normalize_text(frontmatter.get("name")) or folder_name
            description = normalize_text(frontmatter.get("description")) or fallback_description(skill_text)
            if not description:
                description = "Agent skill imported from a public repository."
            license_value = normalize_text(frontmatter.get("license")) or "see upstream"
            category = classify_skill(repo, folder_name, name, description, meta.get("category"))

            slug = unique_slug(base.make_slug(folder_name), repo, used_slugs)
            dest = AISA_DIR / owner / repo_name / slug
            if dest.exists():
                shutil.rmtree(dest)
            dest.mkdir(parents=True, exist_ok=True)

            selected_for_write: list[tuple[str, bytes]] = [("SKILL.md", skill_bytes)]
            total_bytes = len(skill_bytes)
            for rel, full_path in selected:
                if rel == "SKILL.md":
                    continue
                data = raw_files.get(full_path)
                if data is None or len(data) > MAX_FILE_BYTES:
                    continue
                if total_bytes + len(data) > MAX_SKILL_BYTES:
                    continue
                selected_for_write.append((rel, data))
                total_bytes += len(data)

            for rel, data in selected_for_write:
                target = dest / rel
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)

            source_record = {
                "id": f"aisa/{owner}/{repo_name}/{slug}",
                "name": name,
                "source": SOURCE_NAME,
                "source_path": f"https://github.com/{repo}",
                "creator": owner,
                "repo": repo,
                "upstream_url": f"https://github.com/{repo}/tree/HEAD/{directory}" if directory else f"https://github.com/{repo}",
                "imported_at": now,
                "skill_sha256": digest,
                "license": license_value,
                "category": category,
                "has_frontmatter": has_frontmatter,
            }
            (dest / "source.json").write_text(json.dumps(source_record, indent=2) + "\n", encoding="utf-8")

            tests = base.detect_tests(dest)
            file_count, size_bytes = base.skill_inventory(dest)
            tags = sorted({part for part in re.split(r"[-_]+", slug) if len(part) > 1} | {category})[:8]
            rel_path = dest.relative_to(SKILLS_ROOT).as_posix()
            notes = []
            if not has_frontmatter:
                notes.append("Missing or invalid YAML frontmatter")
            if not tests:
                notes.append("No tests found")

            records.append(
                {
                    "id": f"aisa/{owner}/{repo_name}/{slug}",
                    "slug": slug,
                    "name": name,
                    "description": description,
                    "category": category,
                    "tags": tags,
                    "source": SOURCE_NAME,
                    "creator": owner,
                    "repo": repo,
                    "upstream_url": source_record["upstream_url"],
                    "source_path": f"https://github.com/{repo}",
                    "path": rel_path,
                    "skill_file": f"{rel_path}/SKILL.md",
                    "has_tests": bool(tests),
                    "tests": tests,
                    "file_count": file_count,
                    "size_bytes": size_bytes,
                    "sha256": digest,
                    "license": license_value,
                    "status": "imported",
                    "imported_at": now,
                    "duplicate_of": None,
                    "notes": "; ".join(notes),
                }
            )
            used_slugs.add(slug)
            used_hashes.add(digest)
            record_count += 1

        return records, skipped_duplicates, ""
    except subprocess.TimeoutExpired:
        return [], 0, "timeout"
    except Exception as exc:  # noqa: BLE001
        return [], 0, f"{type(exc).__name__}: {str(exc)[:180]}"
    finally:
        shutil.rmtree(tmp_parent, ignore_errors=True)


def update_manifest(new_records: list[dict[str, Any]], now: str, base_records: list[dict[str, Any]] | None = None) -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8")) if MANIFEST_PATH.is_file() else {}
    kept = [entry for entry in manifest.get("skills", []) if entry.get("source") != SOURCE_NAME]
    all_entries = kept + (base_records or []) + new_records
    by_category = Counter(entry.get("category") or "other" for entry in all_entries)
    by_source = Counter(entry.get("source") or "unknown" for entry in all_entries)

    manifest["schema_version"] = "1.0"
    manifest["generated_at"] = now
    manifest["description"] = "Canonical index of skills available to the Palate platform."
    roots = manifest.get("roots") or {}
    roots.update(
        {
            "library": "library",
            "claude_personal": "library/claude",
            "claude_plugins": "library/claude-plugins",
            "drive_imports": "library/drive",
            "skill_issue": "library/skill-issue",
            "aisa_github": "library/aisa",
        }
    )
    manifest["roots"] = roots
    old_totals = manifest.get("totals") or {}
    manifest["totals"] = {
        "skills": len(all_entries),
        "with_tests": sum(1 for entry in all_entries if entry.get("has_tests")),
        "duplicates_skipped": old_totals.get("duplicates_skipped", 0),
        "by_category": dict(sorted(by_category.items())),
        "by_source": dict(sorted(by_source.items())),
    }
    manifest["skills"] = sorted(all_entries, key=lambda entry: (entry.get("slug", ""), entry.get("id", "")))
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", action="append", default=[], help="Import only these owner/repo values")
    parser.add_argument("--append", action="store_true", help="Keep the existing library/aisa import and append new repos")
    parser.add_argument("--skip-existing", action="store_true", help="With --append, skip repos already present in library/aisa")
    args = parser.parse_args()

    now = utc_now()
    work_root = Path(tempfile.gettempdir())
    sources = load_sources()
    if args.only:
        wanted = {repo.lower() for repo in args.only}
        sources = [item for item in sources if item["repo"].lower() in wanted]

    base_records: list[dict[str, Any]] = []
    if args.append:
        AISA_DIR.mkdir(parents=True, exist_ok=True)
        base_records = load_existing_aisa_records()
        existing_repos = {record["repo"] for record in base_records if record.get("repo")}
        if args.skip_existing:
            sources = [item for item in sources if item["repo"] not in existing_repos]
    else:
        if AISA_DIR.exists():
            shutil.rmtree(AISA_DIR)
        AISA_DIR.mkdir(parents=True, exist_ok=True)

    used_slugs: set[str] = set()
    used_hashes: set[str] = set()
    if MANIFEST_PATH.is_file():
        existing = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        for entry in existing.get("skills", []):
            if entry.get("source") == SOURCE_NAME:
                continue
            if entry.get("slug"):
                used_slugs.add(entry["slug"])
            if entry.get("sha256"):
                used_hashes.add(entry["sha256"])
    for record in base_records:
        if record.get("slug"):
            used_slugs.add(record["slug"])
        if record.get("sha256"):
            used_hashes.add(record["sha256"])

    all_records: list[dict[str, Any]] = []
    report: list[dict[str, Any]] = []
    skipped_total = 0

    for index, source in enumerate(sources, start=1):
        repo = source["repo"]
        records, skipped, error = import_repo(
            repo,
            source,
            used_slugs=used_slugs,
            used_hashes=used_hashes,
            now=now,
            work_root=work_root,
        )
        all_records.extend(records)
        skipped_total += skipped
        report.append({"repo": repo, "imported": len(records), "duplicates": skipped, "error": error})
        status = f"{len(records)} skills" if records else (error or "0 skills")
        print(f"[{index:02}/{len(sources):02}] {repo}: {status}", flush=True)

    update_manifest(all_records, now, base_records=base_records)

    by_category = Counter(record["category"] for record in all_records)
    print(f"\nImported {len(all_records)} new skills from {len(sources)} repositories.")
    print(f"Kept {len(base_records)} existing AIsa skills.")
    print(f"Skipped {skipped_total} duplicate SKILL.md files.")
    print("By category (new batch):", dict(sorted(by_category.items())))

    imports_dir = SKILLS_ROOT / "imports"
    imports_dir.mkdir(parents=True, exist_ok=True)
    report_path = imports_dir / f"aisa-import-{now[:10]}.md"
    lines = [
        f"# AIsa GitHub skill import — {now[:10]}",
        "",
        "Repositories were discovered with AIsa's Twitter/X and GitHub search endpoints, then read with blobless shallow clones.",
        "",
        f"- New skills added: **{len(all_records)}**",
        f"- AIsa skills already present: **{len(base_records)}**",
        f"- Duplicate SKILL.md files skipped: **{skipped_total}**",
        f"- Repositories attempted: **{len(sources)}**",
        "",
        "| Repository | Imported | Skipped duplicates | Notes |",
        "| --- | ---: | ---: | --- |",
    ]
    for row in report:
        lines.append(f"| `{row['repo']}` | {row['imported']} | {row['duplicates']} | {row['error'] or ''} |")
    report_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {report_path}")


if __name__ == "__main__":
    main()
