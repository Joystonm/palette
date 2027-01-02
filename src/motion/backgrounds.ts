// @ts-nocheck
/* Papergrid Motion Kit — original procedural backgrounds (canvas 2D). MIT. */

  const INK = '#24231F';
  const ACCENT = '#2146B3';
  const PAPER = '#FAF7F0';

  function fit(canvas) {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(2, Math.round(r.width * dpr));
    const h = Math.max(2, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: r.width, h: r.height };
  }

  const painters = {
    'grid-drift'(ctx, w, h, t) {
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(36,35,31,.12)'; ctx.lineWidth = 1;
      const step = 34, off = (t * 14) % step;
      for (let x = -step + off; x < w + step; x += step) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = -step + (t * 9) % step; y < h + step; y += step) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo((t * 40) % (w + 120) - 60, 0); ctx.lineTo((t * 40) % (w + 120) - 60 + 80, h); ctx.stroke();
    },
    'halftone-flow'(ctx, w, h, t) {
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
      const g = 22;
      for (let y = g / 2; y < h; y += g) {
        for (let x = g / 2; x < w; x += g) {
          const v = Math.sin(x * .016 + t * .8) + Math.cos(y * .02 - t * .6) + Math.sin((x + y) * .012 + t);
          const r = Math.max(0, Math.min(5, (v + 3) * 1.05));
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = v > 2.1 ? ACCENT : INK; ctx.fill();
        }
      }
    },
    'contour-lines'(ctx, w, h, t) {
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 1;
      for (let k = 0; k < 26; k++) {
        const y0 = h * (k / 26);
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const y = y0 + 16 * Math.sin(x * .012 + k * .5 + t * .5) + 9 * Math.sin(x * .03 - k * .3 + t * .9);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = k % 6 === 0 ? ACCENT : 'rgba(36,35,31,.35)';
        ctx.stroke();
      }
    },
    'scan-beam'(ctx, w, h, t) {
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(36,35,31,.14)';
      for (let y = 10; y < h; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      const by = ((t * 90) % (h + 140)) - 70;
      const grd = ctx.createLinearGradient(0, by - 60, 0, by + 60);
      grd.addColorStop(0, 'rgba(33,70,179,0)'); grd.addColorStop(.5, 'rgba(33,70,179,.32)'); grd.addColorStop(1, 'rgba(33,70,179,0)');
      ctx.fillStyle = grd; ctx.fillRect(0, by - 60, w, 120);
      ctx.fillStyle = ACCENT; ctx.fillRect(0, by, w, 2);
    },
    'orbit-rings'(ctx, w, h, t) {
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
      const cx = w * .5, cy = h * .5;
      for (let i = 1; i <= 7; i++) {
        const r = i * Math.min(w, h) * .07;
        for (let s = 0; s < 5; s++) {
          const a0 = t * (.1 + i * .045) + s * (Math.PI / 2.5);
          ctx.beginPath(); ctx.arc(cx, cy, r, a0, a0 + Math.PI / 3.4);
          ctx.strokeStyle = i % 3 === 0 ? ACCENT : INF(i);
          ctx.lineWidth = 2.2; ctx.stroke();
        }
      }
      function INF(i) { return `rgba(36,35,31,${.25 + .1 * (i % 4)})`; }
    },
    'stipple-wind'(ctx, w, h, t) {
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
      const n = 320;
      for (let i = 0; i < n; i++) {
        const sx = ((i * 129.7) % 1) * 0;
        const seed = i * 37.13;
        const bx = ((seed * 7.13) % 1) * w;
        const by = ((seed * 3.3) % 1) * h;
        const x = (bx + t * (8 + (i % 7) * 2.2) + 14 * Math.sin(t * .8 + i)) % w;
        const y = (by + 12 * Math.sin(t * .5 + i * .7)) % h;
        const r = .8 + (i % 5) * .4;
        ctx.beginPath(); ctx.arc((x + w) % w, (y + h) % h, r, 0, Math.PI * 2);
        ctx.fillStyle = i % 23 === 0 ? ACCENT : `rgba(36,35,31,${.25 + (i % 4) * .12})`;
        ctx.fill();
      }
    }
  };

  function create(canvas, name) {
    const paint = painters[name] || painters['grid-drift'];
    let raf = 0, start = performance.now();
    const loop = (now) => {
      const { ctx, w, h } = fit(canvas);
      paint(ctx, w, h, (now - start) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return { stop() { cancelAnimationFrame(raf); }, name };
  }

  function render(canvas, name, t = 1.2) {
    const { ctx, w, h } = fit(canvas);
    (painters[name] || painters['grid-drift'])(ctx, w, h, t);
  }

export { create, render };
export const names = Object.keys(painters);
