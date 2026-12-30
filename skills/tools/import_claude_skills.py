"""Import local Claude skills into the Palate skill library.

Usage:
    python import_claude_skills.py

Sources:
    ~/.claude/skills                         -> library/claude/<skill>
    installed Claude plugins with skills/    -> library/claude-plugins/<plugin>/<skill>

The script never reads Claude credentials or settings. It copies only skill
folders, excluding build artifacts and common secret file patterns.
"""

from __future__ import annotations

import fnmatch
import hashlib
import json
import re
import shutil
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import yaml

SKILLS_ROOT = Path(__file__).resolve().parents[1]
LIBRARY = SKILLS_ROOT / "library"
MANIFEST_PATH = SKILLS_ROOT / "manifest.json"
HOME = Path.home()
CLAUDE_SKILLS = HOME / ".claude" / "skills"
INSTALLED_PLUGINS = HOME / ".claude" / "plugins" / "installed_plugins.json"

IGNORED_DIRS = {
    ".git",
    "node_modules",
    "__pycache__",
    ".pytest_cache",
    ".mypy_cache",
    ".ruff_cache",
    ".venv",
    "venv",
    ".idea",
    ".vscode",
}
IGNORED_FILES = {".DS_Store", "Thumbs.db"}
SECRET_GLOBS = (
    ".env",
    ".env.*",
    "*.pem",
    "*.key",
    "*.p12",
    "*.pfx",
    "*.kdbx",
    "id_rsa*",
    "id_ed25519*",
    ".credentials*",
    "credentials.json",
    "*.secret",
    "*.secrets",
)
SAFE_ENV_EXCEPTIONS = {".env.example", ".env.sample", ".env.template"}

TEST_DIR_NAMES = {"test", "tests", "__tests__", "eval", "evals", "golden", "fixtures"}
TEST_FILE_PATTERNS = (
    "test_*.py",
    "*_test.py",
    "*.test.*",
    "*.spec.*",
    "*.eval.*",
    "eval*.json",
    "eval*.yaml",
    "eval*.yml",
    "evals*.json",
    "cases*.json",
    "golden*",
    "promptfoo*.yaml",
    "promptfooconfig.*",
)

CATEGORY_RULES: list[tuple[str, re.Pattern[str]]] = [
    (
        "security",
        re.compile(
            r"(^|[-_/\s])(hunt|redteam|red-team|bug-bounty|bb-|bugcrowd|vulnhunt|vuln|attack|recon|osint|"
            r"security|pentest|exploit|iam|vpn|apk|web2|web3|m365|okta|vmware|supply-chain|offensive|"
            r"evidence|triage|report-template|arsenal|meme-coin-audit|cloud-iam|mid-engagement)([-_/\s]|$)"
            r"|bug bounty|red team|vulnerability|penetration test|security research",
            re.I,
        ),
    ),
    (
        "video",
        re.compile(
            r"video|film|ffmpeg|storyboard|caption|remotion|hyperframe|director|reel|shotcraft|"
            r"media-use|launch-video|product-launch|vox|reference-to-motion|clipsonwhite|"
            r"midcaptions|kane-cli|titlestack|title-sequence|loop-cover|motion-|animation|"
            r"animated-chart|improve-animations|find-animation|canvas|slideup|slideshow|"
            r"renoise|newsletter-promo|apple-launch|photobehind|imagepop|textbehind|topimages",
            re.I,
        ),
    ),
    (
        "design",
        re.compile(
            r"design|figma|typography|brand|impeccable|style|slop|gridmat|printcutaway|bigwords|"
            r"kill-ai-slop|layout|aesthetic|visual|creative|print|cover",
            re.I,
        ),
    ),
    (
        "writing",
        re.compile(r"writing|writer|newsletter|copywriting|copy|brief|blog|content|seo", re.I),
    ),
    (
        "research",
        re.compile(r"research|analysis|benchmark|model-showdown|audit|compare", re.I),
    ),
    (
        "code",
        re.compile(
            r"(^|[-_/])(code|review|refactor|cli|api|sdk|mcp|git|test|frontend|backend|react|next|"
            r"node|python|automation|toolkit|registry)([-_/]|$)",
            re.I,
        ),
    ),
    (
        "workflow",
        re.compile(r"workflow|automation|agent-review|model-routing|routing|setup|task|toolkit", re.I),
    ),
]


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def is_secret_file(name: str) -> bool:
    lower = name.lower()
    if lower in SAFE_ENV_EXCEPTIONS:
        return False
    return any(fnmatch.fnmatch(lower, pattern) for pattern in SECRET_GLOBS)


