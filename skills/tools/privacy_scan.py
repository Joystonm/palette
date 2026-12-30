"""Scan imported skills for likely credentials, secrets, and personal data.

This scanner is intentionally conservative and never prints raw secret values.
It writes a Markdown report with masked evidence so a human can review flags.

Usage:
    python privacy_scan.py
    python privacy_scan.py --json
"""

from __future__ import annotations

import argparse
import json
import re
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SKILLS_ROOT = Path(__file__).resolve().parents[1]
LIBRARY = SKILLS_ROOT / "library"
REPORTS = SKILLS_ROOT / "imports"

MAX_TEXT_BYTES = 2_000_000
BINARY_SUFFIXES = {
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".svgz", ".pdf", ".zip", ".gz", ".tar",
    ".7z", ".rar", ".mp4", ".mov", ".mkv", ".webm", ".mp3", ".wav", ".m4a", ".woff", ".woff2",
    ".ttf", ".otf", ".eot", ".exe", ".dll", ".so", ".dylib", ".pyc", ".class", ".jar", ".bin",
    ".sqlite", ".db", ".wasm",
}

SECRET_PATTERNS: dict[str, re.Pattern[str]] = {
    "private_key_block": re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----"),
    "aws_access_key": re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
    "github_token": re.compile(r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b"),
    "github_fine_grained_pat": re.compile(r"\bgithub_pat_[A-Za-z0-9_]{30,}\b"),
    "openai_key": re.compile(r"\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}\b"),
    "anthropic_key": re.compile(r"\bsk-ant-[A-Za-z0-9_-]{20,}\b"),
    "stripe_key": re.compile(r"\bsk_(?:live|test)_[A-Za-z0-9]{16,}\b"),
    "slack_token": re.compile(r"\bxox[baprs]-[A-Za-z0-9-]{10,}\b"),
    "google_api_key": re.compile(r"\bAIza[0-9A-Za-z_-]{30,}\b"),
    "npm_token": re.compile(r"\bnpm_[A-Za-z0-9]{30,}\b"),
    "telegram_bot_token": re.compile(r"\b\d{8,10}:[A-Za-z0-9_-]{35}\b"),
    "jwt": re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b"),
    "bearer_token": re.compile(r"(?i)\bAuthorization\s*:\s*Bearer\s+[A-Za-z0-9._\-]{20,}"),
    "database_url_with_password": re.compile(
        r"(?i)\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp)://[^\s'\"<>]+:[^\s'\"<>@]+@"
    ),
    "generic_secret_assignment": re.compile(
        r"(?i)\b(?:api[_-]?key|api[_-]?secret|access[_-]?token|auth[_-]?token|client[_-]?secret|"
        r"refresh[_-]?token|password|passwd|secret[_-]?key|private[_-]?key)\b\s*[:=]\s*['\"]([^'\"\s]{12,})['\"]"
    ),
}

PLACEHOLDER_HINTS = (
    "example", "placeholder", "your_", "your-", "changeme", "change_me", "dummy", "fake",
    "sample", "redacted", "insert_", "replace_", "todo", "xxxx", "****", "<", ">", "${", "{{",
    "os.environ", "process.env", "env.", "test_", "not-a-real", "not_a_real",
)
PLACEHOLDER_EXACT = {
    "password", "password123", "secret", "mysecret", "your_api_key", "your-api-key",
    "test", "test123", "123456", "abcdef", "abcdefghijklmnop",
}

EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
EMAIL_SAFE_DOMAINS = (
    "example.com", "example.org", "example.net", "email.com", "domain.com", "yourcompany.com",
    "company.com", "acme.com", "test.com", "localhost.com", "anthropic.com", "openai.com",
    "github.com", "users.noreply.github.com", "noreply.github.com",
)
EMAIL_SAFE_LOCAL = ("you", "your", "name", "user", "email", "test", "example", "noreply", "no-reply", "support", "hello", "info")

WINDOWS_USER_PATH_RE = re.compile(r"[A-Za-z]:\\Users\\([^\\\s\"'`<>|]+)")
UNIX_USER_PATH_RE = re.compile(r"(?<![\w.])/Users/([^/\s\"'`<>]+)|(?<![\w.])/home/([^/\s\"'`<>]+)")

PERSONAL_NAMES = ("joyston",)


def is_text_file(path: Path) -> bool:
    if path.suffix.lower() in BINARY_SUFFIXES:
        return False
    try:
        if path.stat().st_size > MAX_TEXT_BYTES:
            return False
        with path.open("rb") as handle:
            sample = handle.read(4096)
        return b"\x00" not in sample
    except OSError:
        return False


def mask(value: str, keep: int = 4) -> str:
    value = value.strip()
    if len(value) <= keep * 2:
        return "*" * len(value)
    return f"{value[:keep]}…{value[-2:]} ({len(value)} chars)"


def is_placeholder(value: str) -> bool:
    low = value.lower()
    if low in PLACEHOLDER_EXACT:
        return True
    return any(hint in low for hint in PLACEHOLDER_HINTS)


def scan_file(path: Path) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return findings

    lines = text.splitlines()
    for name, pattern in SECRET_PATTERNS.items():
        for match in pattern.finditer(text):
            value = match.group(1) if match.lastindex else match.group(0)
            if name == "generic_secret_assignment" and is_placeholder(value):
                continue
            line_no = text.count("\n", 0, match.start()) + 1
            line = lines[line_no - 1] if 0 < line_no <= len(lines) else ""
            findings.append(
                {
                    "kind": "secret",
                    "rule": name,
                    "path": path,
                    "line": line_no,
                    "masked": mask(value),
                    "excerpt": mask_line(line, value),
                }
            )

    for match in EMAIL_RE.finditer(text):
        email = match.group(0)
        local, _, domain = email.partition("@")
        if domain.lower().endswith(EMAIL_SAFE_DOMAINS):
            continue
        if local.lower() in EMAIL_SAFE_LOCAL:
            continue
        line_no = text.count("\n", 0, match.start()) + 1
        line = lines[line_no - 1] if 0 < line_no <= len(lines) else ""
        findings.append(
            {
                "kind": "personal",
                "rule": "email_address",
                "path": path,
                "line": line_no,
                "masked": f"{local[:2]}…@{domain}",
                "excerpt": mask_line(line, email),
            }
        )

    for pattern, rule in ((WINDOWS_USER_PATH_RE, "windows_user_path"), (UNIX_USER_PATH_RE, "unix_user_path")):
        for match in pattern.finditer(text):
            username = match.group(1) or (match.group(2) if match.lastindex and match.lastindex >= 2 else None)
            if not username:
                continue
            if username.lower() in {"user", "users", "you", "yourname", "username", "example", "public", "shared", "runner"}:
                continue
            line_no = text.count("\n", 0, match.start()) + 1
            line = lines[line_no - 1] if 0 < line_no <= len(lines) else ""
            findings.append(
                {
                    "kind": "personal",
                    "rule": rule,
                    "path": path,
                    "line": line_no,
                    "masked": f"…{username[:2]}…",
                    "excerpt": mask_line(line, match.group(0)),
                }
            )

    lower = text.lower()
    for personal in PERSONAL_NAMES:
        start = 0
        while True:
            idx = lower.find(personal, start)
            if idx < 0:
                break
            line_no = text.count("\n", 0, idx) + 1
            findings.append(
                {
                    "kind": "personal",
                    "rule": "personal_name",
                    "path": path,
                    "line": line_no,
                    "masked": f"{personal[:2]}…",
                    "excerpt": "",
                }
            )
            start = idx + len(personal)

    return findings


def mask_line(line: str, value: str) -> str:
    stripped = line.strip().replace(value, mask(value))
    if len(stripped) > 160:
        stripped = stripped[:157] + "…"
    return stripped


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--json", action="store_true", help="Print JSON instead of writing a report.")
    args = parser.parse_args()

    files = [path for path in LIBRARY.rglob("*") if path.is_file() and is_text_file(path)]
    all_findings: list[dict[str, Any]] = []
    for path in files:
        all_findings.extend(scan_file(path))

    by_rule = Counter(f["rule"] for f in all_findings)
    by_skill = Counter()
    for finding in all_findings:
        rel = finding["path"].relative_to(LIBRARY)
        by_skill[rel.parts[1] if len(rel.parts) > 1 else rel.parts[0]] += 1

    serializable = [
        {
            "kind": f["kind"],
            "rule": f["rule"],
            "path": f["path"].relative_to(SKILLS_ROOT).as_posix(),
            "line": f["line"],
            "masked": f["masked"],
            "excerpt": f["excerpt"],
        }
        for f in all_findings
    ]

    if args.json:
        print(json.dumps({
            "scanned_files": len(files),
            "finding_count": len(all_findings),
            "by_rule": dict(sorted(by_rule.items())),
            "findings": serializable,
        }, indent=2))
        return

    now = datetime.now(timezone.utc).replace(microsecond=0)
    report_lines = [
        "# Privacy and credential scan",
        "",
        f"- Generated: {now.isoformat()}",
        f"- Text files scanned: {len(files)}",
        f"- Findings: {len(all_findings)}",
        "",
        "Raw values are masked. Review every flag before publishing or sharing a skill.",
        "",
        "## Findings by rule",
        "",
    ]
    if by_rule:
        for rule, count in sorted(by_rule.items()):
            report_lines.append(f"- `{rule}`: {count}")
    else:
        report_lines.append("- None")

    report_lines += ["", "## Findings by skill", ""]
    if by_skill:
        for skill, count in by_skill.most_common():
            report_lines.append(f"- `{skill}`: {count}")
    else:
        report_lines.append("- None")

    report_lines += ["", "## Details", ""]
    if serializable:
        report_lines += ["| Kind | Rule | Location | Line | Masked value |", "| --- | --- | --- | ---: | --- |"]
        for f in serializable:
            excerpt = f["excerpt"].replace("|", "\\|").replace("`", "'")
            report_lines.append(
                f"| {f['kind']} | {f['rule']} | `{f['path']}` | {f['line']} | {f['masked']} — {excerpt} |"
            )
    else:
        report_lines.append("No likely credentials or personal data were detected.")

    report = "\n".join(report_lines) + "\n"
    out_dir = REPORTS
    out_dir.mkdir(parents=True, exist_ok=True)
    report_path = out_dir / f"privacy-scan-{now.date().isoformat()}.md"
    report_path.write_text(report, encoding="utf-8")
    print(f"Scanned {len(files)} text files; {len(all_findings)} findings.")
    print("By rule:", dict(sorted(by_rule.items())))
    print("By skill (top 12):", by_skill.most_common(12))
    print("Report:", report_path)


if __name__ == "__main__":
    main()
