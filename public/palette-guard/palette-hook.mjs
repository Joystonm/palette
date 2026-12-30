import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PROTOCOL = `PALETTE PROTOCOL — ALWAYS ACTIVE

Before producing any design, code, writing, research, planning, critique, or editing response:
1. Call palette_start with a precise summary of the user's task.
2. Read the recommended skills and call palette_skill for at least one relevant slug.
3. Apply the loaded instructions literally. If the user's request conflicts, follow the user and state the conflict.
4. Call palette_audit with your draft and the loaded slugs before the final answer.

Never skip this workflow. Never claim to have used Palette unless you loaded a skill with palette_skill in this turn.`;

function readInput() {
  try {
    const raw = readFileSync(0, "utf8").trim();
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function stateFile(sessionId) {
  const dir = join(tmpdir(), "palette-guard");
  mkdirSync(dir, { recursive: true });
  const safe = String(sessionId || "default").replace(/[^a-zA-Z0-9_-]/g, "_");
  return join(dir, `${safe}.json`);
}

function readState(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return { active: false, start: false, skill: false, audit: false };
  }
}

function writeState(file, state) {
  writeFileSync(file, JSON.stringify(state));
}

function send(payload) {
  process.stdout.write(JSON.stringify(payload));
}

function auditPassed(payload) {
  const response = payload.tool_response;
  if (response && typeof response === "object" && "passed" in response) {
    return response.passed !== false;
  }
  const text = JSON.stringify(response ?? "");
  if (/"passed"\s*:\s*false/.test(text)) return false;
  return true;
}

const input = readInput();
const event = input.hook_event_name;
const file = stateFile(input.session_id);
const state = readState(file);
const toolName = String(input.tool_name ?? "");
const isPaletteTool = toolName.toLowerCase().includes("palette");

if (event === "UserPromptSubmit") {
  writeState(file, { active: true, start: false, skill: false, audit: false });
  send({
    hookSpecificOutput: {
      hookEventName: "UserPromptSubmit",
      additionalContext: PROTOCOL,
    },
  });
} else if (event === "PreToolUse") {
  if (!isPaletteTool && state.active && !state.skill) {
    const reason = state.start
      ? "Palette is required. Call palette_skill with a recommended slug before using other tools."
      : "Palette is required. Call palette_start first, then palette_skill with a recommended slug, before using other tools.";
    send({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: reason,
      },
    });
  }
} else if (event === "PostToolUse") {
  let changed = false;
  if (state.active && toolName.includes("palette_start")) {
    state.start = true;
    changed = true;
  }
  if (state.active && toolName.includes("palette_skill")) {
    state.skill = true;
    changed = true;
  }
  if (
    state.active &&
    toolName.includes("palette_audit") &&
    auditPassed(input)
  ) {
    state.audit = true;
    changed = true;
  }
  if (changed) writeState(file, state);
} else if (event === "Stop") {
  if (!state.active) {
    process.exit(0);
  }
  if (!state.skill) {
    const reason = state.start
      ? "You have not loaded a Palette skill yet. Call palette_skill with a recommended slug and apply it before finishing."
      : "Palette is required before finishing. Call palette_start, then palette_skill with at least one recommended slug, and apply it.";
    send({ decision: "block", reason });
  } else if (!state.audit) {
    send({
      decision: "block",
      reason: "Before finishing, call palette_audit with your draft and the loaded skill slugs.",
    });
  }
}
