import { useRef, useState, type CSSProperties, type JSX, type KeyboardEvent, type PointerEvent } from "react";
import { Reveal } from "./Reveal";
import { DragIcon } from "./Icons";
import {
  CodeAfterScene,
  CodeBeforeScene,
  VideoAfterScene,
  VideoBeforeScene,
  WebAfterScene,
  WebBeforeScene,
} from "./CompareScenes";

type ExampleId = "website" | "video" | "code";

const examples: {
  id: ExampleId;
  tab: string;
  label: string;
  caption: string;
  changes: string[];
  before: () => JSX.Element;
  after: () => JSX.Element;
}[] = [
  {
    id: "website",
    tab: "Website design",
    label: "a ceramics studio homepage",
    caption: "A fictional ceramics studio, rebuilt from a generic template into an editorial page. Structure, type, and hierarchy do the work — no floating gradients required.",
    changes: ["One clear focal point", "Type with a point of view", "Space used on purpose"],
    before: WebBeforeScene,
    after: WebAfterScene,
  },
  {
    id: "video",
    tab: "Video composition",
    label: "a twelve-second opening shot",
    caption: "The same scene, directed instead of decorated. One subject, a clear horizon, a restrained color grade, and pacing that trusts the viewer.",
    changes: ["Subject placed with intent", "Palette that holds together", "Room for the moment"],
    before: VideoBeforeScene,
    after: VideoAfterScene,
  },
  {
    id: "code",
    tab: "Code quality",
    label: "a shopping cart total",
    caption: "One function with one job. Clear names, no ceremony, and a shape that is easier to test, review, and change six months from now.",
    changes: ["Names that explain themselves", "One responsibility", "Nothing to guess"],
    before: CodeBeforeScene,
    after: CodeAfterScene,
  },
];

const clamp = (value: number, min = 6, max = 94) => Math.min(max, Math.max(min, value));

export function BeforeAfter() {
  const [active, setActive] = useState<ExampleId>("website");
  const [position, setPosition] = useState(52);
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const example = examples.find((item) => item.id === active) ?? examples[0];
  const Before = example.before;
  const After = example.after;

  const updatePosition = (clientX: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    setPosition(clamp(((clientX - rect.left) / rect.width) * 100));
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    updatePosition(event.clientX);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      updatePosition(event.clientX);
      return;
    }
    if (event.pointerType === "touch") return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    event.currentTarget.style.setProperty("--tilt-y", `${(x * 4).toFixed(2)}deg`);
    event.currentTarget.style.setProperty("--tilt-x", `${(-y * 3).toFixed(2)}deg`);
  };

  const onStageLeave = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging) return;
    event.currentTarget.style.setProperty("--tilt-y", "0deg");
    event.currentTarget.style.setProperty("--tilt-x", "0deg");
  };

  const stopDragging = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 3;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      setPosition((value) => clamp(value - step));
    } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      setPosition((value) => clamp(value + step));
    } else if (event.key === "Home") {
      event.preventDefault();
      setPosition(6);
    } else if (event.key === "End") {
      event.preventDefault();
      setPosition(94);
    }
  };

  const chooseExample = (id: ExampleId) => {
    setActive(id);
    setPosition(52);
  };

  return (
    <section className="section examples" id="examples" aria-labelledby="examples-title">
      <div className="examples__ghost" aria-hidden="true">Before → After</div>
      <div className="shell">
        <Reveal className="section-head section-head--center">
          <p className="eyebrow">
            <span className="eyebrow__num">05</span> Before &amp; after
          </p>
          <h2 className="display" id="examples-title">
            The same brief. <em>A different standard.</em>
          </h2>
          <p className="section-head__lead">
            Generic output is not a starting point. It is a choice. Drag the divider to see what
            changes when an agent has taste, references, and a reason for every decision.
          </p>
        </Reveal>

        <Reveal delay={100}>
          <div className="example-tabs" role="group" aria-label="Choose a discipline to compare">
            {examples.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`example-tab ${active === item.id ? "is-active" : ""}`}
                aria-pressed={active === item.id}
                onClick={() => chooseExample(item.id)}
              >
                {item.tab}
              </button>
            ))}
          </div>
        </Reveal>

        <Reveal delay={140}>
          <div
            ref={stageRef}
            className={`compare ${dragging ? "is-dragging" : ""}`}
            style={{ "--pos": `${position}%` } as CSSProperties}
            role="slider"
            tabIndex={0}
            aria-label={`Compare generic output with Palette's version for ${example.label}. Drag or use arrow keys.`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(position)}
            aria-valuetext={`Divider at ${Math.round(position)} percent. Left: generic output for ${example.label}. Right: the Palette version.`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={stopDragging}
            onPointerCancel={stopDragging}
            onPointerLeave={onStageLeave}
            onKeyDown={onKeyDown}
          >
            <div className="compare__layer compare__layer--before" aria-hidden="true">
              <Before />
            </div>
            <div className="compare__layer compare__layer--after" aria-hidden="true">
              <After />
            </div>

            <span className="compare__label compare__label--before" aria-hidden="true">Before</span>
            <span className="compare__label compare__label--after" aria-hidden="true">With Palette</span>

            <div className="compare__divider" aria-hidden="true" />
            <div className="compare__handle" aria-hidden="true">
              <DragIcon size={22} />
            </div>
          </div>
        </Reveal>

        <Reveal className="examples__foot" delay={80}>
          <div className="examples__caption">
            <p className="micro-label">What changed</p>
            <p className="examples__text">{example.caption}</p>
          </div>
          <ul className="examples__changes">
            {example.changes.map((change, index) => (
              <li key={change}>
                <span>0{index + 1}</span>
                {change}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
