import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Reveal } from "./Reveal";

type Typeface = "serif" | "sans";
type AccentId = "vermilion" | "cobalt" | "ink";
type PresetId = "editorial" | "sharp" | "soft" | "brutal";

type Direction = {
  preset: PresetId | "custom";
  typeface: Typeface;
  scale: number;
  tracking: number;
  weight: number;
  accent: AccentId;
  caps: boolean;
};

type Point = { x: number; y: number };

const PRESETS: Record<
  PresetId,
  { label: string; note: string; direction: Omit<Direction, "preset"> }
> = {
  editorial: {
    label: "Editorial",
    note: "Hierarchy before decoration.",
    direction: {
      typeface: "serif",
      scale: 90,
      tracking: -3,
      weight: 600,
      accent: "vermilion",
      caps: false,
    },
  },
  sharp: {
    label: "Sharp",
    note: "One idea per frame.",
    direction: {
      typeface: "sans",
      scale: 82,
      tracking: -5,
      weight: 800,
      accent: "cobalt",
      caps: false,
    },
  },
  soft: {
    label: "Soft",
    note: "Leave room to breathe.",
    direction: {
      typeface: "serif",
      scale: 78,
      tracking: 0,
      weight: 500,
      accent: "ink",
      caps: false,
    },
  },
  brutal: {
    label: "Brutal",
    note: "Make the hierarchy loud.",
    direction: {
      typeface: "sans",
      scale: 104,
      tracking: -6,
      weight: 800,
      accent: "vermilion",
      caps: true,
    },
  },
};

const ACCENTS: { id: AccentId; label: string; value: string }[] = [
  { id: "vermilion", label: "Vermilion", value: "#d65838" },
  { id: "cobalt", label: "Cobalt", value: "#2146b3" },
  { id: "ink", label: "Ink", value: "#24231f" },
];

const DEFAULT_DIRECTION: Direction = { preset: "editorial", ...PRESETS.editorial.direction };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

function rangeFill(value: number, min: number, max: number) {
  return `${((value - min) / (max - min)) * 100}%`;
}

