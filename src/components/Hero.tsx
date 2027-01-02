import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowDown, ArrowRight } from "./Icons";
import { DotField } from "./DotField";

type Tile = {
  id: string;
  cell: string;
  x: number;
  y: number;
  glyph: string | null;
  background: string | null;
  foreground: string;
  rotation: number;
};

const TILE_SIZE = 28;
const MAX_TILES = 32;
const TILE_GLYPHS = ["Aa", "Gg", "01", "↗", "✦", "px", "#", "//", "{}", "&"];
const TILE_SOLIDS = [
  { bg: "#EBC369", fg: "#24231F" },
  { bg: "#D65838", fg: "#FAF7F0" },
  { bg: "#9BAA8B", fg: "#24231F" },
  { bg: "#2146B3", fg: "#FAF7F0" },
  { bg: "#F6EFE2", fg: "#24231F" },
];
const TAG_PHRASES = ["A creative education for machines", "Design · Video · Code", "Judgment over volume"];

function hashCell(x: number, y: number) {
  const n = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 1274126177, 2246822519);
  const v = Math.imul(n ^ (n >>> 13), 3266489917);
  return (v ^ (v >>> 16)) >>> 0;
}

function buildTiles(cellX: number, cellY: number, stamp: string): Tile[] {
  const base = hashCell(cellX, cellY);
  const dx = base % 2 === 0 ? 1 : -1;
  const dy = (base >> 1) % 2 === 0 ? 1 : -1;
  const cells: [number, number][] = [
    [0, 0],
    [dx, 0],
    [0, dy],
  ];

  return cells.map(([offsetX, offsetY], index) => {
    const cx = cellX + offsetX;
    const cy = cellY + offsetY;
    const h = hashCell(cx, cy) + index * 97;
    const solid = h % 3 === 0;
    const color = TILE_SOLIDS[h % TILE_SOLIDS.length];
    return {
      id: `${cx}:${cy}:${stamp}`,
      cell: `${cx}:${cy}`,
      x: cx * TILE_SIZE,
      y: cy * TILE_SIZE,
      glyph: solid ? null : TILE_GLYPHS[(h >> 3) % TILE_GLYPHS.length],
      background: solid ? color.bg : null,
      foreground: solid ? color.fg : "#24231f",
      rotation: (((h >> 5) % 5) - 2) * 2,
    };
  });
}

