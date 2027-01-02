import { useEffect, useRef } from "react";

type Point = { nx: number; ny: number; seed: number };

function hash(x: number, y: number) {
  const n = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 1274126177, 2246822519);
  const v = Math.imul(n ^ (n >>> 13), 3266489917);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967295;
}

async function buildPoints(letter: string): Promise<Point[]> {
  try {
    await document.fonts.load(`italic 500 700px "Lora Variable", Georgia, serif`);
  } catch {
    // The system serif is a fine fallback if the webfont cannot be loaded.
  }

  const off = document.createElement("canvas");
  off.width = 620;
  off.height = 720;
  const ctx = off.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];

  ctx.clearRect(0, 0, off.width, off.height);
  ctx.fillStyle = "#000";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `italic 500 700px "Lora Variable", Georgia, serif`;
  ctx.fillText(letter, off.width / 2, off.height / 2 + 30);
  const pixels = ctx.getImageData(0, 0, off.width, off.height).data;
  const step = 13;
  const points: Point[] = [];

  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      const alpha = pixels[(y * off.width + x) * 4 + 3];
      if (alpha > 112) {
        points.push({
          nx: x / off.width,
          ny: y / off.height,
          seed: hash(x, y),
        });
      }
    }
  }
  return points;
}

export function HalftoneMark({ letter = "P", className = "" }: { letter?: string; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const section = canvas.closest<HTMLElement>("section");
    if (!section) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 1;
    let height = 1;
    let dpr = 1;
    let raf = 0;
    let running = false;
    let visible = true;
    let lastPaint = 0;
    let points: Point[] = [];
    let destroyed = false;

    let pointerX = -9999;
    let pointerY = -9999;
    let pointerPower = 0;
    let pointerTarget = 0;

    const paint = (time: number) => {
      if (!width || !height) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      for (const point of points) {
        const x = point.nx * width;
        const y = point.ny * height;
        const dx = x - pointerX;
        const dy = y - pointerY;
        const distSq = dx * dx + dy * dy;
        const glow = Math.exp(-distSq / (132 * 132)) * pointerPower;

        const wave = 0.5 + 0.5 * Math.sin(point.nx * 11 + point.ny * 8 - time * 0.9);
        const fine = 0.5 + 0.5 * Math.sin(point.nx * 27 - point.ny * 17 - time * 1.3 + point.seed * 5);
        const level = Math.min(1, 0.13 + wave * 0.38 + fine * 0.18 + glow * 0.95);
        const radius = 0.9 + level * 3.1;

        const accent = (point.seed > 0.94 && level > 0.52) || glow > 0.55;
        ctx.fillStyle = accent
          ? `rgba(226, 74, 42, ${0.22 + level * 0.45})`
          : `rgba(36, 35, 31, ${0.11 + level * 0.34})`;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const frame = (now: number) => {
      if (!running) return;
      if (now - lastPaint >= 42) {
        const time = now / 1000;
        pointerPower += (pointerTarget - pointerPower) * 0.12;
        lastPaint = now;
        paint(time);
      }
      raf = window.requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || reduceMotion.matches || !visible) return;
      running = true;
      raf = window.requestAnimationFrame(frame);
    };

    const stop = () => {
      running = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    };

    const refresh = () => {
      if (reduceMotion.matches) {
        stop();
        paint(2.6);
      } else if (visible) {
        start();
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      paint(performance.now() / 1000);
    };

    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = event.clientX - rect.left;
      pointerY = event.clientY - rect.top;
      pointerTarget = 1;
    };

    const onLeave = () => {
      pointerTarget = 0;
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible) start();
        else stop();
      },
      { rootMargin: "180px 0px" },
    );
    intersectionObserver.observe(section);
    section.addEventListener("pointermove", onMove, { passive: true });
    section.addEventListener("pointerleave", onLeave);
    reduceMotion.addEventListener("change", refresh);

    buildPoints(letter)
      .then((result) => {
        if (destroyed) return;
        points = result;
        resize();
        refresh();
      })
      .catch(() => {
        if (!destroyed) {
          resize();
          refresh();
        }
      });

    return () => {
      destroyed = true;
      stop();
      reduceMotion.removeEventListener("change", refresh);
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
    };
  }, [letter]);

  return <canvas ref={canvasRef} className={`halftone-mark ${className}`.trim()} aria-hidden="true" />;
}
