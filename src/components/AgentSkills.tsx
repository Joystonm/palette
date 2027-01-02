import type { PointerEvent as ReactPointerEvent } from "react";
import { Reveal } from "./Reveal";
import { DotField } from "./DotField";

const buildingBlocks = [
  {
    number: "01",
    title: "References with a reason",
    body: "Annotated examples that explain the decision behind the image — not just where it was found.",
  },
  {
    number: "02",
    title: "Principles, not templates",
    body: "Rules for hierarchy, rhythm, contrast, and restraint that transfer to the next brief.",
  },
  {
    number: "03",
    title: "Techniques that transfer",
    body: "Practical moves for layout, lens choice, editing, and code structure, written for agents to apply.",
  },
  {
    number: "04",
    title: "Critique with evidence",
    body: "A way to test the work against the standard, name what is weak, and revise with intent.",
  },
];

export function AgentSkills() {
  const handleKitMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    event.currentTarget.style.setProperty("--kit-ry", `${(x * 7).toFixed(2)}deg`);
    event.currentTarget.style.setProperty("--kit-rx", `${(-y * 6).toFixed(2)}deg`);
  };

  const resetKitTilt = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.removeProperty("--kit-ry");
    event.currentTarget.style.removeProperty("--kit-rx");
  };

  return (
    <section className="section skills" id="skills" aria-labelledby="skills-title">
      <DotField className="skills__field" tone="light" strength={0.42} cell={18} maskSelector=".skills__copy" />
      <div className="shell skills__grid">
        <div className="skills__copy">
          <Reveal>
            <p className="eyebrow">
              <span className="eyebrow__num">03</span> Structured creative knowledge
            </p>
            <h2 className="display" id="skills-title">
              Teach your agent what <em>good looks like.</em>
            </h2>
            <p className="skills__lead">
              Palette turns taste into something an agent can actually use: visual references,
              practical guidelines, worked examples, and execution notes — organized for the
              moment of making.
            </p>
          </Reveal>

          <div className="skills__list">
            {buildingBlocks.map((item, index) => (
              <Reveal key={item.number} delay={80 + index * 70}>
                <div className="skill-row">
                  <span className="skill-row__num">{item.number}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal className="skills__visual" delay={160}>
          <div
            className="fieldkit"
            role="group"
            aria-label="Illustrative field kit assembled for an agent"
            onPointerMove={handleKitMove}
            onPointerLeave={resetKitTilt}
          >
            <div className="fieldkit__sheet fieldkit__sheet--sage" aria-hidden="true" />
            <div className="fieldkit__sheet fieldkit__sheet--coral" aria-hidden="true" />

            <div className="fieldkit__main">
              <div className="fieldkit__top">
                <span>Palette / Field kit 07</span>
                <span>Web design</span>
              </div>
              <div className="fieldkit__rule" />

              <div className="fieldkit__brief">
                <p className="fieldkit__label">The brief</p>
                <h3>
                  A quiet landing page for a <em>ceramics studio.</em>
                </h3>
              </div>

              <div className="fieldkit__refs">
                <div className="fieldkit__label-row">
                  <p className="fieldkit__label">01 / References</p>
                  <span>3 chosen</span>
                </div>
                <div className="fieldkit__thumbs" aria-hidden="true">
                  <div className="kit-thumb kit-thumb--arch">
                    <span className="kit-thumb__sun" />
                    <span className="kit-thumb__vase" />
                  </div>
                  <div className="kit-thumb kit-thumb--type">
                    <span>Aa</span>
                    <i>quiet form</i>
                  </div>
                  <div className="kit-thumb kit-thumb--field">
                    <span className="kit-thumb__disk" />
                    <span className="kit-thumb__hill" />
                  </div>
                </div>
                <p className="fieldkit__why">
                  <em>Why it works:</em> one dominant object, generous margins, and type doing the talking.
                </p>
              </div>

              <div className="fieldkit__rules">
                <p className="fieldkit__label">02 / Rules to apply</p>
                <ul>
                  <li>
                    <span>01</span>Choose one focal point. Let everything else recede.
                  </li>
                  <li>
                    <span>02</span>Keep the palette to three notes and a neutral.
                  </li>
                  <li>
                    <span>03</span>Pair a serif headline with a quiet, legible sans.
                  </li>
                </ul>
              </div>

              <div className="fieldkit__bottom">
                <div>
                  <p className="fieldkit__label">Palette</p>
                  <div className="kit-swatches">
                    <span style={{ background: "#F4ECDD" }} title="Chalk #F4ECDD" />
                    <span style={{ background: "#24231F" }} title="Ink #24231F" />
                    <span style={{ background: "#C85536" }} title="Clay #C85536" />
                    <span style={{ background: "#E8C26B" }} title="Ochre #E8C26B" />
                  </div>
                </div>
                <div>
                  <p className="fieldkit__label">Type pairing</p>
                  <p className="kit-type">
                    <span>Aa Lora</span>
                    <span>Aa Manrope</span>
                  </p>
                </div>
              </div>

            </div>

            <span className="fieldkit__tag fieldkit__tag--top">Structured, not scraped</span>
            <span className="fieldkit__tag fieldkit__tag--bottom">3 references · 3 rules · 1 palette</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
