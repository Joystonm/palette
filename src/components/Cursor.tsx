import { useEffect, useRef, useState } from "react";

type CursorUi = {
  active: boolean;
  label: string;
  typing: boolean;
  pressed: boolean;
};

type TrailPoint = {
  x: number;
  y: number;
  t: number;
};

export function Cursor() {
  const pointerRef = useRef<HTMLDivElement>(null);
  const nibRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [ui, setUi] = useState<CursorUi>({ active: false, label: "", typing: false, pressed: false });
  const uiRef = useRef(ui);

  const updateUi = (patch: Partial<CursorUi>) => {
    const next = { ...uiRef.current, ...patch };
    if (
      next.active === uiRef.current.active &&
      next.label === uiRef.current.label &&
      next.typing === uiRef.current.typing &&
      next.pressed === uiRef.current.pressed
    ) {
      return;
    }
    uiRef.current = next;
    setUi(next);
  };

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(finePointer.matches && !reducedMotion.matches);
    update();
    finePointer.addEventListener("change", update);
    reducedMotion.addEventListener("change", update);
    return () => {
      finePointer.removeEventListener("change", update);
      reducedMotion.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const pointer = pointerRef.current;
    const nib = nibRef.current;
    const canvas = canvasRef.current;
    if (!pointer || !nib || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const TRAIL_MS = 260;
    let shown = false;
    let lastX = 0;
    let lastMove = 0;
    let tilt = 0;
    let targetTilt = 0;
    let points: TrailPoint[] = [];
    let frame = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const reveal = () => {
      if (shown) return;
      shown = true;
      pointer.style.opacity = "1";
      canvas.style.opacity = "1";
    };

    const hide = () => {
      shown = false;
      pointer.style.opacity = "0";
      canvas.style.opacity = "0";
      points = [];
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const now = performance.now();
      const dx = lastMove ? event.clientX - lastX : 0;
      const x = event.clientX;
      const y = event.clientY;

      pointer.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (lastMove && now - lastMove < 120) {
        targetTilt = Math.max(-14, Math.min(16, dx * 0.55));
      } else {
        targetTilt = 0;
      }
      lastX = x;
      lastMove = now;
      reveal();

      const target = event.target instanceof Element ? event.target : null;
      const labeled = target?.closest<HTMLElement>("[data-cursor]");
      const typing = Boolean(target?.closest("input, textarea, select"));
      const interactive = Boolean(
        target?.closest("a, button, [role='button'], [role='slider'], summary, label"),
      );
      updateUi({
        active: Boolean(labeled) || interactive,
        label: labeled?.dataset.cursor ?? "",
        typing,
      });

      if (!typing) {
        points.push({ x, y, t: now });
        if (points.length > 40) points.shift();
      }
    };

    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") updateUi({ pressed: true });
    };
    const onUp = () => updateUi({ pressed: false });
    const onBlur = () => hide();

    const animate = () => {
      const now = performance.now();
      if (shown) {
        if (lastMove && now - lastMove > 120) targetTilt = 0;
        tilt += (targetTilt - tilt) * 0.14;
        nib.style.transform = `rotate(${tilt}deg)`;
      }

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (shown && !uiRef.current.typing) {
        while (points.length && now - points[0].t > TRAIL_MS) points.shift();
        if (points.length > 1) {
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          for (let i = 1; i < points.length; i += 1) {
            const from = points[i - 1];
            const to = points[i];
            const age = Math.max(0, 1 - (now - to.t) / TRAIL_MS);
            ctx.strokeStyle = `rgba(226, 74, 42, ${0.05 + age * 0.42})`;
            ctx.lineWidth = 0.8 + age * 2.6;
            ctx.beginPath();
            ctx.moveTo(from.x, from.y);
            ctx.lineTo(to.x, to.y);
            ctx.stroke();
          }
        }
      } else {
        points = [];
      }

      frame = requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("resize", resize);
    document.documentElement.addEventListener("mouseleave", hide);
    frame = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("resize", resize);
      document.documentElement.removeEventListener("mouseleave", hide);
      cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      className={`cursor ${ui.active ? "is-active" : ""} ${ui.label ? "has-label" : ""} ${
        ui.typing ? "is-typing" : ""
      } ${ui.pressed ? "is-pressed" : ""}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="cursor__trail" />
      <div ref={pointerRef} className="cursor__pointer">
        <div ref={nibRef} className="cursor__nib">
          <svg viewBox="0 0 28 32" focusable="false">
            <path
              className="cursor__nib-body"
              d="M0 0L24.4 12.1L14.7 15.3L9.3 30Z"
            />
            <path
              className="cursor__nib-accent"
              d="M2.4 2.3L17.5 10.6L12.9 12.5Z"
            />
          </svg>
        </div>
        <span className="cursor__tag">{ui.label}</span>
        <span className="cursor__caret" />
      </div>
    </div>
  );
}
