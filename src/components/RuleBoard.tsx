import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { CloseIcon } from "./Icons";
import { Reveal } from "./Reveal";

type RuleArtVariant = "focus" | "swatch" | "cut" | "tension" | "space";

type RuleBase = {
  id: string;
  num: string;
  title: string;
  body: string;
  tag: string;
  color: string;
  art: RuleArtVariant;
  fx: number;
  fy: number;
  rot: number;
};

type BoardCard = RuleBase & {
  x: number;
  y: number;
  positioned: boolean;
};

const RULES: RuleBase[] = [
  {
    id: "look-longer",
    num: "01",
    title: "Look longer.",
    body: "The first idea is rarely the most interesting one.",
    tag: "Attention",
    color: "#e24a2a",
    art: "focus",
    fx: 0.01,
    fy: 0.04,
    rot: -2.8,
  },
  {
    id: "name-feeling",
    num: "02",
    title: "Name the feeling.",
    body: "If you cannot say what it should feel like, the work will not know either.",
    tag: "Clarity",
    color: "#ebc369",
    art: "swatch",
    fx: 0.36,
    fy: 0.16,
    rot: 2.1,
  },
  {
    id: "cut-obvious",
    num: "03",
    title: "Cut the obvious.",
    body: "Remove one layer. Then see what is actually holding the idea up.",
    tag: "Editing",
    color: "#9baa8b",
    art: "cut",
    fx: 0.69,
    fy: 0.02,
    rot: -1.4,
  },
  {
    id: "keep-tension",
    num: "04",
    title: "Keep one tension.",
    body: "A little friction keeps the eye inside the frame.",
    tag: "Composition",
    color: "#d65838",
    art: "tension",
    fx: 0.1,
    fy: 0.58,
    rot: 2.4,
  },
  {
    id: "leave-room",
    num: "05",
    title: "Leave room.",
    body: "Not every space needs filling. Editing is a form of respect.",
    tag: "Space",
    color: "#f4ede0",
    art: "space",
    fx: 0.54,
    fy: 0.62,
    rot: -2.3,
  },
];

const COMPACT_SLOTS = [
  { fx: 0.02, fy: 0 },
  { fx: 0.98, fy: 0.04 },
  { fx: 0.02, fy: 0.34 },
  { fx: 0.98, fy: 0.37 },
  { fx: 0.5, fy: 0.68 },
];

const initialCards = (): BoardCard[] =>
  RULES.map((rule) => ({ ...rule, x: 0, y: 0, positioned: false }));

