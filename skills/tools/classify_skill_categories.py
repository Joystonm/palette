#!/usr/bin/env python3
"""Classify every Palate skill into its primary discipline with an LLM."""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SKILLS_ROOT = Path(__file__).resolve().parents[1]
MANIFEST_PATH = SKILLS_ROOT / "manifest.json"
OUTPUT_PATH = SKILLS_ROOT / "imports" / "category-classification.json"
API_URL = "https://api.aisa.one/v1/chat/completions"

CATEGORIES = ["design", "video", "code", "workflow", "research", "security", "writing", "other"]
CATEGORY_GUIDE = """
design: UI/UX, visual design, graphic design, art direction, typography, layout, brand identity, 3D/WebGL visuals.
video: video production/editing, motion graphics, animation, audio/voice, film, video generation tools such as Remotion, ffmpeg, HyperFrames.
code: software engineering, programming, APIs, frameworks, databases, infrastructure, DevOps, testing, debugging, code review, developer tooling.
workflow: planning, task/project management, agent orchestration, automation, procedures, productivity, memory, decision support, business operations.
research: research, analysis, investigation, academic or scientific work, literature review, data analysis, market or competitive research.
security: cybersecurity, vulnerability hunting, pentesting, security audits, privacy, compliance, secure coding.
writing: copywriting, content writing, editing, blogging, documentation, technical writing, SEO content, marketing copy, storytelling.
other: only when no category above fits.
"""

SYSTEM_PROMPT = """You classify agent skills into exactly one primary category.

Choose what the skill primarily helps the agent do, not incidental words in examples. A coding workflow still belongs to code. A visual design critique belongs to design. A video generation skill belongs to video. A planning or orchestration protocol belongs to workflow. A marketing copy skill belongs to writing. A security review belongs to security. A literature review belongs to research.

Categories:
""" + CATEGORY_GUIDE + """
Return only valid JSON: {"results":[{"id":"skill-id","category":"one-of-the-listed-categories"}]}. Include every input id exactly once."""


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def body_of(path: Path) -> str:
    text = path.read_text(encoding="utf-8", errors="replace")
    if text.startswith("---"):
        parts = text.split("---", 2)
        if len(parts) == 3:
            text = parts[2]
    return re.sub(r"\s+", " ", text).strip()


def load_skills() -> list[dict[str, Any]]:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    skills: list[dict[str, Any]] = []
    for entry in manifest.get("skills", []):
        file_path = entry.get("skill_file")
        if not file_path:
            continue
        path = SKILLS_ROOT / file_path
        if not path.is_file():
            continue
        excerpt = body_of(path)[:700]
        skills.append(
            {
                "id": entry.get("id") or entry.get("slug"),
                "name": entry.get("name") or entry.get("slug"),
                "description": entry.get("description") or "",
                "repo": entry.get("repo") or entry.get("source") or "",
                "excerpt": excerpt,
            }
        )
    return skills


def strip_code_fences(content: str) -> str:
    text = content.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    return text.strip()


def parse_results(content: str) -> list[dict[str, str]]:
    text = strip_code_fences(content)
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", text, re.S)
        if not match:
            raise
        data = json.loads(match.group(0))
    if isinstance(data, dict):
        items = data.get("results", data.get("skills", []))
    else:
        items = data
    parsed: list[dict[str, str]] = []
    for item in items or []:
        if not isinstance(item, dict):
            continue
        skill_id = item.get("id")
        category = str(item.get("category", "")).strip().lower()
        if skill_id and category in CATEGORIES:
            parsed.append({"id": str(skill_id), "category": category})
    return parsed


