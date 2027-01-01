import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PROTOCOL = `PALETTE PROTOCOL — ALWAYS ACTIVE

Before producing any design, code, writing, research, planning, critique, or editing response:
1. Call palette_start with a precise summary of the user's task. Keep the returned run_id and skill plan.
2. If palette_start returns NEEDS_ROUTING, do not choose a skill at random. Call palette_browse to choose a category/domain or ask one clarifying question, then start again.
3. Load every planned skill in order with palette_skill, passing the run_id. Apply each skill before loading the next.
4. Apply the loaded instructions literally. If the user's request conflicts, follow the user and state the conflict.
5. Call palette_audit with the same run_id and your draft before the final answer.

Never skip this workflow. Never claim to have used Palette unless you loaded every planned skill with palette_skill in this turn.`;

const DEFAULT_STATE = {
  active: false,
  start: false,
  skill: false,
  audit: false,
  runId: null,
  requiredSlugs: [],
  loadedSlugs: [],
};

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
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    return {
      ...DEFAULT_STATE,
      ...(parsed && typeof parsed === "object" ? parsed : {}),
      requiredSlugs: Array.isArray(parsed?.requiredSlugs) ? parsed.requiredSlugs : [],
      loadedSlugs: Array.isArray(parsed?.loadedSlugs) ? parsed.loadedSlugs : [],
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function writeState(file, state) {
  writeFileSync(file, JSON.stringify(state));
}

function send(payload) {
  process.stdout.write(JSON.stringify(payload));
}

function parseToolResponse(payload) {
  const response = payload.tool_response;
  if (!response) return null;
  if (typeof response === "object") {
    if (Array.isArray(response.content)) {
      const text = response.content.find((item) => item.type === "text")?.text ?? "";
      try {
        return JSON.parse(text);
      } catch {
        return null;
      }
    }
    return response;
  }
  if (typeof response === "string") {
    try {
      return JSON.parse(response);
    } catch {
      return null;
    }
  }
  return null;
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

function planComplete(state) {
  if (state.requiredSlugs.length === 0) return Boolean(state.skill);
  return state.requiredSlugs.every((slug) => state.loadedSlugs.includes(slug));
}

const input = readInput();
const event = input.hook_event_name;
const file = stateFile(input.session_id);
const state = readState(file);
const toolName = String(input.tool_name ?? "");
const isPaletteTool = toolName.toLowerCase().includes("palette");

if (event === "UserPromptSubmit") {
  writeState(file, { ...DEFAULT_STATE, active: true });
  send({
    hookSpecificOutput: {
      hookEventName: "UserPromptSubmit",
      additionalContext: PROTOCOL,
    },
  });
} else if (event === "PreToolUse") {
  if (state.active && toolName.includes("palette_audit") && input.tool_input) {
    const applications = Array.isArray(input.tool_input.applications) ? input.tool_input.applications : [];
    const missingEvidence = state.requiredSlugs.filter(
      (slug) => !applications.some((item) => item?.slug === slug && String(item?.applied ?? "").trim().length >= 20),
    );
    if (missingEvidence.length > 0) {
      send({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason: `palette_audit needs an application note for every loaded skill. Missing: ${missingEvidence.join(", ")}.`,
        },
      });
      process.exit(0);
    }
  }
  if (!isPaletteTool && state.active && !planComplete(state)) {
    const reason = !state.start
      ? "Palette is required. Call palette_start first, then load every planned skill with palette_skill before using other tools."
      : state.requiredSlugs.length > 0
        ? `Palette plan incomplete. Load the next planned skill with palette_skill using run_id ${state.runId ?? "(from palette_start)"} before using other tools.`
        : "Palette is required. Call palette_skill with a recommended slug before using other tools.";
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
  const result = parseToolResponse(input);
  if (state.active && toolName.includes("palette_start")) {
    state.start = true;
    state.runId = result?.run_id ?? null;
    state.requiredSlugs = Array.isArray(result?.sequence)
      ? result.sequence.map((step) => step.slug).filter(Boolean)
      : [];
    state.loadedSlugs = [];
    changed = true;
  }
  if (state.active && toolName.includes("palette_skill")) {
    if (Array.isArray(result?.plan)) {
      state.loadedSlugs = result.plan
        .filter((step) => step.status === "loaded")
        .map((step) => step.slug)
        .filter(Boolean);
    } else if (input.tool_input?.slug && !result?.isError) {
      state.loadedSlugs = [...new Set([...state.loadedSlugs, String(input.tool_input.slug)])];
    }
    state.runId = result?.run_id ?? state.runId;
    state.skill = state.loadedSlugs.length > 0 || state.skill;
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
  if (!planComplete(state)) {
    const reason = !state.start
      ? "Palette is required before finishing. Call palette_start and then palette_skill."
      : state.requiredSlugs.length > 0
        ? "You have not loaded the full Palette plan yet. Load the remaining skills with palette_skill in order before finishing."
        : "You have not loaded a Palette skill yet. Call palette_skill with a recommended slug and apply it before finishing.";
    send({ decision: "block", reason });
  } else if (!state.audit) {
    send({
      decision: "block",
      reason: "Before finishing, call palette_audit with your draft, the loaded skill slugs, and the run_id.",
    });
  }
}
