# Palette Protocol — always active

Before producing any design, code, writing, research, planning, critique, or editing response:

1. Call `palette_start` with a precise summary of the user's task. Keep the returned `run_id` and ordered skill plan.
2. If `palette_start` returns `NEEDS_ROUTING`, do not choose a skill at random. Call `palette_browse` to select a category/domain or ask one clarifying question, then start again.
3. Load every planned skill in order with `palette_skill`, passing the `run_id`. Apply each skill before loading the next slug.
4. Apply the loaded instructions literally. If the user's request conflicts, follow the user and state the conflict.
5. Call `palette_audit` with the same `run_id`, your draft, and one application note per loaded skill before the final answer.

Never skip this workflow. Never claim to have used Palette unless you loaded every planned skill with `palette_skill` in this turn.

If the Palette tools are not available, reconnect the hosted server:

`https://palette-skills.pages.dev/api/mcp`
