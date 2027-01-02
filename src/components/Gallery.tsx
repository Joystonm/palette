import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { CloseIcon, PlusIcon } from "./Icons";
import { Reveal } from "./Reveal";
import { DotField } from "./DotField";
import { HalftoneMark } from "./HalftoneMark";
import { CodeArt, DesignArt, MotionArt, StoryArt, ThinkingArt, TypeArt } from "../art/ArtPlates";

type FilterId = "all" | "design" | "story" | "motion" | "code" | "thinking";

type Skill = {
  id: string;
  number: string;
  filter: Exclude<FilterId, "all">;
  filterLabel: string;
  title: string;
  short: string;
  long: string;
  meta: string;
  inside: string[];
  principle: string;
  art: ComponentType<{ className?: string; fit?: "slice" | "meet" }>;
  background: string;
  layout: string;
};

const skills: Skill[] = [
  {
    id: "design-intelligence",
    number: "01",
    filter: "design",
    filterLabel: "Design",
    title: "Design intelligence",
    short: "Hierarchy, rhythm, and restraint — the quiet decisions that make a page feel considered.",
    long: "Design intelligence is the discipline of knowing what to leave out. Agents study annotated layouts, spacing systems, and editorial compositions, then learn to explain why one arrangement feels calm and another feels crowded.",
    meta: "18 studies · 9 principles",
    inside: ["Asymmetry with a reason", "Spacing scales that breathe", "Choosing one focal point", "Critique prompts for layouts"],
    principle: "If everything asks for attention, nothing gets it.",
    art: DesignArt,
    background: "#e9dfce",
    layout: "design",
  },
  {
    id: "visual-storytelling",
    number: "02",
    filter: "story",
    filterLabel: "Story",
    title: "Visual storytelling",
    short: "Framing, sequence, and tension. How a single image hints at what happens next.",
    long: "A strong image is a decision about where the story begins. This collection breaks down framing, negative space, visual tension, and sequence so agents can build scenes that feel intentional from the first frame.",
    meta: "14 studies · 7 frameworks",
    inside: ["Frame-within-a-frame", "The turn: tension and release", "Negative space as narration", "Building a coherent image set"],
    principle: "Show the moment after the obvious one.",
    art: StoryArt,
    background: "#e8decb",
    layout: "story",
  },
  {
    id: "video-direction",
    number: "03",
    filter: "motion",
    filterLabel: "Motion",
    title: "Video direction",
    short: "Shot choice, pacing, and composition that hold a viewer’s attention without shouting.",
    long: "Good video is more than motion. Agents learn how lens, blocking, color, and timing work together, with shot-by-shot references and practical editing rules that translate to real creative workflows.",
    meta: "16 studies · 11 shot notes",
    inside: ["Coverage that cuts cleanly", "Motion within a static frame", "Color scripts across a sequence", "Pacing without filler"],
    principle: "Cut when the frame stops giving.",
    art: MotionArt,
    background: "#1e1d1a",
    layout: "motion",
  },
  {
    id: "typography-composition",
    number: "04",
    filter: "design",
    filterLabel: "Design",
    title: "Typography and composition",
    short: "Type pairing, scale, and grid logic for pages that read as clearly as they look.",
    long: "Typography carries most of a page’s tone before a single word is read. Agents study type pairings, measure, baseline rhythm, contrast, and editorial composition — then apply those choices consistently.",
    meta: "21 studies · 12 pairings",
    inside: ["Pairing by temperament, not trend", "A modular scale that holds", "Headline and body contrast", "Type specimens in context"],
    principle: "Type is not decoration. It is the voice.",
    art: TypeArt,
    background: "#efe6d7",
    layout: "type",
  },
  {
    id: "code-craftsmanship",
    number: "05",
    filter: "code",
    filterLabel: "Code",
    title: "Code craftsmanship",
    short: "Naming, structure, and interfaces that make the next person’s job easier.",
    long: "Clean code has a visual quality of its own. Agents learn to recognize structure, reduce accidental complexity, name things honestly, and shape interfaces that read like a clear sentence.",
    meta: "19 studies · 8 refactors",
    inside: ["Function names as sentences", "One job per module", "Refactoring before adding", "Interfaces designed for reading"],
    principle: "Write for the person who reads it next.",
    art: CodeArt,
    background: "#23221e",
    layout: "code",
  },
  {
    id: "creative-problem-solving",
    number: "06",
    filter: "thinking",
    filterLabel: "Thinking",
    title: "Creative problem solving",
    short: "Framing the real question before rushing to a polished, forgettable answer.",
    long: "Most weak work is a strong answer to the wrong question. Through constraint-led exercises and reframing prompts, agents learn to find the interesting problem, test a direction, and commit with intent.",
    meta: "13 studies · 6 exercises",
    inside: ["Constraints as raw material", "Finding the sharper question", "Three directions, one decision", "Editing with a point of view"],
    principle: "Change the frame, not the facts.",
    art: ThinkingArt,
    background: "#d65838",
    layout: "thinking",
  },
];

