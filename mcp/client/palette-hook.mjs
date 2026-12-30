const context = `PALETTE PROTOCOL — ALWAYS ACTIVE

Before producing any design, code, writing, research, planning, critique, or editing response:
1. Call palette_start with a precise summary of the user's task.
2. Read the recommended skills and call palette_skill for at least one relevant slug.
3. Apply the loaded instructions literally. If the user's request conflicts, follow the user and state the conflict.
4. Call palette_audit with your draft and the loaded slugs before the final answer.

Never skip this workflow. Never claim to have used Palette unless you loaded a skill with palette_skill in this turn.`;

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "UserPromptSubmit",
      additionalContext: context,
    },
  }),
);
