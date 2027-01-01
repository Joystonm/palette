import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

export const DEFAULT_ENDPOINT = "https://palette-skills.pages.dev/api/mcp";

export class PaletteError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = "PaletteError";
    this.details = details;
  }
}

export class PaletteAuditError extends PaletteError {
  constructor(audit) {
    super(
      `Palette audit failed: ${(audit.critical_issues ?? []).join(" ") || "unknown issues"}`,
      { audit },
    );
    this.name = "PaletteAuditError";
    this.audit = audit;
  }
}

function parseToolResult(tool, result) {
  const text = result.content?.find((item) => item.type === "text")?.text ?? "";
  if (result.isError) {
    throw new PaletteError(`Palette tool ${tool} failed: ${text || "unknown error"}`, {
      tool,
      text,
    });
  }
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function textTokens(text) {
  return new Set(String(text ?? "").toLowerCase().match(/[a-z0-9]{3,}/g) ?? []);
}

function buildApplications(draft, skills) {
  const sentences = String(draft ?? "")
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  return skills.map((skill) => {
    const skillTokens = textTokens(skill.instructions);
    let best = "";
    let bestScore = 0;
    for (const sentence of sentences) {
      let score = 0;
      for (const token of textTokens(sentence)) {
        if (skillTokens.has(token)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        best = sentence;
      }
    }
    return {
      slug: skill.slug,
      applied:
        bestScore >= 2
          ? `Applied ${skill.name}: ${best.slice(0, 600)}`
          : `Draft does not yet evidence the instructions from ${skill.name}.`,
    };
  });
}

function buildSkillBlock(skill, index) {
  return `PALETTE SKILL ${index + 1}: ${skill.name} (${skill.slug})
Summary: ${skill.summary || "No summary provided."}
Instructions:
${skill.instructions}`;
}

export class Palette {
  constructor(options = {}) {
    this.endpoint = options.endpoint || DEFAULT_ENDPOINT;
    this.clientName = options.clientName || "palette-skill-sdk";
    this.clientVersion = options.clientVersion || "0.1.0";
    this._client = null;
  }

  async connect() {
    if (this._client) return this._client;
    const transport = new StreamableHTTPClientTransport(new URL(this.endpoint));
    const client = new Client({ name: this.clientName, version: this.clientVersion });
    await client.connect(transport);
    this._client = client;
    return client;
  }

  async close() {
    if (!this._client) return;
    await this._client.close();
    this._client = null;
  }

  async callTool(name, args = {}) {
    const client = await this.connect();
    const result = await client.callTool({ name, arguments: args });
    return parseToolResult(name, result);
  }

  async start(task, options = {}) {
    return this.callTool("palette_start", {
      task,
      intent: options.intent || "general",
      ...(options.category ? { category: options.category } : {}),
      ...(options.domain ? { domain: options.domain } : {}),
      limit: options.limit ?? options.maxSkills ?? 3,
    });
  }

  async loadSkill(slug, options = {}) {
    return this.callTool("palette_skill", {
      slug,
      ...(options.runId ? { run_id: options.runId } : {}),
      max_chars: options.maxChars ?? 20000,
    });
  }

  async search(query, options = {}) {
    return this.callTool("palette_search", {
      query,
      ...(options.category ? { category: options.category } : {}),
      limit: options.limit ?? 8,
    });
  }

  async audit(draft, loadedSkills, runId, applications) {
    return this.callTool("palette_audit", {
      draft,
      ...(runId ? { run_id: runId } : {}),
      loaded_skills: loadedSkills,
      ...(applications ? { applications } : {}),
    });
  }

  async prepare(task, options = {}) {
    const intent = options.intent || "general";
    const maxSkills = options.maxSkills ?? 3;
    const recommendation = await this.start(task, {
      intent,
      limit: maxSkills,
      category: options.category,
      domain: options.domain,
    });

    if (recommendation.status === "NEEDS_ROUTING") {
      throw new PaletteError(
        "Palette could not route this task confidently. Use palette_browse to pick a category/domain or provide a clearer task.",
        { recommendation },
      );
    }
    const runId = recommendation.run_id;
    if (!runId) {
      throw new PaletteError("Palette did not return a run_id for the skill plan.", {
        recommendation,
      });
    }

    const plan = (recommendation.sequence ?? []).slice(0, maxSkills);
    const skills = [];

    for (const step of plan) {
      try {
        const document = await this.loadSkill(step.slug, {
          runId,
          maxChars: options.maxChars ?? 8000,
        });
        skills.push({
          slug: document.skill?.slug ?? step.slug,
          name: document.skill?.name ?? step.name,
          summary: document.skill?.summary ?? "",
          instructions: document.instructions,
        });
      } catch (error) {
        if (options.onSkillError) {
          options.onSkillError(error, step);
        } else {
          throw error;
        }
      }
    }

    if (options.requireSkill !== false && skills.length === 0) {
      throw new PaletteError(
        "Palette did not load any planned skills. Check the MCP connection or the returned plan.",
        { recommendation },
      );
    }

    const systemPrompt = this.buildSystemPrompt({ task, recommendation, skills });
    return {
      task,
      intent,
      runId,
      plan,
      confidence: recommendation.routing?.confidence ?? null,
      strategy: recommendation.routing?.strategy ?? null,
      recommendation,
      skills,
      loadedSlugs: skills.map((skill) => skill.slug),
      systemPrompt,
    };
  }

  buildSystemPrompt({ recommendation, skills }) {
    const loaded = skills
      .map((skill, index) => buildSkillBlock(skill, index))
      .join("\n\n---\n\n");
    return `PALETTE PROTOCOL — PRELOADED

The Palette router selected the skills below for this task. They are already loaded; you do not need to call palette_start or palette_skill again.

You must apply these instructions literally. If a skill conflicts with an explicit user request, follow the user and state the conflict. Do not answer from generic memory before applying the loaded instructions.

Router confidence: ${recommendation.routing?.confidence ?? "unknown"}
Router strategy: ${recommendation.routing?.strategy ?? "unknown"}

${loaded}`;
  }

  buildMessages(prepared, options = {}) {
    const system = [options.system, prepared.systemPrompt].filter(Boolean).join("\n\n");
    return [
      ...(system ? [{ role: "system", content: system }] : []),
      ...(options.history ?? []),
      { role: "user", content: prepared.task },
    ];
  }

  async run(task, modelCall, options = {}) {
    const prepared = await this.prepare(task, options);
    const messages = this.buildMessages(prepared, {
      system: options.system,
      history: options.history,
    });
    const result = await modelCall({
      task,
      prepared,
      messages,
      systemPrompt: prepared.systemPrompt,
    });
    const draft =
      typeof result === "string"
        ? result
        : typeof result?.text === "string"
          ? result.text
          : JSON.stringify(result);
    const applications =
      typeof options.applications === "function"
        ? options.applications({ result, prepared, draft })
        : options.applications ?? buildApplications(draft, prepared.skills);
    const audit = await this.audit(draft, prepared.loadedSlugs, prepared.runId, applications);
    if (options.throwOnAuditFailure !== false && !audit.passed) {
      throw new PaletteAuditError(audit);
    }
    return { result, audit, prepared, messages };
  }
}
