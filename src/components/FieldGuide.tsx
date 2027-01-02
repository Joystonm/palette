import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowRight } from "./Icons";
import { Reveal } from "./Reveal";
import { HalftoneMark } from "./HalftoneMark";

type PageTone = "ink" | "cream" | "cobalt" | "coral" | "butter" | "sage";
type GuideArtVariant =
  | "cover"
  | "inside"
  | "attention"
  | "note-butter"
  | "restraint"
  | "tension"
  | "practice"
  | "endpaper";
type PageLayout = "top" | "center" | "bottom";

type GuidePage = {
  chapter: string;
  title: string;
  body: string;
  points?: string[];
  tone: PageTone;
  art: GuideArtVariant;
  layout?: PageLayout;
};

type Turn = { dir: "next" | "prev"; progress: number };

const SPREADS: [GuidePage, GuidePage][] = [
  [
    {
      chapter: "Vol. 01",
      title: "Look longer.",
      body: "A small field guide for agents learning to see before they make.",
      points: ["Attention", "Restraint", "Practice"],
      tone: "ink",
      art: "cover",
      layout: "center",
    },
    {
      chapter: "Inside",
      title: "Taste is trainable.",
      body: "The work is not to generate more. It is to notice more — what to keep, what to cut, and what to make mean something.",
      points: ["01 Read the room", "02 Cut the obvious", "03 Leave a mark"],
      tone: "cream",
      art: "inside",
      layout: "center",
    },
  ],
  [
    {
      chapter: "01 / Attention",
      title: "Read the room before you interrupt it.",
      body: "Every surface already has a tone. Look for the pace, the appetite, and the thing nobody has said yet.",
      points: ["Notice what repeats.", "Find the detail that is out of place.", "Borrow structure, not surface."],
      tone: "cobalt",
      art: "attention",
      layout: "bottom",
    },
    {
      chapter: "Field note",
      title: "The first idea is a draft.",
      body: "A fast answer is useful for getting started. It is rarely useful as the final word.",
      tone: "butter",
      art: "note-butter",
      layout: "top",
    },
  ],
  [
    {
      chapter: "02 / Restraint",
      title: "Cut the obvious.",
      body: "The loudest move is not always the clearest. Editing is how an idea finds its shape.",
      points: ["Remove one layer.", "Name what every element is doing.", "Let the focal point be singular."],
      tone: "coral",
      art: "restraint",
      layout: "bottom",
    },
    {
      chapter: "Field note",
      title: "Keep the tension.",
      body: "A good frame leaves one thing unresolved. Tension is what makes the eye stay.",
      tone: "ink",
      art: "tension",
      layout: "center",
    },
  ],
  [
    {
      chapter: "03 / Practice",
      title: "Make the next move legible.",
      body: "A clear next step is a creative act. Give the work a direction that can be followed — and revised.",
      points: ["Turn the feeling into an instruction.", "Leave a decision for the next hand.", "Finish before the idea fades."],
      tone: "sage",
      art: "practice",
      layout: "bottom",
    },
    {
      chapter: "Endpaper",
      title: "Now turn the page.",
      body: "There is no final state. Only a keener eye, and another pass.",
      tone: "cream",
      art: "endpaper",
      layout: "top",
    },
  ],
];

const PAGE_COUNT = SPREADS.length * 2;

function GridLines({ color }: { color: string }) {
  return (
    <g stroke={color} strokeWidth="0.7">
      {Array.from({ length: 11 }).map((_, index) => (
        <line key={`v-${index}`} x1={index * 64} y1="0" x2={index * 64} y2="610" />
      ))}
      {Array.from({ length: 11 }).map((_, index) => (
        <line key={`h-${index}`} x1="0" y1={index * 61} x2="640" y2={index * 61} />
      ))}
    </g>
  );
}

