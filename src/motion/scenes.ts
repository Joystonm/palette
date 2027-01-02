// @ts-nocheck
import { PapergridStyles as STYLES } from "./styles-xl";
/* Papergrid Motion Kit — top-tier procedural backgrounds (canvas 2D + WebGL). MIT. */

  const INK = '#24231F';
  const PAPER = '#FAF7F0';
  const ACCENT = '#2146B3';

  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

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

  /* ---------- WebGL perspective grid (background-grid-webgl) ---------- */
  function createGridGL(canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const vs = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
    const fs = `precision highp float;
      uniform vec2 R; uniform float T;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){
        vec2 uv = gl_FragCoord.xy / R;
        vec2 p = uv * 2.0 - 1.0; p.x *= R.x / R.y;
        float hz = 0.16;
        vec3 col = vec3(0.949, 0.933, 0.886);
        if (p.y > hz) {
          float z = 1.0 / (p.y - hz);
          float gz = z * 0.85 + T * 0.4;
          float gx = p.x * z * 1.6;
          float lx = abs(fract(gx * 2.4) - 0.5);
          float lz = abs(fract(gz * 1.3) - 0.5);
          float line = step(lx, 0.012) + step(lz, 0.016);
          float fade = smoothstep(1.45, 0.1, z);
          col = mix(col, vec3(0.071, 0.075, 0.059), clamp(line, 0.0, 1.0) * fade * 0.68);
          col = mix(col, vec3(0.88, 0.85, 0.78), smoothstep(0.15, 1.6, z) * 0.45);
          float glow = smoothstep(0.75, 0.0, abs(p.y - hz)) * 0.5;
          col = mix(col, vec3(0.122, 0.369, 1.0), glow * 0.25);
        } else {
          float sky = smoothstep(-1.0, hz, p.y);
          col = mix(vec3(0.92, 0.9, 0.85), vec3(0.96, 0.94, 0.9), sky);
          col = mix(col, vec3(0.122, 0.369, 1.0), smoothstep(0.55, 0.25, abs(p.y - hz - 0.35)) * 0.06);
        }
        // dust / haze field at three depths
        vec2 g = fract(uv * vec2(9.0, 5.0) + vec2(T * 0.03, -T * 0.02));
        float d = h(floor(g * 32.0) + floor(T * 0.4));
        float dust = step(0.985, d) * smoothstep(0.4, 0.0, length(uv - 0.5));
        col += dust * 0.12;
        col += (h(gl_FragCoord.xy + fract(T)) - 0.5) * 0.02;
        gl_FragColor = vec4(col, 1.0);
      }`;
    function compile(type, src) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
      return s;
    }
    const v = compile(gl.VERTEX_SHADER, vs), f = compile(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    const prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(prog, 'R'), uT = gl.getUniformLocation(prog, 'T');
    const start = performance.now();
    let raf;
    const loop = (now) => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uR, w, h);
      gl.uniform1f(uT, (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return { stop() { cancelAnimationFrame(raf); } };
  }

  /* ---------- 2D scenes ---------- */
  const S = {
    'paper-dunes'(ctx, w, h, t, m) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#F6EFE2'); g.addColorStop(.55, '#F1EADC'); g.addColorStop(1, '#E8DECB');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // sun disc
      const sx = w * (.72 + m.x * .03), sy = h * .26;
      ctx.beginPath(); ctx.arc(sx, sy, Math.min(w, h) * .14, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(33,70,179,.92)'; ctx.fill();
      ctx.beginPath(); ctx.arc(sx, sy, Math.min(w, h) * .2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(33,70,179,.22)'; ctx.lineWidth = 1.4; ctx.stroke();
      // 4 layered dunes
      for (let k = 0; k < 4; k++) {
        const base = h * (.58 + k * .11);
        ctx.beginPath(); ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 8) {
          const y = base + Math.sin(x * .006 + k * 1.7 + t * (.12 + k * .04)) * (18 + k * 9) + Math.sin(x * .017 - k + t * .2) * 6;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h); ctx.closePath();
        ctx.fillStyle = ['rgba(36,35,31,.14)', 'rgba(36,35,31,.32)', 'rgba(36,35,31,.58)', 'rgba(36,35,31,.9)'][k];
        ctx.fill();
      }
      // dust motes
      for (let i = 0; i < 90; i++) {
        const x = (hash(i) * w + t * (4 + (i % 5) * 1.4) + Math.sin(t * .5 + i) * 10) % w;
        const y = (hash(i + 50) * h * .8 + Math.sin(t * .4 + i * 7) * 14) % (h * .8);
        ctx.beginPath(); ctx.arc(x, y, .6 + (i % 3) * .4, 0, Math.PI * 2);
        ctx.fillStyle = i % 17 === 0 ? ACCENT : 'rgba(36,35,31,.18)'; ctx.fill();
      }
      // horizon hairline + grain
      ctx.fillStyle = 'rgba(36,35,31,.12)'; ctx.fillRect(0, h * .55, w, 1);
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = 'rgba(36,35,31,.035)';
        ctx.fillRect(hash(i + Math.floor(t * 5)) * w, hash(i * 3.3) * h, 1.3, 1.3);
      }
    },
    'rain-glass'(ctx, w, h, t, m) {
      ctx.fillStyle = '#17368C'; ctx.fillRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, 'rgba(33,70,179,.2)'); g.addColorStop(.5, 'rgba(33,70,179,0)'); g.addColorStop(1, 'rgba(250,247,240,.08)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // light shaft
      ctx.save(); ctx.globalAlpha = .09; ctx.fillStyle = PAPER;
      ctx.beginPath(); ctx.moveTo(w * .12, 0); ctx.lineTo(w * .32, 0); ctx.lineTo(w * .5, h); ctx.lineTo(w * .22, h); ctx.closePath(); ctx.fill(); ctx.restore();
      // three rain depths
      for (const [n, sp, len, alpha] of [[90, 380, 20, .14], [70, 560, 34, .22], [45, 820, 56, .34]]) {
        ctx.strokeStyle = `rgba(250,247,240,${alpha})`; ctx.lineWidth = 1;
        for (let i = 0; i < n; i++) {
          const x = hash(i * 7.3) * w + Math.sin(t * .3 + i) * 12;
          const y = ((hash(i * 2.1) * h + t * sp) % (h + len)) - len;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + len); ctx.stroke();
        }
      }
      // puddle rings at the floor
      ctx.strokeStyle = 'rgba(33,70,179,.5)';
      for (let i = 0; i < 6; i++) {
        const c = (t * .5 + i * .27) % 1;
        ctx.globalAlpha = 1 - c;
        ctx.beginPath(); ctx.ellipse(w * (0.15 + hash(i * 3.1) * .7), h * (0.8 + hash(i + 5) * .15), 12 + c * 46, 4 + c * 14, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // soft vignette
      const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .25, w / 2, h / 2, Math.max(w, h) * .72);
      v.addColorStop(0, 'rgba(15,38,102,0)'); v.addColorStop(1, 'rgba(15,38,102,.5)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
    'orbit-atelier'(ctx, w, h, t, m) {
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
      const cx = w * (.5 + m.x * .02), cy = h * .5;
      // soft glow
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * .6);
      g.addColorStop(0, 'rgba(33,70,179,.14)'); g.addColorStop(1, 'rgba(33,70,179,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 1; i <= 9; i++) {
        const r = i * Math.min(w, h) * .052;
        for (let s = 0; s < 4; s++) {
          const a0 = t * (.16 + i * .03) + s * (Math.PI / 2);
          ctx.beginPath(); ctx.arc(cx, cy, r, a0, a0 + Math.PI / 3.8);
          ctx.strokeStyle = i % 3 === 0 ? ACCENT : `rgba(36,35,31,${.16 + .07 * (i % 4)})`;
          ctx.lineWidth = i % 3 === 0 ? 2.4 : 1.2; ctx.stroke();
        }
      }
      // a small satellite dot
      const a = t * .35, rr = Math.min(w, h) * .37;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = ACCENT; ctx.fill();
      // dust
      for (let i = 0; i < 80; i++) {
        const ang = hash(i) * Math.PI * 2 + t * .05 * (i % 3 + 1), rad = hash(i + 99) * Math.min(w, h) * .6;
        ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, .5 + (i % 3) * .3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(36,35,31,.14)'; ctx.fill();
      }
    },
    'ink-bloom'(ctx, w, h, t, m) {
      ctx.fillStyle = '#E8DECB'; ctx.fillRect(0, 0, w, h);
      const blobs = [[.25, .4, ACCENT, .8], [.7, .35, INK, 1.1], [.55, .7, ACCENT, .6], [.15, .75, INK, .9], [.85, .8, ACCENT, .5]];
      blobs.forEach(([bx, by, col, sp], i) => {
        const x = w * bx + Math.sin(t * .13 * sp + i) * w * .06 + m.x * 10;
        const y = h * by + Math.cos(t * .11 * sp + i * 2) * h * .07;
        const r = Math.min(w, h) * (.26 + Math.sin(t * .22 + i) * .03);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const rgb = col === ACCENT ? '33,70,179' : '36,35,31';
        g.addColorStop(0, `rgba(${rgb},${.12 * sp})`); g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      });
      for (let i = 0; i < 26; i++) {
        const c = (t * .06 + i * .13) % 1;
        const x = w * (.15 + hash(i) * .7) + Math.sin(t + i) * 8, y = h * (1 - ((c + hash(i + 2) * .2) % 1)) * 1.05;
        ctx.beginPath(); ctx.arc(x, y, 1.4 + hash(i + 4) * 2.4, 0, Math.PI * 2);
        ctx.strokeStyle = i % 3 ? 'rgba(36,35,31,.35)' : 'rgba(33,70,179,.5)'; ctx.lineWidth = 1; ctx.stroke();
      }
      // hairline grid
      ctx.strokeStyle = 'rgba(36,35,31,.06)';
      for (let x = 0; x < w; x += 44) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    },
    'star-compass'(ctx, w, h, t, m) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0F2666'); g.addColorStop(1, '#17368C');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        const x = hash(i) * w, y = hash(i + 50) * h;
        const tw = .35 + .65 * Math.abs(Math.sin(t * (.4 + hash(i) * 1.2) + i));
        ctx.beginPath(); ctx.arc(x, y, .4 + hash(i + 2) * 1.3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(250,247,240,${.25 + tw * .6})`; ctx.fill();
      }
      // constellation
      ctx.strokeStyle = 'rgba(33,70,179,.65)'; ctx.lineWidth = 1;
      const pts = [[.2,.3],[.35,.22],[.5,.35],[.62,.2],[.75,.32],[.68,.55],[.48,.6],[.3,.55]];
      ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(w * x, h * y) : ctx.moveTo(w * x, h * y)); ctx.closePath(); ctx.stroke();
      pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(w * x, h * y, 2.2, 0, Math.PI * 2); ctx.fillStyle = PAPER; ctx.fill(); });
      // compass ring
      ctx.strokeStyle = 'rgba(250,247,240,.2)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(w * .5, h * .5, Math.min(w, h) * .33, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * .5, h * .1); ctx.lineTo(w * .5, h * .17); ctx.stroke();
    },
    'blueprint-scan'(ctx, w, h, t, m) {
      ctx.fillStyle = '#17368C'; ctx.fillRect(0, 0, w, h);
      const g = ctx.createRadialGradient(w * .5, h * .45, 0, w * .5, h * .45, Math.max(w, h) * .7);
      g.addColorStop(0, 'rgba(72,107,212,.3)'); g.addColorStop(1, 'rgba(15,38,102,.5)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const step = 26;
      ctx.strokeStyle = 'rgba(255,253,248,.12)'; ctx.lineWidth = 1;
      for (let x = 0; x < w; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(255,253,248,.32)';
      for (let x = 0; x < w; x += step * 4) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += step * 4) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      const by = ((t * 130) % (h + 90)) - 45;
      const gr = ctx.createLinearGradient(0, by - 50, 0, by + 50);
      gr.addColorStop(0, 'rgba(255,253,248,0)'); gr.addColorStop(.5, 'rgba(255,253,248,.28)'); gr.addColorStop(1, 'rgba(255,253,248,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, by - 50, w, 100);
      ctx.fillStyle = 'rgba(255,253,248,.95)'; ctx.fillRect(0, by, w, 1.4);
      const cx = w * (.5 + m.x * .02), cy = h * .5;
      ctx.strokeStyle = 'rgba(255,253,248,.8)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, Math.min(w, h) * .18, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 20, cy); ctx.lineTo(cx + 20, cy); ctx.moveTo(cx, cy - 20); ctx.lineTo(cx, cy + 20); ctx.stroke();
    }
  };



  function pickPaint(name) {
    if (STYLES && STYLES.painters[name]) return STYLES.painters[name];
    return S[name] || S['paper-dunes'];
  }

  function render(canvas, name, t = 1.4) {
    const { ctx, w, h } = fit(canvas);
    pickPaint(name)(ctx, w, h, t, { x: 0, y: 0 });
  }

  function create(canvas, name, pointer) {
    if (name === 'grid-webgl') {
      const glScene = createGridGL(canvas);
      if (glScene) return glScene;
      name = 'paper-dunes';
    }
    const paint = pickPaint(name);
    const m = { x: 0, y: 0 }, mTarget = { x: 0, y: 0 };
    if (pointer && pointer.addEventListener) {
      canvas.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        mTarget.x = ((e.clientX - r.left) / r.width - .5) * 2;
        mTarget.y = ((e.clientY - r.top) / r.height - .5) * 2;
      });
    }
    let raf = 0, start = performance.now();
    const loop = (now) => {
      const t = (now - start) / 1000;
      m.x += (mTarget.x - m.x) * .05; m.y += (mTarget.y - m.y) * .05;
      const { ctx, w, h } = fit(canvas);
      paint(ctx, w, h, t, m);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return { stop() { cancelAnimationFrame(raf); }, name };
  }

  const names = ['grid-webgl', ...Object.keys(S), ...(STYLES ? STYLES.names : [])];

export { create, render };
export { names };
