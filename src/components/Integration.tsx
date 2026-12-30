import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "./Icons";
import { Reveal } from "./Reveal";

const snippet = `// Illustrative integration shape — endpoint not live yet
const taste = await palette.learn({
  discipline: "web-design",
  brief: "A quiet landing page for a ceramics studio",
});

taste.references;  // 3 annotated examples
taste.principles;  // hierarchy, pace, restraint
taste.critique;    // checks the result before it ships`;

const points = [
  {
    number: "01",
    title: "One connection",
    body: "Connect Palette once. Your agent can pull the right creative context while it works, in the tool it already uses.",
  },
  {
    number: "02",
    title: "Structured context",
    body: "References, rules, and techniques arrive together, with the reasoning intact — not as a pile of loose links.",
  },
  {
    number: "03",
    title: "A loop, not a lookup",
    body: "Your agent can draft, critique the draft against a standard, and revise before you ever see the result.",
  },
];

export function Integration() {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = snippet;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    setCopied(true);
    if (resetTimer.current) window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <section className="section connect" id="connect" aria-labelledby="connect-title">
      <div className="shell connect__grid">
        <div className="connect__copy">
          <Reveal>
            <p className="eyebrow eyebrow--light">
              <span className="eyebrow__num eyebrow__num--light">06</span> Connect your agent
            </p>
            <h2 className="display display--light" id="connect-title">
              Your agent. <em>Better instincts.</em>
            </h2>
            <p className="connect__lead">
              Palette is designed to sit alongside coding agents and creative workflows. Before
              your agent writes a line or picks a frame, it can ask what good looks like.
            </p>
          </Reveal>

          <div className="connect__points">
            {points.map((point, index) => (
              <Reveal key={point.number} delay={70 + index * 70}>
                <div className="connect-point">
                  <span>{point.number}</span>
                  <div>
                    <h3>{point.title}</h3>
                    <p>{point.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={280}>
            <div className="connect__clients">
              <span className="micro-label micro-label--light">Designed to work with</span>
              <div className="client-list">
                <span>Claude Code</span>
                <span>Codex</span>
                <span>Cursor</span>
                <span>Any MCP client</span>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal className="connect__panel" delay={130}>
          <div className="flow" role="group" aria-label="Illustrative integration flow: your agent, Palette, better work">
            <div className="flow__node">
              <span className="flow__kicker">01 / Your agent</span>
              <strong>Claude Code, Codex, Cursor</strong>
              <small>Starts with a brief</small>
            </div>
            <svg className="flow__link" viewBox="0 0 64 24" aria-hidden="true">
              <path d="M2 12h56M48 4l10 8-10 8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="flow__node flow__node--brand">
              <span className="flow__kicker">02 / Palette</span>
              <strong>References, rules, critique</strong>
              <small>Returns structured judgment</small>
            </div>
            <svg className="flow__link" viewBox="0 0 64 24" aria-hidden="true">
              <path d="M2 12h56M48 4l10 8-10 8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="flow__node">
              <span className="flow__kicker">03 / The work</span>
              <strong>Design, video, code</strong>
              <small>Made with a point of view</small>
            </div>
          </div>

          <div className="snippet">
            <div className="snippet__head">
              <div className="snippet__file">
                <span className="snippet__dots" aria-hidden="true"><i /><i /><i /></span>
                <span>agent.ts</span>
              </div>
              <span className="snippet__badge">Illustrative — not yet live</span>
              <button
                type="button"
                className={`snippet__copy ${copied ? "is-copied" : ""}`}
                onClick={handleCopy}
                aria-label={copied ? "Snippet copied to clipboard" : "Copy illustrative snippet"}
              >
                {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <pre className="snippet__code" tabIndex={0} aria-label="Illustrative Palette integration snippet">
              <code>
                <span className="tok-c">{"// Illustrative integration shape — endpoint not live yet"}</span>{"\n"}
                <span className="tok-k">const</span> taste = <span className="tok-k">await</span> palette.<span className="tok-f">learn</span>({"{"}{"\n"}
                {"  "}discipline: <span className="tok-s">"web-design"</span>,{"\n"}
                {"  "}brief: <span className="tok-s">"A quiet landing page for a ceramics studio"</span>,{"\n"}
                {"}"});{"\n"}
                {"\n"}
                taste.references;  <span className="tok-c">{"// 3 annotated examples"}</span>{"\n"}
                taste.principles;  <span className="tok-c">{"// hierarchy, pace, restraint"}</span>{"\n"}
                taste.critique;    <span className="tok-c">{"// checks the result before it ships"}</span>
              </code>
            </pre>

            <div className="snippet__foot">
              <span className="snippet__foot-label">A shape, not a promise</span>
              <p>
                The integration isn’t live yet. This is the kind of structured context Palette will
                expose to agents once the library opens.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
