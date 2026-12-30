import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "./Icons";

const PREPARE_COMMAND = `cd F:\\palate\\mcp
npm install
npm run snapshot
npm run build`;

const AGENT_PROMPT = `set up the palate mcp server for this project.

1. read F:\\palate\\mcp\\README.md and follow the local setup steps.
   run the install, snapshot, and build commands before adding the server.
2. add the server to the agent you are running in. never print or save any keys in the repo.
3. when the server is added, tell me if i need to restart you. then list the palate tools to check that it works.`;

const CLIENTS = [
  {
    id: "claude-code",
    label: "Claude Code",
    note: "run it in your project folder, then start claude there.",
    code: "claude mcp add palate -- node F:\\palate\\mcp\\dist\\index.js",
  },
  {
    id: "desktop",
    label: "Desktop / Cursor",
    note: "add this to your mcp config, then restart the app.",
    code: `{
  "mcpServers": {
    "palate": {
      "command": "node",
      "args": ["F:\\\\palate\\\\mcp\\\\dist\\\\index.js"]
    }
  }
}`,
  },
];

export function McpPage() {
  const [activeClient, setActiveClient] = useState("claude-code");
  const [copied, setCopied] = useState<string | null>(null);
  const copyTimer = useRef<number | null>(null);
  const client = CLIENTS.find((item) => item.id === activeClient) ?? CLIENTS[0];

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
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
        <div className="shell connect-hero__inner">
          <p className="eyebrow">
            <span className="eyebrow__num">MCP</span> palate for agents
          </p>
          <h1 className="display connect-title" id="connect-title">
            connect your agent.
          </h1>
          <p className="connect-lead">
            palate plugs into claude code, cursor, codex and other mcp clients.
          </p>
        </div>
      </section>

      <main className="connect-main">
        <div className="shell connect-shell">
          <section className="connect-block" aria-labelledby="ask-title">
            <div className="connect-block__head">
              <h2 id="ask-title">ask your agent to set it up</h2>
              <p>paste this into your agent. it will walk through the setup and confirm the tools are live.</p>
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

          <div className="connect-or" aria-hidden="true">
            <span>or</span>
          </div>

          <section className="connect-block" aria-labelledby="self-title">
            <div className="connect-block__head">
              <h2 id="self-title">set it up yourself</h2>
              <p>three steps. no config guesswork.</p>
            </div>

            <ol className="connect-steps">
              <li className="connect-step">
                <div className="connect-step__title">
                  <span>1</span>
                  <h3>prepare the server</h3>
                </div>
                <p>run this once to install, build, and seed the local skill snapshot.</p>
                <div className="connect-code">
                  <div className="connect-code__head">
                    <span>terminal</span>
                    <button
                      type="button"
                      data-cursor="Copy"
                      onClick={() => copyText("prepare", PREPARE_COMMAND)}
                    >
                      {copyLabel("prepare", "copy")}
                    </button>
                  </div>
                  <pre>
                    <code>{PREPARE_COMMAND}</code>
                  </pre>
                </div>
              </li>

              <li className="connect-step">
                <div className="connect-step__title">
                  <span>2</span>
                  <h3>add it to your agent</h3>
                </div>
                <p>pick your agent, copy the command, and add it to your client.</p>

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
              </li>

              <li className="connect-step">
                <div className="connect-step__title">
                  <span>3</span>
                  <h3>check it works</h3>
                </div>
                <p>start a new session and ask your agent:</p>
                <div className="connect-test">
                  <code>list the palate tools</code>
                  <button
                    type="button"
                    data-cursor="Copy"
                    onClick={() => copyText("test", "list the palate tools")}
                  >
                    {copyLabel("test", "copy")}
                  </button>
                </div>
                <p className="connect-hint">you should see 5 palate tools.</p>
              </li>
            </ol>
          </section>

          <section className="connect-trouble" aria-labelledby="trouble-title">
            <h2 id="trouble-title">not working?</h2>
            <dl>
              <div>
                <dt>no palate tools</dt>
                <dd>restart your agent. most load mcp servers when they start.</dd>
              </div>
              <div>
                <dt>the server won&apos;t start</dt>
                <dd>
                  run the prepare command again and confirm <code>F:\palate\mcp\dist\index.js</code>{" "}
                  exists.
                </dd>
              </div>
              <div>
                <dt>want the live catalog?</dt>
                <dd>
                  add your supabase keys to <code>mcp/.env</code> and run{" "}
                  <code>npm run sync:supabase</code>. new skills appear within 60 seconds.
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </main>
    </div>
  );
}