export function TasteLab() {
  const [direction, setDirection] = useState<Direction>(DEFAULT_DIRECTION);
  const [notePos, setNotePos] = useState<Point | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef<{ px: number; py: number; origin: Point } | null>(null);

  const setControl = (patch: Partial<Omit<Direction, "preset">>) => {
    setDirection((current) => ({ ...current, ...patch, preset: "custom" }));
  };

  const clampNote = (point: Point): Point => {
    const stage = stageRef.current;
    const note = noteRef.current;
    if (!stage || !note) return point;
    const pad = 12;
    const maxX = Math.max(pad, stage.clientWidth - note.offsetWidth - pad);
    const maxY = Math.max(pad, stage.clientHeight - note.offsetHeight - pad);
    return { x: clamp(point.x, pad, maxX), y: clamp(point.y, pad, maxY) };
  };

  const defaultNotePos = (): Point => {
    const stage = stageRef.current;
    const note = noteRef.current;
    if (!stage || !note) return { x: 24, y: 24 };
    return clampNote({
      x: stage.clientWidth - note.offsetWidth - 24,
      y: 24,
    });
  };

  useEffect(() => {
    const stage = stageRef.current;
    const note = noteRef.current;
    if (!stage || !note) return;
    const measure = () => {
      setNotePos((current) => (current ? clampNote(current) : current));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(note);
    return () => observer.disconnect();
  }, []);

  const onNotePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const note = noteRef.current;
    if (event.button !== 0 || !note) return;
    const origin = notePos ?? { x: note.offsetLeft, y: note.offsetTop };
    if (!notePos) setNotePos(origin);
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { px: event.clientX, py: event.clientY, origin };
  };

  const onNotePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setNotePos(
      clampNote({
        x: drag.origin.x + event.clientX - drag.px,
        y: drag.origin.y + event.clientY - drag.py,
      }),
    );
  };

  const endNoteDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onNoteKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const note = noteRef.current;
    if (!note) return;
    const current = notePos ?? { x: note.offsetLeft, y: note.offsetTop };
    const step = event.shiftKey ? 4 : 16;
    const moves: Record<string, Point> = {
      ArrowLeft: { x: -step, y: 0 },
      ArrowRight: { x: step, y: 0 },
      ArrowUp: { x: 0, y: -step },
      ArrowDown: { x: 0, y: step },
    };
    if (moves[event.key]) {
      event.preventDefault();
      const delta = moves[event.key];
      setNotePos(clampNote({ x: current.x + delta.x, y: current.y + delta.y }));
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      setNotePos(defaultNotePos());
    }
  };

  const resetAll = () => {
    setDirection(DEFAULT_DIRECTION);
    setNotePos(defaultNotePos());
  };

  const shuffle = () => {
    const ids = Object.keys(PRESETS) as PresetId[];
    const pick = ids[Math.floor(Math.random() * ids.length)];
    const base = PRESETS[pick].direction;
    const accent = ACCENTS[Math.floor(Math.random() * ACCENTS.length)].id;
    setDirection({
      preset: "custom",
      typeface: base.typeface,
      scale: Math.round(clamp(base.scale + (Math.random() * 26 - 13), 54, 118)),
      tracking: Math.round(clamp(base.tracking + (Math.random() * 6 - 3), -8, 8)),
      weight: clamp(Math.round((base.weight + (Math.random() > 0.5 ? 100 : -100)) / 50) * 50, 400, 800),
      accent,
      caps: Math.random() > 0.58,
    });
  };

  const noteText =
    direction.preset === "custom" ? "Trust your eye. Then edit again." : PRESETS[direction.preset].note;
  const presetLabel =
    direction.preset === "custom" ? "Custom direction" : PRESETS[direction.preset].label;
  const fontLabel = direction.typeface === "serif" ? "Lora" : "Manrope";
  const trackingLabel = `${direction.tracking > 0 ? "+" : ""}${(direction.tracking / 100).toFixed(2)}em`;
  const accent = ACCENTS.find((item) => item.id === direction.accent) ?? ACCENTS[0];

  const previewStyle = {
    "--play-font": direction.typeface === "serif" ? "var(--font-serif)" : "var(--font-sans)",
    "--play-size": `${direction.scale}px`,
    "--play-tracking": `${direction.tracking / 100}em`,
    "--play-weight": direction.weight,
    "--play-accent": accent.value,
  } as CSSProperties;

  return (
    <section className="section playground" id="playground" aria-labelledby="playground-title">
      <div className="shell">
        <Reveal className="playground__head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__num">05</span> The taste lab
            </p>
            <h2 className="display" id="playground-title">
              Play with the <em>direction.</em>
            </h2>
          </div>
          <p className="playground__lead">
            Small decisions change the whole room. Adjust the type, scale, and accent — or drag the
            note around the board — and watch what shifts.
          </p>
        </Reveal>

        <Reveal delay={120}>
          <div className="playground__frame">
            <div className="playground__preview" ref={stageRef} style={previewStyle}>
              <div className="playground__grid" aria-hidden="true" />
              <div className="playground__topline">
                <span>Live specimen / 01</span>
                <span>{presetLabel}</span>
              </div>

              <div className="playground__specimen">
                <span className="playground__aa" aria-hidden="true">
                  Aa
                </span>
                <p
                  className="playground__headline"
                  style={{ textTransform: direction.caps ? "uppercase" : "none" }}
                >
                  Taste is a{" "}
                  <span
                    className="playground__accent-word"
                    style={{ fontStyle: direction.typeface === "serif" && !direction.caps ? "italic" : "normal" }}
                  >
                    skill.
                  </span>
                </p>
              </div>

              <div className="playground__footline">
                <span>
                  {fontLabel} · {direction.weight} · {trackingLabel}
                </span>
                <span className="playground__hint">Drag the note · arrows move · Home resets</span>
              </div>

              <button
                ref={noteRef}
                type="button"
                className="playground__note"
                style={notePos ? { left: `${notePos.x}px`, top: `${notePos.y}px`, right: "auto" } : undefined}
                aria-label={`Draggable note: ${noteText}`}
                data-cursor="Drag"
                onPointerDown={onNotePointerDown}
                onPointerMove={onNotePointerMove}
                onPointerUp={endNoteDrag}
                onPointerCancel={endNoteDrag}
                onKeyDown={onNoteKeyDown}
              >
                <span className="playground__note-label">Rule / 01</span>
                <strong>{noteText}</strong>
              </button>
            </div>

            <div className="playground__controls">
              <div className="playground__group">
                <p className="playground__legend">Presets</p>
                <div className="playground__presets" role="group" aria-label="Direction presets">
                  {(Object.keys(PRESETS) as PresetId[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      className={`playground__preset ${direction.preset === id ? "is-active" : ""}`}
                      aria-pressed={direction.preset === id}
                      onClick={() =>
                        setDirection({ preset: id, ...PRESETS[id].direction })
                      }
                    >
                      {PRESETS[id].label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="playground__group">
                <p className="playground__legend">Settings</p>

                <div className="playground__segment" role="group" aria-label="Typeface">
                  <button
                    type="button"
                    className={direction.typeface === "serif" ? "is-active" : ""}
                    aria-pressed={direction.typeface === "serif"}
                    onClick={() => setControl({ typeface: "serif" })}
                  >
                    Serif
                  </button>
                  <button
                    type="button"
                    className={direction.typeface === "sans" ? "is-active" : ""}
                    aria-pressed={direction.typeface === "sans"}
                    onClick={() => setControl({ typeface: "sans" })}
                  >
                    Sans
                  </button>
                </div>

                <label className="playground__range">
                  <span>
                    <span>Scale</span>
                    <output>{direction.scale}px</output>
                  </span>
                  <input
                    type="range"
                    min={48}
                    max={120}
                    step={2}
                    value={direction.scale}
                    aria-label="Headline scale"
                    style={{ "--fill": rangeFill(direction.scale, 48, 120) } as CSSProperties}
                    onChange={(event) => setControl({ scale: Number(event.target.value) })}
                  />
                </label>

                <label className="playground__range">
                  <span>
                    <span>Tracking</span>
                    <output>{trackingLabel}</output>
                  </span>
                  <input
                    type="range"
                    min={-8}
                    max={8}
                    step={1}
                    value={direction.tracking}
                    aria-label="Letter spacing"
                    style={{ "--fill": rangeFill(direction.tracking, -8, 8) } as CSSProperties}
                    onChange={(event) => setControl({ tracking: Number(event.target.value) })}
                  />
                </label>

                <label className="playground__range">
                  <span>
                    <span>Weight</span>
                    <output>{direction.weight}</output>
                  </span>
                  <input
                    type="range"
                    min={400}
                    max={800}
                    step={50}
                    value={direction.weight}
                    aria-label="Font weight"
                    style={{ "--fill": rangeFill(direction.weight, 400, 800) } as CSSProperties}
                    onChange={(event) => setControl({ weight: Number(event.target.value) })}
                  />
                </label>

                <div className="playground__row">
                  <button
                    type="button"
                    className={`playground__toggle ${direction.caps ? "is-on" : ""}`}
                    aria-pressed={direction.caps}
                    onClick={() => setControl({ caps: !direction.caps })}
                  >
                    <span className="playground__toggle-track" aria-hidden="true">
                      <span />
                    </span>
                    Caps
                  </button>

                  <div className="playground__swatches" role="group" aria-label="Accent color">
                    {ACCENTS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`playground__swatch ${direction.accent === item.id ? "is-active" : ""}`}
                        aria-label={item.label}
                        aria-pressed={direction.accent === item.id}
                        style={{ "--swatch": item.value } as CSSProperties}
                        onClick={() => setControl({ accent: item.id })}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="playground__actions">
                <button
                  type="button"
                  className="playground__shuffle"
                  data-cursor="Surprise"
                  onClick={shuffle}
                >
                  Surprise me
                </button>
                <button type="button" className="playground__reset" onClick={resetAll}>
                  Reset
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
