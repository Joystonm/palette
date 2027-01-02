import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import curvesJson from "../motion/curves.json";
import fontsJson from "../motion/fonts.json";
import { createRuntime } from "../motion/runtime";
import * as BackgroundsRaw from "../motion/backgrounds";
import * as ScenesRaw from "../motion/scenes";
import { SearchIcon } from "./Icons";
import "../motion/fonts/fonts.css";

type Curve = {
  id: string;
  name: string;
  dur: number;
  easing?: string;
  keyframes?: unknown[];
  kind?: string;
  loop?: boolean;
  group?: string;
  source?: string;
};

type MotionData = {
  name: string;
  version: string;
  license: string;
  note: string;
  categories: Record<string, Curve[]>;
};

type FontRecord = {
  family: string;
  slug: string;
  file: string;
  category: string;
  usedBy?: string;
  license: string;
};

type StagePoint = { x: number; y: number };
type PlayOpts = { dir?: "in" | "out" };
type TabId = "studio" | "backgrounds" | "fonts" | "files";
type Picked = { cat: string; id: string };

type RuntimeHandle = {
  play(cat: string, id: string, speed?: number, pt?: StagePoint | null, opts?: PlayOpts | null): number;
  sequence(steps: { cat: string; id: string; gap?: number }[], speed?: number): number;
  triggerClick(): void;
  stop(): void;
};

type BackgroundApi = {
  names: string[];
  create(canvas: HTMLCanvasElement, name: string, pointer?: unknown): { stop(): void };
  render(canvas: HTMLCanvasElement, name: string, time?: number): void;
};

const Backgrounds = BackgroundsRaw as unknown as BackgroundApi;
const Scenes = ScenesRaw as unknown as BackgroundApi;
const data = curvesJson as unknown as MotionData;
const fonts = fontsJson as unknown as FontRecord[];
const CATEGORY_ORDER = Object.keys(data.categories);
const CATEGORY_LABELS: Record<string, string> = {
  text: "Text",
  zoom: "Zoom",
  transition: "Transitions",
  shake: "Shake & drift",
  click: "Clicks",
  ui: "Interface",
  overlay: "Overlays",
};
const CATEGORY_COLORS: Record<string, string> = {
  text: "#2146B3",
  zoom: "#D65838",
  transition: "#D0A54A",
  shake: "#6F8062",
  click: "#E24A2A",
  ui: "#486BD4",
  overlay: "#24231F",
};
const ALL_BACKGROUNDS: string[] = [...Backgrounds.names, ...Scenes.names];
const TOTAL_ANIMATIONS = Object.values(data.categories).reduce((sum, list) => sum + list.length, 0);

const TABS: { id: TabId; label: string }[] = [
  { id: "studio", label: "Animations" },
  { id: "backgrounds", label: "Backdrops" },
  { id: "fonts", label: "Fonts" },
  { id: "files", label: "Kit" },
];

function renderBackground(canvas: HTMLCanvasElement, name: string, time = 1.4) {
  if (Scenes.names.includes(name)) Scenes.render(canvas, name, time);
  else Backgrounds.render(canvas, name, time);
}