def copy_ignore(_directory: str, names: list[str]) -> set[str]:
    ignored: set[str] = set()
    for name in names:
        if name in IGNORED_DIRS or name in IGNORED_FILES:
            ignored.add(name)
        elif is_secret_file(name):
            ignored.add(name)
    return ignored


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def parse_frontmatter(skill_file: Path) -> tuple[dict[str, Any], bool]:
    text = skill_file.read_text(encoding="utf-8", errors="replace")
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

    raw = "\n".join(lines[1:end])
    try:
        data = yaml.safe_load(raw) or {}
    except yaml.YAMLError:
        return {}, False
    return (data if isinstance(data, dict) else {}), True


def normalize_text(value: Any) -> str:
    if value is None:
        return ""
    return re.sub(r"\s+", " ", str(value)).strip()


def classify(name: str, description: str) -> str:
    haystack = f"{name} {description}"
    for category, pattern in CATEGORY_RULES:
        if pattern.search(haystack):
            return category
    return "other"


def make_slug(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return (slug or "skill")[:64].strip("-")


def detect_tests(skill_dir: Path) -> list[str]:
    found: list[str] = []
    for path in sorted(skill_dir.rglob("*")):
        if not path.is_file():
            continue
        rel = path.relative_to(skill_dir)
        parts = {part.lower() for part in rel.parts[:-1]}
        lower_name = path.name.lower()
        in_test_dir = bool(parts & TEST_DIR_NAMES)
        matches_file = any(fnmatch.fnmatch(lower_name, pattern) for pattern in TEST_FILE_PATTERNS)
        if in_test_dir or matches_file:
            found.append(rel.as_posix())
        if len(found) >= 200:
            break
    return found


def skill_inventory(skill_dir: Path) -> tuple[int, int]:
    count = 0
    total = 0
    for path in skill_dir.rglob("*"):
        if path.is_file() and not is_secret_file(path.name):
            count += 1
            total += path.stat().st_size
    return count, total


def import_skill(
    source_dir: Path,
    dest_dir: Path,
    *,
    source: str,
    source_id_prefix: str,
    plugin: str | None = None,
    plugin_version: str | None = None,
    now: str,
) -> dict[str, Any] | None:
    skill_md = source_dir / "SKILL.md"
    if not skill_md.is_file():
        return None

    if dest_dir.exists():
        shutil.rmtree(dest_dir)
    dest_dir.parent.mkdir(parents=True, exist_ok=True)
    shutil.copytree(source_dir, dest_dir, ignore=copy_ignore, symlinks=False)

    copied_skill_md = dest_dir / "SKILL.md"
    frontmatter, has_frontmatter = parse_frontmatter(copied_skill_md)
    fallback_name = source_dir.name
    name = normalize_text(frontmatter.get("name")) or fallback_name
    description = normalize_text(frontmatter.get("description"))
    if not description:
        description = "No description supplied in SKILL.md frontmatter."
    license_value = normalize_text(frontmatter.get("license")) or "unspecified"

    category = classify(f"{fallback_name} {name}", description)
    tests = detect_tests(dest_dir)
    file_count, size_bytes = skill_inventory(dest_dir)
    digest = sha256_file(copied_skill_md)
    slug = dest_dir.name
    skill_id = f"{source_id_prefix}/{slug}"
    rel_path = dest_dir.relative_to(SKILLS_ROOT).as_posix()

    tags = sorted({part for part in re.split(r"[-_]+", slug) if len(part) > 1} | {category})[:8]

    source_record = {
        "id": skill_id,
        "name": name,
        "source": source,
        "source_path": str(source_dir),
        "plugin": plugin,
        "plugin_version": plugin_version,
        "imported_at": now,
        "skill_sha256": digest,
        "license": license_value,
        "tests": tests,
        "has_frontmatter": has_frontmatter,
    }
    (dest_dir / "source.json").write_text(json.dumps(source_record, indent=2) + "\n", encoding="utf-8")

    file_count, size_bytes = skill_inventory(dest_dir)

    notes: list[str] = []
    if not has_frontmatter:
        notes.append("Missing or invalid YAML frontmatter")
    if not tests:
        notes.append("No tests found")

    return {
        "id": skill_id,
        "slug": slug,
        "name": name,
        "description": description,
        "category": category,
        "tags": tags,
        "source": source,
        "plugin": plugin,
        "source_path": str(source_dir),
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


def import_personal(now: str) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    if not CLAUDE_SKILLS.is_dir():
        print(f"Claude skill directory not found: {CLAUDE_SKILLS}")
        return records

    targets: list[Path] = []
    for entry in sorted(CLAUDE_SKILLS.iterdir(), key=lambda p: p.name.lower()):
        if entry.name.startswith("."):
            continue
        if entry.is_dir() or entry.is_symlink():
            if (entry / "SKILL.md").is_file():
                targets.append(entry)

    for entry in targets:
        slug = make_slug(entry.name)
        dest = LIBRARY / "claude" / slug
        record = import_skill(
            entry,
            dest,
            source="claude-personal",
            source_id_prefix="claude",
            now=now,
        )
        if record:
            records.append(record)
    return records


def import_plugins(now: str) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    if not INSTALLED_PLUGINS.is_file():
        print("No installed Claude plugins manifest found.")
        return records

    data = json.loads(INSTALLED_PLUGINS.read_text(encoding="utf-8"))
    for plugin_key, installs in (data.get("plugins") or {}).items():
        plugin_name = plugin_key.split("@", 1)[0]
        for install in installs:
            install_path = Path(install.get("installPath", ""))
            skills_dir = install_path / "skills"
            if not skills_dir.is_dir():
                continue
            version = install.get("version")

            for entry in sorted(skills_dir.iterdir(), key=lambda p: p.name.lower()):
                if not entry.is_dir() or not (entry / "SKILL.md").is_file():
                    continue
                slug = make_slug(entry.name)
                dest = LIBRARY / "claude-plugins" / plugin_name / slug
                record = import_skill(
                    entry,
                    dest,
                    source="claude-plugin",
                    source_id_prefix=f"claude-plugin/{plugin_name}",
                    plugin=plugin_name,
                    plugin_version=version,
                    now=now,
                )
                if record:
                    records.append(record)
    return records


def dedupe_records(records: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], int]:
    seen_hashes: dict[str, str] = {}
    unique: list[dict[str, Any]] = []
    duplicates = 0
    for record in sorted(records, key=lambda item: item["id"]):
        digest = record["sha256"]
        if digest in seen_hashes:
            duplicates += 1
            continue
        seen_hashes[digest] = record["id"]
        unique.append(record)
    return unique, duplicates


def main() -> None:
    now = utc_now()
    records = import_personal(now) + import_plugins(now)

    # Remove stale records that no longer exist on disk (e.g. uninstalled skills).
    existing_ids = {record["id"] for record in records}
    for old in ("claude", "claude-plugins"):
        base = LIBRARY / old
        if not base.exists():
            continue
        for skill_md in base.rglob("SKILL.md"):
            source_json = skill_md.parent / "source.json"
            if source_json.is_file():
                try:
                    old_id = json.loads(source_json.read_text(encoding="utf-8")).get("id")
                except json.JSONDecodeError:
                    old_id = None
                if old_id and old_id not in existing_ids:
                    shutil.rmtree(skill_md.parent)

    skills, duplicates = dedupe_records(records)
    by_category = Counter(skill["category"] for skill in skills)
    by_source = Counter(skill["source"] for skill in skills)

    manifest = {
        "schema_version": "1.0",
        "generated_at": now,
        "description": "Canonical index of skills available to the Palate platform.",
        "roots": {
            "library": "library",
            "claude_personal": "library/claude",
            "claude_plugins": "library/claude-plugins",
            "drive_imports": "library/drive",
        },
        "totals": {
            "skills": len(skills),
            "with_tests": sum(1 for skill in skills if skill["has_tests"]),
            "duplicates_skipped": duplicates,
            "by_category": dict(sorted(by_category.items())),
            "by_source": dict(sorted(by_source.items())),
        },
        "skills": skills,
    }

    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Imported {len(skills)} skills ({sum(1 for s in skills if s['has_tests'])} with tests).")
    print("By category:", dict(sorted(by_category.items())))
    print("By source:", dict(sorted(by_source.items())))
    if duplicates:
        print(f"Skipped {duplicates} duplicate skill(s).")


if __name__ == "__main__":
    main()
