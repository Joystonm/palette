// @ts-nocheck
/* Papergrid Motion Kit — runtime (vanilla, Web Animations API). MIT. */

  const INK = '#12130f';
  const PAPER = '#f2eee2';
  const ACCENT = '#1f5eff';

  function rand(seed) {
    const t = seed * 127.1 + 311.7;
    return Math.abs(Math.sin(t) * 43758.5453) % 1;
  }

  function createRuntime(opts) {
    const { stage, content, data } = opts;
    let cleanup = [];
    let seqTimers = [];

    function pushCleanup(fn) { cleanup.push(fn); }

    function stopVisual() {
      cleanup.forEach((fn) => { try { fn(); } catch (e) {} });
      cleanup = [];
      content.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      content.style.transform = '';
      content.style.clipPath = '';
      content.style.filter = '';
      content.style.opacity = '';
      content.style.transformOrigin = '';
    }

    function stop() {
      seqTimers.forEach((t) => clearTimeout(t));
      seqTimers = [];
      stopVisual();
    }

    function mkEl(tag, styles, html) {
      const el = document.createElement(tag);
      if (styles) Object.assign(el.style, styles);
      if (html !== undefined) el.innerHTML = html;
      return el;
    }

    function addLayer(cls, style) {
      const d = document.createElement('div');
      d.className = cls;
      Object.assign(d.style, { position: 'absolute', inset: '0', pointerEvents: 'none', zIndex: 5 }, style || {});
      stage.appendChild(d);
      pushCleanup(() => d.remove());
      return d;
    }

    function runKeyframes(def, speed = 1, opts = {}) {
      content.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      content.style.transform = '';
      content.style.opacity = '';
      content.style.clipPath = '';
      content.style.filter = '';
      const timing = {
        duration: Math.max(60, def.dur / speed),
        easing: def.easing || 'linear',
        fill: def.loop ? 'none' : 'both',
        iterations: def.loop ? Infinity : 1,
        direction: opts.dir === 'out' ? 'reverse' : 'normal'
      };
      const anim = content.animate(def.keyframes, timing);
      pushCleanup(() => anim.cancel());
      return def.dur / speed;
    }

    /* ---------- text ---------- */
    function playText(def, speed, opts) {
      if (def.kind === 'type') {
        const full = content.textContent;
        const chars = [...full];
        content.textContent = '';
        const spans = chars.map((ch) => {
          const s = document.createElement('span');
          s.textContent = ch === ' ' ? '\u00A0' : ch;
          s.style.visibility = 'hidden';
          content.appendChild(s);
          return s;
        });
        pushCleanup(() => { content.textContent = full; });
        const step = (def.dur / speed) / spans.length;
        spans.forEach((s, i) => { setTimeout(() => { s.style.visibility = 'visible'; }, i * step); });
        return def.dur / speed;
      }

      if (def.kind === 'underline') {
        const bar = document.createElement('i');
        Object.assign(bar.style, {
          position: 'absolute', left: '14%', right: '14%', bottom: '24%', height: '6px',
          background: ACCENT, transformOrigin: 'left center', display: 'block'
        });
        content.appendChild(bar);
        pushCleanup(() => bar.remove());
        const anim = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
          { duration: def.dur / speed, easing: def.easing, fill: 'both' });
        pushCleanup(() => anim.cancel());
        return def.dur / speed;
      }

      if (def.kind === 'stagger') {
        const full = content.textContent;
        const units = def.mode === 'chars' ? [...full] : full.split(/(\s+)/).filter((x) => x.length);
        content.textContent = '';
        const spans = units.map((u) => {
          const s = document.createElement('span');
          s.textContent = u;
          s.style.display = 'inline-block';
          s.style.whiteSpace = 'pre';
          content.appendChild(s);
          return s;
        });
        pushCleanup(() => { content.textContent = full; });
        const stag = (def.stag || 60) / speed;
        spans.forEach((s, i) => {
          const a = s.animate(def.keyframes, {
            duration: Math.max(60, def.dur / speed), delay: i * stag,
            easing: def.easing, fill: 'both', direction: opts.dir === 'out' ? 'reverse' : 'normal'
          });
          pushCleanup(() => a.cancel());
        });
        return def.dur / speed + (spans.length - 1) * stag;
      }

      return runKeyframes(def, speed, opts);
    }

    /* ---------- zoom & shake ---------- */
    function playZoom(def, speed, opts) {
      content.style.transformOrigin = def.origin || 'center center';
      return runKeyframes(def, speed, opts);
    }
    function playShake(def, speed) {
      content.style.transformOrigin = 'center center';
      return runKeyframes(def, speed);
    }

    /* ---------- transitions ---------- */
    function playTransition(def, speed) {
      const dur = def.dur / speed;
      const d = addLayer('mg-transition');
      const anims = [];
      const cover = def.easing || 'cubic-bezier(.65,0,.35,1)';
      const primary = def.tone === 'accent' ? ACCENT : INK;
      const secondary = def.tone === 'accent' ? INK : ACCENT;
      const dir = def.dir || 'left';

      if (def.kind === 'bars') {
        d.style.display = 'flex';
        for (let i = 0; i < def.cols; i++) {
          const bar = document.createElement('i');
          Object.assign(bar.style, {
            flex: '1', background: i % 2 ? secondary : primary, transformOrigin: 'top center',
            transform: 'scaleY(0)', display: 'block'
          });
          d.appendChild(bar);
          const delay = i * (dur * .45 / def.cols);
          anims.push(bar.animate([
            { transform: 'scaleY(0)' }, { transform: 'scaleY(1)', offset: .45 }, { transform: 'scaleY(0)' }
          ], { duration: dur, delay, easing: cover, fill: 'both' }));
        }
      } else if (def.kind === 'sweep') {
        const inMap = {
          left: ['inset(0 100% 0 0)', 'inset(0 0 0 0)', 'inset(0 0 0 100%)'],
          right: ['inset(0 0 0 100%)', 'inset(0 0 0 0)', 'inset(0 100% 0 0)'],
          top: ['inset(100% 0 0 0)', 'inset(0 0 0 0)', 'inset(0 0 100% 0)'],
          bottom: ['inset(0 0 100% 0)', 'inset(0 0 0 0)', 'inset(100% 0 0 0)']
        }[dir] || ['inset(0 100% 0 0)', 'inset(0 0 0 0)', 'inset(0 0 0 100%)'];
        Object.assign(d.style, { background: primary, clipPath: inMap[0] });
        anims.push(d.animate([
          { clipPath: inMap[0] },
          { clipPath: inMap[1], offset: .45 },
          { clipPath: inMap[2] }
        ], { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'grid') {
        d.style.display = 'grid';
        d.style.gridTemplateColumns = `repeat(${def.cols},1fr)`;
        d.style.gridTemplateRows = `repeat(${def.rows},1fr)`;
        const n = def.cols * def.rows;
        for (let i = 0; i < n; i++) {
          const c = document.createElement('i');
          c.style.background = i % 3 === 0 ? secondary : primary;
          c.style.display = 'block';
          c.style.opacity = '0';
          d.appendChild(c);
          const delay = rand(i + 3) * dur * .3;
          anims.push(c.animate([
            { opacity: 0 }, { opacity: 1, offset: .35 }, { opacity: 1, offset: .6 }, { opacity: 0 }
          ], { duration: dur * .75, delay, fill: 'both', easing: 'linear' }));
        }
      } else if (def.kind === 'horizon') {
        const top = document.createElement('i');
        const bot = document.createElement('i');
        for (const piece of [top, bot]) {
          Object.assign(piece.style, { position: 'absolute', left: 0, right: 0, height: '50%', background: primary, display: 'block' });
        }
        top.style.top = '0'; top.style.transformOrigin = 'bottom center';
        bot.style.bottom = '0'; bot.style.transformOrigin = 'top center';
        d.append(top, bot);
        const keys = [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)', offset: .45 }, { transform: 'scaleY(0)' }];
        anims.push(top.animate(keys, { duration: dur, easing: cover, fill: 'both' }));
        anims.push(bot.animate(keys, { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'turn') {
        Object.assign(d.style, { background: primary, transformOrigin: 'left center' });
        stage.style.perspective = '1200px';
        anims.push(d.animate([
          { transform: 'rotateY(-92deg) scaleX(1)', opacity: 0 },
          { transform: 'rotateY(0deg)', offset: .5, opacity: 1 },
          { transform: 'rotateY(90deg)', opacity: 0, transformOrigin: 'right center' }
        ], { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'flash') {
        Object.assign(d.style, { background: def.tone === 'accent' ? ACCENT : PAPER });
        anims.push(d.animate([{ opacity: 0 }, { opacity: .92, offset: .25 }, { opacity: 0 }],
          { duration: dur, easing: 'linear', fill: 'both' }));
      } else if (def.kind === 'diagonal') {
        const map = {
          left: ['polygon(0 0, 0 0, 0 100%, 0 100%)', 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', 'polygon(100% 0, 100% 0, 100% 100%, 100% 100%)'],
          right: ['polygon(100% 0, 100% 0, 100% 100%, 100% 100%)', 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', 'polygon(0 0, 0 0, 0 100%, 0 100%)'],
          top: ['polygon(0 0, 100% 0, 100% 0, 0 0)', 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', 'polygon(0 100%, 100% 100%, 100% 100%, 0 100%)'],
          bottom: ['polygon(0 100%, 100% 100%, 100% 100%, 0 100%)', 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', 'polygon(0 0, 100% 0, 100% 0, 0 0)']
        }[dir] || null;
        Object.assign(d.style, { background: primary, clipPath: map[0] });
        anims.push(d.animate([
          { clipPath: map[0] }, { clipPath: map[1], offset: .45 }, { clipPath: map[2] }
        ], { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'blinds') {
        d.style.display = 'flex';
        d.style.flexDirection = 'column';
        for (let i = 0; i < def.rows; i++) {
          const slat = document.createElement('i');
          Object.assign(slat.style, {
            flex: '1', background: i % 2 ? secondary : primary, transformOrigin: 'left center',
            transform: 'scaleX(0)', display: 'block'
          });
          d.appendChild(slat);
          const delay = i * (dur * .45 / def.rows);
          anims.push(slat.animate([
            { transform: 'scaleX(0)' }, { transform: 'scaleX(1)', offset: .45 }, { transform: 'scaleX(0)' }
          ], { duration: dur, delay, easing: cover, fill: 'both' }));
        }
      } else if (def.kind === 'iris') {
        Object.assign(d.style, { background: primary, clipPath: 'circle(0% at 50% 50%)' });
        anims.push(d.animate([
          { clipPath: 'circle(0% at 50% 50%)' },
          { clipPath: 'circle(75% at 50% 50%)', offset: .45 },
          { clipPath: 'circle(75% at 50% 50%)', offset: .55 },
          { clipPath: 'circle(0% at 50% 50%)' }
        ], { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'slide') {
        const axis = (dir === 'left' || dir === 'right') ? 'X' : 'Y';
        const sign = (dir === 'right' || dir === 'bottom') ? 1 : -1;
        const from = `translate${axis}(${100 * sign}%)`;
        const to = `translate${axis}(${-100 * sign}%)`;
        Object.assign(d.style, { background: primary });
        anims.push(d.animate([
          { transform: from }, { transform: 'translate(0%, 0%)', offset: .45 }, { transform: to }
        ], { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'curtain') {
        const l = document.createElement('i'), r = document.createElement('i');
        for (const p of [l, r]) Object.assign(p.style, { position: 'absolute', top: 0, bottom: 0, width: '50%', background: primary, display: 'block' });
        l.style.left = '0'; l.style.transformOrigin = 'left center';
        r.style.right = '0'; r.style.transformOrigin = 'right center';
        d.append(l, r);
        const keys = [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)', offset: .45 }, { transform: 'scaleX(0)' }];
        anims.push(l.animate(keys, { duration: dur, easing: cover, fill: 'both' }));
        anims.push(r.animate(keys, { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'split') {
        const t = document.createElement('i'), b = document.createElement('i');
        for (const p of [t, b]) Object.assign(p.style, { position: 'absolute', left: 0, right: 0, height: '50%', background: primary, display: 'block' });
        t.style.top = '0'; t.style.transformOrigin = 'bottom center';
        b.style.bottom = '0'; b.style.transformOrigin = 'top center';
        d.append(t, b);
        const keys = [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)', offset: .45 }, { transform: 'scaleY(0)' }];
        anims.push(t.animate(keys, { duration: dur, easing: cover, fill: 'both' }));
        anims.push(b.animate(keys, { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'zoom') {
        Object.assign(d.style, { background: primary, transform: 'scale(0)' });
        anims.push(d.animate([
          { transform: 'scale(0)' }, { transform: 'scale(1)', offset: .45 }, { transform: 'scale(1.5)', opacity: 0 }
        ], { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'diamond') {
        Object.assign(d.style, { background: primary, clipPath: 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)' });
        anims.push(d.animate([
          { clipPath: 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)' },
          { clipPath: 'polygon(50% -10%, 110% 50%, 50% 110%, -10% 50%)', offset: .45 },
          { clipPath: 'polygon(50% 140%, 140% 50%, 50% -40%, -40% 50%)' }
        ], { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'triangle') {
        Object.assign(d.style, { background: primary, clipPath: 'polygon(50% 50%, 50% 50%, 50% 50%)' });
        anims.push(d.animate([
          { clipPath: 'polygon(50% 50%, 50% 50%, 50% 50%)' },
          { clipPath: 'polygon(50% -40%, 140% 120%, -40% 120%)', offset: .45 },
          { clipPath: 'polygon(50% 160%, 160% 160%, 160% -120%)' }
        ], { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'dip') {
        Object.assign(d.style, { background: def.tone === 'white' ? PAPER : INK });
        anims.push(d.animate([{ opacity: 0 }, { opacity: 1, offset: .42 }, { opacity: 1, offset: .58 }, { opacity: 0 }],
          { duration: dur, easing: 'linear', fill: 'both' }));
      } else if (def.kind === 'glitch') {
        const n = def.slices || 8;
        for (let i = 0; i < n; i++) {
          const sl = document.createElement('i');
          Object.assign(sl.style, {
            position: 'absolute', left: 0, right: 0, top: (i / n * 100) + '%', height: (100 / n) + '%',
            background: i % 3 === 0 ? secondary : primary, display: 'block'
          });
          d.appendChild(sl);
          const dx = (rand(i + 5) - .5) * 40, dx2 = (rand(i + 9) - .5) * 26;
          anims.push(sl.animate([
            { transform: 'translateX(0)', opacity: 0 },
            { transform: `translateX(${dx}%)`, opacity: 1, offset: .3 },
            { transform: `translateX(${dx2}%)`, opacity: 1, offset: .6 },
            { transform: 'translateX(0)', opacity: 0 }
          ], { duration: dur, easing: 'linear', fill: 'both' }));
        }
      } else if (def.kind === 'scan') {
        Object.assign(d.style, { background: primary });
        const line = document.createElement('i');
        Object.assign(line.style, { position: 'absolute', top: 0, bottom: 0, width: '6%', background: secondary, display: 'block', left: '-6%' });
        d.appendChild(line);
        anims.push(line.animate([{ left: '-6%' }, { left: '100%' }], { duration: dur * .55, easing: 'linear', fill: 'both' }));
        anims.push(d.animate([{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .5 }, { opacity: 0 }],
          { duration: dur, easing: 'linear', fill: 'both' }));
      } else if (def.kind === 'stripe') {
        Object.assign(d.style, {
          background: `repeating-linear-gradient(115deg, ${primary} 0 10%, ${secondary} 10% 20%)`,
          backgroundSize: '220% 100%', backgroundPosition: '100% 0'
        });
        anims.push(d.animate([
          { backgroundPosition: '100% 0', opacity: 0 },
          { backgroundPosition: '55% 0', opacity: 1, offset: .45 },
          { backgroundPosition: '0% 0', opacity: 0 }
        ], { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'corner') {
        Object.assign(d.style, { background: primary, clipPath: 'polygon(0 0, 0 0, 0 0)' });
        anims.push(d.animate([
          { clipPath: 'polygon(0 0, 0 0, 0 0)' },
          { clipPath: 'polygon(0 0, 100% 0, 0 100%)', offset: .3 },
          { clipPath: 'polygon(0 0, 200% 0, 0 200%)', offset: .5 },
          { clipPath: 'polygon(100% 100%, 100% 100%, 100% 100%)', offset: 1 }
        ], { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'vignette') {
        Object.assign(d.style, { background: `radial-gradient(circle at 50% 50%, transparent 20%, ${primary} 70%)` });
        anims.push(d.animate([{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .55 }, { opacity: 0 }],
          { duration: dur, easing: 'linear', fill: 'both' }));
      } else if (def.kind === 'flip') {
        Object.assign(d.style, { background: primary, transformOrigin: 'center center' });
        stage.style.perspective = '1200px';
        anims.push(d.animate([
          { transform: 'rotateX(90deg)', opacity: 0 },
          { transform: 'rotateX(0deg)', opacity: 1, offset: .45 },
          { transform: 'rotateX(-90deg)', opacity: 0 }
        ], { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'door') {
        const l = document.createElement('i'), r = document.createElement('i');
        for (const p of [l, r]) Object.assign(p.style, { position: 'absolute', top: 0, bottom: 0, width: '50%', background: primary, display: 'block' });
        l.style.left = '0'; l.style.transformOrigin = 'right center';
        r.style.right = '0'; r.style.transformOrigin = 'left center';
        d.append(l, r);
        const keys = [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)', offset: .45 }, { transform: 'scaleX(0)' }];
        anims.push(l.animate(keys, { duration: dur, easing: cover, fill: 'both' }));
        anims.push(r.animate(keys, { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'blocks') {
        const cols = def.cols || 6, rows = def.rows || 4, from = def.dir || 'top';
        for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
          const c = document.createElement('i');
          const cell = 100 / cols, cellH = 100 / rows;
          let tx = 0, ty = 0;
          if (from === 'top') ty = -110; else if (from === 'bottom') ty = 110; else if (from === 'left') tx = -110; else tx = 110;
          Object.assign(c.style, {
            position: 'absolute', left: col * cell + '%', top: row * cellH + '%', width: cell + '%', height: cellH + '%',
            background: (row + col) % 3 === 0 ? secondary : primary, display: 'block',
            transform: `translate(${tx}%, ${ty}%)`
          });
          d.appendChild(c);
          const delay = (from === 'left' || from === 'right' ? col : row) * dur * .06 + (col + row) * dur * .02;
          anims.push(c.animate([
            { transform: `translate(${tx}%, ${ty}%)` },
            { transform: 'translate(0%, 0%)', offset: .42 },
            { transform: `translate(${-tx}%, ${-ty}%)` }
          ], { duration: dur, delay, easing: cover, fill: 'both' }));
        }
      } else if (def.kind === 'tiles') {
        const cols = def.cols || 8, rows = def.rows || 5;
        for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
          const c = document.createElement('i');
          Object.assign(c.style, {
            position: 'absolute', left: (col * 100 / cols) + '%', top: (row * 100 / rows) + '%',
            width: (100 / cols) + '%', height: (100 / rows) + '%',
            background: (row + col) % 4 === 0 ? secondary : primary, display: 'block', opacity: 0
          });
          d.appendChild(c);
          const delay = rand(col * 7 + row * 13) * dur * .3;
          anims.push(c.animate([{ opacity: 0 }, { opacity: 1, offset: .4 }, { opacity: 1, offset: .6 }, { opacity: 0 }],
            { duration: dur * .7, delay, fill: 'both', easing: 'linear' }));
        }
      } else if (def.kind === 'squares') {
        const n = def.cols || 5;
        d.style.display = 'flex';
        for (let i = 0; i < n; i++) {
          const c = document.createElement('i');
          Object.assign(c.style, { flex: '1', background: i % 2 ? secondary : primary, display: 'block', transform: 'translateY(-110%)' });
          d.appendChild(c);
          const delay = i * dur * .08;
          anims.push(c.animate([
            { transform: 'translateY(-110%)' }, { transform: 'translateY(0%)', offset: .42 }, { transform: 'translateY(110%)' }
          ], { duration: dur, delay, easing: cover, fill: 'both' }));
        }
      } else if (def.kind === 'spin') {
        Object.assign(d.style, { background: primary });
        anims.push(d.animate([
          { transform: 'rotate(0deg) scale(0)', opacity: 0 },
          { transform: 'rotate(90deg) scale(1)', opacity: 1, offset: .45 },
          { transform: 'rotate(180deg) scale(1.5)', opacity: 0 }
        ], { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'orbit') {
        Object.assign(d.style, { background: `conic-gradient(from 0deg, ${primary}, ${secondary}, ${primary})` });
        anims.push(d.animate([
          { transform: 'scale(.3) rotate(0deg)', opacity: 0 },
          { transform: 'scale(1) rotate(160deg)', opacity: 1, offset: .45 },
          { transform: 'scale(1.4) rotate(220deg)', opacity: 0 }
        ], { duration: dur, easing: cover, fill: 'both' }));
      } else if (def.kind === 'shutter') {
        const pieces = [[0,0],[1,0],[0,1],[1,1]];
        for (const [cx, cy] of pieces) {
          const c = document.createElement('i');
          Object.assign(c.style, {
            position: 'absolute', left: cx * 50 + '%', top: cy * 50 + '%', width: '50%', height: '50%',
            background: primary, display: 'block',
            transformOrigin: (cx ? 'left ' : 'right ') + (cy ? 'top ' : 'bottom ')
          });
          d.appendChild(c);
          const axis = def.axis === 'v' ? 'scaleY' : 'scaleX';
          anims.push(c.animate([
            { transform: `${axis}(0)` }, { transform: `${axis}(1)`, offset: .45 }, { transform: `${axis}(0)` }
          ], { duration: dur, easing: cover, fill: 'both' }));
        }
      } else if (def.kind === 'cross') {
        const d1 = document.createElement('i'), d2 = document.createElement('i');
        for (const [el, rot] of [[d1, 45], [d2, -45]]) {
          Object.assign(el.style, { position: 'absolute', left: '50%', top: '50%', width: '220%', height: '100%', background: primary, display: 'block', transformOrigin: 'center center' });
          d.appendChild(el);
          anims.push(el.animate([
            { transform: `translate(-50%, -50%) rotate(${rot}deg) scaleY(0)` },
            { transform: `translate(-50%, -50%) rotate(${rot}deg) scaleY(1)`, offset: .45 },
            { transform: `translate(-50%, -50%) rotate(${rot}deg) scaleY(0)` }
          ], { duration: dur, easing: cover, fill: 'both' }));
        }
      } else if (def.kind === 'lines') {
        const n = def.lines || 14;
        d.style.display = 'flex';
        d.style.flexDirection = def.axis === 'v' ? 'row' : 'column';
        for (let i = 0; i < n; i++) {
          const c = document.createElement('i');
          Object.assign(c.style, { flex: '1', background: i % 3 === 0 ? secondary : primary, display: 'block', transformOrigin: def.axis === 'v' ? 'left center' : 'top center' });
          d.appendChild(c);
          const axis = def.axis === 'v' ? 'scaleX' : 'scaleY';
          anims.push(c.animate([
            { transform: `${axis}(0)` }, { transform: `${axis}(1)`, offset: .45 }, { transform: `${axis}(0)` }
          ], { duration: dur, easing: cover, fill: 'both' }));
        }
      }

      anims.forEach((a) => pushCleanup(() => a.cancel()));
      return dur;
    }

    /* ---------- clicks: screen-recording cursor motion graphics ---------- */
    let clickDemo = null;

    function playClick(def, speed) {
      clickDemo = null;
      const dur = Math.max(500, (def.dur || 1200) / speed);
      const layer = addLayer('mg-click-video', { zIndex: 9 });
      const cur = mkEl('div', { position: 'absolute', left: '0', top: '0', zIndex: 12, pointerEvents: 'none', willChange: 'transform, opacity' });
      cur.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" style="display:block;filter:drop-shadow(0 3px 5px rgba(0,0,0,.3))"><path d="M3.5 2.2l15.4 9.1-7.1 1.3 3.3 6.9-3.1 1.4-3.3-7-5.2 4.1z" fill="#12130f" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/></svg>';
      layer.appendChild(cur);
      const W = layer.clientWidth, H = layer.clientHeight;
      const A = (el, frames, opts) => { const a = el.animate(frames, Object.assign({ duration: dur, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }, opts || {})); pushCleanup(() => a.cancel()); return a; };
      const ripple = (x, y, delay, scale) => {
        const r = mkEl('span', { position: 'absolute', left: x + 'px', top: y + 'px', width: '0px', height: '0px', borderRadius: '50%', border: '2px solid ' + ACCENT, transform: 'translate(-50%,-50%)', pointerEvents: 'none', zIndex: 11 });
        layer.appendChild(r);
        const a = r.animate([{ width: '0px', height: '0px', opacity: .95 }, { width: (72 * (scale || 1)) + 'px', height: (72 * (scale || 1)) + 'px', opacity: 0 }], { duration: Math.min(700, dur * .5), delay: delay || 0, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
        pushCleanup(() => a.cancel());
        return a;
      };
      const at = (x, y) => 'translate(' + (x - 4) + 'px,' + (y - 4) + 'px)';
      const kind = def.kind || 'click';
      const cx = W * .5, cy = H * .5;
      const slideIn = (x, y) => [{ opacity: 0, transform: at(x + 140, y + 110) }, { opacity: 1, transform: at(x + 140, y + 110), offset: .05 }, { opacity: 1, transform: at(x, y), offset: .45 }, { opacity: 1, transform: at(x, y), offset: .86 }, { opacity: 0, transform: at(x, y), offset: 1 }];
      if (kind === 'move') {
        A(cur, [{ opacity: 0, transform: at(W * .18, H * .72) }, { opacity: 1, transform: at(W * .18, H * .72), offset: .08 }, { opacity: 1, transform: at(W * .52, H * .42), offset: .5 }, { opacity: 1, transform: at(W * .76, H * .28), offset: .86 }, { opacity: 0, transform: at(W * .78, H * .28) }]);
      } else if (kind === 'click') {
        A(cur, slideIn(cx, cy));
        ripple(cx, cy, dur * .42, 1);
      } else if (kind === 'dot') {
        A(cur, slideIn(cx, cy));
        const d = mkEl('span', { position: 'absolute', left: cx + 'px', top: cy + 'px', width: '10px', height: '10px', borderRadius: '50%', background: ACCENT, transform: 'translate(-50%,-50%)', zIndex: 11 });
        layer.appendChild(d);
        A(d, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.4)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .42 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(2.4)', offset: .7 }], { duration: dur * .8, delay: dur * .3 });
      } else if (kind === 'double') {
        A(cur, slideIn(cx, cy));
        ripple(cx, cy, dur * .4, 1);
        ripple(cx, cy, dur * .52, .8);
      } else if (kind === 'right') {
        A(cur, slideIn(cx, cy));
        ripple(cx, cy, dur * .4, .8);
        const m = mkEl('div', { position: 'absolute', left: (cx + 14) + 'px', top: (cy + 10) + 'px', padding: '6px', borderRadius: '9px', background: '#fff', border: '1px solid rgba(18,19,15,.14)', boxShadow: '0 14px 30px rgba(18,19,15,.2)', font: '500 12px Inter, sans-serif', color: INK, zIndex: 11 }, 'Copy<br>Paste<br>Delete');
        layer.appendChild(m);
        A(m, [{ opacity: 0, transform: 'scale(.9)', transformOrigin: 'top left' }, { opacity: 1, transform: 'none', offset: .5 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0, offset: 1 }], { duration: dur * .7, delay: dur * .3, easing: 'cubic-bezier(.22,1.2,.36,1)' });
      } else if (kind === 'drag') {
        const card = mkEl('div', { position: 'absolute', left: (cx - 90) + 'px', top: (cy - 50) + 'px', width: '180px', padding: '14px', borderRadius: '12px', background: '#fff', border: '1px solid rgba(18,19,15,.14)', boxShadow: '0 16px 34px rgba(18,19,15,.18)', font: '500 13px Inter, sans-serif', color: INK, zIndex: 8 }, 'Drag me');
        layer.appendChild(card);
        A(card, [{ opacity: 0, transform: 'none' }, { opacity: 1, transform: 'none', offset: .1 }, { opacity: 1, transform: 'translate(120px,-40px) rotate(2deg)', offset: .55 }, { opacity: 1, transform: 'translate(150px,-14px)', offset: .78 }, { opacity: 0, transform: 'translate(150px,-14px)' }]);
        A(cur, [{ opacity: 0, transform: at(cx - 30, cy - 8) }, { opacity: 1, transform: at(cx - 30, cy - 8), offset: .08 }, { opacity: 1, transform: at(cx - 30, cy - 8), offset: .22 }, { opacity: 1, transform: at(cx + 90, cy - 48), offset: .55 }, { opacity: 1, transform: at(cx + 120, cy - 22), offset: .78 }, { opacity: 0, transform: at(cx + 120, cy - 22) }]);
      } else if (kind === 'scroll') {
        const bar = mkEl('div', { position: 'absolute', left: (cx - 110) + 'px', top: (cy - 80) + 'px', width: '220px', height: '160px', borderRadius: '12px', background: '#fff', border: '1px solid rgba(18,19,15,.14)', overflow: 'hidden', zIndex: 8 },
          '<div style="padding:14px;font:400 12px/1.6 Inter,sans-serif;color:rgba(18,19,15,.55)">' + Array(9).fill('Scrollable content line').join('<br>') + '</div>');
        layer.appendChild(bar);
        A(bar.firstElementChild, [{ transform: 'translateY(0)' }, { transform: 'translateY(-90px)' }], { duration: dur * .8, delay: dur * .1, easing: 'cubic-bezier(.3,0,.2,1)' });
        A(cur, slideIn(cx + 40, cy));
        const wheel = mkEl('div', { position: 'absolute', left: (cx - 40) + 'px', top: (cy - 100) + 'px', width: '26px', height: '40px', borderRadius: '14px', border: '2px solid ' + INK, background: '#fff', zIndex: 11 },
          '<span style="position:absolute;left:50%;top:8px;width:3px;height:8px;border-radius:2px;background:' + ACCENT + ';transform:translateX(-50%)"></span>');
        layer.appendChild(wheel);
        A(wheel, [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .85 }, { opacity: 0 }]);
        A(wheel.firstElementChild, [{ transform: 'translate(-50%,0)' }, { transform: 'translate(-50%,12px)', offset: .5 }, { transform: 'translate(-50%,0)' }], { duration: dur * .8 });
      } else if (kind === 'hover') {
        const row = mkEl('div', { position: 'absolute', left: (cx - 120) + 'px', top: (cy - 22) + 'px', width: '240px', padding: '14px', borderRadius: '10px', background: 'rgba(31,94,255,.08)', border: '1px solid rgba(31,94,255,.35)', font: '500 13px Inter, sans-serif', color: INK, zIndex: 8 }, 'Hover state');
        layer.appendChild(row);
        A(row, [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .86 }, { opacity: 0 }]);
        A(cur, [{ opacity: 0, transform: at(cx + 130, cy + 90) }, { opacity: 1, transform: at(cx + 130, cy + 90), offset: .06 }, { opacity: 1, transform: at(cx + 20, cy + 8), offset: .34 }, { opacity: 1, transform: at(cx + 20, cy + 8), offset: .86 }, { opacity: 0, transform: at(cx + 20, cy + 8) }]);
      } else if (kind === 'select') {
        const text = mkEl('div', { position: 'absolute', left: (cx - 130) + 'px', top: (cy - 20) + 'px', width: '260px', font: '500 17px Inter, sans-serif', color: INK, zIndex: 8, lineHeight: '1.5' }, 'Drag to select this sentence');
        layer.appendChild(text);
        const hl = mkEl('span', { position: 'absolute', left: (cx - 130) + 'px', top: (cy - 16) + 'px', height: '26px', width: '0', background: 'rgba(31,94,255,.28)', borderRadius: '3px', zIndex: 7 });
        layer.appendChild(hl);
        A(hl, [{ width: '0px' }, { width: '254px' }], { duration: dur * .4, delay: dur * .4, easing: 'ease-out' });
        A(cur, [{ opacity: 0, transform: at(cx - 130, cy - 16) }, { opacity: 1, transform: at(cx - 130, cy - 16), offset: .1 }, { opacity: 1, transform: at(cx - 130, cy - 16), offset: .4 }, { opacity: 1, transform: at(cx + 124, cy - 16), offset: .8 }, { opacity: 0, transform: at(cx + 124, cy - 16) }]);
      } else if (kind === 'type') {
        const line = mkEl('div', { position: 'absolute', left: (cx - 130) + 'px', top: (cy - 16) + 'px', font: '500 18px ui-monospace, monospace', color: INK, zIndex: 8 }, '');
        layer.appendChild(line);
        const caret = mkEl('span', { display: 'inline-block', width: '2px', height: '20px', background: ACCENT, verticalAlign: '-4px' });
        line.appendChild(caret);
        const word = 'paper grid motion';
        let n = 0; const step = (dur * .6) / word.length; let ti = 0;
        const timers = [];
        for (let i = 1; i <= word.length; i++) timers.push(setTimeout(() => { caret.remove(); line.textContent = word.slice(0, i); line.appendChild(caret); }, dur * .1 + i * step));
        timers.forEach((t) => pushCleanup(() => clearTimeout(t)));
        A(line, [{ opacity: 0 }, { opacity: 1, offset: .05 }, { opacity: 1, offset: .88 }, { opacity: 0 }]);
        pushCleanup(() => { line.textContent = ''; });
      } else if (kind === 'spotlight') {
        const sp = mkEl('div', { position: 'absolute', left: '0', top: '0', width: '0', height: '0', borderRadius: '50%', boxShadow: '0 0 0 9999px rgba(18,19,15,.55)', zIndex: 6 });
        layer.appendChild(sp);
        A(sp, [{ opacity: 0, width: '60px', height: '60px', transform: 'translate(0,0)' }, { opacity: 1, width: '160px', height: '160px', transform: 'translate(' + (cx - 150) + 'px,' + (cy - 110) + 'px)', offset: .4 }, { opacity: 1, width: '160px', height: '160px', transform: 'translate(' + (cx + 20) + 'px,' + (cy - 40) + 'px)', offset: .74 }, { opacity: 0 }]);
        const ring = mkEl('div', { position: 'absolute', left: '0', top: '0', width: '160px', height: '160px', borderRadius: '50%', border: '2px solid ' + ACCENT, zIndex: 7 });
        layer.appendChild(ring);
        A(ring, [{ opacity: 0, transform: 'translate(' + (cx - 150) + 'px,' + (cy - 110) + 'px)' }, { opacity: 1, transform: 'translate(' + (cx - 150) + 'px,' + (cy - 110) + 'px)', offset: .4 }, { opacity: 1, transform: 'translate(' + (cx + 20) + 'px,' + (cy - 40) + 'px)', offset: .74 }, { opacity: 0 }]);
      } else if (kind === 'burst') {
        A(cur, slideIn(cx, cy));
        for (let i = 0; i < 10; i++) {
          const ang = i / 10 * Math.PI * 2;
          const p = mkEl('span', { position: 'absolute', left: cx + 'px', top: cy + 'px', width: '6px', height: '6px', borderRadius: '50%', background: i % 2 ? ACCENT : INK, transform: 'translate(-50%,-50%)', zIndex: 11 });
          layer.appendChild(p);
          A(p, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(0)' }, { opacity: 1, offset: .42 }, { opacity: 0, transform: 'translate(calc(-50% + ' + (Math.cos(ang) * 46) + 'px), calc(-50% + ' + (Math.sin(ang) * 46) + 'px)) scale(.4)' }], { duration: dur * .55, delay: dur * .36 });
        }
      } else if (kind === 'ring') {
        A(cur, slideIn(cx, cy));
        ripple(cx, cy, dur * .42, 1.4);
        ripple(cx, cy, dur * .5, 1.9);
      } else if (kind === 'press') {
        const btn = mkEl('div', { position: 'absolute', left: (cx - 70) + 'px', top: (cy - 22) + 'px', width: '140px', padding: '14px 0', borderRadius: '11px', background: INK, color: PAPER, textAlign: 'center', font: '600 14px Inter, sans-serif', zIndex: 8 }, 'Continue');
        layer.appendChild(btn);
        A(btn, [{ opacity: 0, scale: '.94' }, { opacity: 1, scale: '1', offset: .2 }, { opacity: 1, scale: '.95', offset: .5 }, { opacity: 1, scale: '1', offset: .62 }, { opacity: 1, scale: '1', offset: .86 }, { opacity: 0 }]);
        A(cur, slideIn(cx, cy));
        ripple(cx, cy, dur * .44, .9);
      } else if (kind === 'focus') {
        const field = mkEl('div', { position: 'absolute', left: (cx - 110) + 'px', top: (cy - 20) + 'px', width: '220px', padding: '12px', borderRadius: '9px', border: '1.5px solid ' + ACCENT, boxShadow: '0 0 0 4px rgba(31,94,255,.18)', font: '400 13px Inter, sans-serif', color: 'rgba(18,19,15,.45)', zIndex: 8 }, 'Focused field');
        layer.appendChild(field);
        A(field, [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .86 }, { opacity: 0 }]);
        A(cur, [{ opacity: 0, transform: at(cx + 100, cy + 80) }, { opacity: 1, transform: at(cx + 100, cy + 80), offset: .06 }, { opacity: 1, transform: at(cx + 30, cy + 4), offset: .4 }, { opacity: 1, transform: at(cx + 30, cy + 4), offset: .86 }, { opacity: 0 }]);
      } else if (kind === 'tooltip') {
        A(cur, slideIn(cx, cy));
        const tip = mkEl('div', { position: 'absolute', left: (cx - 30) + 'px', top: (cy - 70) + 'px', padding: '8px 12px', borderRadius: '8px', background: '#12130f', color: '#f2eee2', font: '500 12px Inter, sans-serif', zIndex: 11 }, 'Tooltip on hover');
        layer.appendChild(tip);
        A(tip, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none', offset: .46 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0 }]);
      } else if (kind === 'trail') {
        for (let i = 0; i < 8; i++) {
          const d = mkEl('span', { position: 'absolute', left: '0', top: '0', width: (9 - i) + 'px', height: (9 - i) + 'px', borderRadius: '50%', background: 'rgba(31,94,255,' + (.5 - i * .05) + ')', zIndex: 10 });
          layer.appendChild(d);
          const p = i / 8;
          A(d, [{ opacity: 0, transform: at(W * .18 + (W * .58) * p, H * .7 - (H * .4) * p) }, { opacity: 1, offset: .1 }, { opacity: 1, transform: at(W * .18 + (W * .58) * (p + .04), H * .7 - (H * .4) * (p + .04)), offset: .86 }, { opacity: 0, offset: 1 }]);
        }
        A(cur, [{ opacity: 0, transform: at(W * .18, H * .7) }, { opacity: 1, transform: at(W * .18, H * .7), offset: .06 }, { opacity: 1, transform: at(W * .52, H * .42), offset: .5 }, { opacity: 1, transform: at(W * .76, H * .3), offset: .86 }, { opacity: 1, transform: at(W * .76, H * .3) }]);
      } else if (kind === 'zoom') {
        const lens = mkEl('div', { position: 'absolute', left: (cx - 1) + 'px', top: (cy - 1) + 'px', width: '150px', height: '150px', borderRadius: '50%', border: '2px solid ' + ACCENT, background: 'rgba(242,238,226,.12)', transform: 'translate(-50%,-50%)', zIndex: 11 });
        layer.appendChild(lens);
        A(lens, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .3 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .86 }, { opacity: 0 }]);
        A(cur, slideIn(cx, cy));
        A(cur, [{ transform: at(cx, cy) }, { transform: at(cx, cy) }]);
      } else if (kind === 'draw') {
        const path = mkEl('svg', { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', zIndex: 8 });
        path.innerHTML = '<path d="M' + (cx - 120) + ' ' + (cy + 20) + ' C ' + (cx - 60) + ' ' + (cy - 60) + ', ' + (cx + 40) + ' ' + (cy + 60) + ', ' + (cx + 130) + ' ' + (cy - 10) + '" fill="none" stroke="#1f5eff" stroke-width="3" stroke-linecap="round" stroke-dasharray="320" stroke-dashoffset="320"/>';
        layer.appendChild(path);
        const p = path.querySelector('path');
        A(p, [{ strokeDashoffset: 320 }, { strokeDashoffset: 0 }], { duration: dur * .8, easing: 'ease-in-out' });
        A(cur, [{ opacity: 0, transform: at(cx - 120, cy + 20) }, { opacity: 1, transform: at(cx - 120, cy + 20), offset: .1 }, { opacity: 1, transform: at(cx + 130, cy - 10), offset: .84 }, { opacity: 0 }]);
      } else if (kind === 'swipe') {
        const card = mkEl('div', { position: 'absolute', left: (cx - 80) + 'px', top: (cy - 60) + 'px', width: '160px', padding: '16px', borderRadius: '16px', background: '#fff', border: '1px solid rgba(18,19,15,.14)', boxShadow: '0 16px 34px rgba(18,19,15,.18)', font: '500 13px Inter, sans-serif', color: INK, zIndex: 8 }, 'Swipe card');
        layer.appendChild(card);
        const finger = mkEl('div', { position: 'absolute', left: (cx + 30) + 'px', top: (cy + 10) + 'px', width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(31,94,255,.35)', border: '2px solid ' + ACCENT, zIndex: 11 });
        layer.appendChild(finger);
        A(finger, [{ opacity: 0, transform: 'translate(0,0) scale(.7)' }, { opacity: 1, transform: 'translate(0,0) scale(1)', offset: .15 }, { opacity: 1, transform: 'translate(160px,0) scale(1)', offset: .7 }, { opacity: 0, transform: 'translate(180px,0) scale(.8)' }]);
        A(card, [{ opacity: 0, transform: 'none' }, { opacity: 1, offset: .1 }, { opacity: 1, transform: 'translate(170px,-30px) rotate(6deg)', offset: .72 }, { opacity: 0, transform: 'translate(190px,-30px) rotate(6deg)' }]);
      } else if (kind === 'loop-follow') {
        for (let i = 0; i < 24; i++) {
          const d = mkEl('span', { position: 'absolute', left: '0', top: '0', width: '5px', height: '5px', borderRadius: '50%', background: 'rgba(18,19,15,.25)', zIndex: 10 });
          layer.appendChild(d);
          const a = i / 24 * Math.PI * 2;
          A(d, [{ opacity: 0, transform: at(cx + Math.cos(a) * 90, cy + Math.sin(a) * 60) }, { opacity: .8, offset: .3 }, { opacity: 0, offset: .8 }], { delay: i * 35 });
        }
        A(cur, [{ opacity: 0, transform: at(cx - 90, cy) }, { opacity: 1, offset: .08 }, { opacity: 1, transform: at(cx + 90, cy), offset: .5 }, { opacity: 1, transform: at(cx - 90, cy), offset: .9 }, { opacity: 0 }]);
      } else {
        A(cur, slideIn(cx, cy));
        ripple(cx, cy, dur * .42, 1);
      }
      clickDemo = { trigger() {} };
      pushCleanup(() => { clickDemo = null; });
      return dur;
    }

    function triggerClick() {
      if (clickDemo) clickDemo.trigger();
    }

    /* ---------- overlays: video motion-graphics layers ---------- */
    function playOverlay(def, speed) {
      const dur = Math.max(160, def.dur / speed);
      const layer = addLayer('mg-overlay-video', { zIndex: 9 });
      const A = (el, frames, opts) => { const a = el.animate(frames, Object.assign({ duration: dur, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }, opts || {})); pushCleanup(() => a.cancel()); return a; };
      const box = (styles, html) => mkEl('div', Object.assign({ position: 'absolute', fontFamily: 'Inter, system-ui, sans-serif', color: INK, boxSizing: 'border-box' }, styles), html);
      const serif = 'Georgia, "Times New Roman", serif';
      const C = (v) => 'translate(-50%,-50%)' + (v ? ' ' + v : '');
      const io = (el, from, hold) => A(el, [
        { opacity: 0, transform: from || 'translateY(14px)' },
        { opacity: 1, transform: 'none', offset: .16 },
        { opacity: 1, transform: 'none', offset: hold || .84 },
        { opacity: 0, transform: from || 'translateY(14px)' }
      ]);
      const fade = (el, hold) => A(el, [{ opacity: 0 }, { opacity: 1, offset: .18 }, { opacity: 1, offset: hold || .84 }, { opacity: 0 }]);
      const centerBox = (styles, html) => box(Object.assign({ left: '50%', top: '47%', transform: 'translate(-50%,-50%)' }, styles), html);
      const t = (size, font, extra) => Object.assign({ font: '600 ' + size + 'px ' + (font || serif) }, extra || {});
      const W = layer.clientWidth, H = layer.clientHeight;
      const k = def.kind;

      const LT = (html, styles) => { const w = box(Object.assign({ left: '6%', bottom: '12%' }, styles || {}), html); layer.appendChild(w); io(w, 'translateX(-34px)'); };

      switch (k) {
        /* lower thirds */
        case 'lt-bar': LT('<div style="display:flex;align-items:center;gap:14px"><span style="width:5px;height:58px;background:#1f5eff;display:block"></span><span><b style="font:600 24px ' + serif + ';display:block">Maya Sharma</b><span style="font:500 11px Inter;letter-spacing:.14em;text-transform:uppercase;color:rgba(18,19,15,.55)">Design Director</span></span></div>'); break;
        case 'lt-pill': { const w = box({ left: '50%', bottom: '10%', transform: 'translateX(-50%)', padding: '10px 22px', borderRadius: '999px', background: '#12130f', color: '#f2eee2', font: '600 15px Inter' }, 'Maya Sharma <span style="opacity:.5;font-weight:400">· Design</span>'); layer.appendChild(w); A(w, [{ opacity: 0, transform: 'translate(-50%,18px)' }, { opacity: 1, transform: 'translate(-50%,0)', offset: .16 }, { opacity: 1, transform: 'translate(-50%,0)', offset: .84 }, { opacity: 0, transform: 'translate(-50%,10px)' }]); break; }
        case 'lt-stack': { const w = box({ left: '6%', bottom: '12%' }, '<div style="font:600 28px ' + serif + '">Papergrid Studio</div><div style="font:500 12px Inter;letter-spacing:.12em;text-transform:uppercase;color:rgba(18,19,15,.55);margin-top:6px">Motion kit · 2027</div>'); layer.appendChild(w); A(w.children[0], [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none', offset: .18 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0 }]); A(w.children[1], [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none', offset: .3 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0 }]); break; }
        case 'lt-block': { const w = box({ left: '6%', bottom: '12%', padding: '12px 20px', background: '#12130f', color: '#f2eee2' }, '<div style="font:600 20px Inter">Maya Sharma</div><div style="font:400 11px Inter;letter-spacing:.14em;text-transform:uppercase;color:#bdb8a8;margin-top:3px">Design Director</div>'); layer.appendChild(w); A(w, [{ opacity: 0, transform: 'translateX(-100%)' }, { opacity: 1, transform: 'none', offset: .2 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0, transform: 'translateX(-100%)' }]); break; }
        case 'lt-minimal': LT('<div style="display:flex;align-items:center;gap:14px"><span style="width:28px;height:1px;background:#1f5eff;display:block"></span><span style="font:500 13px Inter;letter-spacing:.14em;text-transform:uppercase">Maya Sharma — Design Director</span></div>'); break;
        case 'lt-strip': { const w = box({ left: '0', right: '0', bottom: '10%', padding: '12px 6%', background: '#1f5eff', color: '#fff', display: 'flex', justifyContent: 'space-between', font: '600 14px Inter' }, '<span>Maya Sharma</span><span style="opacity:.8">Design Director</span>'); layer.appendChild(w); A(w, [{ opacity: 0, transform: 'translateY(100%)' }, { opacity: 1, transform: 'none', offset: .16 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0, transform: 'translateY(100%)' }]); break; }
        case 'lt-split': LT('<span style="display:flex"><span style="padding:12px 18px;background:#12130f;color:#f2eee2;font:600 18px Inter">Maya Sharma</span><span style="padding:12px 18px;background:#e9e4d5;font:500 12px Inter;letter-spacing:.12em;text-transform:uppercase">Design Director</span></span>'); break;
        case 'lt-vertical': LT('<div style="display:flex;align-items:center;gap:14px"><span style="writing-mode:vertical-rl;transform:rotate(180deg);font:500 11px Inter;letter-spacing:.18em;text-transform:uppercase;color:rgba(18,19,15,.55)">Design Director</span><span style="font:600 26px ' + serif + '">Maya Sharma</span></div>'); break;
        case 'lt-right': { const w = box({ right: '6%', bottom: '12%', textAlign: 'right' }, '<div style="font:600 24px ' + serif + '">Maya Sharma</div><div style="font:500 11px Inter;letter-spacing:.14em;text-transform:uppercase;color:rgba(18,19,15,.55);margin-top:4px">Design Director</div>'); layer.appendChild(w); A(w, [{ opacity: 0, transform: 'translateX(40px)' }, { opacity: 1, transform: 'none', offset: .16 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0, transform: 'translateX(30px)' }]); break; }
        case 'lt-fade': { const w = box({ left: '6%', bottom: '12%' }, '<div style="font:600 24px ' + serif + '">Maya Sharma</div><div style="font:500 11px Inter;letter-spacing:.14em;text-transform:uppercase;color:rgba(18,19,15,.55);margin-top:4px">Design Director</div>'); layer.appendChild(w); fade(w); break; }
        case 'lt-number': LT('<div style="display:flex;align-items:baseline;gap:16px"><span style="font:600 44px ' + serif + ';color:#1f5eff">01</span><span style="font:600 18px Inter">Why motion matters</span></div>'); break;
        case 'lt-ticker': { const w = box({ left: '0', right: '0', bottom: '10%', overflow: 'hidden', padding: '10px 0', borderTop: '1px solid rgba(18,19,15,.18)', borderBottom: '1px solid rgba(18,19,15,.18)' }, '<div style="white-space:nowrap;font:600 14px Inter;letter-spacing:.06em">PAPERGRID MOTION KIT · 1,092 CURVES · 125 BACKGROUNDS · 170 FONTS · MIT LICENCE</div>'); layer.appendChild(w); A(w.firstElementChild, [{ transform: 'translateX(0)' }, { transform: 'translateX(-40%)' }], { duration: dur * 1.05, easing: 'linear' }); fade(w, .86); break; }

        /* titles */
        case 'title-center': { const w = box({ left: '0', right: '0', top: '42%', textAlign: 'center' }, '<div style="font:600 54px ' + serif + ';letter-spacing:-.02em">Make it <em style="color:#1f5eff">move</em></div><div style="width:0;height:2px;background:#1f5eff;margin:12px auto 0"></div>'); layer.appendChild(w); A(w.firstElementChild, [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none', offset: .2 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0, transform: 'scale(1.04)' }]); A(w.children[1], [{ width: '0px' }, { width: '84px' }], { duration: dur * .5, delay: dur * .12 }); break; }
        case 'title-mask': { const w = box({ left: '0', right: '0', top: '44%', textAlign: 'center', overflow: 'hidden' }, '<div style="font:600 50px ' + serif + '">Papergrid</div>'); layer.appendChild(w); A(w.firstElementChild, [{ opacity: 0, transform: 'translateY(100%)' }, { opacity: 1, transform: 'none', offset: .22 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0, transform: 'translateY(-100%)' }]); break; }
        case 'title-stagger': { const w = box({ left: '0', right: '0', top: '44%', textAlign: 'center', font: '600 48px ' + serif }); ['Make', ' it', ' move'].forEach((txt, i) => { const s = mkEl('span', { display: 'inline-block' }, txt); w.appendChild(s); A(s, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none', offset: .2 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0, transform: 'translateY(10px)' }], { delay: i * 90 }); }); layer.appendChild(w); break; }
        case 'title-split': { const w = box({ left: '0', right: '0', top: '42%', textAlign: 'center', font: '600 46px ' + serif }, 'Launch day'); layer.appendChild(w); A(w, [{ opacity: 0, clipPath: 'inset(0 50% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)', offset: .3 }, { opacity: 1, clipPath: 'inset(0 0 0 0)', offset: .84 }, { opacity: 0 }]); break; }
        case 'title-box': { const w = box({ left: '50%', top: '42%', transform: 'translateX(-50%)', padding: '18px 30px', border: '1.5px solid #12130f', font: '600 40px ' + serif }, 'Papergrid'); layer.appendChild(w); A(w, [{ opacity: 0, transform: 'translateX(-50%) scale(.94)' }, { opacity: 1, transform: 'translateX(-50%) scale(1)', offset: .2 }, { opacity: 1, transform: 'translateX(-50%) scale(1)', offset: .84 }, { opacity: 0 }]); break; }
        case 'title-outline': { const w = box({ left: '0', right: '0', top: '42%', textAlign: 'center', font: '600 52px ' + serif, color: 'transparent', WebkitTextStroke: '1.4px #12130f' }, 'Papergrid'); layer.appendChild(w); A(w, [{ opacity: 0, transform: 'scale(1.08)' }, { opacity: 1, transform: 'none', offset: .34 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0, transform: 'scale(1.02)' }]); break; }
        case 'title-underline': { const w = box({ left: '0', right: '0', top: '43%', textAlign: 'center' }, '<div style="font:600 46px ' + serif + '">Grid discipline</div><div style="height:3px;width:0;background:#1f5eff;margin:10px auto 0"></div>'); layer.appendChild(w); A(w.children[1], [{ width: '0px' }, { width: '240px' }], { duration: dur * .5, delay: dur * .15 }); io(w, 'translateY(10px)'); break; }
        case 'title-overline': { const w = box({ left: '0', right: '0', top: '40%', textAlign: 'center' }, '<div style="font:600 11px Inter;letter-spacing:.2em;text-transform:uppercase;color:#1f5eff">Chapter one</div><div style="font:600 46px ' + serif + ';margin-top:8px">The beginning</div>'); layer.appendChild(w); io(w, 'translateY(14px)'); break; }
        case 'title-logo': { const w = box({ left: '50%', top: '42%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: '12px' }, '<span style="width:32px;height:32px;border-radius:8px;background:#12130f;display:inline-block"></span><span style="font:600 32px ' + serif + '">Papergrid</span>'); layer.appendChild(w); A(w, [{ opacity: 0, transform: 'translateX(-50%) scale(.9)' }, { opacity: 1, transform: 'translateX(-50%) scale(1)', offset: .24 }, { opacity: 1, transform: 'translateX(-50%) scale(1)', offset: .84 }, { opacity: 0 }]); break; }
        case 'title-episode': { const w = box({ left: '0', right: '0', top: '42%', textAlign: 'center' }, '<div style="font:600 12px Inter;letter-spacing:.2em;text-transform:uppercase;color:rgba(18,19,15,.5)">Episode 04</div><div style="font:600 44px ' + serif + ';margin-top:8px">Inside the kit</div>'); layer.appendChild(w); io(w, 'translateY(12px)'); break; }
        case 'title-endcard': { const w = box({ left: '0', right: '0', top: '40%', textAlign: 'center' }, '<div style="font:600 46px ' + serif + '">Thanks for watching</div><div style="font:500 13px Inter;color:rgba(18,19,15,.55);margin-top:10px">papergrid.studio</div>'); layer.appendChild(w); fade(w, .86); break; }
        case 'title-subscribe': { const w = box({ left: '50%', top: '44%', transform: 'translateX(-50%)', padding: '12px 26px', borderRadius: '999px', background: '#12130f', color: '#f2eee2', font: '600 16px Inter' }, 'Subscribe'); layer.appendChild(w); A(w, [{ opacity: 0, transform: 'translateX(-50%) scale(.85)' }, { opacity: 1, transform: 'translateX(-50%) scale(1.05)', offset: .2 }, { opacity: 1, transform: 'translateX(-50%) scale(1)', offset: .3 }, { opacity: 1, transform: 'translateX(-50%) scale(1)', offset: .84 }, { opacity: 0 }]); break; }

        /* callouts */
        case 'call-arrow-curve': { const w = box({ left: '18%', top: '26%', display: 'flex', alignItems: 'flex-start', gap: '6px' }, '<svg viewBox="0 0 60 60" style="width:60px;height:60px"><path d="M6 50C16 34 30 24 52 22" fill="none" stroke="#1f5eff" stroke-width="2" stroke-linecap="round"/><path d="M42 14l10 8-12 7" fill="none" stroke="#1f5eff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span style="padding:6px 11px;border-radius:8px;background:#1f5eff;color:#fff;font:500 12px Inter">Look here</span>'); layer.appendChild(w); io(w, 'translateX(-10px) scale(.96)'); break; }
        case 'call-arrow-straight': { const w = box({ left: '18%', top: '30%', display: 'flex', alignItems: 'center', gap: '8px' }, '<span style="font:600 13px Inter">This one</span><svg viewBox="0 0 80 24" style="width:80px;height:24px"><path d="M2 12h70" stroke="#1f5eff" stroke-width="2" stroke-linecap="round"/><path d="M62 5l10 7-10 7" fill="none" stroke="#1f5eff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'); layer.appendChild(w); io(w, 'translateX(-14px)'); break; }
        case 'call-circle': { const c = centerBox({ width: '160px', height: '92px', borderRadius: '50%', border: '2.5px solid #1f5eff' }); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.3)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .22 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .84 }, { opacity: 0 }]); break; }
        case 'call-box': { const c = centerBox({ width: '200px', height: '104px', border: '2px dashed #1f5eff', borderRadius: '8px' }); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.92)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .84 }, { opacity: 0 }]); break; }
        case 'call-brace': { const c = centerBox({ fontSize: '86px', fontFamily: serif, color: 'ACCENT', lineHeight: 1 }, '}'); c.style.color = ACCENT; layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .22 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .84 }, { opacity: 0 }]); break; }
        case 'call-leader': { const c = box({ left: '34%', top: '40%' }, '<span style="position:absolute;left:0;top:0;width:8px;height:8px;border-radius:50%;background:#1f5eff"></span><span style="position:absolute;left:8px;top:3px;width:80px;height:1px;background:#1f5eff"></span><span style="position:absolute;left:88px;top:-4px;padding:5px 10px;border-radius:7px;background:#12130f;color:#f2eee2;font:500 12px Inter">Callout</span>'); layer.appendChild(c); io(c, 'translateY(8px)'); break; }
        case 'call-highlight': { const c = centerBox({ font: '600 32px ' + serif, padding: '0 6px' }, '<span style="position:absolute;left:0;right:0;bottom:6px;height:12px;background:rgba(255,215,106,.75);transform-origin:left"></span>Key idea'); layer.appendChild(c); A(c.firstElementChild, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: dur * .5, delay: dur * .1 }); fade(c, .86); break; }
        case 'call-underline': { const c = centerBox({}, '<div style="font:600 30px ' + serif + '">Underlined</div><svg viewBox="0 0 220 12" style="width:220px;height:12px;margin-top:2px"><path d="M2 8C40 3 90 10 130 5s60 4 88-1" fill="none" stroke="#1f5eff" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="240" stroke-dashoffset="240"/></svg>'); layer.appendChild(c); A(c.querySelector('path'), [{ strokeDashoffset: 240 }, { strokeDashoffset: 0 }], { duration: dur * .55, delay: dur * .1 }); fade(c, .86); break; }
        case 'call-strike': { const c = centerBox({ font: '600 30px ' + serif, position: 'relative' }, '<span style="position:absolute;left:0;right:0;top:52%;height:2px;background:#e5484d;transform-origin:left"></span>Not this'); layer.appendChild(c); A(c.firstElementChild, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: dur * .45, delay: dur * .14 }); fade(c, .86); break; }
        case 'call-boxdraw': { const c = centerBox({ width: '220px', height: '120px' }, '<svg viewBox="0 0 220 120" style="width:100%;height:100%"><rect x="3" y="3" width="214" height="114" rx="10" fill="none" stroke="#1f5eff" stroke-width="2.4" stroke-dasharray="580" stroke-dashoffset="580"/></svg>'); layer.appendChild(c); A(c.querySelector('rect'), [{ strokeDashoffset: 580 }, { strokeDashoffset: 0 }], { duration: dur * .8, easing: 'ease-in-out' }); fade(c, .9); break; }
        case 'call-number': { const c = box({ left: '30%', top: '38%', display: 'flex', alignItems: 'center', gap: '8px' }, '<span style="width:26px;height:26px;border-radius:50%;background:#1f5eff;color:#fff;display:flex;align-items:center;justify-content:center;font:700 12px Inter">1</span><span style="padding:6px 10px;border-radius:7px;background:#12130f;color:#f2eee2;font:500 12px Inter">First step</span>'); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'scale(.84)' }, { opacity: 1, transform: 'scale(1.06)', offset: .2 }, { opacity: 1, transform: 'scale(1)', offset: .32 }, { opacity: 1, transform: 'scale(1)', offset: .84 }, { opacity: 0 }]); break; }
        case 'call-tooltip': { const c = centerBox({ padding: '10px 14px', borderRadius: '9px', background: '#12130f', color: '#f2eee2', font: '500 13px Inter', display: 'flex', gap: '10px', alignItems: 'center' }, 'Click to continue <span style="opacity:.5">→</span>'); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) translateY(8px)' }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: .18 }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: .84 }, { opacity: 0 }]); break; }
        case 'call-measure': { const c = centerBox({ width: '220px', display: 'flex', alignItems: 'center', gap: '8px' }, '<span style="flex:1;height:1.5px;background:#1f5eff"></span><span style="font:600 12px ui-monospace,monospace;color:#1f5eff">240px</span><span style="flex:1;height:1.5px;background:#1f5eff"></span>'); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) scaleX(.7)' }, { opacity: 1, transform: 'translate(-50%,-50%) scaleX(1)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-50%) scaleX(1)', offset: .84 }, { opacity: 0 }]); break; }
        case 'call-spotlight': { const c = box({ left: '0', top: '0', right: '0', bottom: '0', background: 'radial-gradient(circle at 50% 50%, transparent 90px, rgba(18,19,15,.6) 92px)' }); layer.appendChild(c); fade(c); break; }

        /* text effects */
        case 'fx-highlight': { const c = centerBox({ font: '600 30px ' + serif, padding: '0 6px' }, '<span style="position:absolute;left:0;right:0;bottom:5px;height:13px;background:rgba(255,215,106,.75);transform-origin:left"></span>Highlighted'); layer.appendChild(c); A(c.firstElementChild, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: dur * .5, delay: dur * .05 }); fade(c, .86); break; }
        case 'fx-marker': { const c = centerBox({ font: '600 30px ' + serif }, 'Marker box'); layer.appendChild(c); A(c, [{ opacity: 0, background: 'rgba(255,215,106,0)', padding: '0 6px' }, { opacity: 1, background: 'rgba(255,215,106,.8)', padding: '2px 10px', offset: .3 }, { opacity: 1, background: 'rgba(255,215,106,.8)', padding: '2px 10px', offset: .84 }, { opacity: 0 }]); break; }
        case 'fx-wordpop': { const c = box({ left: '0', right: '0', top: '46%', textAlign: 'center', font: '600 34px ' + serif }); ['Make', ' it', ' pop'].forEach((txt, i) => { const s = mkEl('span', { display: 'inline-block' }, txt); c.appendChild(s); A(s, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.08)', offset: .2 }, { opacity: 1, transform: 'scale(1)', offset: .32 }, { opacity: 1, transform: 'scale(1)', offset: .84 }, { opacity: 0 }], { delay: i * 70 }); }); layer.appendChild(c); break; }
        case 'fx-underlinedraw': { const c = centerBox({}, '<div style="font:600 30px ' + serif + '">Underline draw</div><div style="height:2.5px;background:#1f5eff;width:0;transform-origin:left"></div>'); layer.appendChild(c); A(c.children[1], [{ width: '0px' }, { width: '215px' }], { duration: dur * .5, delay: dur * .1 }); fade(c, .86); break; }
        case 'fx-outline': { const c = centerBox({ font: '600 32px ' + serif }, 'Outline pulse'); c.style.webkitTextStroke = '1.2px #12130f'; layer.appendChild(c); A(c, [{ opacity: 1, color: '#12130f' }, { color: 'rgba(18,19,15,0)', offset: .3 }, { color: 'rgba(18,19,15,0)', offset: .84 }, { opacity: 0 }]); break; }
        case 'fx-colorfill': { const c = centerBox({ font: '600 32px ' + serif, backgroundImage: 'linear-gradient(90deg, #1f5eff 50%, #12130f 50%)', backgroundSize: '200% 100%', WebkitBackgroundClip: 'text', color: 'transparent', backgroundPosition: '100% 0' }, 'Color fill'); layer.appendChild(c); A(c, [{ backgroundPosition: '100% 0', opacity: 0 }, { opacity: 1, offset: .1 }, { backgroundPosition: '0% 0', offset: .6 }, { opacity: 1, offset: .86 }, { opacity: 0 }]); break; }
        case 'fx-bounce': { const c = centerBox({ font: '600 32px ' + serif }, 'Bounce in'); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) translateY(40px)' }, { opacity: 1, transform: 'translate(-50%,-50%) translateY(-10px)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: .34 }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: .84 }, { opacity: 0 }]); break; }
        case 'fx-tracking': { const c = box({ left: '0', right: '0', top: '47%', textAlign: 'center', font: '600 28px ' + serif, letterSpacing: '-.06em' }, 'Widening type'); layer.appendChild(c); A(c, [{ opacity: 0, letterSpacing: '-.06em' }, { opacity: 1, letterSpacing: '.04em', offset: .4 }, { opacity: 1, letterSpacing: '.04em', offset: .84 }, { opacity: 0 }]); break; }
        case 'fx-typewriter': { const c = box({ left: '50%', top: '46%', transform: 'translateX(-50%)', font: '500 26px ui-monospace, monospace' }, ''); layer.appendChild(c); const word = 'PAPERGRID'; for (let i = 1; i <= word.length; i++) { const tm = setTimeout(() => { c.textContent = word.slice(0, i) + '|'; }, dur * .08 + i * (dur * .5 / word.length)); pushCleanup(() => clearTimeout(tm)); } A(c, [{ opacity: 0 }, { opacity: 1, offset: .06 }, { opacity: 1, offset: .88 }, { opacity: 0 }]); break; }
        case 'fx-counter': { const c = centerBox({ font: '600 56px ' + serif, fontVariantNumeric: 'tabular-nums' }, '0'); layer.appendChild(c); const t0 = performance.now(); let raf; const tick = () => { const p = Math.min(1, (performance.now() - t0) / (dur * .8)); c.textContent = Math.round((1 - Math.pow(1 - p, 3)) * 1092); if (p < 1) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); pushCleanup(() => cancelAnimationFrame(raf)); fade(c, .86); break; }

        /* captions */
        case 'cap-pill': { const c = box({ left: '50%', bottom: '12%', transform: 'translateX(-50%)', padding: '9px 18px', borderRadius: '999px', background: 'rgba(10,10,10,.8)', color: '#fff', font: '500 14px Inter' }, 'This is what captions look like'); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,10px)' }, { opacity: 1, transform: 'translate(-50%,0)', offset: .14 }, { opacity: 1, transform: 'translate(-50%,0)', offset: .86 }, { opacity: 0 }]); break; }
        case 'cap-box': { const c = box({ left: '50%', bottom: '12%', transform: 'translateX(-50%)', padding: '10px 18px', background: 'rgba(10,10,10,.86)', color: '#fff', font: '500 14px Inter', borderRadius: '4px' }, 'Boxed caption style'); layer.appendChild(c); fade(c, .86); break; }
        case 'cap-karaoke': { const c = box({ left: '0', right: '0', bottom: '12%', textAlign: 'center', font: '600 20px Inter' }); ['every', ' word', ' highlights'].forEach((txt, i) => { const s = mkEl('span', { display: 'inline-block', color: 'rgba(255,255,255,.45)', textShadow: '0 1px 4px rgba(0,0,0,.5)' }, txt); c.appendChild(s); A(s, [{ color: 'rgba(255,255,255,.45)' }, { color: '#fff', offset: .35 }, { color: '#fff', offset: .84 }, { color: 'rgba(255,255,255,.45)' }], { delay: i * (dur * .2) }); }); layer.appendChild(c); break; }
        case 'cap-stroke': { const c = box({ left: '0', right: '0', bottom: '12%', textAlign: 'center', font: '700 22px Inter', color: '#fff', WebkitTextStroke: '1px #12130f', textShadow: '0 2px 6px rgba(0,0,0,.45)' }, 'Stroke caption style'); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none', offset: .14 }, { opacity: 1, transform: 'none', offset: .86 }, { opacity: 0 }]); break; }
        case 'cap-fade': { const c = box({ left: '0', right: '0', bottom: '12%', textAlign: 'center', font: '500 15px Inter', color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,.55)' }, 'A caption that fades in and out'); layer.appendChild(c); A(c, [{ opacity: 0 }, { opacity: 1, offset: .24 }, { opacity: 1, offset: .78 }, { opacity: 0 }]); break; }
        case 'cap-type': { const c = box({ left: '50%', bottom: '12%', transform: 'translateX(-50%)', font: '500 15px ui-monospace, monospace', color: '#fff', background: 'rgba(10,10,10,.7)', padding: '8px 14px', borderRadius: '6px' }, ''); layer.appendChild(c); const word = 'typed caption line'; for (let i = 1; i <= word.length; i++) { const tm = setTimeout(() => { c.textContent = word.slice(0, i); }, i * (dur * .45 / word.length)); pushCleanup(() => clearTimeout(tm)); } A(c, [{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .88 }, { opacity: 0 }]); break; }
        case 'cap-underline': { const c = box({ left: '50%', bottom: '12%', transform: 'translateX(-50%)' }, '<div style="font:500 15px Inter;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.55)">Underlined subtitle</div><div style="height:2px;background:#1f5eff;width:0;margin-top:4px"></div>'); layer.appendChild(c); A(c.children[1], [{ width: '0px' }, { width: '100%' }], { duration: dur * .4, delay: dur * .1 }); fade(c, .86); break; }
        case 'cap-word': { const c = box({ left: '0', right: '0', bottom: '12%', textAlign: 'center', font: '600 18px Inter' }); ['revealed', ' word', ' by', ' word'].forEach((txt, i) => { const s = mkEl('span', { display: 'inline-block', color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,.5)' }, txt); c.appendChild(s); A(s, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none', offset: .2 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0 }], { delay: i * (dur * .12) }); }); layer.appendChild(c); break; }

        /* progress & data */
        case 'prog-bar': { const c = box({ left: '12%', right: '12%', bottom: '14%', height: '8px', borderRadius: '999px', background: 'rgba(18,19,15,.12)' }, '<div style="height:100%;width:0;border-radius:999px;background:#1f5eff"></div>'); layer.appendChild(c); A(c.firstElementChild, [{ width: '0%' }, { width: '72%' }], { duration: dur * .55, delay: dur * .05 }); fade(c, .88); break; }
        case 'prog-steps': { const c = box({ left: '50%', bottom: '14%', transform: 'translateX(-50%)', display: 'flex', gap: '10px' }); [1, 2, 3].forEach((n) => { const s = mkEl('span', { width: '28px', height: '28px', borderRadius: '50%', border: '1.5px solid #1f5eff', color: '#1f5eff', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '600 12px Inter' }, String(n)); c.appendChild(s); A(s, [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'scale(1)', offset: .3 }, { opacity: 1, transform: 'scale(1)', offset: .86 }, { opacity: 0 }], { delay: n * 90 }); }); layer.appendChild(c); break; }
        case 'prog-ring': { const c = centerBox({ width: '78px', height: '78px' }); c.innerHTML = '<svg viewBox="0 0 40 40" style="width:78px;height:78px;transform:rotate(-90deg)"><circle cx="20" cy="20" r="16" fill="none" stroke="rgba(18,19,15,.14)" stroke-width="3"/><circle cx="20" cy="20" r="16" fill="none" stroke="#1f5eff" stroke-width="3" stroke-linecap="round" stroke-dasharray="100.5" stroke-dashoffset="100.5"/></svg>'; layer.appendChild(c); A(c.querySelectorAll('circle')[1], [{ strokeDashoffset: 100.5 }, { strokeDashoffset: 22 }], { duration: dur * .6, delay: dur * .05 }); fade(c, .88); break; }
        case 'prog-countdown': { const c = centerBox({ font: '600 72px ' + serif }, ''); layer.appendChild(c); [['3', 0], ['2', .34], ['1', .68]].forEach(([n, off]) => { const s = mkEl('span', { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', opacity: 0 }, n); c.appendChild(s); A(s, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.3)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(.9)', offset: .9 }, { opacity: 0 }], { delay: dur * off, duration: dur * .32 }); }); break; }
        case 'prog-timer': { const c = box({ right: '6%', top: '8%', padding: '7px 12px', borderRadius: '8px', background: 'rgba(18,19,15,.82)', color: '#f2eee2', font: '600 14px ui-monospace, monospace' }, '00:00'); layer.appendChild(c); const t0 = performance.now(); let raf; const tick = () => { const p = Math.min(1, (performance.now() - t0) / dur); c.textContent = '00:0' + Math.floor(p * 9); if (p < 1) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); pushCleanup(() => cancelAnimationFrame(raf)); io(c, 'translateY(-8px)'); break; }
        case 'prog-loading': { const c = centerBox({ width: '190px', height: '6px', borderRadius: '999px', background: 'rgba(18,19,15,.12)', overflow: 'hidden' }, '<div style="width:40%;height:100%;background:#1f5eff;border-radius:999px"></div>'); layer.appendChild(c); A(c.firstElementChild, [{ transform: 'translateX(-110%)' }, { transform: 'translateX(260%)' }], { duration: dur * .8, easing: 'ease-in-out' }); fade(c, .86); break; }
        case 'prog-chart': { const c = centerBox({ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '110px' }); [0.35, 0.6, 0.45, 0.85, 0.7, 1].forEach((v, i) => { const b = mkEl('span', { width: '18px', height: '0', background: i === 5 ? ACCENT : 'rgba(18,19,15,.22)', borderRadius: '4px 4px 0 0', display: 'block' }); c.appendChild(b); A(b, [{ height: '0px' }, { height: (v * 110) + 'px' }], { duration: dur * .5, delay: i * 60 }); }); layer.appendChild(c); fade(c, .9); break; }
        case 'prog-stepdots': { const c = box({ left: '50%', bottom: '14%', transform: 'translateX(-50%)', display: 'flex', gap: '8px' }); for (let i = 0; i < 5; i++) c.appendChild(mkEl('span', { width: i === 2 ? '22px' : '8px', height: '8px', borderRadius: '999px', background: i === 2 ? ACCENT : 'rgba(18,19,15,.2)', display: 'block' })); layer.appendChild(c); fade(c, .86); break; }

        /* badges */
        case 'badge-new': { const c = centerBox({ padding: '9px 16px', borderRadius: '999px', background: '#12130f', color: '#f2eee2', font: '700 12px Inter', letterSpacing: '.14em' }, 'NEW'); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6) rotate(-8deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.1) rotate(4deg)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-3deg)', offset: .34 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-3deg)', offset: .84 }, { opacity: 0 }]); break; }
        case 'badge-live': { const c = centerBox({ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', borderRadius: '999px', background: '#fdecec', color: '#c22b33', font: '700 12px Inter', letterSpacing: '.1em' }, '<span style="width:8px;height:8px;border-radius:50%;background:#e5484d;display:inline-block"></span>LIVE'); layer.appendChild(c); io(c, 'translate(-50%,-50%) scale(.9)'); break; }
        case 'badge-sale': { const c = centerBox({ padding: '10px 20px', background: '#1f5eff', color: '#fff', font: '700 14px Inter', letterSpacing: '.08em', borderRadius: '4px' }, '30% OFF'); layer.appendChild(c); io(c, 'translate(-50%,-50%) scale(.8) rotate(-10deg)'); break; }
        case 'badge-beta': { const c = centerBox({ padding: '8px 14px', borderRadius: '7px', background: '#eaf1ff', color: '#1f5eff', font: '700 12px Inter', letterSpacing: '.12em' }, 'BETA'); layer.appendChild(c); io(c, 'translate(-50%,-50%) translateY(10px)'); break; }
        case 'badge-watermark': { const c = box({ right: '4%', bottom: '6%', font: '700 11px Inter', letterSpacing: '.2em', color: 'rgba(18,19,15,.32)' }, 'PAPERGRID'); layer.appendChild(c); fade(c); break; }
        case 'badge-logo': { const c = box({ left: '4%', top: '6%', display: 'flex', alignItems: 'center', gap: '8px' }, '<span style="width:22px;height:22px;border-radius:6px;background:#12130f;display:inline-block"></span><span style="font:700 11px Inter;letter-spacing:.14em">PAPERGRID</span>'); layer.appendChild(c); io(c, 'translateY(-10px)'); break; }
        case 'badge-corner': { const c = box({ right: '4%', top: '6%', padding: '6px 10px', borderRadius: '6px', background: 'rgba(18,19,15,.82)', color: '#f2eee2', font: '600 10px Inter', letterSpacing: '.1em' }, 'STUDIO'); layer.appendChild(c); io(c, 'translateY(-8px)'); break; }
        case 'badge-sticker': { const c = box({ left: '46%', top: '40%', padding: '10px 16px', borderRadius: '8px', background: '#ffd76a', font: '700 13px Inter', transform: 'rotate(-4deg)', boxShadow: '0 8px 18px rgba(18,19,15,.18)' }, 'DRAFT'); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'rotate(-12deg) scale(.8)' }, { opacity: 1, transform: 'rotate(-4deg) scale(1)', offset: .2 }, { opacity: 1, transform: 'rotate(-4deg) scale(1)', offset: .84 }, { opacity: 0 }]); break; }

        /* frames */
        case 'frame-browser': { const c = centerBox({ width: '72%', height: '68%', borderRadius: '12px', border: '1.5px solid rgba(18,19,15,.5)', background: 'rgba(255,255,255,.35)' }, '<div style="height:30px;border-bottom:1px solid rgba(18,19,15,.25);display:flex;align-items:center;gap:6px;padding:0 12px"><span style="width:9px;height:9px;border-radius:50%;background:rgba(18,19,15,.25)"></span><span style="width:9px;height:9px;border-radius:50%;background:rgba(18,19,15,.25)"></span><span style="width:9px;height:9px;border-radius:50%;background:rgba(18,19,15,.25)"></span></div>'); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.94)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .18 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .84 }, { opacity: 0 }]); break; }
        case 'frame-phone': { const c = centerBox({ width: '150px', height: '290px', borderRadius: '26px', border: '2px solid rgba(18,19,15,.55)', background: 'rgba(255,255,255,.4)' }, '<div style="position:absolute;top:10px;left:50%;transform:translateX(-50%);width:46px;height:5px;border-radius:999px;background:rgba(18,19,15,.35)"></div>'); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) translateY(20px)' }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-50%)', offset: .84 }, { opacity: 0 }]); break; }
        case 'frame-laptop': { const c = centerBox({ width: '70%', height: '56%', borderRadius: '10px 10px 0 0', border: '1.5px solid rgba(18,19,15,.5)', background: 'rgba(255,255,255,.35)' }, '<div style="position:absolute;left:-7%;right:-7%;bottom:-16px;height:14px;border-radius:0 0 8px 8px;background:rgba(18,19,15,.4)"></div>'); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.94)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .18 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .84 }, { opacity: 0 }]); break; }
        case 'frame-tablet': { const c = centerBox({ width: '54%', height: '68%', borderRadius: '18px', border: '2px solid rgba(18,19,15,.55)', background: 'rgba(255,255,255,.35)' }); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.94)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .18 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .84 }, { opacity: 0 }]); break; }
        case 'frame-corners': { const c = centerBox({ width: '62%', height: '54%' }); [['left:0;top:0;border-left:2px solid #1f5eff;border-top:2px solid #1f5eff;'], ['right:0;top:0;border-right:2px solid #1f5eff;border-top:2px solid #1f5eff;'], ['left:0;bottom:0;border-left:2px solid #1f5eff;border-bottom:2px solid #1f5eff;'], ['right:0;bottom:0;border-right:2px solid #1f5eff;border-bottom:2px solid #1f5eff;']].forEach(([st]) => { const d = box({ width: '28px', height: '28px' }); st.split(';').filter(Boolean).forEach((p) => { const [a, b] = p.split(':'); d.style.setProperty(a.trim(), b.trim()); }); c.appendChild(d); }); layer.appendChild(c); io(c, 'translate(-50%,-50%) scale(.96)'); break; }
        case 'frame-pip': { const c = box({ right: '6%', bottom: '8%', width: '170px', height: '100px', borderRadius: '12px', border: '1.5px solid rgba(18,19,15,.5)', background: 'rgba(18,19,15,.82)', color: 'rgba(242,238,226,.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '500 11px Inter' }, 'Picture in picture'); layer.appendChild(c); io(c, 'translateY(16px) scale(.94)'); break; }
        case 'frame-rec': { const c = box({ left: '4%', top: '6%', display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 11px', borderRadius: '999px', background: 'rgba(18,19,15,.82)', color: '#fff', font: '600 11px ui-monospace,monospace' }, '<span style="width:8px;height:8px;border-radius:50%;background:#e5484d;display:inline-block"></span>REC 00:12'); layer.appendChild(c); io(c, 'translateY(-8px)'); break; }
        case 'frame-zoom': { const c = centerBox({ width: '150px', height: '150px', borderRadius: '50%', border: '2px solid #1f5eff', background: 'rgba(242,238,226,.2)', boxShadow: '0 0 0 9999px rgba(18,19,15,.25)' }); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.7)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .24 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .84 }, { opacity: 0 }]); break; }

        /* video aids */
        case 'aid-letterbox': { const h = H * .12; const tb = box({ left: '0', right: '0', top: '0', height: h + 'px', background: '#0c0c0c' }); const bb = box({ left: '0', right: '0', bottom: '0', height: h + 'px', background: '#0c0c0c' }); layer.append(tb, bb); A(tb, [{ opacity: 0, transform: 'translateY(-100%)' }, { opacity: 1, transform: 'none', offset: .16 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0, transform: 'translateY(-100%)' }]); A(bb, [{ opacity: 0, transform: 'translateY(100%)' }, { opacity: 1, transform: 'none', offset: .16 }, { opacity: 1, transform: 'none', offset: .84 }, { opacity: 0, transform: 'translateY(100%)' }]); break; }
        case 'aid-margins': { const c = box({ left: '8%', top: '10%', right: '8%', bottom: '10%', border: '1px dashed rgba(31,94,255,.55)' }, '<span style="position:absolute;left:0;top:-18px;font:600 9px ui-monospace,monospace;letter-spacing:.1em;color:#1f5eff">SAFE AREA</span>'); layer.appendChild(c); fade(c); break; }
        case 'aid-vignette': { const c = box({ left: '0', top: '0', right: '0', bottom: '0', background: 'radial-gradient(circle at 50% 50%, transparent 55%, rgba(18,19,15,.45) 100%)' }); layer.appendChild(c); fade(c, .78); break; }
        case 'aid-scrim': { const c = box({ left: '0', top: '0', right: '0', bottom: '0', background: 'linear-gradient(180deg, rgba(18,19,15,0) 30%, rgba(18,19,15,.6) 100%)' }); layer.appendChild(c); fade(c, .82); break; }
        case 'aid-flash': { const c = box({ left: '0', top: '0', right: '0', bottom: '0', background: '#fff' }); layer.appendChild(c); A(c, [{ opacity: 0 }, { opacity: .85, offset: .18 }, { opacity: 0, offset: .5 }, { opacity: 0 }]); break; }
        case 'aid-grid': { const c = box({ left: '0', top: '0', right: '0', bottom: '0', backgroundImage: 'linear-gradient(rgba(18,19,15,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(18,19,15,.12) 1px, transparent 1px)', backgroundSize: '48px 48px' }); layer.appendChild(c); fade(c); break; }
        case 'aid-timecode': { const c = box({ left: '4%', bottom: '5%', font: '600 12px ui-monospace,monospace', color: 'rgba(18,19,15,.6)' }, '00:00:04:12'); layer.appendChild(c); fade(c); break; }
        case 'aid-title-safe': { const c = centerBox({ padding: '6px 12px', border: '1px dashed rgba(31,94,255,.5)', font: '600 9px ui-monospace,monospace', color: '#1f5eff', letterSpacing: '.1em' }, 'TITLE SAFE'); layer.appendChild(c); fade(c); break; }
        case 'aid-crosshair': { const c = centerBox({ width: '60px', height: '60px' }); c.innerHTML = '<span style="position:absolute;left:50%;top:0;bottom:0;width:1px;background:rgba(31,94,255,.6)"></span><span style="position:absolute;top:50%;left:0;right:0;height:1px;background:rgba(31,94,255,.6)"></span><span style="position:absolute;inset:14px;border:1px solid rgba(31,94,255,.5);border-radius:50%"></span>'; layer.appendChild(c); io(c, 'translate(-50%,-50%) scale(1.3)'); break; }
        case 'aid-fadeblack': { const c = box({ left: '0', top: '0', right: '0', bottom: '0', background: '#0c0c0c' }); layer.appendChild(c); A(c, [{ opacity: 0 }, { opacity: .9, offset: .5 }, { opacity: .9, offset: .62 }, { opacity: 0 }]); break; }

        /* quotes & stats */
        case 'quote-mark': { const c = centerBox({ textAlign: 'center' }, '<div style="font:700 70px ' + serif + ';color:#1f5eff;line-height:.6">“</div><div style="font:500 20px ' + serif + ';margin-top:14px">Motion is the message.</div>'); layer.appendChild(c); io(c, 'translate(-50%,-50%) translateY(12px)'); break; }
        case 'quote-card': { const c = centerBox({ width: '68%', padding: '22px 26px', borderRadius: '14px', background: 'rgba(255,255,255,.85)', border: '1px solid rgba(18,19,15,.14)' }, '<div style="font:500 19px ' + serif + ';line-height:1.4">“Every frame should feel designed.”</div><div style="font:500 11px Inter;letter-spacing:.12em;text-transform:uppercase;color:rgba(18,19,15,.5);margin-top:12px">— Maya Sharma</div>'); layer.appendChild(c); io(c, 'translate(-50%,-50%) translateY(14px)'); break; }
        case 'stat-card': { const c = centerBox({ padding: '18px 24px', borderRadius: '14px', background: 'rgba(255,255,255,.88)', border: '1px solid rgba(18,19,15,.14)', textAlign: 'center' }, '<div style="font:600 44px ' + serif + ';color:#1f5eff">1,092</div><div style="font:500 11px Inter;letter-spacing:.14em;text-transform:uppercase;color:rgba(18,19,15,.5);margin-top:4px">motion curves</div>'); layer.appendChild(c); io(c, 'translate(-50%,-50%) translateY(12px)'); break; }
        case 'stat-number': { const c = centerBox({ textAlign: 'center' }, '<div style="font:600 64px ' + serif + '">99.9%</div><div style="font:500 12px Inter;color:rgba(18,19,15,.55)">uptime</div>'); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.9)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .22 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .84 }, { opacity: 0 }]); break; }
        case 'chapter-slide': { const c = box({ left: '6%', top: '40%' }, '<div style="font:600 12px Inter;letter-spacing:.2em;text-transform:uppercase;color:#1f5eff">Chapter 02</div><div style="font:600 40px ' + serif + ';margin-top:6px">The toolkit</div>'); layer.appendChild(c); io(c, 'translateX(-24px)'); break; }
        case 'chapter-number': { const c = centerBox({ textAlign: 'center' }, '<div style="font:600 110px ' + serif + ';line-height:1;color:rgba(18,19,15,.12)">03</div><div style="font:600 15px Inter;letter-spacing:.18em;text-transform:uppercase;margin-top:-18px">Overlays</div>'); layer.appendChild(c); io(c, 'translate(-50%,-50%) scale(.94)'); break; }
        case 'key-command': { const c = centerBox({ display: 'flex', gap: '6px' }, ['⌘', 'K'].map((n) => '<span style="min-width:36px;padding:10px 0;border-radius:9px;border:1px solid rgba(18,19,15,.2);background:rgba(255,255,255,.9);box-shadow:0 3px 0 rgba(18,19,15,.14);font:600 15px/1 ui-monospace,monospace;text-align:center">' + n + '</span>').join('')); layer.appendChild(c); io(c, 'translate(-50%,-50%) translateY(8px)'); break; }
        case 'key-shortcut': { const c = centerBox({ display: 'flex', gap: '6px' }, ['⌘', '⇧', 'S'].map((n) => '<span style="min-width:36px;padding:10px 0;border-radius:9px;border:1px solid rgba(18,19,15,.2);background:rgba(255,255,255,.9);box-shadow:0 3px 0 rgba(18,19,15,.14);font:600 15px/1 ui-monospace,monospace;text-align:center">' + n + '</span>').join('')); layer.appendChild(c); A(c, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.86)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .84 }, { opacity: 0 }]); break; }
        case 'quote-underline': { const c = centerBox({ textAlign: 'center' }, '<div style="font:500 22px ' + serif + '">Fast, clean, MIT</div><div style="height:2px;background:#1f5eff;width:0;margin:8px auto 0"></div>'); layer.appendChild(c); A(c.children[1], [{ width: '0px' }, { width: '120px' }], { duration: dur * .4, delay: dur * .1 }); io(c, 'translate(-50%,-50%) translateY(10px)'); break; }
        case 'badge-rating': { const c = centerBox({ padding: '10px 16px', borderRadius: '12px', background: 'rgba(255,255,255,.9)', border: '1px solid rgba(18,19,15,.14)', font: '600 16px Inter', color: '#ffb703', letterSpacing: '3px' }, '★★★★★'); layer.appendChild(c); io(c, 'translate(-50%,-50%) scale(.9)'); break; }
        default: { const c = centerBox({ font: '600 22px ' + serif }, 'Overlay'); layer.appendChild(c); io(c, 'translate(-50%,-50%) translateY(10px)'); }
      }
      return dur;
    }

    function play(cat, id, speed = 1, pt = null, opts2) {
      opts2 = opts2 || {};
      const list = data.categories[cat];
      const def = list && list.find((d) => d.id === id);
      if (!def) return 0;
      if (opts2.keepSchedule) stopVisual(); else stop();
      if (!def.kind && def.keyframes) return playText(def, speed, opts2);
      if (cat === 'text') return playText(def, speed, opts2);
      if (cat === 'zoom') return playZoom(def, speed, opts2);
      if (cat === 'shake') return playShake(def, speed, opts2);
      if (cat === 'transition') return playTransition(def, speed);
      if (cat === 'click') return playClick(def, speed, pt);
      if (cat === 'ui') return playUi(def, speed);
      if (cat === 'overlay') return playOverlay(def, speed);
      return 0;
    }

    function sequence(steps, speed = 1) {
      stop();
      let t = 0;
      for (const s of steps) {
        const list = data.categories[s.cat] || [];
        const def = list.find((d) => d.id === s.id);
        if (!def) continue;
        const step = (def.dur || 400) / speed + (s.gap || 0);
        seqTimers.push(setTimeout(() => {
          play(s.cat, s.id, speed, s.pt || null, Object.assign({ keepSchedule: true }, s.opts || {}));
        }, t));
        t += step;
      }
      return t;
    }

    function cut(transitionId, swap, speed = 1) {
      const def = (data.categories.transition || []).find((d) => d.id === transitionId);
      if (!def) return 0;
      const dur = playTransition(def, speed);
      if (typeof swap === 'function') {
        seqTimers.push(setTimeout(swap, dur * .42));
      }
      return dur;
    }

    function machine(m = {}) {
      let state = 'out';
      const enterId = m.enter || 'line-up';
      const exitId = m.exit || m.enter || 'line-up';
      const emphasizeId = m.emphasize || 'thump';
      return {
        get state() { return state; },
        enter(speed = 1) { state = 'in'; return play('text', enterId, speed); },
        exit(speed = 1) { state = 'out'; return play('text', exitId, speed, null, { dir: 'out' }); },
        emphasize(speed = 1) { return play('shake', emphasizeId, speed); }
      };
    }

    return { play, stop, sequence, cut, machine, triggerClick };
  }

export { createRuntime };
