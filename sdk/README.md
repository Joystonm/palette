# Palette Skill SDK

A Palette-first wrapper for any model call. It loads the best Palette skills before the model runs, puts them in the system context, and audits the result afterward.

This is the enforcement layer for the “Palette must be used” problem: the model never gets to choose whether to call the MCP, because the SDK preloads the skill before the call.

## Install

From this repository:

```bash
npm install ./sdk
```

Or in a workspace package:

```json
{
  "dependencies": {
    "palette-skill-sdk": "file:../palette/sdk"
  }
}
```

## Run a task with any model

```js
import { Palette } from "palette-skill-sdk";

const palette = new Palette();

const { result, audit, prepared } = await palette.run(
  "Design a bold editorial landing page for a creative education platform",
  async ({ messages }) => {
    // Replace this with OpenAI, Anthropic, Gemini, local vLLM, anything.
    const response = await callYourModel(messages);
    return response.text;
  },
  { intent: "design", maxSkills: 2 },
);

console.log(prepared.loadedSlugs);
console.log(audit.passed, audit.status);
await palette.close();
```

`run()` does four things automatically:

1. Calls `palette_start` and keeps the returned `run_id` and ordered skill plan.
2. Loads each planned skill in order with `palette_skill` and the same `run_id`, then prepends their full instructions to the system prompt.
3. Calls `palette_audit` with the `run_id` after the model responds.
4. Throws `PaletteAuditError` if the audit fails.

## Prepare and inject manually

Use this when you already have your own agent loop or provider wrapper.

```js
const prepared = await palette.prepare(task, {
  intent: "code",
  maxSkills: 3,
  maxChars: 8000,
});

const messages = palette.buildMessages(prepared, {
  system: "You are a precise software engineer.",
});

const response = await callYourModel(messages);
const audit = await palette.audit(
  response.text,
  prepared.loadedSlugs,
  prepared.runId,
  [{ slug: prepared.loadedSlugs[0], applied: "Describe the concrete instruction you applied." }],
);
```

Anthropic-style callers can pass `prepared.systemPrompt` as `system` and send the user task as the message. OpenAI-style callers can use `palette.buildMessages(...)`.

## API

| Method | Purpose |
| --- | --- |
| `prepare(task, options)` | Route the task, load the selected skills, and build the system prompt. |
| `run(task, modelCall, options)` | Full Palette-first wrapper with an automatic post-run audit. |
| `start(task, options)` | Call `palette_start` directly. |
| `loadSkill(slug, options)` | Call `palette_skill` directly. |
| `search(query, options)` | Call `palette_search` directly. |
| `audit(draft, loadedSlugs, runId, applications)` | Call `palette_audit` directly with the run plan and application evidence. |
| `buildMessages(prepared, options)` | Build OpenAI-style messages with the Palette skills in the system prompt. |
| `close()` | Close the MCP connection. |

## CLI

```bash
node bin/palette-sdk.mjs prepare "Write a product launch email"
```

## Notes

- Default endpoint: `https://palette-skills.pages.dev/api/mcp`
- Override it with `new Palette({ endpoint: "..." })`.
- The SDK requires a Palette skill to load unless `requireSkill: false` is passed.
- If `palette_start` returns `NEEDS_ROUTING`, `prepare()` throws instead of guessing. Pass `category`/`domain` or use `palette_browse` first.
- `run()` extracts application evidence from the draft for each loaded skill. Pass `applications` as an array or callback to control that evidence explicitly.
- `run()` throws by default when `palette_audit` fails; set `throwOnAuditFailure: false` to inspect the audit result instead.

## Tests

```bash
npm test
npm run smoke
```

The test suite covers routing failures, plan loading, audit evidence, clamps, custom application callbacks, and direct tool wrappers.