function TabIcon({ id }: { id: TabId }) {
  if (id === "studio") {
    return (
      <svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path d="M1.8 9h2.1l1.3-4.2L7.4 13l1.8-6 1.2 2h5.8" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === "backgrounds") {
    return (
      <svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <rect x="2" y="2.5" width="5.4" height="5.4" rx="1" stroke="currentColor" strokeWidth="1.3" />
        <rect x="10.6" y="2.5" width="5.4" height="5.4" rx="1" stroke="currentColor" strokeWidth="1.3" />
        <rect x="2" y="10.1" width="5.4" height="5.4" rx="1" stroke="currentColor" strokeWidth="1.3" />
        <rect x="10.6" y="10.1" width="5.4" height="5.4" rx="1" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    );
  }
  if (id === "fonts") {
    return (
      <svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path d="M3 14.2 6.8 3.8h1.3l3.8 10.4M4.2 11h5.5M12.4 14.2V8.4M12.4 10.6c.4-.9 1.1-1.5 2.1-1.5 1.3 0 2.1.8 2.1 2.1v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M9 2.4 15 5.6v6.8L9 15.6 3 12.4V5.6L9 2.4Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M3.2 5.7 9 8.9l5.8-3.2M9 8.9v6.5" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowLeftIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M13 8H3m0 0 4-4M3 8l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function curveMeta(def: Curve) {
  if (def.keyframes) return `${def.dur} ms · ${def.keyframes.length} kf`;
  return `${def.dur} ms`;
}

export function MotionKitPage() {
  const [tab, setTab] = useState<TabId>("studio");
  const [category, setCategory] = useState("text");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Picked | null>(null);
  const [now, setNow] = useState("Pick an animation.");
  const [currentFont, setCurrentFont] = useState("Lora");
  const [currentBackground, setCurrentBackground] = useState("stipple-wind");
  const [bgQuery, setBgQuery] = useState("");
  const [fontQuery, setFontQuery] = useState("");

  const stageRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const bgThumbsRef = useRef<(HTMLCanvasElement | null)[]>([]);
  const runtimeRef = useRef<RuntimeHandle | null>(null);
  const currentBgRef = useRef<{ stop(): void } | null>(null);
  const lastEvent = useRef<StagePoint | null>(null);
  const lastOpts = useRef<PlayOpts | null>(null);
  const speedRef = useRef(1);

  useEffect(() => {
    const stage = stageRef.current;
    const content = contentRef.current;
    if (!stage || !content) return;

    const runtime = createRuntime({ stage, content, data }) as unknown as RuntimeHandle;
    runtimeRef.current = runtime;
    const first = data.categories.text?.[0];
    if (first) {
      setPicked({ cat: "text", id: first.id });
      const ms = runtime.play("text", first.id, 1, null, null);
      setNow(`${first.name} — ${Math.round(ms)} ms${first.easing ? ` · ${first.easing}` : ""}`);
    }

    return () => {
      runtime.stop();
      runtimeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    currentBgRef.current?.stop();
    currentBgRef.current = Scenes.names.includes("stipple-wind")
      ? Scenes.create(canvas, "stipple-wind")
      : Backgrounds.create(canvas, "stipple-wind");
    return () => {
      currentBgRef.current?.stop();
      currentBgRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (tab !== "backgrounds") return;
    const timer = window.setTimeout(() => {
      ALL_BACKGROUNDS.forEach((name, index) => {
        if (bgQuery.trim() && !name.includes(bgQuery.trim().toLowerCase())) return;
        const canvas = bgThumbsRef.current[index];
        if (canvas) renderBackground(canvas, name);
      });
    }, 30);
    return () => window.clearTimeout(timer);
  }, [bgQuery, tab]);

  const select = useCallback(
    (cat: string, def: Curve, pt: StagePoint | null = null, opts: PlayOpts | null = null) => {
      const runtime = runtimeRef.current;
      if (!runtime) return;
      setPicked({ cat, id: def.id });
      const content = contentRef.current;
      if (content) content.style.visibility = cat === "click" || cat === "overlay" ? "hidden" : "";
      const ms = runtime.play(cat, def.id, speedRef.current, pt, opts);
      setNow(
        `${def.name}${opts?.dir === "out" ? " (out)" : ""} — ${Math.round(ms)} ms${
          def.easing ? ` · ${def.easing}` : ""
        }`,
      );
    },
    [],
  );

  const replay = useCallback(() => {
    const cat = picked?.cat ?? category;
    const def = picked
      ? data.categories[picked.cat]?.find((item) => item.id === picked.id)
      : data.categories[category]?.[0];
    if (!def) return;
    select(cat, def, lastEvent.current, lastOpts.current);
  }, [category, picked, select]);

  const firstOfCategory = (cat: string) => data.categories[cat]?.[0];

  const applyBackground = (name: string) => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    currentBgRef.current?.stop();
    currentBgRef.current = Scenes.names.includes(name)
      ? Scenes.create(canvas, name)
      : Backgrounds.create(canvas, name);
    setCurrentBackground(name);
  };

  const applyFont = (family: string) => {
    setCurrentFont(family);
    replay();
  };

  const handleStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    const runtime = runtimeRef.current;
    if (!stage || !runtime) return;
    const rect = stage.getBoundingClientRect();
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    lastEvent.current = point;
    if (picked?.cat === "click") {
      runtime.triggerClick();
    } else if (picked) {
      replay();
    } else {
      const def = firstOfCategory(category);
      if (def) select(category, def, point);
    }
  };

  const activeCategory = data.categories[category] ?? [];
  const hits = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return activeCategory;
    return activeCategory.filter((def) =>
      `${def.id} ${def.name} ${def.group ?? ""} ${def.source ?? ""}`.toLowerCase().includes(needle),
    );
  }, [activeCategory, query]);
  const list = hits.slice(0, 160);

  const visibleBackgrounds = useMemo(() => {
    const needle = bgQuery.trim().toLowerCase();
    return needle ? ALL_BACKGROUNDS.filter((name) => name.includes(needle)) : ALL_BACKGROUNDS;
  }, [bgQuery]);

  const visibleFonts = useMemo(() => {
    const needle = fontQuery.trim().toLowerCase();
    if (!needle) return fonts;
    return fonts.filter((font) =>
      `${font.family} ${font.category} ${font.usedBy ?? ""} ${font.license}`.toLowerCase().includes(needle),
    );
  }, [fontQuery]);

  const pickedDefinition = picked
    ? data.categories[picked.cat]?.find((item) => item.id === picked.id)
    : null;
  const hideStageText = picked?.cat === "click" || picked?.cat === "overlay";
  const stageStyle = { fontFamily: `'${currentFont}', Georgia, serif` } as CSSProperties;

  const cycleCategory = (direction: number) => {
    const index = CATEGORY_ORDER.indexOf(category);
    const next = CATEGORY_ORDER[(index + direction + CATEGORY_ORDER.length) % CATEGORY_ORDER.length];
    setCategory(next);
    setPicked(null);
    setQuery("");
  };

  return (
    <div className="motion-page">
      <section className="motion-hero" aria-labelledby="motion-title">
        <div className="motion-hero__grid-bg" aria-hidden="true" />
        <div className="motion-hero__glow" aria-hidden="true" />
        <div className="motion-hero__ghost" aria-hidden="true">
          MK
        </div>
        <div className="shell motion-hero__inner">
          <p className="eyebrow">
            <span className="eyebrow__num">MK</span> Palette motion kit
          </p>
          <div className="motion-hero__grid">
            <div>
              <h1 className="display motion-title" id="motion-title">
                Motion, with <em>taste.</em>
              </h1>
              <p className="motion-lead">
                An original motion library, rebuilt as a Palette studio. Preview 1,092 curves,
                125 procedural backgrounds, and 170 free fonts before you ship.
              </p>
            </div>
            <div className="motion-hero__aside">
              <p className="micro-label">Inside the kit</p>
              <div className="motion-stats">
                <div>
                  <strong>{TOTAL_ANIMATIONS.toLocaleString()}</strong>
                  <span>curves</span>
                </div>
                <div>
                  <strong>{CATEGORY_ORDER.length}</strong>
                  <span>families</span>
                </div>
                <div>
                  <strong>{ALL_BACKGROUNDS.length}</strong>
                  <span>backdrops</span>
                </div>
                <div>
                  <strong>{fonts.length}</strong>
                  <span>fonts</span>
                </div>
              </div>
              <div className="motion-hero__proof">
                <span>Original curves</span>
                <span>MIT licensed</span>
                <span>Built into Palette</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="motion-studio-section" aria-label="Motion kit studio">
        <div className="shell">
          <div className="mk-studio-heading">
            <p className="eyebrow">
              <span className="eyebrow__num">02</span> The motion studio
            </p>
            <p className="mk-studio-heading__note">
              Pick a family, play the curve, and tune it live before it ships.
            </p>
          </div>
          <div className="mk-workspace">
            <div className="mk-stage-pane">
              <div className="mk-stage-head">
                <div>
                  <p className="mk-eyebrow">
                    <i aria-hidden="true" /> Live preview
                  </p>
                  <h2>{pickedDefinition?.name ?? "Pick a motion"}</h2>
                </div>
                <span className="mk-stage-head__count">
                  {activeCategory.length.toLocaleString()} {CATEGORY_LABELS[category]?.toLowerCase()}
                </span>
              </div>

              <div
                className="mk-stage"
                ref={stageRef}
                onPointerDown={handleStagePointerDown}
                aria-label="Animation preview stage"
              >
                <canvas ref={bgCanvasRef} className="mk-stage__canvas" />
                <div
                  ref={contentRef}
                  className="mk-stage__content"
                  style={{ ...stageStyle, visibility: hideStageText ? "hidden" : undefined }}
                >
                  Palette
                </div>
              </div>

              <div className="mk-stage-foot">
                <span>{now}</span>
                <span>
                  type: <b>{currentFont}</b> · background: <b>{currentBackground}</b>
                </span>
              </div>

            </div>

            <aside className="mk-side" aria-label="Motion library">
              <div className="mk-side-tabs" role="tablist" aria-label="Motion kit sections">
                {TABS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    className={`mk-side-tab ${tab === item.id ? "is-active" : ""}`}
                    onClick={() => setTab(item.id)}
                  >
                    <TabIcon id={item.id} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>

              <div className="mk-side__body">
                {tab === "studio" && (
                  <div className="mk-side-pane">
                    <div className="mk-side-heading">
                      <button
                        type="button"
                        className="mk-back"
                        aria-label="Previous animation family"
                        onClick={() => cycleCategory(-1)}
                      >
                        <ArrowLeftIcon />
                      </button>
                      <select
                        className="mk-category-select"
                        aria-label="Animation family"
                        value={category}
                        onChange={(event) => {
                          setCategory(event.target.value);
                          setPicked(null);
                          setQuery("");
                        }}
                      >
                        {CATEGORY_ORDER.map((key) => (
                          <option key={key} value={key}>
                            {CATEGORY_LABELS[key] ?? key}
                          </option>
                        ))}
                      </select>
                      <span className="mk-side-count">
                        {list.length.toLocaleString()} of {hits.length.toLocaleString()}
                      </span>
                    </div>

                    <div className="mk-side-search">
                      <SearchIcon size={14} />
                      <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search this family…"
                        aria-label="Search animations"
                        autoComplete="off"
                      />
                    </div>

                    <div
                      className="mk-wave-list"
                      style={{ "--mk-cat": CATEGORY_COLORS[category] ?? "#2146B3" } as CSSProperties}
                    >
                      {list.map((def) => (
                        <button
                          key={def.id}
                          type="button"
                          className={`mk-wave-row ${
                            picked?.cat === category && picked.id === def.id ? "is-active" : ""
                          }`}
                          onClick={() => select(category, def)}
                        >
                          <span className="mk-wave-row__text">
                            <strong>{def.name}</strong>
                            <small>{curveMeta(def)}</small>
                          </span>
                        </button>
                      ))}
                      {hits.length > 160 && (
                        <p className="mk-list-note">
                          showing 160 of {hits.length.toLocaleString()} — refine the search
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {tab === "backgrounds" && (
                  <div className="mk-side-pane">
                    <div className="mk-side-heading mk-side-heading--plain">
                      <strong>Backdrops</strong>
                      <span className="mk-side-count">
                        {visibleBackgrounds.length.toLocaleString()} of{" "}
                        {ALL_BACKGROUNDS.length.toLocaleString()}
                      </span>
                    </div>
                    <div className="mk-side-search">
                      <SearchIcon size={14} />
                      <input
                        type="search"
                        value={bgQuery}
                        onChange={(event) => setBgQuery(event.target.value)}
                        placeholder="Search backdrops…"
                        aria-label="Search backdrops"
                        autoComplete="off"
                      />
                    </div>
                    <div className="mk-side-bg-grid">
                      {visibleBackgrounds.map((name) => (
                        <button
                          key={name}
                          type="button"
                          className={`mk-side-bg ${currentBackground === name ? "is-active" : ""}`}
                          data-name={name}
                          onClick={() => applyBackground(name)}
                        >
                          <canvas
                            ref={(element) => {
                              bgThumbsRef.current[ALL_BACKGROUNDS.indexOf(name)] = element;
                            }}
                          />
                          <span>{name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {tab === "fonts" && (
                  <div className="mk-side-pane">
                    <div className="mk-side-heading mk-side-heading--plain">
                      <strong>Fonts</strong>
                      <span className="mk-side-count">
                        {visibleFonts.length.toLocaleString()} of {fonts.length.toLocaleString()}
                      </span>
                    </div>
                    <div className="mk-side-search">
                      <SearchIcon size={14} />
                      <input
                        type="search"
                        value={fontQuery}
                        onChange={(event) => setFontQuery(event.target.value)}
                        placeholder="Search fonts…"
                        aria-label="Search fonts"
                        autoComplete="off"
                      />
                    </div>
                    <div className="mk-side-font-list">
                      {visibleFonts.map((font) => (
                        <button
                          key={font.slug}
                          type="button"
                          className={`mk-side-font ${currentFont === font.family ? "is-active" : ""}`}
                          data-family={font.family.toLowerCase()}
                          onClick={() => applyFont(font.family)}
                        >
                          <span className="mk-side-font__meta">
                            <span>{font.category}</span>
                            <span>{font.license}</span>
                          </span>
                          <span
                            className="mk-side-font__name"
                            style={{ fontFamily: `'${font.family}', sans-serif` }}
                          >
                            {font.family}
                          </span>
                          <span className="mk-side-font__use">{font.usedBy}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {tab === "files" && (
                  <div className="mk-side-pane">
                    <div className="mk-side-heading mk-side-heading--plain">
                      <strong>Inside the kit</strong>
                      <span className="mk-side-count">MIT</span>
                    </div>
                    <div className="mk-side-kit">
                      <div className="mk-side-kit__card">
                        <span className="mk-side-kit__num">01</span>
                        <h3>Curves</h3>
                        <strong>{TOTAL_ANIMATIONS.toLocaleString()} curves</strong>
                        <p>
                          {CATEGORY_ORDER.length} families across text, zoom, transitions, shake,
                          clicks, interface, and overlays.
                        </p>
                      </div>
                      <div className="mk-side-kit__card">
                        <span className="mk-side-kit__num">02</span>
                        <h3>Surfaces</h3>
                        <strong>{ALL_BACKGROUNDS.length} backdrops</strong>
                        <p>Canvas and WebGL painters, generated live in the browser.</p>
                      </div>
                      <div className="mk-side-kit__card">
                        <span className="mk-side-kit__num">03</span>
                        <h3>Type</h3>
                        <strong>{fonts.length} fonts</strong>
                        <p>Open-source specimens with license and usage notes.</p>
                      </div>
                      <div className="mk-side-kit__card">
                        <span className="mk-side-kit__num">04</span>
                        <h3>Runtime</h3>
                        <strong>Web Animations API</strong>
                        <p>Zero dependencies. Playback, sequences, click bursts, and layered scenes.</p>
                      </div>
                    </div>
                    <p className="mk-side-kit__note">
                      Curves and runtime are original work, MIT licensed. Fonts are OFL 1.1 or Apache
                      2.0. Built into Palette as a working studio.
                    </p>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