function RuleArt({ variant }: { variant: RuleArtVariant }) {
  if (variant === "focus") {
    return (
      <svg viewBox="0 0 220 50" aria-hidden="true">
        <path d="M8 26h204" stroke="rgba(36,35,31,.18)" strokeWidth="1" />
        <path d="M22 18v16M68 18v16M114 18v16M160 18v16M198 18v16" stroke="rgba(36,35,31,.26)" strokeWidth="1" />
        <circle cx="138" cy="26" r="11" fill="none" stroke="#e24a2a" strokeWidth="1.5" />
        <circle cx="138" cy="26" r="3.5" fill="#e24a2a" />
        <path d="M154 26h34" stroke="#e24a2a" strokeWidth="1.4" />
        <path d="M182 21l7 5-7 5" fill="none" stroke="#e24a2a" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    );
  }
  if (variant === "swatch") {
    return (
      <svg viewBox="0 0 220 50" aria-hidden="true">
        <rect x="8" y="8" width="58" height="34" fill="#e24a2a" transform="rotate(-2 8 8)" />
        <rect x="80" y="8" width="58" height="34" fill="#ebc369" transform="rotate(1 80 8)" />
        <rect x="152" y="8" width="58" height="34" fill="#9baa8b" transform="rotate(-1 152 8)" />
        <path d="M8 47h202" stroke="rgba(36,35,31,.18)" strokeWidth="1" />
      </svg>
    );
  }
  if (variant === "cut") {
    return (
      <svg viewBox="0 0 220 50" aria-hidden="true">
        <rect x="8" y="10" width="168" height="7" fill="#24231f" opacity=".85" />
        <rect x="8" y="23" width="124" height="7" fill="#24231f" opacity=".55" />
        <rect x="8" y="36" width="82" height="7" fill="#24231f" opacity=".3" />
        <path d="M152 12L208 42" stroke="#e24a2a" strokeWidth="1.6" />
        <path d="M202 23l10 8-10 7" fill="none" stroke="#e24a2a" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  }
  if (variant === "tension") {
    return (
      <svg viewBox="0 0 220 50" aria-hidden="true">
        <rect x="26" y="6" width="84" height="38" fill="none" stroke="#24231f" strokeWidth="1.3" />
        <circle cx="108" cy="25" r="21" fill="#e24a2a" opacity=".85" />
        <circle cx="108" cy="25" r="13" fill="none" stroke="#f6f0e4" strokeWidth="1" />
        <path d="M8 25h190" stroke="rgba(36,35,31,.22)" strokeWidth="1" strokeDasharray="3 5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 220 50" aria-hidden="true">
      <rect x="8" y="6" width="204" height="38" fill="none" stroke="rgba(36,35,31,.24)" strokeWidth="1" />
      <rect x="26" y="22" width="9" height="9" fill="#2146b3" />
      <path d="M182 15v22M171 26h22" stroke="rgba(36,35,31,.24)" strokeWidth="1" />
    </svg>
  );
}

export function RuleBoard() {
  const [cards, setCards] = useState<BoardCard[]>(initialCards);
  const [layoutPass, setLayoutPass] = useState(0);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [leavingIds, setLeavingIds] = useState<Set<string>>(() => new Set());
  const boardRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const dragRef = useRef<{ id: string; startX: number; startY: number; originX: number; originY: number } | null>(null);
  const removalTimers = useRef<number[]>([]);

  const cardBounds = (el: HTMLElement) => {
    const board = boardRef.current;
    if (!board) return null;
    const pad = 12;
    const topPad = board.clientWidth < 640 ? 56 : 64;
    return {
      pad,
      topPad,
      maxX: Math.max(pad, board.clientWidth - el.offsetWidth - pad),
      maxY: Math.max(topPad, board.clientHeight - el.offsetHeight - pad),
    };
  };

  const clampCard = (card: BoardCard, el: HTMLElement): BoardCard => {
    const bounds = cardBounds(el);
    if (!bounds) return card;
    return {
      ...card,
      x: Math.min(Math.max(card.x, bounds.pad), bounds.maxX),
      y: Math.min(Math.max(card.y, bounds.topPad), bounds.maxY),
    };
  };

  const defaultCardPosition = (card: BoardCard, el: HTMLElement): BoardCard => {
    const board = boardRef.current;
    if (!board) return card;
    const bounds = cardBounds(el);
    if (!bounds) return card;
    const compact = board.clientWidth < 640;
    const ruleIndex = Math.max(0, RULES.findIndex((rule) => rule.id === card.id));
    const slot = compact ? COMPACT_SLOTS[ruleIndex % COMPACT_SLOTS.length] : card;
    return {
      ...card,
      x: bounds.pad + slot.fx * (bounds.maxX - bounds.pad),
      y: bounds.topPad + slot.fy * (bounds.maxY - bounds.topPad),
    };
  };

  useEffect(() => {
    setCards((prev) =>
      prev.map((card) => {
        const el = cardRefs.current[card.id];
        if (!el) return card;
        if (!card.positioned) {
          return { ...defaultCardPosition(card, el), positioned: true };
        }
        return clampCard(card, el);
      }),
    );
  }, [layoutPass]);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const observer = new ResizeObserver(() => setLayoutPass((value) => value + 1));
    observer.observe(board);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      removalTimers.current.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const clearRemovalTimers = () => {
    removalTimers.current.forEach((timer) => window.clearTimeout(timer));
    removalTimers.current = [];
  };

  const restoreBoard = () => {
    clearRemovalTimers();
    setLeavingIds(new Set());
    setDraggingId(null);
    setCards(initialCards());
    setLayoutPass((value) => value + 1);
  };

  const scatterBoard = () => {
    setCards((prev) =>
      prev.map((card) => {
        const el = cardRefs.current[card.id];
        const bounds = el ? cardBounds(el) : null;
        if (!bounds) return card;
        const x = bounds.pad + Math.random() * (bounds.maxX - bounds.pad);
        const y = bounds.topPad + Math.random() * (bounds.maxY - bounds.topPad);
        return { ...card, x, y, rot: -5 + Math.random() * 10 };
      }),
    );
  };

  const removeCard = (event: ReactMouseEvent<HTMLButtonElement>, id: string) => {
    event.stopPropagation();
    setLeavingIds((prev) => new Set(prev).add(id));
    const timer = window.setTimeout(() => {
      setCards((prev) => prev.filter((card) => card.id !== id));
      setLeavingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      removalTimers.current = removalTimers.current.filter((item) => item !== timer);
    }, 220);
    removalTimers.current.push(timer);
  };

  const onCardPointerDown = (event: ReactPointerEvent<HTMLElement>, card: BoardCard) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraggingId(card.id);
    setCards((prev) => {
      const found = prev.find((item) => item.id === card.id);
      if (!found) return prev;
      return [...prev.filter((item) => item.id !== card.id), found];
    });
    dragRef.current = {
      id: card.id,
      startX: event.clientX,
      startY: event.clientY,
      originX: card.x,
      originY: card.y,
    };
  };

  const onCardPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const el = event.currentTarget;
    setCards((prev) =>
      prev.map((card) =>
        card.id === drag.id
          ? clampCard(
              {
                ...card,
                x: drag.originX + event.clientX - drag.startX,
                y: drag.originY + event.clientY - drag.startY,
              },
              el,
            )
          : card,
      ),
    );
  };

  const endCardDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDraggingId(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onCardKeyDown = (event: ReactKeyboardEvent<HTMLElement>, card: BoardCard) => {
    if ((event.target as HTMLElement).closest("button")) return;
    const el = event.currentTarget;
    if (event.key === "Home") {
      event.preventDefault();
      setCards((prev) =>
        prev.map((item) => (item.id === card.id ? defaultCardPosition(item, el) : item)),
      );
      return;
    }
    const step = event.shiftKey ? 4 : 16;
    const moves: Record<string, { x: number; y: number }> = {
      ArrowLeft: { x: -step, y: 0 },
      ArrowRight: { x: step, y: 0 },
      ArrowUp: { x: 0, y: -step },
      ArrowDown: { x: 0, y: step },
    };
    if (!moves[event.key]) return;
    event.preventDefault();
    const delta = moves[event.key];
    setCards((prev) =>
      prev.map((item) =>
        item.id === card.id
          ? clampCard({ ...item, x: item.x + delta.x, y: item.y + delta.y }, el)
          : item,
      ),
    );
  };

  return (
    <section className="section rules" id="rule-board" aria-labelledby="rules-title">
      <div className="shell">
        <Reveal className="rules__head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__num">06</span> The rule board
            </p>
            <h2 className="display" id="rules-title">
              Keep what matters. <em>Delete the rest.</em>
            </h2>
          </div>
          <p className="rules__lead">
            A good creative brief is mostly editing. Drag these rules around, remove the ones that
            are not helping, and bring them back when you need a fresh look.
          </p>
        </Reveal>

        <Reveal delay={120}>
          <div className="rules__board" ref={boardRef}>
            <span className="rules__watermark" aria-hidden="true">
              RULES
            </span>
            <div className="rules__bar">
              <span>
                Working board / {String(cards.length).padStart(2, "0")} of {String(RULES.length).padStart(2, "0")}
              </span>
              <div className="rules__tools">
                <button type="button" className="rules__tool" onClick={scatterBoard} disabled={cards.length === 0}>
                  Scatter
                </button>
                <button
                  type="button"
                  className="rules__tool rules__tool--restore"
                  disabled={cards.length === RULES.length}
                  onClick={restoreBoard}
                >
                  Restore board
                </button>
              </div>
            </div>

            {cards.length === 0 ? (
              <div className="rules__empty">
                <p className="rules__empty-title">Board cleared.</p>
                <p>Nothing left to react to. That is its own kind of useful.</p>
                <button type="button" className="rules__empty-button" onClick={restoreBoard}>
                  Restore the rules
                </button>
              </div>
            ) : (
              cards.map((card) => (
                <article
                  key={card.id}
                  ref={(el) => {
                    cardRefs.current[card.id] = el;
                  }}
                  className={`rule-card ${card.positioned ? "is-positioned" : ""} ${
                    draggingId === card.id ? "is-dragging" : ""
                  } ${leavingIds.has(card.id) ? "is-leaving" : ""}`}
                  style={
                    {
                      left: `${card.x}px`,
                      top: `${card.y}px`,
                      rotate: `${card.rot}deg`,
                      "--card-accent": card.color,
                    } as CSSProperties
                  }
                  tabIndex={0}
                  role="group"
                  aria-label={`${card.title} ${card.body}`}
                  data-cursor="Drag"
                  onPointerDown={(event) => onCardPointerDown(event, card)}
                  onPointerMove={onCardPointerMove}
                  onPointerUp={endCardDrag}
                  onPointerCancel={endCardDrag}
                  onKeyDown={(event) => onCardKeyDown(event, card)}
                >
                  <button
                    type="button"
                    className="rule-card__close"
                    aria-label={`Remove ${card.title}`}
                    data-cursor="Remove"
                    onClick={(event) => removeCard(event, card.id)}
                  >
                    <CloseIcon size={13} />
                  </button>
                  <div className="rule-card__head">
                    <span className="rule-card__num">{card.num}</span>
                    <span className="rule-card__tag">{card.tag}</span>
                  </div>
                  <h3>{card.title}</h3>
                  <p>{card.body}</p>
                  <div className="rule-card__art">
                    <RuleArt variant={card.art} />
                  </div>
                </article>
              ))
            )}
          </div>
          <p className="rules__hint">
            Drag a card to move it. Arrow keys nudge a focused card, Shift moves smaller, and Home
            returns it.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
