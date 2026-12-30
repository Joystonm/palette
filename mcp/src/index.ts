#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { backendMode, compactSkill, getCatalog, getSkill, recommendSkills, searchSkills } from "./catalog.js";
import { PALATE_CHARTER, SERVER_INSTRUCTIONS, charterSummary } from "./charter.js";
import { createTicket, markSkillLoaded, recordAudit, requireTicket } from "./tickets.js";

const server = new McpServer(
  { name: "palate-mcp", version: "0.1.0" },
  { instructions: SERVER_INSTRUCTIONS },
);

function textResult(payload: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: typeof payload === "string" ? payload : JSON.stringify(payload, null, 2),
      },
    ],
  };
}

const intentSchema = z.enum(["design", "code", "writing", "motion", "research", "security", "workflow", "general"]);

server.registerTool(
  "palate_start",
  {
    title: "Start a Palate task (mandatory first call)",
    description:
      "MANDATORY FIRST CALL before any design, writing, coding, research, planning, critique, or editing task. Returns a ticket, the Palate charter, and the most relevant skills. You must call this before doing work; then call palate_skill with the ticket and at least one recommended slug.",
    inputSchema: {
      task: z.string().min(2).describe("A precise summary of what the user is asking you to do."),
      intent: intentSchema.optional().describe("Optional discipline filter; one of design, code, writing, motion, research, security, workflow, general."),
      limit: z.number().int().min(1).max(8).optional().describe("How many recommended skills to return (1-8). Defaults to 5."),
    },
  },
  async ({ task, intent = "general", limit = 5 }) => {
    const { ranked, source } = await recommendSkills(task, intent, limit);
    const ticket = createTicket({ task, intent, recommended: ranked.map((skill) => skill.slug) });
    return textResult({
      protocol: "PALATE",
      ticket: ticket.id,
      backend: source,
      task,
      intent,
      directive:
        "MANDATORY NEXT STEP: Call palate_skill with this ticket and at least one recommended slug. Do not produce the deliverable until the skill instructions are loaded and applied.",
      recommended_skills: ranked.map((skill) => ({
        ...compactSkill(skill),
        score: Math.round(skill.score * 100) / 100,
        why: skill.why,
      })),
      charter: PALATE_CHARTER,
      audit_required: true,
    });
  },
);

server.registerTool(
  "palate_skill",
  {
    title: "Load a Palate skill",
    description:
      "Load the full instructions for one Palate skill. Requires the ticket returned by palate_start. Call this before acting and follow the loaded instructions literally.",
    inputSchema: {
      ticket: z.string().describe("Ticket returned by palate_start."),
      slug: z.string().min(2).describe("Skill slug from palate_start or palate_search."),
      max_chars: z.number().int().min(1000).max(50000).optional().describe("Optional maximum characters to return (default 16000)."),
    },
  },
  async ({ ticket, slug, max_chars = 16000 }) => {
    const active = requireTicket(ticket);
    const document = await getSkill(slug);
    if (!document) {
      throw new Error(
        `Skill '${slug}' was not found. Call palate_search with your ticket to find the correct slug.`,
      );
    }
    markSkillLoaded(active, document.skill.slug);
    const content =
      document.content.length > max_chars
        ? `${document.content.slice(0, max_chars)}\n\n[Content truncated at ${max_chars} characters.]`
        : document.content;

    return textResult({
      ticket: active.id,
      skill: compactSkill(document.skill),
      backend: document.source,
      loaded_skills: [...active.loaded],
      instructions: content,
      application_contract: {
        rule: "Apply these instructions literally before producing work.",
        proof: "Before final delivery, call palate_audit with your ticket and draft.",
        conflict_policy: "If the user explicitly asks for something different, follow the user and state the conflict.",
      },
    });
  },
);

server.registerTool(
  "palate_search",
  {
    title: "Search the Palate skill library",
    description:
      "Search all Palate skills by keyword, category, or domain. Requires a ticket from palate_start. Use this when the initial recommendations are not enough.",
    inputSchema: {
      ticket: z.string().describe("Ticket returned by palate_start."),
      query: z.string().optional().describe("Keywords describing what the agent needs."),
      category: z.string().optional().describe("Optional category or domain filter, such as design, code, video, writing, research, security."),
      limit: z.number().int().min(1).max(20).optional().describe("Maximum number of results (1-20). Defaults to 8."),
    },
  },
  async ({ ticket, query = "", category, limit = 8 }) => {
    const active = requireTicket(ticket);
    const result = await searchSkills(query, category, limit);
    return textResult({
      ticket: active.id,
      query,
      category: category ?? null,
      backend: result.source,
      total_matches: result.total,
      results: result.results.map((skill) => ({
        ...compactSkill(skill),
        score: Math.round(skill.score * 100) / 100,
        why: skill.why,
      })),
      next_step:
        "Call palate_skill with this ticket and the slug of the most relevant result before producing work.",
    });
  },
);

