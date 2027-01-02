import type { PointerEvent as ReactPointerEvent } from "react";
import { ArrowRight } from "./Icons";
import { Reveal } from "./Reveal";
import { DotField } from "./DotField";

const CATEGORIES = [
  "Design",
  "Motion",
  "Code",
  "Workflow",
  "Research",
  "Security",
  "Writing",
  "Game Dev",
  "Finance",
  "Social Media",
  "Frontend",
  "Backend",
];

export function SkillBridge() {
  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--glow-x", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--glow-y", `${event.clientY - rect.top}px`);
  };

  return (
    <section className="section bridge" aria-labelledby="bridge-title" onPointerMove={handlePointerMove}>
      <DotField className="bridge__field" tone="dark" strength={0.72} cell={12} />
      <div className="bridge__glow" aria-hidden="true" />
      <div className="shell bridge__inner">
        <Reveal>
          <p className="eyebrow">
            <span className="eyebrow__num">02</span> The skill index
          </p>
          <h2 className="display" id="bridge-title">
            The full shelf, <em>searchable.</em>
          </h2>
        </Reveal>
        <Reveal className="bridge__side" delay={120}>
          <p>
            From art direction and motion to code, research, and security — the complete
            searchable index lives on its own page.
          </p>
          <a className="btn btn--paper btn--cut" href="/skills">
            Open the skill index
            <ArrowRight size={16} />
          </a>
        </Reveal>
      </div>
      <div className="bridge__marquee" aria-hidden="true">
        <div className="bridge__marquee-track">
          {[0, 1].map((group) => (
            <div className="bridge__marquee-group" key={group}>
              {CATEGORIES.map((item) => (
                <span key={item}>
                  {item}
                  <i>✦</i>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
