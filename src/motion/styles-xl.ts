// @ts-nocheck
/* Papergrid Motion Kit — unique procedural background styles (canvas 2D). MIT. */

  const PAPER = '#FAF7F0', PAPER2 = '#F1EADC', INK = '#24231F', BLUE = '#2146B3';
  const DEEP = '#0F2666', NIGHT = '#17368C', SAGE = '#D3DDCA', RUST = '#D65838';
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const dot = (c, x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); };
  const line = (c, x1, y1, x2, y2, col, lw) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = col; c.lineWidth = lw || 1; c.stroke(); };

  const P = {
    /* ---------- structure & grids ---------- */
    'iso-cubes'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const s = 40, cw = s * 1.732, ch = s * .5, drift = (t * 10) % cw;
      for (let r = -1; r < h / ch + 2; r++) for (let q = -1; q < w / cw + 2; q++) {
        const x = q * cw + (r % 1 === 0 ? (r & 1) * cw / 2 : 0) - drift, y = r * ch;
        const lift = Math.sin(t * 1.1 + q * .4 + r * .3) * 4;
        c.globalAlpha = .5;
        c.beginPath(); c.moveTo(x, y - lift); c.lineTo(x + cw / 2, y + ch - lift); c.lineTo(x, y + 2 * ch - lift); c.lineTo(x - cw / 2, y + ch - lift); c.closePath();
        c.fillStyle = INK; c.fill();
        c.beginPath(); c.moveTo(x, y - lift); c.lineTo(x + cw / 2, y + ch - lift); c.lineTo(x + cw / 2, y + 2 * ch - lift); c.lineTo(x, y + 2 * ch - lift - 2 * ch / 2); c.closePath();
        c.fillStyle = BLUE; c.fill();
        c.globalAlpha = 1;
      }
    },
    'hex-lattice'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const R = 26, dx = R * 1.5, dy = R * 1.732;
      for (let r = 0; r < h / dy + 2; r++) for (let q = 0; q < w / dx + 2; q++) {
        const cx = q * dx, cy = r * dy + (q & 1) * dy / 2;
        const pulse = .5 + .5 * Math.sin(t * 1.4 + q * .5 + r * .4);
        c.beginPath();
        for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k; const px = cx + Math.cos(a) * (R - pulse * 4), py = cy + Math.sin(a) * (R - pulse * 4); k ? c.lineTo(px, py) : c.moveTo(px, py); }
        c.closePath(); c.strokeStyle = pulse > .8 ? BLUE : INK; c.globalAlpha = .25 + pulse * .3; c.lineWidth = 1; c.stroke();
      }
      c.globalAlpha = 1;
    },
    'brick-offset'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const bw = 58, bh = 26, off = (t * 14) % bw;
      for (let r = 0; r * bh < h + bh; r++) for (let q = -1; q * bw < w + bw; q++) {
        const x = q * bw + (r & 1 ? bw / 2 : 0) - off, y = r * bh;
        c.fillStyle = (r + q) % 7 === 0 ? BLUE : (r & 1 ? PAPER2 : PAPER);
        c.globalAlpha = (r + q) % 7 === 0 ? .75 : 1;
        c.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
        c.strokeStyle = INK; c.globalAlpha = .18; c.lineWidth = 1; c.strokeRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
      }
      c.globalAlpha = 1;
    },
    'blueprint-dims'(c, w, h, t) {
      c.fillStyle = DEEP; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,253,248,.18)'; c.lineWidth = 1;
      const m = Math.min(w, h) * .16;
      c.strokeRect(m, m, w - 2 * m, h - 2 * m);
      const k = 1 + .04 * Math.sin(t * 1.2);
      c.strokeStyle = 'rgba(255,253,248,.5)'; c.strokeRect(m + 24, m + 24, (w - 2 * m - 48) * k, h - 2 * m - 48);
      c.setLineDash([4, 4]); c.beginPath(); c.moveTo(m, h / 2); c.lineTo(m - 30, h / 2); c.moveTo(w / 2, m); c.lineTo(w / 2, m - 30); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(255,253,248,.75)'; c.font = '11px ui-monospace, monospace';
      c.fillText('A—A', w / 2 + 6, m - 12); c.fillText('1440 × 900', m + 30, h - m + 20);
      const px = m + 40 + (w - 2 * m - 80) * ((t * .08) % 1);
      line(c, px, m + 24, px, h - m - 24, 'rgba(235,195,105,.7)', 1.2);
      dot(c, px, h / 2, 3.5, '#EBC369');
    },
    'graph-paper'(c, w, h, t) {
      c.fillStyle = '#F0F4EB'; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 18) line(c, x, 0, x, h, 'rgba(36,35,31,.07)', 1);
      for (let y = 0; y < h; y += 18) line(c, 0, y, w, y, 'rgba(36,35,31,.07)', 1);
      for (let x = 0; x < w; x += 90) line(c, x, 0, x, h, 'rgba(36,35,31,.18)', 1);
      for (let y = 0; y < h; y += 90) line(c, 0, y, w, y, 'rgba(36,35,31,.18)', 1);
      c.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const y = h * .5 + Math.sin(x * .02 + t * .9) * h * .18 + Math.sin(x * .006 + t * .3) * h * .12;
        x ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.strokeStyle = BLUE; c.lineWidth = 2; c.stroke();
      c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(w * .1, h - 40); c.lineTo(w * .9, h - 40); c.stroke();
    },
    'dot-matrix'(c, w, h, t) {
      c.fillStyle = NIGHT; c.fillRect(0, 0, w, h);
      const g = 20;
      for (let y = g; y < h; y += g) for (let x = g; x < w; x += g) {
        const v = Math.sin(x * .02 + t * 1.3) + Math.sin(y * .03 - t * .8);
        const r = 1.4 + (v + 2) * 1.1;
        dot(c, x, y, r, v > 1.1 ? '#EBC369' : 'rgba(250,247,240,.65)');
      }
    },
    'diagonal-hatch'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const span = w + h, gap = 12;
      c.save(); c.lineWidth = 1.2;
      for (let i = -span; i < span; i += gap) {
        const off = Math.sin(i * .02 + t) * 10;
        if (((i / gap) | 0) % 6 === 0) { c.strokeStyle = BLUE; c.lineWidth = 2; } else { c.strokeStyle = 'rgba(36,35,31,.25)'; c.lineWidth = 1; }
        c.beginPath(); c.moveTo(i + off, 0); c.lineTo(i + off + h, h); c.stroke();
      }
      c.restore();
    },
    'moire-rings'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const d = 14 + 4 * Math.sin(t);
      c.strokeStyle = INK; c.globalAlpha = .45; c.lineWidth = 1;
      for (let r = d; r < Math.max(w, h); r += d) { c.beginPath(); c.arc(w * .42, h * .5, r, 0, Math.PI * 2); c.stroke(); }
      c.strokeStyle = BLUE; c.globalAlpha = .45;
      for (let r = d; r < Math.max(w, h); r += d) { c.beginPath(); c.arc(w * .5, h * .46, r, 0, Math.PI * 2); c.stroke(); }
      c.globalAlpha = 1;
    },
    'checker-floor'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const hz = h * .38, rows = 18;
      for (let r = 0; r < rows; r++) {
        const z0 = r / rows, z1 = (r + 1) / rows;
        const y0 = hz + (h - hz) * z0 * z0, y1 = hz + (h - hz) * z1 * z1;
        const cols = 12, shift = (t * .35) % 1;
        for (let q = -1; q <= cols; q++) {
          const x0 = w / 2 + (q - cols / 2 + shift) / cols * w * (2.4 * z0 + .4);
          const x1 = w / 2 + (q + 1 - cols / 2 + shift) / cols * w * (2.4 * z0 + .4);
          const x2 = w / 2 + (q + 1 - cols / 2 + shift) / cols * w * (2.4 * z1 + .4);
          const x3 = w / 2 + (q - cols / 2 + shift) / cols * w * (2.4 * z1 + .4);
          c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.lineTo(x2, y1); c.lineTo(x3, y1); c.closePath();
          c.fillStyle = (r + q) & 1 ? INK : PAPER; c.globalAlpha = .1 + z1 * .5; c.fill();
        }
      }
      c.globalAlpha = 1; c.fillStyle = PAPER; c.fillRect(0, 0, w, hz);
    },
    'tunnel-squares'(c, w, h, t) {
      c.fillStyle = DEEP; c.fillRect(0, 0, w, h);
      const n = 14, cx = w / 2, cy = h / 2;
      for (let i = 0; i < n; i++) {
        const f = ((i / n) + t * .09) % 1;
        const s = f * Math.max(w, h) * 1.3;
        c.save(); c.translate(cx, cy); c.rotate(f * .8 + i * .1);
        c.strokeStyle = i % 3 ? 'rgba(255,253,248,.5)' : '#EBC369'; c.globalAlpha = 1 - f * .6; c.lineWidth = 1.5;
        c.strokeRect(-s / 2, -s / 2, s, s);
        c.restore();
      }
      c.globalAlpha = 1;
    },
    'folded-fan'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const n = 22, cy = h * .95;
      for (let i = 0; i < n; i++) {
        const a0 = -Math.PI * .92 + (i / n) * Math.PI * .84 + Math.sin(t + i * .2) * .02;
        const a1 = a0 + Math.PI * .84 / n;
        c.beginPath(); c.moveTo(w / 2, cy);
        c.lineTo(w / 2 + Math.cos(a0) * h * 1.1, cy + Math.sin(a0) * h * 1.1);
        c.lineTo(w / 2 + Math.cos(a1) * h * 1.1, cy + Math.sin(a1) * h * 1.1);
        c.closePath(); c.fillStyle = i & 1 ? INK : BLUE; c.globalAlpha = i & 1 ? .12 : .35; c.fill();
      }
      c.globalAlpha = 1;
    },
    'staircase'(c, w, h, t) {
      c.fillStyle = PAPER2; c.fillRect(0, 0, w, h);
      const n = 16, sw = w / n, steps = 10;
      for (let i = 0; i < n; i++) {
        const k = ((i + t * 2) % steps) / steps;
        const y = h * (.15 + .7 * k);
        c.fillStyle = i % 4 === 0 ? BLUE : INK; c.globalAlpha = i % 4 === 0 ? .8 : .14;
        c.fillRect(i * sw, y, sw - 2, h - y);
      }
      c.globalAlpha = 1;
    },
    'circuit-trace'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#EBC369'; c.lineWidth = 1.4; c.globalAlpha = .8;
      const g = 46;
      for (let i = 0; i < 12; i++) {
        let x = Math.round(hash(i) * w / g) * g, y = Math.round(hash(i + 10) * h / g) * g;
        c.beginPath(); c.moveTo(x, y);
        for (let s = 0; s < 6; s++) {
          if (s % 2 === 0) x += (hash(i + s + t * .3) > .5 ? 1 : -1) * g * 2; else y += (hash(i + s + 20 + t * .3) > .5 ? 1 : -1) * g * 2;
          c.lineTo(x, y);
        }
        c.stroke(); dot(c, x, y, 3, '#FAF7F0');
      }
      c.globalAlpha = 1;
    },
    'maze-run'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      c.strokeStyle = INK; c.lineWidth = 2; c.globalAlpha = .5;
      const step = 30;
      for (let i = 0; i < 14; i++) {
        const y = 24 + i * (h - 48) / 14;
        c.beginPath(); c.moveTo(0, y);
        for (let x = 0; x <= w; x += step) c.lineTo(x, y + (((x / step) | 0) % 2 ? 14 : -14) * (i % 2 ? 1 : -1));
        c.stroke();
      }
      c.globalAlpha = 1;
      c.fillStyle = BLUE; c.fillRect(0, (t * 90) % h, w, 3);
    },
    'tartan-weave'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 34) { c.fillStyle = 'rgba(36,35,31,.16)'; c.fillRect(x, 0, 12, h); c.fillStyle = 'rgba(33,70,179,.16)'; c.fillRect(x + 22, 0, 4, h); }
      for (let y = 0; y < h; y += 34) { c.fillStyle = 'rgba(36,35,31,.16)'; c.fillRect(0, y, w, 12); c.fillStyle = 'rgba(33,70,179,.16)'; c.fillRect(0, y + 22, w, 4); }
      c.globalAlpha = .3; c.fillStyle = PAPER;
      for (let y = 0; y < h; y += 34) for (let x = 0; x < w; x += 34) { if (((x + y) / 34) % 2) c.fillRect(x, y, 12, 12); }
      c.globalAlpha = 1;
      const sx = (Math.sin(t * .8) * .5 + .5) * w; line(c, sx, 0, sx, h, BLUE, 2);
    },
    'herringbone'(c, w, h, t) {
      c.fillStyle = NIGHT; c.fillRect(0, 0, w, h);
      const sw = 22, sh = 60, off = (t * 16) % sh;
      for (let r = 0; r < h / sw + 2; r++) for (let q = 0; q < w / 56 + 2; q++) {
        const x = q * 56, y = r * sw + (q & 1 ? sw : 0) - off, flip = q & 1 ? -1 : 1;
        c.save(); c.translate(x + 28, y + sh / 2); c.rotate(flip * .35);
        c.fillStyle = (q + r) % 5 ? 'rgba(250,247,240,.2)' : '#EBC369'; c.fillRect(-28, -sh / 2, 56, sh);
        c.restore();
      }
    },
    'scales-fish'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const r = 30, rowH = r * .55;
      for (let row = 0; row * rowH < h + r; row++) for (let q = -1; q * r * 2 < w + r * 2; q++) {
        const x = q * r * 2 + (row & 1 ? r : 0), y = row * rowH;
        const k = Math.sin(t * 1.2 + row * .4 + q * .3);
        c.beginPath(); c.arc(x, y, r, 0, Math.PI); c.strokeStyle = k > .6 ? BLUE : INK; c.globalAlpha = .35 + k * .2; c.lineWidth = 1; c.stroke();
        c.beginPath(); c.arc(x, y, r, .15, Math.PI - .15); c.fillStyle = q + row & 1 ? 'rgba(36,35,31,.06)' : 'rgba(33,70,179,.06)'; c.fill();
      }
      c.globalAlpha = 1;
    },
    'argyle-diamond'(c, w, h, t) {
      c.fillStyle = SAGE; c.fillRect(0, 0, w, h);
      const s = 60;
      for (let y = -s; y < h + s; y += s) for (let x = -s; x < w + s; x += s) {
        const cx = x + ((y / s) & 1 ? s / 2 : 0), cy = y;
        c.beginPath(); c.moveTo(cx, cy - s / 2); c.lineTo(cx + s / 2, cy); c.lineTo(cx, cy + s / 2); c.lineTo(cx - s / 2, cy); c.closePath();
        c.fillStyle = (Math.round(x / s) + Math.round(y / s)) % 3 === 0 ? 'rgba(36,35,31,.75)' : 'rgba(36,35,31,.12)'; c.fill();
        c.strokeStyle = BLUE; c.globalAlpha = .3; c.stroke(); c.globalAlpha = 1;
      }
      const k = .5 + .5 * Math.sin(t); c.fillStyle = `rgba(33,70,179,${.1 + k * .1})`; c.fillRect(0, 0, w, h);
    },
    'terrazzo'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 150; i++) {
        const x = (hash(i) * w + t * 8 * (hash(i + 7) - .5)) % w, y = hash(i + 60) * h;
        const r = 4 + hash(i + 30) * 14, a = hash(i + 90) * Math.PI;
        c.save(); c.translate((x + w) % w, y); c.rotate(a);
        c.beginPath(); c.moveTo(-r, -r * .6); c.lineTo(r * .8, -r * .5); c.lineTo(r, r * .7); c.lineTo(-r * .7, r * .5); c.closePath();
        c.fillStyle = i % 9 === 0 ? BLUE : i % 5 === 0 ? INK : '#C7B9A1'; c.globalAlpha = .55; c.fill();
        c.restore();
      }
      c.globalAlpha = 1;
    },
    'halftone-sun'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const cx = w * .5, cy = h * .55, R = Math.min(w, h) * .42;
      for (let y = 0; y < h; y += 9) for (let x = 0; x < w; x += 9) {
        const d = Math.hypot(x - cx, y - cy);
        if (d < R) { const r = (1 - d / R) * 4.4; dot(c, x, y, r, d < R * .55 ? BLUE : INK); }
      }
      c.strokeStyle = BLUE; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R + 12 + Math.sin(t) * 3, 0, Math.PI * 2); c.stroke();
    },
    'barcode-bars'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      let x = 0, i = 0;
      while (x < w) { const bw = 3 + hash(i) * 12; if (i % 3) { c.fillStyle = INK; c.globalAlpha = .85; c.fillRect(x, h * .2, bw, h * .6); } x += bw + 3; i++; }
      c.globalAlpha = 1;
      const y = h * .2 + ((t * 90) % (h * .6)); c.fillStyle = BLUE; c.fillRect(0, y, w, 3);
    },
    'grid-pulse'(c, w, h, t) {
      c.fillStyle = NIGHT; c.fillRect(0, 0, w, h);
      const s = 26;
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        const v = Math.cos(Math.hypot(x - w / 2, y - h / 2) * .02 - t * 2);
        c.fillStyle = v > .93 ? '#EBC369' : 'rgba(250,247,240,.08)'; c.fillRect(x + 1, y + 1, s - 3, s - 3);
      }
    },
    'crosshair-grid'(c, w, h, t) {
      c.fillStyle = '#F0F4EB'; c.fillRect(0, 0, w, h);
      const s = 48;
      for (let y = s / 2; y < h; y += s) for (let x = s / 2; x < w; x += s) {
        line(c, x - 5, y, x + 5, y, 'rgba(36,35,31,.45)', 1); line(c, x, y - 5, x, y + 5, 'rgba(36,35,31,.45)', 1);
      }
      const rx = w * (.5 + .3 * Math.sin(t * .5)), ry = h * (.5 + .3 * Math.cos(t * .4));
      c.strokeStyle = BLUE; c.lineWidth = 1.5; c.beginPath(); c.arc(rx, ry, 18, 0, Math.PI * 2); c.stroke();
      line(c, 0, ry, w, ry, 'rgba(33,70,179,.4)', 1); line(c, rx, 0, rx, h, 'rgba(33,70,179,.4)', 1);
    },
    'ruler-edges'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const m = 34;
      for (let x = m; x < w - m; x += 10) { const big = ((x - m) % 50 === 0); line(c, x, m, x, m + (big ? 16 : 8), INK, 1); }
      for (let y = m; y < h - m; y += 10) { const big = ((y - m) % 50 === 0); line(c, m, y, m + (big ? 16 : 8), y, INK, 1); }
      c.strokeStyle = BLUE; c.lineWidth = 1.5; c.strokeRect(m, m, w - 2 * m, h - 2 * m);
      const bx = m + ((t * 60) % (w - 2 * m)); c.strokeStyle = INK; c.strokeRect(m, m + 30, bx - m, h - 2 * m - 60);
      c.fillStyle = BLUE; c.fillRect(bx, m + 30, 3, h - 2 * m - 60);
    },
    'loading-blocks'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const n = 12, bw = w * .7 / n, bx = w * .15, by = h * .48;
      for (let i = 0; i < n; i++) {
        const phase = (t * 2 - i * .12) % 1;
        c.fillStyle = i < (t * 12) % n ? BLUE : 'rgba(36,35,31,.14)';
        c.globalAlpha = phase > 0 && phase < .3 ? 1 : .85;
        c.fillRect(bx + i * bw, by, bw - 6, 16);
      }
      c.globalAlpha = 1;
      c.fillStyle = INK; c.font = '13px ui-monospace, monospace';
      c.fillText('load ' + String(Math.min(99, Math.floor(((t * 12) % n) / n * 100))).padStart(2, '0') + '%', bx, by - 14);
    },
    'pixel-window'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      const s = 28;
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        const v = Math.sin((x + y) * .02 + t * 1.4);
        c.fillStyle = v > .78 ? '#EBC369' : v > .2 ? 'rgba(235,195,105,.28)' : 'rgba(250,247,240,.06)';
        c.fillRect(x, y, s - 4, s - 4);
      }
    },
    'typewriter-grid'(c, w, h, t) {
      c.fillStyle = '#F6EFE2'; c.fillRect(0, 0, w, h);
      const n = 4;
      c.strokeStyle = INK; c.globalAlpha = .22; c.lineWidth = 1;
      for (let i = 1; i < n; i++) { line(c, 0, h * i / n, w, h * i / n, 'rgba(36,35,31,.22)', 1); }
      line(c, w / 2, 0, w / 2, h, 'rgba(36,35,31,.22)', 1);
      const chars = '¬«»†×§¶∆æø∫≈';
      for (let r = 0; r < 8; r++) { c.fillStyle = r % 3 ? 'rgba(36,35,31,.35)' : BLUE; c.font = '18px ui-monospace, monospace'; c.fillText(chars[(r + (t * 3 | 0)) % chars.length], w * .12, h * .2 + r * h * .09); c.fillText(chars[(r * 3 + (t * 2 | 0)) % chars.length], w * .56, h * .2 + r * h * .09); }
      c.globalAlpha = 1;
    },
    'terminal-cursor'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      c.font = '13px ui-monospace, monospace';
      for (let r = 0; r < 14; r++) {
        let s = '';
        for (let k = 0; k < Math.min(64, Math.floor(w / 8)); k++) s += hash(r * 97 + k * 13 + Math.floor(t * 3)) > .5 ? '#' : ' ';
        c.fillStyle = r % 4 === 0 ? '#BCC9B0' : 'rgba(188,201,176,.35)';
        c.fillText(s, 24, 40 + r * 22);
      }
      if ((t * 2 | 0) % 2) { c.fillStyle = '#BCC9B0'; c.fillRect(w * .12 + 220, 40 + 6 * 22, 9, 16); }
    },
    'radar-sweep'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .44;
      for (let i = 1; i <= 5; i++) { c.beginPath(); c.arc(cx, cy, R * i / 5, 0, Math.PI * 2); c.strokeStyle = 'rgba(235,195,105,.35)'; c.lineWidth = 1; c.stroke(); }
      line(c, cx - R, cy, cx + R, cy, 'rgba(235,195,105,.25)', 1); line(c, cx, cy - R, cx, cy + R, 'rgba(235,195,105,.25)', 1);
      c.save(); c.translate(cx, cy); c.rotate(t * 1.4);
      const g = c.createLinearGradient(0, 0, R, 0); g.addColorStop(0, 'rgba(188,201,176,.55)'); g.addColorStop(1, 'rgba(188,201,176,0)');
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, -.35, 0); c.closePath(); c.fillStyle = g; c.fill();
      c.restore();
      for (let i = 0; i < 5; i++) { const a = hash(i) * Math.PI * 2, r = hash(i + 9) * R; const v = Math.max(0, Math.sin(a - t * 1.4)); dot(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2 + v * 2, `rgba(188,201,176,${.3 + v * .7})`); }
    },
    'oscilloscope'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 30) line(c, 0, y, w, y, 'rgba(188,201,176,.12)', 1);
      for (let x = 0; x < w; x += 30) line(c, x, 0, x, h, 'rgba(188,201,176,.12)', 1);
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        for (let x = 0; x <= w; x += 3) {
          const y = h * (.35 + k * .15) + Math.sin(x * .018 + t * 2.4 + k * 1.6) * h * .1 * Math.sin(x * .004 + k) + Math.sin(x * .05 + t * 3) * 3;
          x ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.strokeStyle = k === 1 ? '#BCC9B0' : 'rgba(188,201,176,.5)'; c.lineWidth = k === 1 ? 2 : 1; c.stroke();
      }
    },
    'signal-noise'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      const idx = Math.floor(t * 12);
      for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
        const v = hash(x * 3.1 + y * 7.7 + idx * 19.3);
        if (v > .7) { c.fillStyle = v > .95 ? '#EBC369' : 'rgba(250,247,240,.4)'; c.fillRect(x, y, 3, 3); }
      }
    },
    'data-bars'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const n = 34, bw = w / n;
      for (let i = 0; i < n; i++) {
        const v = .2 + .6 * Math.abs(Math.sin(t * 1.3 + i * .5) * Math.cos(t * .7 + i * .2));
        c.fillStyle = i % 7 === 0 ? BLUE : INK; c.globalAlpha = .8;
        c.fillRect(i * bw + 4, h * (1 - v), bw - 8, h * v);
      }
      c.globalAlpha = .12; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
    },
    'ink-bleed'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) {
        const cx = hash(i) * w, cy = hash(i + 20) * h;
        const R = (Math.min(w, h) * .12) * (1 + .5 * Math.sin(t * .7 + i));
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, R * 2.2);
        g.addColorStop(0, i % 3 === 0 ? 'rgba(33,70,179,.35)' : 'rgba(36,35,31,.3)'); g.addColorStop(.7, 'rgba(36,35,31,.05)'); g.addColorStop(1, 'rgba(36,35,31,0)');
        c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R * 2.2, 0, Math.PI * 2); c.fill();
      }
    },
    'eclipse'(c, w, h, t) {
      c.fillStyle = DEEP; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .26;
      const g = c.createRadialGradient(cx, cy, R * .8, cx, cy, R * 2.4);
      g.addColorStop(0, 'rgba(235,195,105,.5)'); g.addColorStop(1, 'rgba(235,195,105,0)');
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R * 2.4, 0, Math.PI * 2); c.fill();
      dot(c, cx, cy, R, '#0F2666');
      c.strokeStyle = '#EBC369'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R + 3 + Math.sin(t * 1.5) * 2, 0, Math.PI * 2); c.stroke();
      for (let i = 0; i < 40; i++) dot(c, hash(i) * w, hash(i + 77) * h, .9, 'rgba(250,247,240,.6)');
    },
    'comet'(c, w, h, t) {
      c.fillStyle = NIGHT; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) dot(c, hash(i) * w, hash(i + 5) * h, .8, 'rgba(250,247,240,.45)');
      const px = w * ((t * .18) % 1.4) - w * .2, py = h * .25 + Math.sin(t * .6) * h * .1;
      const g = c.createLinearGradient(px, py, px - 180, py + 70);
      g.addColorStop(0, 'rgba(235,195,105,.9)'); g.addColorStop(1, 'rgba(235,195,105,0)');
      c.strokeStyle = g; c.lineWidth = 4; c.beginPath(); c.moveTo(px, py); c.lineTo(px - 180, py + 70); c.stroke();
      dot(c, px, py, 5, '#FAF7F0');
    },
    /* ---------- nature & landscape ---------- */
    'mountain-ridges'(c, w, h, t) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#F1EADC'); g.addColorStop(1, '#E8DECB');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      dot(c, w * .72, h * .28, Math.min(w, h) * .08, '#D65838');
      for (let k = 0; k < 4; k++) {
        c.beginPath(); c.moveTo(0, h);
        const base = h * (.42 + k * .13);
        for (let x = 0; x <= w; x += 8) {
          const y = base + Math.sin(x * .008 + k * 2 + t * .12) * h * .06 + Math.sin(x * .022 + k) * h * .025;
          c.lineTo(x, y);
        }
        c.lineTo(w, h); c.closePath();
        c.fillStyle = ['rgba(36,35,31,.18)', 'rgba(36,35,31,.3)', 'rgba(36,35,31,.5)', 'rgba(36,35,31,.82)'][k]; c.fill();
      }
    },
    'sea-swell'(c, w, h, t) {
      c.fillStyle = '#F0F4EB'; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 7; k++) {
        c.beginPath(); c.moveTo(0, h);
        const base = h * (.28 + k * .1);
        for (let x = 0; x <= w; x += 6) c.lineTo(x, base + Math.sin(x * .012 + t * (.6 + k * .12) + k) * (12 + k * 3));
        c.lineTo(w, h); c.closePath();
        c.fillStyle = k === 6 ? '#0F2666' : `rgba(${[33,72,109,158][k]},${[70,107,144,182][k]},${[179,212,255,255][k]},${.18 + k * .1})`; c.fill();
        c.beginPath(); for (let x = 0; x <= w; x += 6) c.lineTo(x, base + Math.sin(x * .012 + t * (.6 + k * .12) + k) * (12 + k * 3));
        c.strokeStyle = 'rgba(255,253,248,.5)'; c.lineWidth = 1; c.stroke();
      }
    },
    'night-horizon'(c, w, h, t) {
      c.fillStyle = NIGHT; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) dot(c, hash(i) * w, hash(i + 12) * h * .7, .8 + hash(i) * .8, 'rgba(250,247,240,.7)');
      dot(c, w * .3, h * .34, Math.min(w, h) * .11, 'rgba(235,195,105,.85)');
      for (let k = 0; k < 3; k++) {
        c.beginPath(); c.moveTo(0, h);
        for (let x = 0; x <= w; x += 8) c.lineTo(x, h * (.62 + k * .1) + Math.sin(x * .01 + k * 1.5) * h * .05);
        c.lineTo(w, h); c.closePath(); c.fillStyle = `rgba(15,38,102,${.7 + k * .1})`; c.fill();
      }
    },
    'aurora-curtain'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) dot(c, hash(i) * w, hash(i + 33) * h, .8, 'rgba(250,247,240,.5)');
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) {
        const x = w * (i / 26) + Math.sin(t * .3 + i * .4) * 26;
        const topY = h * .12 + Math.sin(i * .5 + t * .5) * h * .08;
        const len = h * (.35 + .3 * Math.sin(i * .6 + t));
        const g = c.createLinearGradient(0, topY, 0, topY + len);
        g.addColorStop(0, 'rgba(188,201,176,0)'); g.addColorStop(.4, 'rgba(188,201,176,.35)'); g.addColorStop(1, 'rgba(33,70,179,0)');
        c.fillStyle = g; c.fillRect(x, topY, 5, len);
      }
      c.globalCompositeOperation = 'source-over';
    },
    'rain-streaks'(c, w, h, t) {
      c.fillStyle = '#F1EADC'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 120; i++) {
        const sp = 300 + hash(i + 4) * 500;
        const x = (hash(i) * (w + 200)) - (t * sp) % (w + 200);
        const y = (hash(i + 50) * (h + 100) + t * sp * 1.4) % (h + 100);
        const L = 14 + hash(i + 9) * 26;
        line(c, x, y, x - L * .35, y + L, `rgba(33,70,179,${.15 + hash(i + 3) * .3})`, 1.2);
      }
    },
    'sand-ripples'(c, w, h, t) {
      c.fillStyle = '#E8DECB'; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 46; k++) {
        c.beginPath();
        const y0 = h * k / 46;
        for (let x = 0; x <= w; x += 8) c.lineTo(x, y0 + Math.sin(x * .02 + k * .5 + t * .3) * 7 + Math.sin(x * .006 + k) * 5);
        c.strokeStyle = k % 5 === 0 ? RUST : 'rgba(33,70,179,.4)'; c.lineWidth = k % 5 === 0 ? 1.6 : 1; c.stroke();
      }
    },
    'fireflies'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) {
        const x = (hash(i) * w + Math.sin(t * .5 + i) * 40 + t * 12) % w;
        const y = (hash(i + 30) * h + Math.cos(t * .4 + i * 2) * 30) % h;
        const a = .3 + .7 * Math.abs(Math.sin(t * 1.5 + i));
        const g = c.createRadialGradient(x, y, 0, x, y, 16);
        g.addColorStop(0, `rgba(188,201,176,${a})`); g.addColorStop(1, 'rgba(188,201,176,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, 16, 0, Math.PI * 2); c.fill();
      }
    },
    'starfield-drift'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      for (let layer = 0; layer < 3; layer++) {
        const n = 60 - layer * 15;
        for (let i = 0; i < n; i++) {
          const x = (hash(i + layer * 40) * w + t * (8 + layer * 14)) % w;
          const y = hash(i + layer * 40 + 5) * h;
          dot(c, x, y, .8 + layer * .7, `rgba(250,247,240,${.35 + layer * .25})`);
        }
      }
    },
    'cloud-bank'(c, w, h, t) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#C9D6FF'); g.addColorStop(1, '#F6EFE2');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 18; i++) {
        const x = (hash(i) * (w + 200) + t * (6 + (i % 4) * 5)) % (w + 200) - 100, y = h * (.2 + hash(i + 8) * .6);
        c.globalAlpha = .55;
        for (let k = 0; k < 5; k++) {
          const r = 40 + hash(i * 7 + k) * 50;
          c.beginPath(); c.arc(x + k * r * .7, y + Math.sin(k + i) * 14, r, 0, Math.PI * 2);
          c.fillStyle = i % 3 ? '#FFFDF8' : '#F1EADC'; c.fill();
        }
      }
      c.globalAlpha = 1;
    },
    'waterfall'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        const x = w * .22 + hash(i) * w * .56;
        const y = (hash(i + 4) * h + t * (500 + hash(i) * 500)) % h;
        c.fillStyle = `rgba(238,242,255,${.1 + hash(i + 2) * .3})`;
        c.fillRect(x, y, 2, 30 + hash(i + 6) * 70);
      }
      const g = c.createLinearGradient(0, h * .8, 0, h);
      g.addColorStop(0, 'rgba(238,242,255,0)'); g.addColorStop(1, 'rgba(238,242,255,.45)');
      c.fillStyle = g; c.fillRect(0, h * .8, w, h * .2);
    },
    'grass-field'(c, w, h, t) {
      c.fillStyle = '#F1EADC'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        const x = (i / 90) * w + hash(i) * 10, base = h * .98, len = h * (.25 + hash(i + 2) * .4);
        const sway = Math.sin(t * 1.4 + i * .2) * 28;
        c.beginPath(); c.moveTo(x, base); c.quadraticCurveTo(x + sway * .5, base - len * .6, x + sway, base - len);
        c.strokeStyle = i % 4 === 0 ? '#2146B3' : 'rgba(23,54,140,.55)'; c.lineWidth = 1.2; c.stroke();
      }
    },
    'leaf-shadows'(c, w, h, t) {
      c.fillStyle = '#F6EFE2'; c.fillRect(0, 0, w, h);
      c.globalAlpha = .18;
      for (let i = 0; i < 20; i++) {
        const x = hash(i) * w, y = hash(i + 10) * h;
        c.save(); c.translate(x + Math.sin(t * .4 + i) * 12, y + Math.cos(t * .3 + i) * 10); c.rotate(hash(i + 5) * Math.PI + t * .04);
        c.beginPath(); c.ellipse(0, 0, 70 + hash(i) * 40, 26, 0, 0, Math.PI * 2);
        c.fillStyle = i % 4 === 0 ? BLUE : INK; c.fill(); c.restore();
      }
      c.globalAlpha = 1;
    },
    'bokeh-night'(c, w, h, t) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0F2666'); g.addColorStop(1, '#0F2666');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        const x = (hash(i) * w + Math.sin(t * .2 + i) * 14) % w, y = hash(i + 8) * h;
        const r = 16 + hash(i + 3) * 60;
        const gg = c.createRadialGradient(x, y, 0, x, y, r);
        const col = i % 4 === 0 ? '235,195,105' : i % 4 === 1 ? '188,201,176' : '255,253,248';
        gg.addColorStop(0, `rgba(${col},.22)`); gg.addColorStop(.6, `rgba(${col},.08)`); gg.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = gg; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      }
    },
    'sunrise-bands'(c, w, h, t) {
      const cols = ['#E8DECB', '#F3B9A4', '#E98664', '#D65838', '#2146B3', '#0F2666'];
      for (let i = 0; i < cols.length; i++) {
        const y0 = h * i / cols.length, y1 = h * (i + 1) / cols.length;
        c.fillStyle = cols[i]; c.fillRect(0, y0 + Math.sin(t * .8 + i) * 4, w, y1 - y0 + 4);
      }
      dot(c, w * .5, h * .6, Math.min(w, h) * .12, '#FBF2DA');
      c.strokeStyle = 'rgba(36,35,31,.3)'; c.lineWidth = 1;
      for (let i = 0; i < 6; i++) line(c, 0, h * .62 + i * 14, w, h * .62 + i * 14, 'rgba(36,35,31,.25)', 1);
    },
    'snow-fall'(c, w, h, t) {
      c.fillStyle = '#EEF2FF'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        const sp = 30 + hash(i) * 70;
        const y = (hash(i + 4) * h + t * sp) % h;
        const x = (hash(i) * w + Math.sin(t * .7 + i) * 26 + t * 8) % w;
        dot(c, x, y, 1 + hash(i + 2) * 2.4, 'rgba(255,253,248,.9)');
      }
      c.fillStyle = 'rgba(128,124,114,.18)'; c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= w; x += 10) c.lineTo(x, h * .88 + Math.sin(x * .01) * 14);
      c.lineTo(w, h); c.fill();
    },
    'plasma-blobs'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        const x = w * (.5 + .35 * Math.sin(t * .25 + i * 1.7)), y = h * (.5 + .3 * Math.cos(t * .21 + i * 2.3));
        const r = Math.min(w, h) * (.3 + .08 * Math.sin(t * .4 + i));
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, i % 2 ? 'rgba(33,70,179,.5)' : 'rgba(33,70,179,.4)'); g.addColorStop(1, 'rgba(255,253,248,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      }
    },
    'contour-islands'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 16; k++) {
        c.beginPath();
        const R = 30 + k * 18 + Math.sin(t * .8 + k) * 5;
        for (let a = 0; a <= Math.PI * 2 + .1; a += .12) {
          const rr = R * (1 + .16 * Math.sin(a * 3 + k * .4) + .08 * Math.sin(a * 5 - k));
          const x = w * .5 + Math.cos(a) * rr * 1.5, y = h * .5 + Math.sin(a) * rr;
          a ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.closePath(); c.strokeStyle = k % 4 === 0 ? BLUE : INK; c.globalAlpha = k % 4 === 0 ? .8 : .35; c.lineWidth = 1.2; c.stroke();
      }
      c.globalAlpha = 1;
    },
    'silk-folds'(c, w, h, t) {
      c.fillStyle = '#F6EFE2'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 34; i++) {
        c.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const y = h * i / 34 + Math.sin(x * .012 + i * .2 + t * .5) * 18 + Math.sin(x * .03 + i * .5 - t * .3) * 6;
          x ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.strokeStyle = i % 7 === 0 ? BLUE : 'rgba(36,35,31,.4)'; c.globalAlpha = .5; c.lineWidth = i % 7 === 0 ? 1.6 : 1; c.stroke();
      }
      c.globalAlpha = 1;
    },
    'ripple-field'(c, w, h, t) {
      c.fillStyle = NIGHT; c.fillRect(0, 0, w, h);
      const g = 46;
      for (let y = g / 2; y < h; y += g) for (let x = g / 2; x < w; x += g) {
        const d = Math.hypot(x - w / 2, y - h / 2);
        const r = ((t * 40 - d) % 34 + 34) % 34 * .4;
        c.beginPath(); c.arc(x, y, Math.max(1, 6 - r), 0, Math.PI * 2);
        c.strokeStyle = 'rgba(235,195,105,.6)'; c.lineWidth = 1; c.stroke();
      }
    },
    'phyllotaxis'(c, w, h, t) {
      c.fillStyle = '#F6EFE2'; c.fillRect(0, 0, w, h);
      const n = 260, cx = w / 2, cy = h / 2, c0 = Math.min(w, h) * .02;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + t * .1, r = c0 * Math.sqrt(i);
        dot(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.4 + (i % 5) * .6, i % 11 === 0 ? BLUE : INK);
      }
    },
    'truchet-arcs'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const s = 42;
      for (let r = 0; r < h / s + 1; r++) for (let q = 0; q < w / s + 1; q++) {
        const flip = hash(q * 31 + r * 17 + Math.floor(t * .6)) > .5;
        const x = q * s, y = r * s;
        c.strokeStyle = (q + r) % 5 === 0 ? BLUE : INK; c.globalAlpha = .5; c.lineWidth = 1.4;
        c.beginPath();
        if (flip) { c.arc(x, y, s / 2, 0, Math.PI / 2); c.moveTo(x + s, y + s); c.arc(x + s, y + s, s / 2, Math.PI, Math.PI * 1.5); }
        else { c.arc(x + s, y, s / 2, Math.PI / 2, Math.PI); c.moveTo(x, y + s); c.arc(x, y + s, s / 2, Math.PI * 1.5, 2 * Math.PI); }
        c.stroke();
      }
      c.globalAlpha = 1;
    },
    'flow-field'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        let x = hash(i) * w, y = hash(i + 40) * h;
        c.beginPath(); c.moveTo(x, y);
        for (let s = 0; s < 22; s++) {
          const a = Math.sin(x * .01 + t * .5) + Math.cos(y * .013 - t * .4);
          x += Math.cos(a * 2) * 8; y += Math.sin(a * 2) * 8;
          c.lineTo(x, y);
        }
        c.strokeStyle = i % 8 === 0 ? 'rgba(235,195,105,.7)' : 'rgba(250,247,240,.25)'; c.lineWidth = 1; c.stroke();
      }
    },
    'constellation-map'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      const pts = [];
      for (let i = 0; i < 22; i++) pts.push([hash(i) * w, hash(i + 21) * h]);
      c.strokeStyle = 'rgba(235,195,105,.45)'; c.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < w * .22) { line(c, pts[i][0], pts[i][1], pts[j][0], pts[j][1], 'rgba(235,195,105,.35)', 1); }
      pts.forEach(([x, y], i) => { dot(c, x, y, 1.4 + (i % 3) * 1.2 + Math.sin(t * 2 + i) * .5, '#FAF7F0'); });
    },
    'mesh-warp'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const cols = 26, rows = 16;
      for (let r = 0; r <= rows; r++) {
        c.beginPath();
        for (let q = 0; q <= cols; q++) {
          const x = q / cols * w, y = r / rows * h + Math.sin(q * .5 + t * 1.2) * 10 * Math.sin(r / rows * Math.PI);
          q ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.strokeStyle = r % 4 === 0 ? BLUE : 'rgba(36,35,31,.3)'; c.lineWidth = r % 4 === 0 ? 1.5 : 1; c.stroke();
      }
      for (let q = 0; q <= cols; q += 2) {
        c.beginPath();
        for (let r = 0; r <= rows; r++) { const x = q / cols * w, y = r / rows * h + Math.sin(q * .5 + t * 1.2) * 10 * Math.sin(r / rows * Math.PI); r ? c.lineTo(x, y) : c.moveTo(x, y); }
        c.strokeStyle = 'rgba(36,35,31,.18)'; c.lineWidth = 1; c.stroke();
      }
    },
    'vortex-spiral'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      for (let arm = 0; arm < 6; arm++) {
        c.beginPath();
        for (let a = 0; a < Math.PI * 3.4; a += .08) {
          const r = a * Math.min(w, h) * .055;
          const ang = a + arm * Math.PI / 3 + t * .25;
          const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
          a ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.strokeStyle = arm === 0 ? '#EBC369' : 'rgba(250,247,240,.3)'; c.lineWidth = 1.4; c.stroke();
      }
      dot(c, cx, cy, 5 + Math.sin(t * 2) * 2, '#EBC369');
    },
    'polygon-rings'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      for (let k = 1; k <= 10; k++) {
        const sides = 3 + k, R = 26 * k;
        c.beginPath();
        for (let i = 0; i <= sides; i++) {
          const a = i / sides * Math.PI * 2 + t * (k % 2 ? .25 : -.25);
          const x = w / 2 + Math.cos(a) * R, y = h / 2 + Math.sin(a) * R * .92;
          i ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.closePath(); c.strokeStyle = k % 3 === 0 ? BLUE : INK; c.globalAlpha = .5; c.lineWidth = 1.2; c.stroke();
      }
      c.globalAlpha = 1;
    },
    'spirograph'(c, w, h, t) {
      c.fillStyle = '#F6EFE2'; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .34;
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        for (let i = 0; i <= 400; i++) {
          const u = i / 400 * Math.PI * 2;
          const r1 = R * (.8 + .1 * k), r2 = R * (.3 - .05 * k);
          const x = cx + (r1 - r2) * Math.cos(u) + r2 * Math.cos((r1 - r2) / r2 * u + t * .4 + k);
          const y = cy + (r1 - r2) * Math.sin(u) - r2 * Math.sin((r1 - r2) / r2 * u + t * .4 + k);
          i ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.strokeStyle = k === 0 ? BLUE : INK; c.globalAlpha = k === 0 ? .75 : .35; c.lineWidth = 1.2; c.stroke();
      }
      c.globalAlpha = 1;
    },
    'lissajous-trail'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        for (let i = 0; i <= 300; i++) {
          const u = i / 300 * Math.PI * 2;
          const x = w / 2 + Math.sin(u * (3 + k) + t * .5) * w * .34;
          const y = h / 2 + Math.sin(u * (2 + k) + t * .4 + k) * h * .34;
          i ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.strokeStyle = k === 1 ? '#EBC369' : 'rgba(250,247,240,.4)'; c.lineWidth = 1.3; c.stroke();
      }
    },
    'pendulum-lines'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 5; k++) {
        const ox = w * (.16 + k * .17), L = h * (.3 + .05 * k);
        const a = Math.sin(t * (.8 + k * .12) + k) * .7;
        c.beginPath(); c.moveTo(ox, 0); c.lineTo(ox + Math.sin(a) * L, Math.cos(a) * L);
        c.strokeStyle = INK; c.globalAlpha = .35; c.lineWidth = 1; c.stroke();
        dot(c, ox + Math.sin(a) * L, Math.cos(a) * L, 5, k % 2 ? BLUE : INK);
        for (let s = 1; s < 5; s++) { const aa = a - s * .08; dot(c, ox + Math.sin(aa) * L, Math.cos(aa) * L, 2.4 - s * .3, 'rgba(36,35,31,.25)'); }
      }
      c.globalAlpha = 1;
    },
    'interlock-arcs'(c, w, h, t) {
      c.fillStyle = SAGE; c.fillRect(0, 0, w, h);
      const s = Math.min(w, h) * .5;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        const x = (i + .5) * w / 4, y = (j + .5) * h / 3;
        c.beginPath(); c.arc(x, y, s * .34, Math.PI + (t * .4 + i * .4), Math.PI * 2 + (t * .4 + i * .4));
        c.strokeStyle = (i + j) % 3 === 0 ? BLUE : INK; c.globalAlpha = .5; c.lineWidth = 2; c.stroke();
      }
      c.globalAlpha = 1;
    },
    'stair-rainbow'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 12; i++) {
        const y = h * i / 12, k = .5 + .5 * Math.sin(t * 1.2 - i * .4);
        c.fillStyle = i % 2 ? BLUE : INK; c.globalAlpha = .15 + k * .6;
        c.fillRect(w * (1 - k) * .5, y, w * k, h / 12 - 3);
      }
      c.globalAlpha = 1;
    },
    'offset-circles'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const n = 70;
      for (let i = 0; i < n; i++) {
        const a = i * .22 + t * .1, r = i * 1.7;
        dot(c, w / 2 + Math.cos(a) * r * .9, h / 2 + Math.sin(a) * r * .45, 3 + (i % 5) * 2, i % 9 === 0 ? BLUE : 'rgba(36,35,31,.35)');
      }
    },
    'venn-pulse'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const R = Math.min(w, h) * .24, d = R * .55 + Math.sin(t) * 6;
      const pts = [[w / 2, h / 2 - d], [w / 2 - d, h / 2 + d * .6], [w / 2 + d, h / 2 + d * .6]];
      pts.forEach(([x, y], i) => { c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.fillStyle = ['rgba(36,35,31,.12)', 'rgba(33,70,179,.18)', 'rgba(33,70,179,.18)'][i]; c.fill(); c.strokeStyle = i === 1 ? BLUE : INK; c.lineWidth = 1.4; c.stroke(); });
    },
    'shard-glass'(c, w, h, t) {
      c.fillStyle = '#F0F4EB'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 18; i++) {
        const cx = hash(i) * w, cy = hash(i + 6) * h;
        const s = 60 + hash(i + 12) * 120;
        c.save(); c.translate(cx + Math.sin(t * .4 + i) * 8, cy); c.rotate(hash(i + 20) * Math.PI + t * .03);
        c.beginPath(); c.moveTo(-s, 0); c.lineTo(-s * .2, -s * .5); c.lineTo(s, -s * .1); c.lineTo(s * .3, s * .6); c.closePath();
        c.fillStyle = i % 4 === 0 ? 'rgba(33,70,179,.18)' : 'rgba(36,35,31,.1)'; c.fill();
        c.strokeStyle = 'rgba(36,35,31,.3)'; c.lineWidth = 1; c.stroke();
        c.restore();
      }
    },
    'crystal-facets'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .34;
      for (let i = 0; i < 12; i++) {
        const a0 = i / 12 * Math.PI * 2 + t * .15, a1 = a0 + Math.PI * 2 / 12;
        c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R); c.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R); c.closePath();
        c.fillStyle = i % 3 ? 'rgba(235,195,105,.1)' : 'rgba(235,195,105,.3)'; c.fill();
        c.strokeStyle = 'rgba(235,195,105,.55)'; c.lineWidth = 1; c.stroke();
      }
      c.strokeStyle = 'rgba(250,247,240,.5)'; c.lineWidth = 1;
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + t * .15; line(c, cx, cy, cx + Math.cos(a) * R * .6, cy + Math.sin(a) * R * .6, 'rgba(250,247,240,.35)', 1); }
    },
    'sunflower-seed'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      for (let i = 0; i < 420; i++) {
        const a = i * 2.39996 + t * .2, r = Math.min(w, h) * .012 * Math.sqrt(i);
        dot(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.6, i % 13 === 0 ? '#BCC9B0' : 'rgba(250,247,240,.55)');
      }
    },
    'blep-metaballs'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const a = Math.min(w, h) * .6;
      for (let i = 0; i < 3; i++) {
        const x = w / 2 + Math.sin(t * .6 + i * 2.1) * a * .28, y = h / 2 + Math.cos(t * .5 + i * 1.9) * a * .2;
        const g = c.createRadialGradient(x, y, 0, x, y, a * .3);
        g.addColorStop(0, 'rgba(33,70,179,.85)'); g.addColorStop(.75, 'rgba(33,70,179,.35)'); g.addColorStop(1, 'rgba(33,70,179,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, a * .3, 0, Math.PI * 2); c.fill();
      }
    },
    'folded-paper'(c, w, h, t) {
      c.fillStyle = '#F1EADC'; c.fillRect(0, 0, w, h);
      const n = 10;
      for (let i = 0; i < n; i++) {
        const x0 = i * w / n, x1 = x0 + w / n, peak = h * (.2 + .12 * ((i + t) % 2));
        c.beginPath(); c.moveTo(x0, h); c.lineTo(x0, h * .6); c.lineTo(x1, peak); c.lineTo(x1, h); c.closePath();
        c.fillStyle = i % 3 === 0 ? 'rgba(33,70,179,.2)' : 'rgba(36,35,31,.08)'; c.fill();
        line(c, x0, h * .6, x1, peak, 'rgba(36,35,31,.35)', 1);
      }
    },
    'geometric-stag'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h * .62, s = Math.min(w, h) * .3;
      c.fillStyle = INK;
      c.beginPath(); c.moveTo(cx, cy - s * .9); c.lineTo(cx + s * .55, cy - s * .2); c.lineTo(cx + s * .4, cy + s * .8); c.lineTo(cx - s * .4, cy + s * .8); c.lineTo(cx - s * .55, cy - s * .2); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(cx, cy - s * .9); c.lineTo(cx, cy + s * .8); c.lineTo(cx - s * .4, cy + s * .8); c.lineTo(cx - s * .55, cy - s * .2); c.closePath(); c.fillStyle = BLUE; c.globalAlpha = .35; c.fill(); c.globalAlpha = 1;
      for (let k = 0; k < 2; k++) {
        const sgn = k ? 1 : -1;
        c.strokeStyle = INK; c.lineWidth = 4; c.beginPath();
        c.moveTo(cx + sgn * s * .3, cy - s * .8);
        c.quadraticCurveTo(cx + sgn * s * .9, cy - s * 1.3 + Math.sin(t + k) * 6, cx + sgn * s * .7, cy - s * 1.6);
        c.stroke();
      }
    },
    'beams-searchlight'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + Math.sin(t * .4 + i * 1.4) * .7;
        const x0 = w * (.1 + i * .2), g = c.createLinearGradient(x0, h, x0 + Math.cos(a) * h, h + Math.sin(a) * h);
        g.addColorStop(0, 'rgba(235,195,105,.28)'); g.addColorStop(1, 'rgba(235,195,105,0)');
        c.beginPath(); c.moveTo(x0, h);
        c.lineTo(x0 + Math.cos(a + .09) * h * 1.3, h + Math.sin(a + .09) * h * 1.3);
        c.lineTo(x0 + Math.cos(a - .09) * h * 1.3, h + Math.sin(a - .09) * h * 1.3);
        c.closePath(); c.fillStyle = g; c.fill();
      }
      c.fillStyle = 'rgba(15,38,102,.9)'; c.fillRect(0, h * .93, w, h * .07);
    },
    'risograph'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) {
        c.fillStyle = ['rgba(233,134,100,.35)', 'rgba(33,70,179,.35)', 'rgba(235,195,105,.35)'][i];
        c.beginPath(); c.arc(w * .5 + (i - 1) * 40 + Math.sin(t * .5 + i) * 8, h * .5 + (i - 1) * 22, Math.min(w, h) * .28, 0, Math.PI * 2); c.fill();
      }
    },
    'chalkboard'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        const y = h * (i + .5) / 26, x = (i % 3 === 0 ? w * .5 : 0) + (i % 2 ? 0 : w * .1);
        c.setLineDash([8 + (i % 4) * 3, 6]);
        line(c, x, y, w - w * .08, y + Math.sin(t * .6 + i) * 4, 'rgba(250,247,240,.4)', 1.2);
      }
      c.setLineDash([]);
      dot(c, w * .2 + Math.sin(t) * 30, h * .5 + Math.cos(t * .7) * 40, 5, 'rgba(255,253,248,.8)');
    },
    'mesh-gradient'(c, w, h, t) {
      c.fillStyle = '#F1EADC'; c.fillRect(0, 0, w, h);
      const stops = ['#2146B3', '#E98664', '#BCC9B0', '#E98664'];
      for (let i = 0; i < 4; i++) {
        const x = w * (.5 + .4 * Math.sin(t * .22 + i * 1.8)), y = h * (.5 + .35 * Math.cos(t * .18 + i * 2.4));
        const g = c.createRadialGradient(x, y, 0, x, y, Math.min(w, h) * .55);
        g.addColorStop(0, stops[i]); g.addColorStop(1, 'rgba(255,253,248,0)');
        c.globalAlpha = .3; c.fillStyle = g; c.fillRect(0, 0, w, h);
      }
      c.globalAlpha = 1;
    },
    'neon-frame'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      c.shadowBlur = 22; c.shadowColor = '#EBC369';
      const m = 40 + Math.sin(t) * 6;
      c.strokeStyle = '#EBC369'; c.lineWidth = 2; c.strokeRect(m, m, w - 2 * m, h - 2 * m);
      c.shadowBlur = 12; c.strokeStyle = 'rgba(250,247,240,.7)'; c.lineWidth = 1; c.strokeRect(m + 14, m + 14, w - 2 * m - 28, h - 2 * m - 28);
      c.shadowBlur = 0;
      dot(c, w / 2, h / 2, 3, '#FAF7F0');
    },
    'confetti-drop'(c, w, h, t) {
      c.fillStyle = '#F6EFE2'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 110; i++) {
        const x = (hash(i) * w + Math.sin(t + i) * 30 + t * 16) % w;
        const y = (hash(i + 20) * h + t * (40 + hash(i) * 90)) % h;
        c.save(); c.translate(x, y); c.rotate(t * (1 + hash(i + 3)) + i);
        c.fillStyle = ['#2146B3', '#24231F', '#E98664', '#BCC9B0', '#E98664'][i % 5];
        c.globalAlpha = .8; c.fillRect(-5, -2.5, 10, 5); c.restore();
      }
      c.globalAlpha = 1;
    },
    'polka-drift'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const s = 38, off = (t * 12) % s;
      for (let y = -s; y < h + s; y += s) for (let x = -s; x < w + s; x += s) {
        const ox = (Math.round(y / s) & 1 ? s / 2 : 0) + off;
        const r = 4 + 4 * (.5 + .5 * Math.sin(t * 1.5 + x * .01 + y * .01));
        dot(c, x + ox, y, r, (Math.round(x / s) + Math.round(y / s)) % 5 === 0 ? BLUE : INK);
      }
    },
    'diagonal-stripes'(c, w, h, t) {
      c.fillStyle = '#F6EFE2'; c.fillRect(0, 0, w, h);
      c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 4);
      for (let i = -30; i < 30; i++) {
        const x = i * 34 + (t * 20 % 34);
        c.fillStyle = i % 5 === 0 ? BLUE : i % 3 === 0 ? INK : 'rgba(36,35,31,.15)';
        c.globalAlpha = i % 3 === 0 ? .7 : .9;
        c.fillRect(x, -w, 16, w * 2);
      }
      c.restore(); c.globalAlpha = 1;
    },
    'chevron-pulse'(c, w, h, t) {
      c.fillStyle = DEEP; c.fillRect(0, 0, w, h);
      const rows = 14, off = (t * 40) % 80;
      for (let r = 0; r < rows; r++) {
        c.beginPath();
        for (let x = 0; x <= w; x += 20) {
          const y = r * h / rows + off + ((x / 20) & 1 ? 18 : -18);
          x ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.strokeStyle = r % 3 === 0 ? '#EBC369' : 'rgba(250,247,240,.35)'; c.lineWidth = 1.6; c.stroke();
      }
    },
    'pebble-field'(c, w, h, t) {
      c.fillStyle = '#E8DECB'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        const x = hash(i) * w, y = hash(i + 16) * h;
        const rx = 10 + hash(i + 4) * 26, ry = 8 + hash(i + 7) * 18;
        c.beginPath(); c.ellipse(x, y, rx * (1 + .03 * Math.sin(t + i)), ry, hash(i + 9) * Math.PI, 0, Math.PI * 2);
        c.fillStyle = i % 7 === 0 ? 'rgba(33,70,179,.5)' : 'rgba(36,35,31,.14)'; c.fill();
        c.strokeStyle = 'rgba(36,35,31,.25)'; c.lineWidth = 1; c.stroke();
      }
    },
    'weave-lines'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const s = 30;
      for (let r = 0; r < h / s; r++) for (let q = 0; q < w / s; q++) {
        const x = q * s, y = r * s, horiz = (q + r) & 1;
        const k = 1 + .5 * Math.sin(t * 1.4 + q * .3 + r * .3);
        c.strokeStyle = (q + r) % 6 === 0 ? BLUE : INK; c.globalAlpha = .55; c.lineWidth = 2;
        c.beginPath();
        if (horiz) { for (let u = 4; u < s - 4; u += 3) { c.moveTo(x + u, y + 4); c.lineTo(x + u + 2 * k, y + s - 4); } }
        else { for (let u = 4; u < s - 4; u += 3) { c.moveTo(x + 4, y + u); c.lineTo(x + s - 4, y + u + 2 * k); } }
        c.stroke();
      }
      c.globalAlpha = 1;
    },
    'stipple-cloud'(c, w, h, t) {
      c.fillStyle = '#F6EFE2'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        const a = hash(i) * Math.PI * 2, r = Math.pow(hash(i + 3), .6) * Math.min(w, h) * .42;
        const x = w / 2 + Math.cos(a + t * .1) * r * 1.5, y = h / 2 + Math.sin(a + t * .1) * r;
        dot(c, x, y, .8 + hash(i + 5) * 1.4, i % 17 === 0 ? BLUE : 'rgba(36,35,31,.5)');
      }
    },
    'brush-scribble'(c, w, h, t) {
      c.fillStyle = '#F6EFE2'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 10; i++) {
        const y = h * (.1 + i * .09);
        c.setLineDash([14, 8]); c.beginPath();
        for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x * .03 + i * 3 + t * 1.2) * 10);
        c.strokeStyle = i % 3 === 0 ? BLUE : INK; c.globalAlpha = .55; c.lineWidth = 2; c.stroke();
      }
      c.setLineDash([]); c.globalAlpha = 1;
    },
    'dash-rain'(c, w, h, t) {
      c.fillStyle = '#F0F4EB'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 80; i++) {
        const x = hash(i) * w, len = 20 + hash(i) * 40;
        const y = (hash(i + 9) * h + t * (160 + hash(i) * 200)) % (h + 120) - 60;
        c.fillStyle = i % 6 === 0 ? BLUE : 'rgba(36,35,31,.35)';
        c.fillRect(x, y, 1.4, len);
      }
    },
    'zigzag-lines'(c, w, h, t) {
      c.fillStyle = NIGHT; c.fillRect(0, 0, w, h);
      for (let r = 0; r < 12; r++) {
        c.beginPath();
        for (let x = 0; x <= w; x += 16) c.lineTo(x, r * h / 12 + ((x / 16) & 1 ? 1 : -1) * (10 + 4 * Math.sin(t * 1.4 + r)));
        c.strokeStyle = r % 4 === 0 ? '#EBC369' : 'rgba(250,247,240,.3)'; c.lineWidth = 1.4; c.stroke();
      }
    },
    'spiral-dots'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      for (let i = 0; i < 220; i++) {
        const a = i * .32 + t * .4, r = i * Math.min(w, h) * .0026;
        dot(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1 + (i % 4) * .9, i % 9 === 0 ? BLUE : INK);
      }
    },
    'braille-dots'(c, w, h, t) {
      c.fillStyle = '#F6EFE2'; c.fillRect(0, 0, w, h);
      const cw = 18, ch = 28;
      const pats = [0x15, 0x2A, 0x1F, 0x0C, 0x33, 0x0A];
      for (let r = 0; r < h / ch + 1; r++) for (let q = 0; q < w / cw + 1; q++) {
        const p = pats[(q + r * 3 + Math.floor(t * 2)) % pats.length];
        for (let k = 0; k < 6; k++) if (p & (1 << k)) {
          const dx = (k % 2) * cw * .3, dy = ((k / 2) | 0) * ch * .3;
          dot(c, q * cw + 4 + dx, r * ch + 5 + dy, 2.2, (q + r) % 7 === 0 ? BLUE : 'rgba(36,35,31,.55)');
        }
      }
    },
    'horizon-sun'(c, w, h, t) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0F2666'); g.addColorStop(.55, '#17368C'); g.addColorStop(1, '#D0A54A');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h * .5, R = Math.min(w, h) * .26;
      c.save(); c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.clip();
      for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#EBC369' : '#E98664'; c.fillRect(cx - R, cy - R + i * R / 6, R * 2, R / 8); }
      c.restore();
      for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(15,38,102,' + (.25 + i * .1) + ')'; c.fillRect(0, cy + R * .2 + i * R * .12, w, R * .06); }
      c.fillStyle = '#0F2666'; c.fillRect(0, h * .84, w, h * .16);
      for (let i = 0; i < 40; i++) dot(c, hash(i) * w, hash(i + 4) * h * .42, .8, 'rgba(255,253,248,.6)');
    },
    'paper-cut'(c, w, h, t) {
      c.fillStyle = '#F1EADC'; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 5; k++) {
        c.beginPath(); c.moveTo(0, h);
        const base = h * (.45 + k * .11);
        for (let x = 0; x <= w; x += 10) c.lineTo(x, base + Math.sin(x * .008 + k * 1.2 + t * .15) * h * .07);
        c.lineTo(w, h); c.closePath();
        c.fillStyle = `rgba(36,35,31,${.08 + k * .13})`; c.fill();
        c.strokeStyle = 'rgba(255,253,248,.5)'; c.lineWidth = 1; c.stroke();
      }
    },
    'light-shafts'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) {
        const x = w * (.1 + i * .13) + Math.sin(t * .25 + i) * 30;
        const g = c.createLinearGradient(x, 0, x + h * .35, h);
        g.addColorStop(0, 'rgba(235,195,105,.22)'); g.addColorStop(1, 'rgba(235,195,105,0)');
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 40, 0); c.lineTo(x + 40 + h * .35, h); c.lineTo(x + h * .35, h); c.closePath();
        c.fillStyle = g; c.fill();
      }
    },
    'parallax-bars'(c, w, h, t) {
      c.fillStyle = '#F6EFE2'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) {
        const ww = 30 + hash(i) * 70;
        const x = ((hash(i + 6) * w + t * (20 + i * 14) * (i % 2 ? 1 : -1)) % (w + 200) + w + 200) % (w + 200) - 100;
        c.fillStyle = i % 4 === 0 ? BLUE : `rgba(36,35,31,${.07 + i * .02})`;
        c.fillRect(x, 0, ww, h);
      }
    },
    'ink-wash-bands'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 5; k++) {
        const y = h * (.2 + k * .14) + Math.sin(t * .4 + k) * 14;
        const g = c.createLinearGradient(0, y - 40, 0, y + 40);
        const col = k % 2 ? '33,70,179' : '36,35,31';
        g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.5, `rgba(${col},.3)`); g.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = g; c.fillRect(0, y - 40, w, 80);
      }
    },
    'dot-grid-pulse'(c, w, h, t) {
      c.fillStyle = '#F0F4EB'; c.fillRect(0, 0, w, h);
      const s = 36;
      for (let y = s / 2; y < h; y += s) for (let x = s / 2; x < w; x += s) {
        const k = Math.sin(t * 1.2 + x * .01 + y * .015);
        dot(c, x, y, 2 + k * 2, k > .5 ? BLUE : 'rgba(36,35,31,.5)');
      }
    },
    'square-spiral'(c, w, h, t) {
      c.fillStyle = NIGHT; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      c.beginPath();
      for (let i = 0; i < 260; i++) {
        const a = i * .24 + t * .5, r = 4 + i * 2.4;
        const s = Math.sin(a) > 0 ? 1 : -1;
        const x = cx + Math.round(Math.cos(a) * r / 14) * 14, y = cy + Math.round(Math.sin(a) * r / 14) * 14;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.strokeStyle = '#EBC369'; c.lineWidth = 1.4; c.stroke();
    },
    'cross-stitch'(c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const s = 24;
      for (let r = 0; r < h / s; r++) for (let q = 0; q < w / s; q++) {
        const v = Math.sin(q * .4 + t * 1.2) + Math.cos(r * .5 - t);
        if (v > .4) { c.strokeStyle = v > 1.3 ? BLUE : 'rgba(36,35,31,.45)'; c.lineWidth = 2; line(c, q * s + 4, r * s + 4, q * s + s - 4, r * s + s - 4, c.strokeStyle, 2); line(c, q * s + s - 4, r * s + 4, q * s + 4, r * s + s - 4, c.strokeStyle, 2); }
      }
    },
    'window-blinds'(c, w, h, t) {
      c.fillStyle = '#EEF2FF'; c.fillRect(0, 0, w, h);
      const n = 26;
      for (let i = 0; i < n; i++) {
        const y = i * h / n, tilt = Math.sin(t * .9 + i * .5) * 4;
        c.fillStyle = i % 2 ? 'rgba(36,35,31,.12)' : 'rgba(36,35,31,.04)';
        c.fillRect(0, y, w, h / n - 4 + tilt);
        line(c, 0, y + h / n - 3 + tilt, w, y + h / n - 3 + tilt, 'rgba(36,35,31,.3)', 1);
      }
      const g = c.createLinearGradient(w * .6, 0, w, 0); g.addColorStop(0, 'rgba(33,70,179,0)'); g.addColorStop(1, 'rgba(33,70,179,.25)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    },
    'cup-rings'(c, w, h, t) {
      c.fillStyle = '#F1EADC'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) {
        c.beginPath(); c.ellipse(w * hash(i), h * hash(i + 4), 60 + i * 6, 40 + i * 4, t * .1 + i, 0, Math.PI * 2);
        c.strokeStyle = i % 4 === 0 ? BLUE : 'rgba(36,35,31,.18)'; c.globalAlpha = .5; c.lineWidth = 1.4; c.stroke();
      }
      c.globalAlpha = 1;
    },
    'scan-blocks'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      const s = 18, y = Math.floor(t * 400) % h;
      for (let yy = 0; yy < h; yy += s) for (let x = 0; x < w; x += s) {
        const d = Math.abs(yy - y) / 90;
        c.fillStyle = d < 1 ? `rgba(235,195,105,${.45 - d * .4})` : 'rgba(250,247,240,.07)';
        c.fillRect(x, yy, s - 2, s - 2);
      }
    },
    'glyph-rain'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      c.font = '13px ui-monospace, monospace';
      for (let x = 14; x < w; x += 20) {
        const sp = (t * (40 + hash(x) * 80)) % (h + 200);
        for (let k = 0; k < 7; k++) {
          const y = sp - k * 16;
          if (y < 0 || y > h) continue;
          c.fillStyle = `rgba(188,201,176,${(1 - k / 7) * .8})`;
          c.fillText(String.fromCharCode(65 + ((x + k * 7 + (t * 6 | 0)) % 26)), x, y);
        }
      }
    },
    'orbit-moons'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, s = Math.min(w, h);
      for (let i = 1; i <= 6; i++) {
        const R = s * .06 * i;
        c.beginPath(); c.ellipse(cx, cy, R, R * .42, 0, 0, Math.PI * 2);
        c.strokeStyle = 'rgba(235,195,105,.3)'; c.lineWidth = 1; c.stroke();
        const a = t * (1 - i * .1) + i;
        dot(c, cx + Math.cos(a) * R, cy + Math.sin(a) * R * .42, 3 + (i % 2), i % 3 ? '#FAF7F0' : '#EBC369');
      }
      dot(c, cx, cy, 7, '#FAF7F0');
    },
    'floating-screens'(c, w, h, t) {
      c.fillStyle = '#F1EADC'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) {
        const x = w * (.15 + .12 * i) + Math.sin(t * .4 + i) * 14;
        const y = h * .5 + Math.cos(t * .3 + i * 1.4) * h * .14;
        const s = 46 + (i % 3) * 18;
        c.fillStyle = i % 3 === 0 ? BLUE : PAPER; c.strokeStyle = INK; c.lineWidth = 1;
        c.fillRect(x - s / 2, y - s * .34, s, s * .68); c.strokeRect(x - s / 2, y - s * .34, s, s * .68);
        c.fillStyle = i % 3 === 0 ? PAPER : 'rgba(36,35,31,.25)';
        c.fillRect(x - s * .34, y - s * .18, s * .68, s * .1); c.fillRect(x - s * .34, y - s * .02, s * .4, s * .08);
      }
    },
    'marquee-bulbs'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      const pts = [];
      for (let x = 20; x < w; x += 34) { pts.push([x, 26]); pts.push([x, h - 26]); }
      for (let y = 60; y < h - 40; y += 34) { pts.push([20, y]); pts.push([w - 20, y]); }
      pts.forEach(([x, y], i) => {
        const on = (i + Math.floor(t * 6)) % 3 === 0;
        dot(c, x, y, 5, on ? '#EBC369' : 'rgba(235,195,105,.2)');
      });
      c.fillStyle = 'rgba(235,195,105,.06)'; c.fillRect(40, 46, w - 80, h - 92);
    },
    'card-suit' (c, w, h, t) {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
      const s = Math.min(w, h) * .12;
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
        const x = w * (.1 + i * .2), y = h * (.2 + j * .3), flip = (i + j + (t * .5 | 0)) % 2;
        c.save(); c.translate(x, y); c.scale(1, flip ? -1 : 1);
        c.beginPath(); c.moveTo(0, s * .4); c.bezierCurveTo(s * .9, -s * .2, s * .5, -s * .8, 0, -s * .4); c.bezierCurveTo(-s * .5, -s * .8, -s * .9, -s * .2, 0, s * .4); c.fill();
        c.fillStyle = flip ? BLUE : INK; c.fill(); c.restore();
      }
    },
    'trellis-garden'(c, w, h, t) {
      c.fillStyle = '#F1EADC'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(23,54,140,.5)'; c.lineWidth = 2;
      for (let x = -h; x < w; x += 46) { line(c, x, 0, x + h * .55, h, 'rgba(23,54,140,.4)', 2); line(c, x + h * .55, 0, x, h, 'rgba(23,54,140,.4)', 2); }
      for (let i = 0; i < 70; i++) {
        const x = hash(i) * w, y = hash(i + 8) * h + Math.sin(t * .8 + i) * 6;
        dot(c, x, y, 2 + hash(i + 3) * 2, i % 9 === 0 ? BLUE : 'rgba(23,54,140,.7)');
      }
    },
    'city-skyline'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(235,195,105,.9)'; c.beginPath(); c.arc(w * .75, h * .3, Math.min(w, h) * .07, 0, Math.PI * 2); c.fill();
      let x = 0, i = 0;
      while (x < w) {
        const bw = 30 + hash(i) * 50, bh = h * (.2 + hash(i + 4) * .45);
        c.fillStyle = '#0F2666'; c.fillRect(x, h - bh, bw, bh);
        for (let k = 0; k < 6; k++) if (hash(i * 9 + k) > .55) { c.fillStyle = `rgba(235,195,105,${.4 + .4 * Math.abs(Math.sin(t + k + i))})`; c.fillRect(x + 6 + (k % 3) * (bw / 4), h - bh + 10 + ((k / 3) | 0) * (bh * .4), 5, 7); }
        x += bw + 3; i++;
      }
    },
    'bubble-columns'(c, w, h, t) {
      c.fillStyle = '#F0F4EB'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        const x = Math.round(hash(i) * w / 40) * 40 + Math.sin(t * .6 + i) * 6;
        const y = (hash(i + 5) * h - t * (30 + hash(i) * 60) + h * 2) % h;
        c.beginPath(); c.arc(x, y, 4 + hash(i + 2) * 14, 0, Math.PI * 2);
        c.strokeStyle = i % 7 === 0 ? BLUE : 'rgba(23,54,140,.35)'; c.lineWidth = 1.2; c.stroke();
      }
    },
    'ruler-circle'(c, w, h, t) {
      c.fillStyle = '#0F2666'; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .32;
      c.strokeStyle = 'rgba(235,195,105,.3)'; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
      for (let i = 0; i < 72; i++) {
        const a = i / 72 * Math.PI * 2 + t * .12, big = i % 6 === 0;
        line(c, cx + Math.cos(a) * R, cy + Math.sin(a) * R, cx + Math.cos(a) * (R + (big ? 16 : 7)), cy + Math.sin(a) * (R + (big ? 16 : 7)), big ? '#EBC369' : 'rgba(250,247,240,.55)', big ? 2 : 1);
      }
      const a = t * .8; line(c, cx, cy, cx + Math.cos(a) * R * .9, cy + Math.sin(a) * R * .9, '#FAF7F0', 2);
      dot(c, cx, cy, 4, '#FAF7F0');
    },
    'isometric-cubes'(c, w, h, t) {
      c.fillStyle = '#F0F4EB'; c.fillRect(0, 0, w, h);
      const s = 26;
      for (let r = 0; r < h / (s * .87) + 2; r++) for (let q = -1; q < w / (s * 1.73) + 2; q++) {
        const x = q * s * 1.73 + (r & 1) * s * .87, y = r * s * .87 + Math.sin(t * 1.2 + q * .4 + r * .3) * 4;
        c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * .87, y - s * .5); c.lineTo(x, y); c.lineTo(x - s * .87, y - s * .5); c.closePath();
        c.fillStyle = (q + r) % 4 ? 'rgba(36,35,31,.12)' : BLUE; c.fill();
        c.beginPath(); c.moveTo(x - s * .87, y - s * .5); c.lineTo(x, y); c.lineTo(x, y + s); c.lineTo(x - s * .87, y + s * .5); c.closePath();
        c.fillStyle = 'rgba(36,35,31,.25)'; c.fill();
        c.beginPath(); c.moveTo(x + s * .87, y - s * .5); c.lineTo(x, y); c.lineTo(x, y + s); c.lineTo(x + s * .87, y + s * .5); c.closePath();
        c.fillStyle = 'rgba(36,35,31,.08)'; c.fill();
      }
    }
  };

  const STYLES = Object.keys(P);

export const PapergridStyles = { names: STYLES, painters: P };
