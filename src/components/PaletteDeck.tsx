import type { CSSProperties } from "react";
import { Reveal } from "./Reveal";

type Scale = {
  code: string;
  name: string;
  hex: string;
  ink: string;
  shades: string[];
};

const SCALES: Scale[] = [
  {
    code: "01",
    name: "Butter",
    hex: "#EBC369",
    ink: "#24231F",
    shades: ["#FBF2DA", "#F4DDA6", "#EBC369", "#D0A54A", "#A67D27"],
  },
  {
    code: "02",
    name: "Terracotta",
    hex: "#D65838",
    ink: "#FFF9F1",
    shades: ["#FBE8DF", "#F3B9A4", "#E98664", "#D65838", "#A83B1F"],
  },
  {
    code: "03",
    name: "Sage",
    hex: "#9BAA8B",
    ink: "#20251C",
    shades: ["#F0F4EB", "#D3DDCA", "#BCC9B0", "#9BAA8B", "#6F8062"],
  },
  {
    code: "04",
    name: "Cobalt",
    hex: "#2146B3",
    ink: "#FFFDF7",
    shades: ["#E9EFFF", "#B9C8FA", "#8099EC", "#486BD4", "#2146B3"],
  },
  {
    code: "05",
    name: "Paper",
    hex: "#FAF7F0",
    ink: "#24231F",
    shades: ["#FFFDF8", "#FAF7F0", "#F1EADC", "#E0D5C2", "#C7B9A1"],
  },
  {
    code: "06",
    name: "Ink",
    hex: "#24231F",
    ink: "#FFFDF7",
    shades: ["#807C72", "#5C574E", "#403D36", "#2C2A25", "#181713"],
  },
];

export function PaletteDeck() {
  return (
    <aside className="palette-deck" aria-label="The Palette color scales">
      <div className="shell">
        <Reveal className="palette-deck__head">
          <span className="palette-deck__eyebrow">Palette scales</span>
          <span className="palette-deck__note">Six notes. Infinite mixes.</span>
        </Reveal>
        <Reveal className="palette-deck__row" delay={90}>
          {SCALES.map((scale, index) => (
            <article
              className={`palette-card palette-card--${scale.name.toLowerCase()}`}
              key={scale.name}
              style={
                {
                  "--card-color": scale.hex,
                  "--card-ink": scale.ink,
                  "--card-tilt": `${[-2.2, 1.4, -0.9, 1.8, -1.2, -1.7][index]}deg`,
                  "--card-lift": `${[10, 0, 5, 0, 7, 3][index]}px`,
                } as CSSProperties
              }
            >
              <div className="palette-card__swatch">
                <span className="palette-card__code">{scale.code}</span>
                <span className="palette-card__mark" aria-hidden="true">
                  ✦
                </span>
              </div>
              <div className="palette-card__meta">
                <strong>{scale.name}</strong>
                <span>{scale.hex}</span>
              </div>
              <div className="palette-card__ramp" aria-hidden="true">
                {scale.shades.map((shade) => (
                  <span key={shade} style={{ background: shade }} />
                ))}
              </div>
            </article>
          ))}
        </Reveal>
      </div>
    </aside>
  );
}