def classify_batch(batch: list[dict[str, Any]], model: str, api_key: str) -> dict[str, str]:
    payload = {
        "model": model,
        "temperature": 0,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": json.dumps({"skills": batch}, ensure_ascii=False)},
        ],
    }
    request_body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    for attempt in range(3):
        try:
            request = urllib.request.Request(
                API_URL,
                data=request_body,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                method="POST",
            )
            with urllib.request.urlopen(request, timeout=120) as response:
                data = json.load(response)
            content = data["choices"][0]["message"]["content"]
            results = parse_results(content)
            if results:
                return {item["id"]: item["category"] for item in results}
        except Exception as exc:  # noqa: BLE001
            if attempt == 2:
                raise RuntimeError(f"classification failed: {str(exc)[:200]}") from exc
            time.sleep(1.5 * (attempt + 1))
    return {}


def update_manifest(results: dict[str, str]) -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    category_set = set(CATEGORIES)
    changed = 0
    for entry in manifest.get("skills", []):
        skill_id = entry.get("id") or entry.get("slug")
        category = results.get(skill_id)
        if not category:
            continue
        if entry.get("category") != category:
            changed += 1
        entry["category"] = category
        tags = {tag for tag in (entry.get("tags") or []) if tag not in category_set}
        tags.add(category)
        entry["tags"] = sorted(tags)[:8]
    counts: dict[str, int] = {}
    for entry in manifest.get("skills", []):
        key = entry.get("category") or "other"
        counts[key] = counts.get(key, 0) + 1
    manifest["generated_at"] = utc_now()
    manifest["totals"]["by_category"] = dict(sorted(counts.items()))
    manifest["totals"]["skills"] = len(manifest.get("skills", []))
    manifest["totals"]["with_tests"] = sum(1 for entry in manifest.get("skills", []) if entry.get("has_tests"))
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Updated categories for {len(results)} skills ({changed} changed).", flush=True)
    print("Category counts:", dict(sorted(counts.items())), flush=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", default="gpt-5.4-nano")
    parser.add_argument("--batch-size", type=int, default=20)
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--only-ids", action="store_true")
    args = parser.parse_args()

    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    api_key = os.environ.get("AISA_API_KEY")
    if not api_key:
        raise SystemExit("AISA_API_KEY is not set")

    skills = load_skills()
    if args.limit:
        skills = skills[: args.limit]

    existing: dict[str, str] = {}
    if OUTPUT_PATH.is_file():
        try:
            existing = json.loads(OUTPUT_PATH.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            existing = {}
    pending = [skill for skill in skills if skill["id"] not in existing]
    print(f"Classifying {len(pending)} skills ({len(existing)} already cached).", flush=True)

    batches = [pending[i:i + args.batch_size] for i in range(0, len(pending), args.batch_size)]
    for batch in batches:
        batch_ids = {skill["id"] for skill in batch}
        missing_batch = batch_ids - set(existing)
        if not missing_batch:
            continue

    # Rebuild pending after filtering cached
    batches = [b for b in batches if any(skill["id"] not in existing for skill in b)]
    completed_since_save = 0
    try:
        with ThreadPoolExecutor(max_workers=args.workers) as pool:
            futures = {pool.submit(classify_batch, batch, args.model, api_key): batch for batch in batches}
            for future in as_completed(futures):
                batch = futures[future]
                try:
                    result = future.result()
                except Exception as exc:  # noqa: BLE001
                    print(f"Batch error ({len(batch)} skills): {exc}", flush=True)
                    continue
                expected = {skill["id"] for skill in batch}
                for skill_id, category in result.items():
                    if skill_id in expected:
                        existing[skill_id] = category
                missing = expected - set(result)
                for skill_id in missing:
                    print(f"Missing classification: {skill_id}", flush=True)
                completed_since_save += 1
                if completed_since_save >= 4:
                    OUTPUT_PATH.write_text(json.dumps(existing, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
                    completed_since_save = 0
                    print(f"Saved {len(existing)} classified skills so far.", flush=True)
    finally:
        OUTPUT_PATH.write_text(json.dumps(existing, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Saved {len(existing)} classifications to {OUTPUT_PATH}.", flush=True)

    missing = [skill["id"] for skill in skills if skill["id"] not in existing]
    if missing:
        print(f"{len(missing)} skills remain unclassified.", flush=True)
    update_manifest(existing)


if __name__ == "__main__":
    main()