const filters: { id: FilterId; label: string }[] = [
  { id: "all", label: "All disciplines" },
  { id: "design", label: "Design" },
  { id: "story", label: "Story" },
  { id: "motion", label: "Motion" },
  { id: "code", label: "Code" },
  { id: "thinking", label: "Thinking" },
];

type GalleryProps = {
  onOpenDetail?: (open: boolean) => void;
};

export function Gallery({ onOpenDetail }: GalleryProps) {
  const [filter, setFilter] = useState<FilterId>("all");
  const [selected, setSelected] = useState<Skill | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const visible = filter === "all" ? skills : skills.filter((skill) => skill.filter === filter);

  useEffect(() => {
    if (!selected) return;
    lastFocused.current = document.activeElement as HTMLElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    onOpenDetail?.(true);
    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelected(null);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      onOpenDetail?.(false);
      lastFocused.current?.focus();
    };
  }, [selected, onOpenDetail]);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll<HTMLElement>(".skill-card"));
    if (cards.length === 0) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cards.forEach((card) => card.classList.add("is-in"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" },
    );

    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [filter]);

  useEffect(() => {
    const gallery = sectionRef.current;
    const stage = stageRef.current;
    const grid = gridRef.current;
    if (!gallery || !stage || !grid) return;

    const railMode = window.matchMedia("(min-width: 981px) and (prefers-reduced-motion: no-preference)");
    let frame = 0;

    const measure = () => {
      if (!railMode.matches) {
        gallery.dataset.rail = "off";
        gallery.style.removeProperty("--rail-distance");
        gallery.style.removeProperty("--rail-progress");
        return;
      }
      if (gallery.dataset.rail !== "on") gallery.dataset.rail = "ready";
      const distance = Math.max(0, grid.scrollWidth - window.innerWidth);
      const active = distance > 40;
      gallery.dataset.rail = active ? "on" : "off";
      gallery.style.setProperty("--rail-distance", `${distance}px`);
      if (!active) {
        gallery.style.setProperty("--rail-progress", "0");
        return;
      }
      const stageTop = stage.getBoundingClientRect().top + window.scrollY;
      const scrollable = stage.offsetHeight - window.innerHeight;
      const progress = scrollable > 0 ? Math.min(1, Math.max(0, (window.scrollY - stageTop) / scrollable)) : 0;
      gallery.style.setProperty("--rail-progress", progress.toFixed(4));
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    railMode.addEventListener("change", onScroll);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(grid);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      railMode.removeEventListener("change", onScroll);
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [filter]);

  const bringCardIntoView = (card: HTMLElement | null) => {
    const gallery = sectionRef.current;
    const stage = stageRef.current;
    if (!card || !gallery || !stage || gallery.dataset.rail !== "on") return;
    const distance = Number.parseFloat(gallery.style.getPropertyValue("--rail-distance")) || 0;
    if (distance <= 0) return;
    const progress = Number.parseFloat(gallery.style.getPropertyValue("--rail-progress")) || 0;
    const currentTranslate = -progress * distance;
    const rect = card.getBoundingClientRect();
    const naturalLeft = rect.left - currentTranslate;
    const targetTranslate = window.innerWidth / 2 - (naturalLeft + rect.width / 2);
    const nextProgress = Math.min(1, Math.max(0, -targetTranslate / distance));
    const stageTop = stage.getBoundingClientRect().top + window.scrollY;
    const scrollable = stage.offsetHeight - window.innerHeight;
    window.scrollTo({ top: stageTop + nextProgress * scrollable, behavior: "smooth" });
  };

  return (
    <section ref={sectionRef} className="section gallery" id="library" aria-labelledby="gallery-title">
      <DotField className="gallery__field" tone="light" strength={0.58} cell={18} maskSelector=".gallery__head" />
      <HalftoneMark letter="✦" className="gallery__mark" />
      <div className="shell">
        <div className="gallery__head">
          <Reveal>
            <p className="eyebrow">
              <span className="eyebrow__num">01</span> The library
            </p>
            <h2 className="display" id="gallery-title">
              Study the moves behind <em>the work.</em>
            </h2>
          </Reveal>
          <Reveal className="gallery__intro" delay={120}>
            <p>
              Six disciplines, one standard. Each collection pairs beautiful references with the
              reasoning, rules, and techniques that make them worth learning.
            </p>
            <p className="gallery__micro">Curated by working designers · Written for agents</p>
          </Reveal>
        </div>

        <div className="gallery__filters" role="group" aria-label="Filter the library">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`filter ${filter === item.id ? "is-active" : ""}`}
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="gallery__stage" ref={stageRef}>
        <div className="gallery__pin">
          <div className="gallery__ghost" aria-hidden="true">The Library</div>
          <div className="gallery__rail">
            <div className="gallery__grid" data-filtered={filter !== "all" ? "true" : "false"} key={filter} ref={gridRef}>
              {visible.map((skill, index) => {
                const Art = skill.art;
                return (
                  <article
                    key={skill.id}
                    className={`skill-card skill-card--${skill.layout}`}
                    style={{ "--card-index": index, "--depth": (index % 3) - 1 } as CSSProperties}
                  >
                    <button
                      type="button"
                      className="skill-card__button"
                      aria-label={`Open ${skill.title} study`}
                      aria-haspopup="dialog"
                      data-cursor="View study"
                      onClick={() => setSelected(skill)}
                      onFocus={(event) => {
                        if (event.currentTarget.matches(":focus-visible")) {
                          bringCardIntoView(event.currentTarget.closest(".skill-card"));
                        }
                      }}
                    >
                      <div className="art-panel skill-card__art">
                        <Art />
                        <span className="skill-card__view">
                          View study <PlusIcon size={15} />
                        </span>
                      </div>
                      <div className="skill-card__caption">
                        <div className="skill-card__meta">
                          <span>{skill.number}</span>
                          <span className="rule" aria-hidden="true" />
                          <span>{skill.filterLabel}</span>
                          <span className="skill-card__count">{skill.meta}</span>
                        </div>
                        <h3>{skill.title}</h3>
                        <p>{skill.short}</p>
                      </div>
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
          <div className="gallery__hud" aria-hidden="true">
            <span className="gallery__hud-line"><span /></span>
            <span className="gallery__hud-count">{String(visible.length).padStart(2, "0")} studies</span>
          </div>
        </div>
      </div>

      {selected &&
        createPortal(
          <div className="modal modal--detail" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}>
            <div ref={dialogRef} className="detail" role="dialog" aria-modal="true" aria-labelledby="detail-title">
              <button
                ref={closeRef}
                type="button"
                className="modal__close modal__close--ink"
                aria-label="Close study"
                onClick={() => setSelected(null)}
              >
                <CloseIcon size={19} />
              </button>
              <div className="detail__art art-panel" style={{ backgroundColor: selected.background }}>
                <selected.art fit="meet" />
              </div>
              <div className="detail__body">
                <p className="eyebrow">
                  <span className="eyebrow__num">{selected.number}</span> {selected.filterLabel} · {selected.meta}
                </p>
                <h3 id="detail-title" className="detail__title">{selected.title}</h3>
                <p className="detail__lead">{selected.long}</p>
                <div className="detail__inside">
                  <p className="micro-label">Inside the collection</p>
                  <ul>
                    {selected.inside.map((item) => (
                      <li key={item}>
                        <span aria-hidden="true">↳</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <blockquote className="detail__principle">“{selected.principle}”</blockquote>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
