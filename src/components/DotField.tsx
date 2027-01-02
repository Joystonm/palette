import { useEffect, useRef } from "react";

type DotFieldProps = {
  className?: string;
  tone?: "light" | "dark";
  strength?: number;
  cell?: number;
  maskSelector?: string;
};

const VERTEX = `
precision highp float;

attribute vec2 aPos;
attribute float aSeed;

uniform vec2 uRes;
uniform float uTime;
uniform float uDpr;
uniform vec2 uPointer;
uniform float uPointerPower;
uniform vec3 uInk;
uniform vec3 uAccentA;
uniform vec3 uAccentB;
uniform float uStrength;
uniform float uHasMask;
uniform vec4 uTitle;
uniform vec4 uRipples[4];

varying vec3 vColor;
varying float vAlpha;

float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 p = aPos + 0.5;
  float t = uTime;

  float waveA = sin(p.x * 0.0062 - t * 0.48 + sin(p.y * 0.0068 + t * 0.24) * 1.9);
  float waveB = sin((p.x + p.y * 0.82) * 0.0081 + t * 0.32);
  float waveC = sin(length(p - vec2(uRes.x * 0.78, uRes.y * 0.18)) * 0.011 - t * 0.64);
  float flow = 0.5 + 0.5 * (waveA * 0.52 + waveB * 0.3 + waveC * 0.24);
  float crest = pow(flow, 2.8);
  float twinkle = 0.5 + 0.5 * sin(aSeed * 61.0 + t * (0.55 + aSeed * 0.7));
  float base = 0.1 + crest * 0.86 + twinkle * 0.11;

  float titleMask = 1.0;
  if (uHasMask > 0.5) {
    vec2 rectCenter = uTitle.xy + uTitle.zw * 0.5;
    vec2 rectHalf = uTitle.zw * 0.5;
    vec2 rectQ = abs(p - rectCenter) - rectHalf;
    float rectDist = length(max(rectQ, vec2(0.0))) + min(max(rectQ.x, rectQ.y), 0.0);
    titleMask = smoothstep(0.0, 92.0, rectDist);
    base *= mix(0.22, 1.0, titleMask);
  }

  vec2 toPointer = p - uPointer;
  float pointerDist = length(toPointer);
  float pointerGlow = exp(-pointerDist * pointerDist / (150.0 * 150.0)) * uPointerPower;
  base += pointerGlow * 0.9;
  vec2 push = normalize(toPointer + vec2(0.001)) * pointerGlow * 7.0;

  for (int i = 0; i < 4; i++) {
    vec4 ripple = uRipples[i];
    if (ripple.w > 0.0) {
      vec2 toRipple = p - ripple.xy;
      float d = length(toRipple);
      float ring = exp(-pow((d - ripple.z) / 24.0, 2.0)) * ripple.w;
      base = max(base, ring * 1.25);
      push += normalize(toRipple + vec2(0.001)) * ring * 15.0;
    }
  }

  float accentPick = smoothstep(0.955, 1.0, hash21(floor(p / 22.0) + vec2(11.0, 3.0)));
  vec3 accent = aSeed > 0.5 ? uAccentA : uAccentB;
  vColor = mix(uInk, accent, accentPick * smoothstep(0.35, 0.9, base) * 0.9);
  vAlpha = clamp((0.14 + base * 1.18) * uStrength, 0.0, 1.0);

  float size = (1.1 + base * 3.0 + pointerGlow * 1.9) * uDpr;
  gl_PointSize = size;
  vec2 clip = ((p + push) / uRes) * 2.0 - 1.0;
  clip.y *= -1.0;
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;

const FRAGMENT = `
precision highp float;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  float a = 1.0 - smoothstep(0.56, 1.0, d);
  gl_FragColor = vec4(vColor * a * vAlpha, a * vAlpha);
}
`;

const PALETTES = {
  dark: {
    ink: [0.98, 0.969, 0.941],
    accentA: [0.886, 0.29, 0.165],
    accentB: [0.922, 0.765, 0.412],
  },
  light: {
    ink: [0.141, 0.137, 0.122],
    accentA: [0.886, 0.29, 0.165],
    accentB: [0.129, 0.275, 0.702],
  },
} as const;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function hashPoint(x: number, y: number) {
  const n = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 1274126177, 2246822519);
  const v = Math.imul(n ^ (n >>> 13), 3266489917);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967295;
}

export function DotField({
  className = "",
  tone = "dark",
  strength = 1,
  cell = 11,
  maskSelector,
}: DotFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const container = canvas.closest<HTMLElement>("section, footer") ?? canvas.parentElement;
    if (!container) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vertex || !fragment) return;
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      return;
    }
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    if (!buffer) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

    const aPos = gl.getAttribLocation(program, "aPos");
    const aSeed = gl.getAttribLocation(program, "aSeed");
    gl.enableVertexAttribArray(aPos);
    gl.enableVertexAttribArray(aSeed);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 12, 0);
    gl.vertexAttribPointer(aSeed, 1, gl.FLOAT, false, 12, 8);

    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uDpr = gl.getUniformLocation(program, "uDpr");
    const uPointer = gl.getUniformLocation(program, "uPointer");
    const uPointerPower = gl.getUniformLocation(program, "uPointerPower");
    const uInk = gl.getUniformLocation(program, "uInk");
    const uAccentA = gl.getUniformLocation(program, "uAccentA");
    const uAccentB = gl.getUniformLocation(program, "uAccentB");
    const uStrength = gl.getUniformLocation(program, "uStrength");
    const uHasMask = gl.getUniformLocation(program, "uHasMask");
    const uTitle = gl.getUniformLocation(program, "uTitle");
    const uRipples = gl.getUniformLocation(program, "uRipples[0]");

    const palette = PALETTES[tone];
    gl.uniform3f(uInk, palette.ink[0], palette.ink[1], palette.ink[2]);
    gl.uniform3f(uAccentA, palette.accentA[0], palette.accentA[1], palette.accentA[2]);
    gl.uniform3f(uAccentB, palette.accentB[0], palette.accentB[1], palette.accentB[2]);
    gl.uniform1f(uStrength, strength);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let dpr = 1;
    let pointCount = 0;
    let raf = 0;
    let visible = true;
    let last = performance.now();
    let elapsed = 2.4;
    let running = false;

    let pointerX = 0;
    let pointerY = 0;
    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerPower = 0;
    let pointerPowerTarget = 0;

    type Ripple = { x: number; y: number; start: number };
    const ripples: Ripple[] = [];

    const draw = (time: number) => {
      if (!pointCount) return;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform1f(uTime, time);
      gl.uniform2f(uPointer, pointerX, pointerY);
      gl.uniform1f(uPointerPower, pointerPower);

      const rippleData = new Float32Array(16);
      const now = performance.now();
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        if (now - ripples[i].start > 1750) ripples.splice(i, 1);
      }
      ripples.slice(0, 4).forEach((ripple, index) => {
        const age = (now - ripple.start) / 1000;
        rippleData[index * 4] = ripple.x;
        rippleData[index * 4 + 1] = ripple.y;
        rippleData[index * 4 + 2] = age * 430;
        rippleData[index * 4 + 3] = Math.pow(Math.max(0, 1 - age / 1.75), 1.7);
      });
      gl.uniform4fv(uRipples, rippleData);
      gl.drawArrays(gl.POINTS, 0, pointCount);
    };

    const rebuild = () => {
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      const area = width * height;
      dpr = Math.min(area > 2_000_000 ? 1 : 2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);

      const spacing = cell;
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;
      const positions = new Float32Array(cols * rows * 3);
      let offset = 0;
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          positions[offset++] = col * spacing;
          positions[offset++] = row * spacing;
          positions[offset++] = hashPoint(col, row);
        }
      }
      pointCount = cols * rows;
      gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

      const maskElement = maskSelector ? container.querySelector<HTMLElement>(maskSelector) : null;
      if (maskElement) {
        const containerRect = container.getBoundingClientRect();
        const rect = maskElement.getBoundingClientRect();
        gl.uniform4f(
          uTitle,
          rect.left - containerRect.left,
          rect.top - containerRect.top,
          rect.width,
          rect.height,
        );
        gl.uniform1f(uHasMask, 1);
      } else {
        gl.uniform4f(uTitle, 0, 0, 0, 0);
        gl.uniform1f(uHasMask, 0);
      }
      gl.uniform2f(uRes, width, height);
      gl.uniform1f(uDpr, dpr);
      draw(elapsed);
    };

    const frame = (now: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      const ease = 1 - Math.exp(-dt * 9);
      pointerX += (pointerTargetX - pointerX) * ease;
      pointerY += (pointerTargetY - pointerY) * ease;
      pointerPower += (pointerPowerTarget - pointerPower) * ease;

      draw(elapsed);
      raf = window.requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || reduceMotion.matches || !visible) return;
      running = true;
      last = performance.now();
      raf = window.requestAnimationFrame(frame);
    };

    const stop = () => {
      running = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    };

    const refreshMotion = () => {
      if (reduceMotion.matches) {
        stop();
        draw(2.4);
      } else if (visible) {
        start();
      }
    };

    const toLocal = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    const onMove = (event: PointerEvent) => {
      const point = toLocal(event);
      pointerTargetX = point.x;
      pointerTargetY = point.y;
      pointerPowerTarget = 1;
    };

    const onLeave = () => {
      pointerPowerTarget = 0;
    };

    const onDown = (event: PointerEvent) => {
      const point = toLocal(event);
      pointerTargetX = point.x;
      pointerTargetY = point.y;
      pointerPowerTarget = 1;
      ripples.push({ x: point.x, y: point.y, start: performance.now() });
      if (ripples.length > 4) ripples.shift();
    };

    const resizeObserver = new ResizeObserver(() => {
      rebuild();
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible) start();
        else stop();
      },
      { rootMargin: "80px 0px" },
    );
    intersectionObserver.observe(container);

    container.addEventListener("pointermove", onMove, { passive: true });
    container.addEventListener("pointerleave", onLeave);
    container.addEventListener("pointerdown", onDown, { passive: true });
    reduceMotion.addEventListener("change", refreshMotion);

    rebuild();
    refreshMotion();

    return () => {
      stop();
      reduceMotion.removeEventListener("change", refreshMotion);
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", onLeave);
      container.removeEventListener("pointerdown", onDown);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [cell, maskSelector, strength, tone]);

  return <canvas ref={canvasRef} className={`dot-field ${className}`.trim()} aria-hidden="true" />;
}