server.registerTool(
  "palate_rules",
  {
    title: "Read the Palate charter",
    description:
      "Read the Palate quality bar and operating protocol. Use this when you need the governing creative standards. Does not require a ticket.",
  },
  async () =>
    textResult({
      charter: PALATE_CHARTER,
      text: charterSummary(),
      backend_note: "This charter is always available; the skill catalog is dynamic.",
    }),
);

server.registerTool(
  "palate_audit",
  {
    title: "Audit Palate protocol compliance before delivery",
    description:
      "MANDATORY before your final answer. Requires a ticket and a draft of the planned response. Verifies that at least one Palate skill was loaded and checks for obvious delivery failures. If it fails, fix the work and call it again.",
    inputSchema: {
      ticket: z.string().describe("Ticket returned by palate_start."),
      draft: z.string().min(1).describe("The planned final response or a detailed summary of it."),
    },
  },
  async ({ ticket, draft }) => {
    const active = requireTicket(ticket);
    const loaded = [...active.loaded];
    const critical: string[] = [];

    if (loaded.length === 0) {
      critical.push("No skill has been loaded. Call palate_skill before delivering.");
    }
    if (draft.trim().length < 40) {
      critical.push("Draft is empty or too short to verify.");
    }
    if (/\b(TODO|TBD|lorem ipsum|placeholder)\b/i.test(draft)) {
      critical.push("Draft still contains placeholder or unfinished text.");
    }

    const passed = critical.length === 0;
    recordAudit(active);
    return textResult({
      ticket: active.id,
      passed,
      status: passed ? "PROTOCOL_VERIFIED" : "PROTOCOL_INCOMPLETE",
      loaded_skills: loaded,
      critical_issues: critical,
      audit_questions: PALATE_CHARTER.auditQuestions,
      next_action: passed
        ? "Protocol verified. Check the draft against the loaded skill instructions and deliver."
        : "Do not deliver yet. Fix every critical issue, then call palate_audit again.",
      note: "This audit verifies protocol compliance and obvious delivery failures, not full semantic quality.",
    });
  },
);

server.registerResource(
  "palate_charter",
  "palate://charter",
  {
    title: "The Palate Charter",
    description: "The governing quality bar and mandatory work protocol.",
    mimeType: "application/json",
  },
  async (uri) => ({
    contents: [
      {
        uri: uri.href,
        mimeType: "application/json",
        text: JSON.stringify(PALATE_CHARTER, null, 2),
      },
    ],
  }),
);

server.registerResource(
  "palate_catalog",
  "palate://catalog",
  {
    title: "Palate skill catalog",
    description: "A compact live index of every published Palate skill.",
    mimeType: "application/json",
  },
  async (uri) => {
    const catalog = await getCatalog();
    const counts: Record<string, number> = {};
    for (const skill of catalog.skills) {
      counts[skill.category] = (counts[skill.category] ?? 0) + 1;
    }
    return {
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(
            {
              backend: catalog.source,
              total: catalog.skills.length,
              categories: counts,
              skills: catalog.skills.map((skill) => ({
                slug: skill.slug,
                name: skill.name,
                category: skill.category,
                domain: skill.domain,
                summary: skill.summary,
                tags: skill.tags.slice(0, 6),
                hasFullSkill: skill.hasFullSkill,
              })),
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

server.registerPrompt(
  "engage_palate",
  {
    title: "Engage the Palate protocol",
    description: "Start a task under the mandatory Palate skill-first protocol.",
    argsSchema: {
      task: z.string().describe("The task the agent should perform."),
    },
  },
  ({ task }) => ({
    messages: [
      {
        role: "user",
        content: {
          type: "text",
          text: `Work on this task using Palate: ${task}\n\nMandatory protocol: call palate_start first, load at least one recommended skill with palate_skill, apply the loaded instructions, then call palate_audit before your final answer.`,
        },
      },
    ],
  }),
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`[palate-mcp] ready on stdio (backend: ${backendMode()})`);
}

main().catch((error) => {
  console.error("[palate-mcp] fatal error", error);
  process.exit(1);
});
