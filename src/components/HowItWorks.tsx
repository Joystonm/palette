import { useEffect, useRef, useState } from "react";
import { Reveal } from "./Reveal";
import { DotField } from "./DotField";

const steps = [
  {
    number: "01",
    tag: "Input",
    title: "Learn the fundamentals.",
    body: "Give agents access to curated examples, principles, and techniques — the vocabulary of good work before the first draft.",
  },
  {
    number: "02",
    tag: "Judgment",
    title: "Develop judgment.",
    body: "Help agents understand why something works, not just how to reproduce it. The goal is a point of view, not a pattern library.",
  },
  {
    number: "03",
    tag: "Execution",
    title: "Execute with intent.",
    body: "Apply those skills to real design, video, and coding projects — then critique the result against a standard worth keeping.",
  },
];

function StepArt({ step }: { step: number }) {
  if (step === 0) {
    return (
      <svg viewBox="0 0 320 230" className="step-art" aria-hidden="true">
        <g transform="rotate(-9 150 112)">
          <rect x="72" y="42" width="146" height="146" rx="8" fill="#EBC369" stroke="#24231F" strokeWidth="1.4" />
        </g>
        <g transform="rotate(7 160 118)">
          <rect x="96" y="48" width="146" height="146" rx="8" fill="#D65838" stroke="#24231F" strokeWidth="1.4" />
        </g>
        <g transform="rotate(-2 160 118)">
          <rect x="88" y="50" width="146" height="146" rx="8" fill="#FBF7EF" stroke="#24231F" strokeWidth="1.4" />
          <circle cx="112" cy="76" r="7" fill="#E24A2A" />
          <path d="M108 100h82M108 116h104M108 132h66" stroke="#24231F" strokeWidth="2" opacity="0.7" />
          <rect x="108" y="152" width="60" height="22" rx="11" fill="#24231F" />
          <text x="122" y="167" fill="#FBF7EF" fontSize="9" letterSpacing="1.4" className="svg-sans" fontWeight="600">STUDY</text>
        </g>
        <g fill="#24231F" fontSize="9" letterSpacing="1.7" className="svg-mono" opacity="0.65">
          <text x="20" y="28">REFERENCE SET / 01</text>
          <text x="246" y="212">READ · NOTE · KEEP</text>
        </g>
        <path d="M22 42v14h14" fill="none" stroke="#24231F" strokeWidth="1.2" opacity="0.55" />
        <path d="M298 188v14h-14" fill="none" stroke="#24231F" strokeWidth="1.2" opacity="0.55" />
      </svg>
    );
  }

  if (step === 1) {
    return (
      <svg viewBox="0 0 320 230" className="step-art" aria-hidden="true">
        <g fill="none" stroke="#24231F" strokeWidth="1.3" opacity="0.45">
          <circle cx="160" cy="114" r="92" />
          <circle cx="160" cy="114" r="72" strokeDasharray="3 6" />
          <path d="M160 8v24M160 196v24M54 114H30M290 114h-24" />
        </g>
        <path d="M62 114c34-51 64-70 98-70s64 19 98 70c-34 51-64 70-98 70s-64-19-98-70Z" fill="#FBF7EF" stroke="#24231F" strokeWidth="1.5" />
        <circle cx="160" cy="114" r="41" fill="#2146B3" />
        <circle cx="160" cy="114" r="19" fill="#EBC369" />
        <circle cx="160" cy="114" r="5" fill="#24231F" />
        <circle cx="172" cy="103" r="9" fill="#FBF7EF" opacity="0.85" />
        <path d="M208 63a74 74 0 0 1 31 51" fill="none" stroke="#E24A2A" strokeWidth="5" strokeLinecap="round" />
        <circle cx="239" cy="114" r="5" fill="#E24A2A" />
        <g fill="#24231F" fontSize="9" letterSpacing="1.7" className="svg-mono" opacity="0.65">
          <text x="20" y="28">NOTICE / QUESTION / DECIDE</text>
          <text x="230" y="212">02 — JUDGMENT</text>
        </g>
        <path d="M22 42v14h14" fill="none" stroke="#24231F" strokeWidth="1.2" opacity="0.55" />
        <path d="M298 188v14h-14" fill="none" stroke="#24231F" strokeWidth="1.2" opacity="0.55" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 320 230" className="step-art" aria-hidden="true">
      <g transform="rotate(-3 160 115)">
        <rect x="58" y="38" width="204" height="154" rx="8" fill="#FBF7EF" stroke="#24231F" strokeWidth="1.5" />
        <path d="M58 62h204" stroke="#24231F" strokeWidth="1.2" opacity="0.4" />
        <circle cx="74" cy="50" r="3" fill="#E24A2A" />
        <circle cx="85" cy="50" r="3" fill="#EBC369" />
        <circle cx="96" cy="50" r="3" fill="#9BAB8D" />
        <rect x="70" y="74" width="180" height="104" fill="#E9DFCE" />
        <circle cx="198" cy="108" r="26" fill="#E8C36D" />
        <path d="M70 150c37-26 68-24 100-3 27 18 52 18 80 0v31H70Z" fill="#2146B3" />
        <path d="M70 164c35-13 65-9 94 3 29 12 57 10 86-2v13H70Z" fill="#C85536" />
        <path d="M84 92h48M84 102h32" stroke="#24231F" strokeWidth="3" opacity="0.75" />
      </g>
      <path d="M228 152l30 11-13 5-4 14Z" fill="#24231F" stroke="#FBF7EF" strokeWidth="2" strokeLinejoin="round" />
      <g fill="#24231F" fontSize="9" letterSpacing="1.7" className="svg-mono" opacity="0.65">
        <text x="20" y="28">MAKE / TEST / REFINE</text>
        <text x="242" y="212">03 — EXECUTION</text>
      </g>
      <path d="M22 42v14h14" fill="none" stroke="#24231F" strokeWidth="1.2" opacity="0.55" />
      <path d="M298 188v14h-14" fill="none" stroke="#24231F" strokeWidth="1.2" opacity="0.55" />
    </svg>
  );
}

export function HowItWorks() {
  const [active, setActive] = useState(0);
  const scrollyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scrolly = scrollyRef.current;
    if (!scrolly) return;
    const stepNodes = Array.from(scrolly.querySelectorAll<HTMLElement>(".process-step"));
    if (stepNodes.length === 0) return;
    let frame = 0;

    const compute = () => {
      const focus = window.innerHeight * 0.48;
      let next = 0;
      let best = Number.POSITIVE_INFINITY;
      stepNodes.forEach((node, index) => {
        const rect = node.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const distance = Math.abs(center - focus);
        if (distance < best) {
          best = distance;
          next = index;
        }
      });
      setActive(next);
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        compute();
      });
    };

    compute();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section className="section process" id="process" aria-labelledby="process-title">
      <DotField className="process__field" tone="light" strength={0.4} cell={18} maskSelector=".section-head" />
      <div className="shell">
        <Reveal className="section-head section-head--center">
          <p className="eyebrow">
            <span className="eyebrow__num">04</span> How it works
          </p>
          <h2 className="display" id="process-title">
            From output to <em>intent.</em>
          </h2>
          <p className="section-head__lead">
            Three habits turn a fast generator into a thoughtful collaborator. Palette gives your
            agent the material and the practice to build all three.
          </p>
        </Reveal>

        <div className="process__scrolly" ref={scrollyRef}>
          <div className="process__steps">
            {steps.map((step, index) => (
              <article
                key={step.number}
                className={`process-step ${active === index ? "is-active" : ""}`}
              >
                <div className="process-step__head">
                  <span className="process-step__num">{step.number}</span>
                  <span className="step__tag">{step.tag}</span>
                </div>
                <div className="process-step__art panel">
                  <StepArt step={index} />
                </div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>

          <aside className="process__visual" aria-hidden="true">
            <div className="process__sticky">
              <div className="process__window">
                {steps.map((step, index) => (
                  <div
                    key={step.number}
                    className={`process__art panel ${active === index ? "is-active" : ""}`}
                  >
                    <StepArt step={index} />
                    <span className="process__art-label">
                      {step.number} / {step.tag}
                    </span>
                  </div>
                ))}
              </div>
              <div className="process__progress">
                {steps.map((step, index) => (
                  <span key={step.number} className={index <= active ? "is-on" : undefined} />
                ))}
              </div>
            </div>
          </aside>
        </div>

        <Reveal className="process__foot">
          <p>
            <span>Not another prompt pack.</span> A lasting standard your agent can return to on every brief.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