export function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const [trailEnabled, setTrailEnabled] = useState(false);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const lastCellRef = useRef("");
  const pendingPointerRef = useRef<{ x: number; y: number } | null>(null);
  const pointerFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setTrailEnabled(finePointer.matches && !reducedMotion.matches);
    update();
    finePointer.addEventListener("change", update);
    reducedMotion.addEventListener("change", update);
    return () => {
      finePointer.removeEventListener("change", update);
      reducedMotion.removeEventListener("change", update);
      if (pointerFrameRef.current !== null) cancelAnimationFrame(pointerFrameRef.current);
    };
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame: number | null = null;

    const apply = () => {
      frame = null;
      if (reducedMotion.matches) {
        hero.style.removeProperty("--hero-progress");
        return;
      }
      const rect = hero.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(rect.height, 1)));
      hero.style.setProperty("--hero-progress", progress.toFixed(4));
    };

    const onScroll = () => {
      if (frame === null) frame = requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    reducedMotion.addEventListener("change", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      reducedMotion.removeEventListener("change", onScroll);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);

  const spawnAt = (x: number, y: number) => {
    const cellX = Math.floor(x / TILE_SIZE);
    const cellY = Math.floor(y / TILE_SIZE);
    const baseCell = `${cellX}:${cellY}`;
    if (baseCell === lastCellRef.current) return;
    lastCellRef.current = baseCell;

    const incoming = buildTiles(cellX, cellY, `${Date.now()}:${baseCell}`);
    setTiles((previous) => {
      const existing = new Set(previous.map((tile) => tile.cell));
      const fresh = incoming.filter((tile) => !existing.has(tile.cell));
      if (fresh.length === 0) return previous;
      return [...previous, ...fresh].slice(-MAX_TILES);
    });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (!trailEnabled || event.pointerType === "touch") return;
    const rect = heroRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
    pendingPointerRef.current = { x, y };
    if (pointerFrameRef.current === null) {
      pointerFrameRef.current = requestAnimationFrame(() => {
        pointerFrameRef.current = null;
        const pending = pendingPointerRef.current;
        if (pending) spawnAt(pending.x, pending.y);
      });
    }
  };

  return (
    <section
      ref={heroRef}
      className="hero"
      id="top"
      aria-labelledby="hero-title"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        lastCellRef.current = "";
      }}
    >
      <div className="hero__backdrop" aria-hidden="true">
        <DotField className="hero__field" tone="dark" strength={1} maskSelector=".hero__title" />
        <div className="hero__glow" />
        <div className="hero__orbit hero__orbit--one" />
        <div className="hero__orbit hero__orbit--two" />
        <div className="hero__stage" />

        <div className="hero__object hero__arch">
          <span className="hero__arch-inner" />
        </div>

        <div className="hero__object hero__sphere">
          <span className="hero__sphere-shine" />
        </div>

        <div className="hero__object hero__cube">
          <span className="hero__cube-top" />
          <span className="hero__cube-side" />
        </div>

        <div className="hero__object hero__fan">
          <span className="hero__swatch hero__swatch--1" />
          <span className="hero__swatch hero__swatch--2" />
          <span className="hero__swatch hero__swatch--3" />
          <span className="hero__swatch hero__swatch--4" />
          <span className="hero__swatch hero__swatch--5" />
          <span className="hero__swatch-dot" />
        </div>

        <div className="hero__object hero__film">
          <span />
          <span />
          <span />
        </div>

        <div className="hero__object hero__coin">
          <span>P</span>
        </div>

        <div className="hero__shadow hero__shadow--sphere" />
        <div className="hero__shadow hero__shadow--cube" />
        <div className="hero__shadow hero__shadow--fan" />
      </div>

      <div className="hero__guides" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>

      {trailEnabled && (
        <div className="hero__pixels" aria-hidden="true">
          {tiles.map((tile) => (
            <span
              key={tile.id}
              className={`pixel-tile ${tile.background ? "pixel-tile--solid" : "pixel-tile--glyph"}`}
              style={
                {
                  left: tile.x,
                  top: tile.y,
                  background: tile.background ?? undefined,
                  color: tile.foreground,
                  "--pixel-rot": `${tile.rotation}deg`,
                } as CSSProperties
              }
            >
              {tile.glyph}
            </span>
          ))}
        </div>
      )}

      <div className="hero__content">
        <div className="hero__tag" role="img" aria-label="A creative education for machines. Design, video, and code.">
          <span className="hero__brace" aria-hidden="true">{"{"}</span>
          <span className="hero__tag-window" aria-hidden="true">
            <span className="hero__tag-track">
              {[0, 1].map((group) => (
                <span className="hero__tag-group" key={group}>
                  {TAG_PHRASES.map((phrase) => (
                    <span className="hero__tag-item" key={phrase}>
                      {phrase}
                      <i>✦</i>
                    </span>
                  ))}
                </span>
              ))}
            </span>
          </span>
          <span className="hero__brace" aria-hidden="true">{"}"}</span>
        </div>

        <h1 id="hero-title" className="hero__title">
          <span>Agents with taste.</span>
          <em>Not just output.</em>
        </h1>
        <p className="hero__lede">
          Give your agents the creative judgment and practical skills to make better designs,
          create quality videos, and write code that actually makes sense.
        </p>
        <div className="hero__actions">
          <a className="btn btn--paper btn--cut" href="#library">
            Explore the library
            <ArrowRight size={16} />
          </a>
        </div>
      </div>

      <div className="hero__footer">
        <span className="hero__edition">Vol. 01 — Judgment over volume</span>
        <a className="hero__scroll" href="#library">
          Scroll to study
          <span className="hero__scroll-line">
            <ArrowDown size={12} />
          </span>
        </a>
        <span className="hero__edition hero__edition--right">Design · Film · Type · Code</span>
      </div>

      <div className="hero__fade" aria-hidden="true" />
    </section>
  );
}
