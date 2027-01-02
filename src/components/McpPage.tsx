import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, CheckIcon, CopyIcon } from "./Icons";

const MCP_URL = "https://palette-skills.pages.dev/api/mcp";

const AGENT_PROMPT = `Connect this project to the hosted Palette MCP server.

Server URL: ${MCP_URL}
Transport: Streamable HTTP
Name: palette

Do not install a local server, use npx, or create a new server. Add this URL to the MCP client you are running in, restart if needed, then list the tools and call palette_start with a short summary of this task to confirm the live catalog is working.`;

const ALWAYS_ON_RULE = `PALETTE PROTOCOL — ALWAYS ACTIVE

Before producing any design, code, writing, research, planning, critique, or editing response:

1. Call palette_start with a precise summary of the user's task. Keep the returned run_id and ordered skill plan.
2. If palette_start returns NEEDS_ROUTING or a poor fit, call palette_reroute with the same run_id and a sharper task, category, or candidate plan instead of starting over.
3. Load every planned skill in order with palette_skill using the run_id. For long skills, use the returned sections index and load one section at a time. Apply each skill before loading the next slug.
4. Apply the loaded instructions literally. If the user's request conflicts, follow the user and state the conflict.
5. For prompt-craft work, call palette_validate_prompt against the loaded skill and attach the delivered prompt as an artifact.
6. Call palette_audit with the same run_id, your draft, and one application note per loaded skill before the final answer.

Never skip this workflow. Never claim to have used Palette unless you loaded every planned skill with palette_skill in this turn.`;

const CLIENTS = [
  {
    id: "claude-code",
    label: "Claude Code",
    note: "run this in your project, then restart Claude Code if the tools do not appear.",
    code: `claude mcp add --transport http palette ${MCP_URL}`,
  },
  {
    id: "cursor",
    label: "Cursor",
    note: "add this to ~/.cursor/mcp.json, then reload Cursor.",
    code: `{
  "mcpServers": {
    "palette": {
      "url": "${MCP_URL}"
    }
  }
}`,
  },
  {
    id: "codex",
    label: "Codex",
    note: "add this to ~/.codex/config.toml, then start a new session.",
    code: `[mcp_servers.palette]
url = "${MCP_URL}"`,
  },
  {
    id: "generic",
    label: "Generic",
    note: "any MCP client that supports Streamable HTTP can use this URL.",
    code: `{
  "mcpServers": {
    "palette": {
      "url": "${MCP_URL}"
    }
  }
}`,
  },
];

const TOOLS = [
  { name: "palette_start", copy: "Route a task, compare candidate plans, and create an enforced run." },
  { name: "palette_reroute", copy: "Re-plan an existing run with a sharper task or candidate skills." },
  { name: "palette_skill", copy: "Load the next planned skill, or one section from its index." },
  { name: "palette_search", copy: "Search by meaning, keyword, category, or model/output facets." },
  { name: "palette_browse", copy: "Browse the category and domain tree, then rank skills inside it." },
  { name: "palette_motion", copy: "Search Motion Kit animation curves, backdrops, fonts, and guidance." },
  { name: "palette_starter", copy: "Download the runnable Remotion launch-video starter files." },
  { name: "palette_validate_prompt", copy: "Check a draft prompt against a skill before generation." },
  { name: "palette_rules", copy: "Read the Palette quality charter." },
  { name: "palette_audit", copy: "Verify the run plan, artifacts, and applied skill evidence before delivery." },
];