function GuideArt({ variant }: { variant: GuideArtVariant }) {
  if (variant === "cover") {
    return (
      <svg viewBox="0 0 640 610" preserveAspectRatio="xMidYMid slice">
        <GridLines color="rgba(248,242,230,0.11)" />
        <g fill="none" stroke="#f8f2e6">
          <circle cx="520" cy="162" r="206" opacity="0.22" />
          <circle cx="520" cy="162" r="154" opacity="0.34" />
          <circle cx="520" cy="162" r="100" opacity="0.48" />
        </g>
        <circle cx="520" cy="162" r="62" fill="#e24a2a" />
        <circle cx="520" cy="162" r="12" fill="#ebc369" />
        <path d="M520 -2v490M274 162h492" stroke="#ebc369" strokeWidth="1" opacity="0.32" />
        <path d="M486 536h116" stroke="#e24a2a" strokeWidth="2" />
        <circle cx="602" cy="536" r="4" fill="#ebc369" />
        <g fill="#f8f2e6" fontSize="8" letterSpacing="2.2" fontFamily="Manrope" fontWeight="600" opacity="0.55">
          <text x="24" y="590">LOOK / NOTICE / EDIT / RETURN</text>
        </g>
      </svg>
    );
  }

  if (variant === "inside") {
    return (
      <svg viewBox="0 0 640 610" preserveAspectRatio="xMidYMid slice">
        <GridLines color="rgba(36,35,31,0.08)" />
        <rect x="400" y="80" width="220" height="330" fill="#2146b3" opacity="0.13" transform="rotate(4 400 80)" />
        <rect x="456" y="128" width="138" height="138" fill="#e24a2a" opacity="0.9" />
        <rect x="456" y="288" width="138" height="168" fill="#ebc369" opacity="0.94" />
        <path d="M456 128l138 138M456 418l138-138" stroke="#f5eee1" strokeWidth="1.4" opacity="0.5" />
        <circle cx="525" cy="197" r="43" fill="#f5eee1" opacity="0.28" />
        <circle cx="525" cy="372" r="30" fill="#f5eee1" opacity="0.3" />
        <circle cx="525" cy="372" r="7" fill="#24231f" opacity="0.5" />
        <path d="M60 500h190" stroke="#24231f" strokeWidth="1" opacity="0.25" />
      </svg>
    );
  }

  if (variant === "attention") {
    return (
      <svg viewBox="0 0 640 610" preserveAspectRatio="xMidYMid slice">
        <GridLines color="rgba(251,246,236,0.12)" />
        <g fill="none" stroke="#fbf6ec">
          <ellipse cx="482" cy="218" rx="230" ry="138" opacity="0.28" />
          <ellipse cx="482" cy="218" rx="150" ry="90" opacity="0.44" />
          <ellipse cx="482" cy="218" rx="72" ry="43" opacity="0.64" />
        </g>
        <circle cx="482" cy="218" r="10" fill="#ebc369" />
        <path d="M62 96h210M62 116h130" stroke="#ebc369" strokeWidth="2" />
        <circle cx="374" cy="86" r="5" fill="#e24a2a" />
        <path d="M482 86v264M280 218h404" stroke="#fbf6ec" strokeWidth="0.8" opacity="0.22" />
      </svg>
    );
  }

  if (variant === "note-butter") {
    return (
      <svg viewBox="0 0 640 610" preserveAspectRatio="xMidYMid slice">
        <GridLines color="rgba(36,35,31,0.07)" />
        <g transform="rotate(-6 480 320)">
          <rect x="400" y="220" width="170" height="300" fill="#f5eee1" opacity="0.7" />
          <rect x="360" y="250" width="170" height="230" fill="#d65838" opacity="0.72" />
          <rect x="438" y="290" width="150" height="180" fill="#2146b3" opacity="0.68" />
        </g>
        <circle cx="510" cy="126" r="42" fill="none" stroke="#24231f" strokeWidth="1" opacity="0.35" />
        <path d="M486 126h48M510 102v48" stroke="#24231f" strokeWidth="1" opacity="0.35" />
      </svg>
    );
  }

  if (variant === "restraint") {
    return (
      <svg viewBox="0 0 640 610" preserveAspectRatio="xMidYMid slice">
        <GridLines color="rgba(255,250,243,0.11)" />
        <g fill="#1d1c19">
          <rect x="90" y="76" width="430" height="46" opacity="0.9" />
          <rect x="160" y="142" width="330" height="28" opacity="0.85" />
          <rect x="220" y="190" width="250" height="16" opacity="0.8" />
          <rect x="360" y="226" width="120" height="10" opacity="0.7" />
        </g>
        <g fill="none" stroke="#fffaf3" opacity="0.34">
          <rect x="90" y="76" width="430" height="46" />
          <rect x="160" y="142" width="330" height="28" />
          <rect x="220" y="190" width="250" height="16" />
        </g>
        <path d="M90 50l500 500" stroke="#ebc369" strokeWidth="1.2" opacity="0.7" strokeDasharray="4 8" />
        <circle cx="472" cy="100" r="8" fill="#ebc369" />
      </svg>
    );
  }

  if (variant === "tension") {
    return (
      <svg viewBox="0 0 640 610" preserveAspectRatio="xMidYMid slice">
        <GridLines color="rgba(248,242,230,0.09)" />
        <circle cx="410" cy="180" r="150" fill="none" stroke="#f8f2e6" strokeWidth="1" opacity="0.4" />
        <circle cx="480" cy="250" r="150" fill="none" stroke="#e24a2a" strokeWidth="2" opacity="0.72" />
        <path d="M300 120l240 260" stroke="#f8f2e6" strokeWidth="1" opacity="0.24" />
        <rect x="470" y="240" width="22" height="22" fill="#ebc369" opacity="0.9" />
        <path d="M60 520h230" stroke="#f8f2e6" strokeWidth="1" opacity="0.3" />
      </svg>
    );
  }

  if (variant === "practice") {
    return (
      <svg viewBox="0 0 640 610" preserveAspectRatio="xMidYMid slice">
        <GridLines color="rgba(30,42,30,0.11)" />
        <g stroke="#1e2a1e" strokeWidth="1" fill="none" opacity="0.52">
          <path d="M360 150l170 100M430 250l110 140M330 360l220 40" />
          <circle cx="360" cy="150" r="5" fill="#1e2a1e" />
          <circle cx="530" cy="250" r="5" fill="#1e2a1e" />
          <circle cx="430" cy="250" r="4" fill="#1e2a1e" />
        </g>
        <rect x="470" y="125" width="90" height="90" fill="#ebc369" opacity="0.8" transform="rotate(6 470 125)" />
        <rect x="380" y="300" width="76" height="76" fill="#2146b3" opacity="0.75" transform="rotate(-7 380 300)" />
        <path d="M500 420l60-48-62-8" fill="none" stroke="#1e2a1e" strokeWidth="2" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 640 610" preserveAspectRatio="xMidYMid slice">
      <GridLines color="rgba(36,35,31,0.07)" />
      <path d="M330 470c80-120 180-120 280-20" fill="none" stroke="#2146b3" strokeWidth="3" strokeLinecap="round" />
      <path d="M560 392l54 60-74 6" fill="none" stroke="#2146b3" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="352" cy="462" r="15" fill="#e24a2a" />
      <path d="M90 120h170M90 140h110" stroke="#24231f" strokeWidth="2" opacity="0.55" />
    </svg>
  );
}

function GuidePageFace({
  page,
  side,
  pageNumber,
}: {
  page: GuidePage;
  side: "left" | "right";
  pageNumber: number;
}) {
  return (
    <article
      className={`guide__page guide__page--${side} guide__page--${page.tone} guide__page--${page.art} guide__page--layout-${page.layout ?? "center"}`}
    >
      <div className="guide__art" aria-hidden="true">
        <GuideArt variant={page.art} />
      </div>

      <div className="guide__page-meta">
        <span>{page.chapter}</span>
        <span>
          {String(pageNumber).padStart(2, "0")} / {String(PAGE_COUNT).padStart(2, "0")}
        </span>
      </div>

      <div className="guide__page-body">
        <h3>{page.title}</h3>
        <p>{page.body}</p>
        {page.points ? (
          <ul>
            {page.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="guide__page-foot">
        <span>Palette field guide</span>
        <span aria-hidden="true" className="guide__watermark">
          {String(pageNumber).padStart(2, "0")}
        </span>
      </div>
    </article>
  );
}

export function FieldGuide() {
  const [index, setIndex] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [dragging, setDragging] = useState(false);
  const [opened, setOpened] = useState(false);
  const [opening, setOpening] = useState(false);
  const bookRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; dir: "next" | "prev" | null } | null>(null);
  const dragProgress = useRef(0);
  const commitTimer = useRef<number | null>(null);
  const openTimer = useRef<number | null>(null);

  const canTurn = (dir: "next" | "prev") =>
    dir === "next" ? index < SPREADS.length - 1 : index > 0;

  const commitTurn = (dir: "next" | "prev") => {
    setIndex((current) => (dir === "next" ? Math.min(SPREADS.length - 1, current + 1) : Math.max(0, current - 1)));
    setTurn(null);
    setDragging(false);
    commitTimer.current = null;
  };

  const animateTurn = (dir: "next" | "prev") => {
    if (turn || dragging || !canTurn(dir)) return;
    if (commitTimer.current) window.clearTimeout(commitTimer.current);
    setTurn({ dir, progress: 0 });
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setTurn({ dir, progress: 1 }));
    });
    commitTimer.current = window.setTimeout(() => commitTurn(dir), 680);
  };

  useEffect(() => {
    return () => {
      if (commitTimer.current) window.clearTimeout(commitTimer.current);
      if (openTimer.current) window.clearTimeout(openTimer.current);
    };
  }, []);

  const openBook = () => {
    if (opening || opened) return;
    setOpening(true);
    if (openTimer.current) window.clearTimeout(openTimer.current);
    openTimer.current = window.setTimeout(() => {
      setOpened(true);
      setOpening(false);
      openTimer.current = null;
    }, 840);
  };

  const closeBook = () => {
    if (openTimer.current) {
      window.clearTimeout(openTimer.current);
      openTimer.current = null;
    }
    if (commitTimer.current) {
      window.clearTimeout(commitTimer.current);
      commitTimer.current = null;
    }
    dragRef.current = null;
    setOpening(false);
    setOpened(false);
    setIndex(0);
    setTurn(null);
    setDragging(false);
  };

  const onBookPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || turn) return;
    const book = bookRef.current;
    if (!book) return;
    book.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, dir: null };
    dragProgress.current = 0;
  };

  const onBookPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const book = bookRef.current;
    if (!drag || !book) return;

    const delta = event.clientX - drag.x;
    if (!drag.dir) {
      if (Math.abs(delta) < 10) return;
      const dir = delta < 0 ? "next" : "prev";
      if (!canTurn(dir)) return;
      drag.dir = dir;
      setDragging(true);
    }

    const halfWidth = Math.max(1, book.clientWidth / 2);
    const progress = Math.min(1, Math.max(0, Math.abs(delta) / (halfWidth * 0.86)));
    dragProgress.current = progress;
    setTurn({ dir: drag.dir, progress });
  };

  const onBookPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const book = bookRef.current;
    dragRef.current = null;
    if (book?.hasPointerCapture(event.pointerId)) book.releasePointerCapture(event.pointerId);
    if (!drag) return;

    if (!drag.dir) {
      if (event.type !== "pointerup" || !book) return;
      const rect = book.getBoundingClientRect();
      const dir = event.clientX >= rect.left + rect.width / 2 ? "next" : "prev";
      animateTurn(dir);
      return;
    }

    const dir = drag.dir;
    const complete = dragProgress.current > 0.34;
    setDragging(false);
    if (commitTimer.current) window.clearTimeout(commitTimer.current);

    if (complete) {
      setTurn({ dir, progress: 1 });
      commitTimer.current = window.setTimeout(() => commitTurn(dir), 640);
    } else {
      setTurn({ dir, progress: 0 });
      commitTimer.current = window.setTimeout(() => {
        setTurn(null);
        commitTimer.current = null;
      }, 440);
    }
  };

  const onBookKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      animateTurn("next");
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      animateTurn("prev");
    }
  };

  const current = SPREADS[index];
  const nextSpread = SPREADS[index + 1];
  const prevSpread = SPREADS[index - 1];
  const dir = turn?.dir;

  const baseLeft = dir === "prev" && prevSpread ? prevSpread[0] : current[0];
  const baseRight = dir === "next" && nextSpread ? nextSpread[1] : current[1];

  const leftNumber = dir === "prev" ? Math.max(1, index * 2 - 1) : index * 2 + 1;
  const rightNumber = dir === "next" ? Math.min(PAGE_COUNT, (index + 1) * 2 + 2) : index * 2 + 2;

  const turnerFront = dir === "next" ? current[1] : current[0];
  const turnerBack = dir === "next" ? nextSpread?.[0] : prevSpread?.[1];
  const turnProgress = turn?.progress ?? 0;

  return (
    <section className="section guide" id="field-guide" aria-labelledby="guide-title">
      <HalftoneMark className="guide__mark" />
      <div className="shell">
        <Reveal className="guide__head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__num">05</span> The field guide
            </p>
            <h2 className="display" id="guide-title">
              Turn the <em>page.</em>
            </h2>
          </div>
          <p className="guide__lead">
            A working manual for making things that mean something. Drag the page, press the
            arrows, or use your keyboard to move through the spreads.
          </p>
        </Reveal>

        <Reveal delay={120}>
          <div
            className={`guide__stage ${opening ? "is-opening" : ""} ${opened ? "is-opened" : ""}`}
          >
            <div className="guide__open" aria-hidden={!opened && !opening}>
              <div
                ref={bookRef}
              className={`guide__book ${dragging ? "is-dragging" : ""} ${turn ? "is-turning" : ""}`}
              role="group"
              aria-label="Interactive field guide. Drag the page or use the left and right arrow keys to turn."
              tabIndex={0}
              data-cursor="Flip"
              onPointerDown={onBookPointerDown}
              onPointerMove={onBookPointerMove}
              onPointerUp={onBookPointerUp}
              onPointerCancel={onBookPointerUp}
              onKeyDown={onBookKeyDown}
            >
              <div className="guide__base">
                <GuidePageFace page={baseLeft} side="left" pageNumber={leftNumber} />
                <GuidePageFace page={baseRight} side="right" pageNumber={rightNumber} />
              </div>

              {dir && turnerBack ? (
                <div
                  className={`guide__turner guide__turner--${dir}`}
                  style={{
                    transform: `rotateY(${(dir === "next" ? -turnProgress : turnProgress) * 180}deg)`,
                  }}
                  aria-hidden="true"
                >
                  <div className="guide__face guide__face--front">
                    <GuidePageFace
                      page={turnerFront}
                      side={dir === "next" ? "right" : "left"}
                      pageNumber={index * 2 + (dir === "next" ? 2 : 1)}
                    />
                  </div>
                  <div className="guide__face guide__face--back">
                    <GuidePageFace
                      page={turnerBack}
                      side={dir === "next" ? "left" : "right"}
                      pageNumber={dir === "next" ? (index + 1) * 2 + 1 : Math.max(1, (index - 1) * 2 + 2)}
                    />
                  </div>
                </div>
              ) : null}

              <div className="guide__bookmark" aria-hidden="true" />
              <div className="guide__spine" aria-hidden="true" />
            </div>

            <div className="guide__controls">
              <button
                type="button"
                className="guide__nav"
                aria-label="Previous spread"
                disabled={!canTurn("prev") || Boolean(turn)}
                onClick={() => animateTurn("prev")}
              >
                <ArrowRight size={16} />
              </button>

              <div className="guide__progress" aria-live="polite">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <span className="guide__progress-line" aria-hidden="true">
                  <i style={{ width: `${((index + 1) / SPREADS.length) * 100}%` }} />
                </span>
                <span>{String(SPREADS.length).padStart(2, "0")}</span>
              </div>

              <button
                type="button"
                className="guide__nav"
                aria-label="Next spread"
                disabled={!canTurn("next") || Boolean(turn)}
                onClick={() => animateTurn("next")}
              >
                <ArrowRight size={16} />
              </button>
            </div>

              <p className="guide__hint">Drag left or right to turn. Arrow keys work too.</p>
              <button type="button" className="guide__back-cover" onClick={closeBook}>
                Back to cover
              </button>
            </div>

            {!opened ? (
              <div className="guide__closed-wrap">
                <button
                  type="button"
                  className="guide__closed"
                  aria-label="Open the Palette Field Guide"
                  data-cursor="Open book"
                  onClick={openBook}
                >
                  <span className="guide__closed-pages" aria-hidden="true" />
                  <span className="guide__closed-spine" aria-hidden="true" />
                  <span className="guide__closed-cover">
                    <span className="guide__closed-kicker">
                      <span>Palette field guide</span>
                      <span>Vol. 01</span>
                    </span>
                    <span className="guide__closed-emblem" aria-hidden="true">
                      <svg viewBox="0 0 240 240" focusable="false">
                        <g fill="none" stroke="#f8f2e6">
                          <circle cx="120" cy="120" r="106" opacity="0.22" />
                          <circle cx="120" cy="120" r="74" opacity="0.34" />
                          <circle cx="120" cy="120" r="44" opacity="0.5" />
                        </g>
                        <circle cx="120" cy="120" r="27" fill="#e24a2a" />
                        <circle cx="120" cy="120" r="6" fill="#ebc369" />
                        <path d="M120 4v232M4 120h232" stroke="#ebc369" strokeWidth="0.8" opacity="0.38" />
                      </svg>
                    </span>
                    <span className="guide__closed-body">
                      <span className="guide__closed-title">Look longer.</span>
                      <span className="guide__closed-sub">
                        A field guide for agents learning to see before they make.
                      </span>
                    </span>
                    <span className="guide__closed-foot">
                      <span>The practice of taste</span>
                      <span className="guide__closed-action">
                        Open guide <ArrowRight size={13} />
                      </span>
                    </span>
                  </span>
                </button>
              </div>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
