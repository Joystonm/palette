import { Palette } from "../src/index.js";

const palette = new Palette();
try {
  const prepared = await palette.prepare(
    "Design a bold editorial landing page for a creative education platform",
    { intent: "design", limit: 2, maxSkills: 1, maxChars: 3000 },
  );
  if (prepared.skills.length === 0) throw new Error("No skills loaded");
  if (!prepared.systemPrompt.includes(prepared.skills[0].slug)) {
    throw new Error("System prompt missing the loaded skill");
  }
  console.log(
    "PREPARED",
    JSON.stringify({
      confidence: prepared.confidence,
      loadedSlugs: prepared.loadedSlugs,
      chars: prepared.systemPrompt.length,
    }),
  );

  const messages = palette.buildMessages(prepared, { system: "You are a precise design partner." });
  if (messages[0]?.role !== "system" || messages.at(-1)?.role !== "user") {
    throw new Error("Unexpected message shape");
  }

  const outcome = await palette.run(
    "Design a bold editorial landing page for a creative education platform",
    ({ prepared: current }) => ({
      text: `Applied ${current.loadedSlugs.join(", ")} to produce a clear, editorial landing page with a single strong visual tension and a legible next action for the visitor.`,
    }),
    { intent: "design", limit: 2, maxSkills: 1, maxChars: 3000 },
  );
  console.log("AUDIT", JSON.stringify({ passed: outcome.audit.passed, status: outcome.audit.status }));
} finally {
  await palette.close();
}