export function McpPage() {
  const [activeClient, setActiveClient] = useState("claude-code");
  const [copied, setCopied] = useState<string | null>(null);
  const [live, setLive] = useState<"checking" | "live" | "offline">("checking");
  const [skillCount, setSkillCount] = useState<number | null>(null);
  const copyTimer = useRef<number | null>(null);
  const client = CLIENTS.find((item) => item.id === activeClient) ?? CLIENTS[0];

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(MCP_URL)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { skills?: number } | null) => {
        if (cancelled) return;
        if (typeof data?.skills === "number") {
          setSkillCount(data.skills);
          setLive("live");
        } else {
          setLive("offline");
        }
      })
      .catch(() => {
        if (!cancelled) setLive("offline");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    setCopied(id);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(null), 2200);
  };

  const copyLabel = (id: string, label: string) =>
    copied === id ? (
      <>
        <CheckIcon size={14} /> copied
      </>
    ) : (
      <>
        <CopyIcon size={14} /> {label}
      </>
    );

  return (
    <div className="connect-page">
      <section className="connect-hero" aria-labelledby="connect-title">
        <div className="connect-hero__glow" aria-hidden="true" />
        <div className="connect-hero__ghost" aria-hidden="true">
          MCP
        </div>
        <div className="shell connect-hero__inner">
          <p className="eyebrow">
            <span className="eyebrow__num">MCP</span> live for agents
          </p>
          <div className="connect-hero__grid">
            <div className="connect-hero__copy">
              <h1 className="display connect-title" id="connect-title">
                Plug your agent into <em>Palette.</em>
              </h1>
              <p className="connect-lead">
                The full skill catalog behind one remote MCP URL. Palette routes each task into an
                enforced plan and loads the right skills in order. No local install.
              </p>
              <div className="connect-hero__proof" aria-live="polite">
                <span className={`connect-status connect-status--${live}`}>
                  <i aria-hidden="true" />
                  {live === "checking" ? "checking" : live === "live" ? "live" : "offline"}
                </span>
                <span>{skillCount ? `${skillCount.toLocaleString()} skills` : "live catalog"}</span>
                <span>Enforced skill plans</span>
                <span>Streamable HTTP</span>
              </div>
            </div>

            <aside className="connect-endpoint-card" aria-label="Palette MCP server URL">
              <div className="connect-endpoint-card__top">
                <span className="connect-status connect-status--light">
                  <i aria-hidden="true" /> remote
                </span>
                <span>server URL</span>
              </div>
              <button
                type="button"
                className="connect-endpoint-url"
                onClick={() => copyText("url", MCP_URL)}
                aria-label="Copy Palette MCP server URL"
                data-cursor="Copy"
              >
                <code>{MCP_URL}</code>
                <span className="connect-endpoint-copy">
                  {copied === "url" ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
                </span>
              </button>
              <div className="connect-endpoint-actions">
                <a href={MCP_URL} target="_blank" rel="noopener noreferrer">
                  View health <ArrowUpRight size={13} />
                </a>
                <span>one URL. no local install.</span>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <main className="connect-main">
        <div className="shell connect-shell">
          <section className="connect-block connect-block--install" aria-labelledby="install-title">
            <div className="connect-block__head">
              <span className="connect-kicker">01 / Install</span>
              <h2 id="install-title">Add it to your agent.</h2>
              <p>Pick your client, copy the command, restart. There is no local setup step.</p>
            </div>

            <div className="connect-client">
              <div className="connect-client__tabs" role="tablist" aria-label="Choose your agent">
                {CLIENTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    id={`connect-tab-${item.id}`}
                    aria-selected={activeClient === item.id}
                    aria-controls="connect-client-panel"
                    className={`connect-client__tab ${activeClient === item.id ? "is-active" : ""}`}
                    onClick={() => setActiveClient(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div
                className="connect-code"
                id="connect-client-panel"
                role="tabpanel"
                aria-labelledby={`connect-tab-${client.id}`}
              >
                <div className="connect-code__head">
                  <span>{client.label}</span>
                  <button
                    type="button"
                    data-cursor="Copy"
                    onClick={() => copyText("client", client.code)}
                  >
                    {copyLabel("client", "copy")}
                  </button>
                </div>
                <pre>
                  <code>{client.code}</code>
                </pre>
                <p className="connect-client__note">{client.note}</p>
              </div>
            </div>
          </section>

          <div className="connect-lower-grid">
            <section className="connect-block" aria-labelledby="ask-title">
              <div className="connect-block__head">
                <span className="connect-kicker">02 / Ask</span>
                <h2 id="ask-title">Let the agent set it up.</h2>
                <p>Paste this into your agent and it will add the hosted server and verify the tools.</p>
              </div>
              <div className="connect-prompt">
                <div className="connect-code__head">
                  <span>prompt</span>
                  <button
                    type="button"
                    data-cursor="Copy"
                    onClick={() => copyText("prompt", AGENT_PROMPT)}
                  >
                    {copyLabel("prompt", "copy")}
                  </button>
                </div>
                <pre>
                  <code>{AGENT_PROMPT}</code>
                </pre>
              </div>
            </section>

            <section className="connect-block" aria-labelledby="tools-title">
              <div className="connect-block__head">
                <span className="connect-kicker">03 / Tools</span>
                <h2 id="tools-title">What it can call.</h2>
                <p>Ten focused tools, one live catalog.</p>
              </div>
              <ul className="connect-tools">
                {TOOLS.map((tool, index) => (
                  <li key={tool.name} className="connect-tool">
                    <span className="connect-tool__index">{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <code>{tool.name}</code>
                      <p>{tool.copy}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className="connect-protocol" aria-labelledby="protocol-title">
            <div className="connect-protocol__head">
              <span className="connect-kicker">04 / Always on</span>
              <h2 id="protocol-title">Make Palette the first move.</h2>
              <p>
                MCP only runs when your agent chooses to call it. Add this rule to your project
                once and every task starts with Palette. Paste it into <code>CLAUDE.md</code>,{" "}
                <code>AGENTS.md</code>, or a Cursor rule. You can also{" "}
                <a href="/palette-protocol.md" target="_blank" rel="noopener noreferrer">
                  view the plain-text rule
                </a>
                . For Claude Code, the{" "}
                <a href="/palette-guard/README.md" target="_blank" rel="noopener noreferrer">
                  Palette Guard hook
                </a>{" "}
                goes further — it blocks other tools until{" "}
                <code>palette_start</code> creates a plan and every planned{" "}
                <code>palette_skill</code> loads in order, then blocks the final answer until{" "}
                <code>palette_audit</code> passes for that run.
              </p>
            </div>
            <div className="connect-prompt connect-protocol__card">
              <div className="connect-code__head">
                <span>project rule</span>
                <button
                  type="button"
                  data-cursor="Copy"
                  onClick={() => copyText("rule", ALWAYS_ON_RULE)}
                >
                  {copyLabel("rule", "copy")}
                </button>
              </div>
              <pre>
                <code>{ALWAYS_ON_RULE}</code>
              </pre>
            </div>
          </section>

          <section className="connect-live" aria-labelledby="live-title">
            <div>
              <span className="connect-kicker connect-kicker--light">Live catalog</span>
              <h2 id="live-title">A living catalog. No client changes.</h2>
            </div>
            <div className="connect-live__copy">
              <p>
                The skill catalog is curated and updated centrally by Palette. Your agent keeps the
                same MCP URL and sees the current set after the 60-second cache window. Duplicate
                skills are folded into one canonical entry, so the plan stays clean.
              </p>
              <div className="connect-live__meta">
                <span>
                  <strong>{skillCount ? skillCount.toLocaleString() : "4,118"}</strong> skills live
                </span>
                <span>Cache window: 60s</span>
              </div>
            </div>
          </section>

          <section className="connect-trouble" aria-labelledby="trouble-title">
            <span className="connect-kicker">Troubleshooting</span>
            <h2 id="trouble-title">Not working?</h2>
            <dl>
              <div>
                <dt>No Palette tools</dt>
                <dd>Restart your agent. Most MCP clients load servers when they start.</dd>
              </div>
              <div>
                <dt>Connection fails</dt>
                <dd>
                  Open the endpoint URL in a browser. It should return JSON with the live skill
                  count.
                </dd>
              </div>
              <div>
                <dt>Need a different skill</dt>
                <dd>
                  Palette routes against the curated catalog. Use <code>palette_browse</code> to
                  inspect adjacent domains, or start a new run once the catalog is updated.
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </main>
    </div>
  );
}
