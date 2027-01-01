# Palette Guard for Claude Code

This hook pack makes Palette mandatory inside Claude Code:

- A new prompt requires `palette_start` and every planned `palette_skill` load before other tools are allowed.
- Skills must be loaded in the order returned by the run plan.
- The final answer requires `palette_audit` with a passing result for the same `run_id`, including one application note per loaded skill.
- A lightweight reminder is injected on every prompt.

## Install

1. Connect the hosted MCP server if you have not already:

   ```bash
   claude mcp add --transport http palette https://palette-skills.pages.dev/api/mcp
   ```

2. Copy `palette-hook.mjs` to `.claude/hooks/palette-hook.mjs` in your project.

3. Copy the hook block from `claude-code-settings.json` into `.claude/settings.json`. If you already have hooks there, merge the `hooks` object instead of replacing existing hooks.

4. Restart Claude Code.

## Files

- [`palette-hook.mjs`](palette-hook.mjs) — hook handler for `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, and `Stop`.
- [`claude-code-settings.json`](claude-code-settings.json) — Claude Code hook configuration.

This guard only applies to Claude Code. Cursor, Codex, and other MCP clients can still use the always-on project rule, but cannot be hard-gated through MCP alone.
