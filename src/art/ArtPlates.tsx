import { useId } from "react";

type ArtProps = { className?: string; fit?: "slice" | "meet" };

const INK = "#24231F";
const CREAM = "#F6EFE2";

export function DesignArt({ className, fit = "slice" }: ArtProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={`art-svg ${className ?? ""}`} viewBox="0 0 800 550" preserveAspectRatio={fit === "meet" ? "xMidYMid meet" : "xMidYMid slice"} aria-hidden="true">
      <defs>
        <pattern id={`${id}-grid`} width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="#C8BBA3" strokeWidth="0.8" opacity="0.55" />
        </pattern>
        <linearGradient id={`${id}-blue`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2D55BE" />
          <stop offset="1" stopColor="#183992" />
        </linearGradient>
        <linearGradient id={`${id}-red`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E46C48" />
          <stop offset="1" stopColor="#BE4529" />
        </linearGradient>
      </defs>

      <rect width="800" height="550" fill="#E9DFCE" />
      <rect width="800" height="550" fill={`url(#${id}-grid)`} />

      <circle cx="548" cy="272" r="182" fill="none" stroke={INK} strokeWidth="1" opacity="0.28" />
      <circle cx="536" cy="264" r="154" fill={`url(#${id}-blue)`} />
      <path d="M538 112c54 10 100 36 127 78" fill="none" stroke={CREAM} strokeWidth="1.2" opacity="0.45" />

      <path d="M104 464V250a86 86 0 0 1 172 0v214Z" fill={`url(#${id}-red)`} />
      <path d="M154 464V264a36 36 0 0 1 72 0v200Z" fill="#E9DFCE" />
      <path d="M190 464V300" stroke={INK} strokeWidth="1" opacity="0.35" />

      <rect x="288" y="324" width="156" height="140" fill="#EBC369" stroke={INK} strokeWidth="1.5" />
      <path d="M288 394h156M366 324v140" stroke={INK} strokeWidth="1" opacity="0.35" />
      <circle cx="366" cy="394" r="26" fill="#E9DFCE" stroke={INK} strokeWidth="1.5" />
      <circle cx="366" cy="394" r="5" fill={INK} />

      <g>
        {Array.from({ length: 13 }).map((_, i) => (
          <rect key={i} x={56 + i * 27} y="486" width="27" height="26" fill={i % 2 === 0 ? INK : "#E9DFCE"} opacity={i % 2 === 0 ? 0.9 : 0.72} />
        ))}
      </g>

      <g fill={INK} fontSize="10" letterSpacing="2" className="svg-sans" fontWeight="600">
        <text x="44" y="46">PALATE STUDY / 01</text>
        <text x="628" y="46">FORM · RHYTHM</text>
      </g>

      <text x="454" y="74" className="svg-serif" fontStyle="italic" fontSize="30" fill={INK}>
        <tspan x="454" dy="0">Tension,</tspan>
        <tspan x="454" dy="34">held in balance.</tspan>
      </text>

      <g stroke={INK} strokeWidth="1" opacity="0.5" fill="none">
        <path d="M104 250h-22M104 464h-22M276 250h22M276 464h22" />
        <path d="M60 250v214" strokeDasharray="3 5" />
      </g>
      <g className="svg-mono" fill={INK} fontSize="10" opacity="0.72">
        <text x="62" y="222">214</text>
        <text x="284" y="300">A / 02</text>
        <text x="48" y="538">01 — CONTRAST · PROPORTION · RESTRAINT</text>
      </g>
      <circle cx="747" cy="504" r="7" fill="#E24A2A" />
      <path d="M708 504h24" stroke={INK} strokeWidth="1" opacity="0.4" />
    </svg>
  );
}

export function StoryArt({ className, fit = "slice" }: ArtProps) {
  const id = useId().replace(/:/g, "");
  const holes = Array.from({ length: 18 });
  return (
    <svg className={`art-svg ${className ?? ""}`} viewBox="0 0 600 750" preserveAspectRatio={fit === "meet" ? "xMidYMid meet" : "xMidYMid slice"} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1B3B99" />
          <stop offset="0.58" stopColor="#3E62B9" />
          <stop offset="1" stopColor="#D6A876" />
        </linearGradient>
        <radialGradient id={`${id}-sun`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FBE2A6" />
          <stop offset="0.62" stopColor="#F1BC67" />
          <stop offset="1" stopColor="#F1BC67" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-poster`}>
          <rect x="58" y="88" width="484" height="572" rx="3" />
        </clipPath>
      </defs>

      <rect width="600" height="750" fill="#E8DECB" />
      <g fill={INK} fontSize="10" letterSpacing="2.2" className="svg-sans" fontWeight="600">
        <text x="32" y="42">PALATE STUDY / 02</text>
        <text x="438" y="42">VISUAL STORYTELLING</text>
      </g>

      <g clipPath={`url(#${id}-poster)`}>
        <rect x="58" y="88" width="484" height="572" fill={`url(#${id}-sky)`} />
        <circle cx="344" cy="274" r="150" fill={`url(#${id}-sun)`} />
        <circle cx="344" cy="274" r="78" fill="#F2C06D" />

        <g fill={CREAM} opacity="0.75">
          <circle cx="160" cy="160" r="1.5" />
          <circle cx="232" cy="126" r="1.1" />
          <circle cx="430" cy="148" r="1.6" />
          <circle cx="474" cy="210" r="1.1" />
          <circle cx="138" cy="226" r="1.1" />
        </g>

        <path d="M58 432c76-38 130-42 200-10 62 28 108 20 170-14 48-26 84-31 114-22v274H58Z" fill="#6F82AE" opacity="0.7" />
        <path d="M58 488c66-44 127-48 198-18 62 26 112 10 172-20 61-31 110-33 172-4v214H58Z" fill="#2C4A9C" />
        <path d="M58 560c80-40 155-46 223-20 54 20 104 20 177-8 58-22 101-18 142-2v130H58Z" fill="#17244F" />
        <path d="M58 612c110-24 212-24 300 4 80 26 166 24 242-6v50H58Z" fill="#171A2A" />

        <path d="M86 604c74-8 126-22 181-52 46-25 82-46 128-44" fill="none" stroke="#EBC887" strokeWidth="2" strokeLinecap="round" opacity="0.75" />

        <g transform="translate(280 464)">
          <circle cx="0" cy="0" r="9" fill="#F4E7D0" />
          <path d="M-10 12c8-5 17-5 25 0l8 46c-9 5-19 5-28 1l-9-23-8 22c-6 1-11-2-14-6Z" fill="#E3D3B8" />
          <path d="M-2 58h16l2 36h-8l-4-24-5 24h-8Z" fill="#141725" />
          <path d="M12 10c11 8 17 22 19 41" fill="none" stroke="#D55538" strokeWidth="4" strokeLinecap="round" />
        </g>

        <g fill={CREAM}>
          {holes.map((_, i) => (
            <g key={i}>
              <rect x="68" y={104 + i * 30} width="14" height="18" rx="3" opacity="0.9" />
              <rect x="518" y={104 + i * 30} width="14" height="18" rx="3" opacity="0.9" />
            </g>
          ))}
        </g>

        <rect x="94" y="112" width="106" height="25" rx="12.5" fill="#171A2A" opacity="0.84" />
        <text x="108" y="129" fill={CREAM} fontSize="9" letterSpacing="1.8" className="svg-sans" fontWeight="600">SCENE 01 / DUSK</text>

        <g fill={CREAM} fontSize="9.5" letterSpacing="1.6" className="svg-sans" fontWeight="600">
          <text x="98" y="620">FRAME 24A</text>
          <text x="456" y="620">24 MM</text>
        </g>
      </g>

      <rect x="58" y="88" width="484" height="572" rx="3" fill="none" stroke={INK} strokeWidth="1.2" opacity="0.4" />

      <text x="32" y="704" className="svg-serif" fontStyle="italic" fontSize="27" fill={INK}>
        Every frame should earn the next.
      </text>
      <g fill={INK} fontSize="10" letterSpacing="1.8" className="svg-mono" opacity="0.7">
        <text x="32" y="728">SEQUENCE · TENSION · RELEASE</text>
        <text x="490" y="728">02 / 06</text>
      </g>
    </svg>
  );
}

export function MotionArt({ className, fit = "slice" }: ArtProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={`art-svg ${className ?? ""}`} viewBox="0 0 800 600" preserveAspectRatio={fit === "meet" ? "xMidYMid meet" : "xMidYMid slice"} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#84AEBF" />
          <stop offset="0.56" stopColor="#D5D2B4" />
          <stop offset="1" stopColor="#EDC780" />
        </linearGradient>
        <linearGradient id={`${id}-field`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D4A451" />
          <stop offset="1" stopColor="#735020" />
        </linearGradient>
        <clipPath id={`${id}-frame`}>
          <rect x="38" y="78" width="724" height="398" rx="4" />
        </clipPath>
      </defs>

      <rect width="800" height="600" fill="#1E1D1A" />

      <g fill={CREAM} fontSize="10" letterSpacing="2.2" className="svg-sans" fontWeight="600">
        <text x="38" y="48">PALATE STUDY / 03</text>
        <text x="626" y="48">VIDEO DIRECTION</text>
      </g>

      <g clipPath={`url(#${id}-frame)`}>
        <rect x="38" y="78" width="724" height="398" fill={`url(#${id}-sky)`} />
        <circle cx="588" cy="212" r="76" fill="#F6D48A" opacity="0.96" />
        <circle cx="588" cy="212" r="112" fill="#F6D48A" opacity="0.14" />

        <path d="M38 348c92-40 167-40 235-9 68 31 134 45 201 10 70-36 152-28 288 11v116H38Z" fill="#768A90" opacity="0.72" />
        <path d="M38 382c80-31 149-29 233 1 68 24 114 38 194 18 86-22 175-12 297 27v48H38Z" fill="#4F646A" opacity="0.85" />
        <path d="M38 426c124-42 224-30 324-1 95 28 200 24 400-12v63H38Z" fill={`url(#${id}-field)`} />
        <path d="M312 476c65-14 137-18 223-9" fill="none" stroke="#F4D89A" strokeWidth="2" opacity="0.5" />

        <g transform="translate(246 407)">
          <circle cx="0" cy="0" r="6.5" fill="#1D1C19" />
          <path d="M-8 9c6-4 12-4 18 0l5 27-9 4-17-2Z" fill="#EFE4CF" />
          <path d="M-2 38h6l4 37h-8l-2-21-4 21h-7Z" fill="#1D1C19" />
          <path d="M-11 16l-9 23" stroke="#1D1C19" strokeWidth="3.4" strokeLinecap="round" />
        </g>

        <g fill="#2B2A25" opacity="0.72">
          <path d="M96 476c4-25 6-35 7-52 3 17 6 30 13 52ZM112 476c7-20 12-28 15-42 1 17 0 28-3 42ZM688 476c-4-19-5-26-8-39-1 15-2 24-6 39ZM668 476c-4-17-4-27-4-40-5 15-8 25-15 40Z" />
        </g>

        <g stroke="#FFF9EE" strokeWidth="0.8" opacity="0.35">
          <path d="M279.3 78v398M520.6 78v398M38 210.6h724M38 343.3h724" />
        </g>

        <rect x="58" y="98" width="96" height="24" rx="12" fill="#1E1D1A" opacity="0.78" />
        <circle cx="73" cy="110" r="3.5" fill="#E2573A" />
        <text x="83" y="113.5" fill={CREAM} fontSize="8.5" letterSpacing="1.4" className="svg-sans" fontWeight="600">SCENE 04</text>

        <text x="60" y="434" className="svg-serif" fontStyle="italic" fontSize="32" fill="#FFF9EE">
          The long way home.
        </text>
        <text x="60" y="454" fill="#FFF9EE" fontSize="9" letterSpacing="1.8" className="svg-sans" opacity="0.85">
          24 FPS · 2.39 : 1 · 35MM
        </text>
      </g>

      <rect x="38" y="78" width="724" height="398" rx="4" fill="none" stroke={CREAM} strokeWidth="1" opacity="0.3" />

      <g>
        <path d="M56 524h688" stroke={CREAM} strokeWidth="1" opacity="0.28" />
        <path d="M56 524h258" stroke={CREAM} strokeWidth="1.4" opacity="0.9" />
        {Array.from({ length: 11 }).map((_, i) => (
          <path key={i} d={`M${56 + i * 68.8} 518v12`} stroke={CREAM} strokeWidth="1" opacity="0.38" />
        ))}
        <circle cx="314" cy="524" r="7" fill="#E2573A" stroke={CREAM} strokeWidth="2" />
        <g fill={CREAM} fontSize="9" letterSpacing="1.4" className="svg-mono" opacity="0.7">
          <text x="56" y="552">00:00</text>
          <text x="342" y="552">SCENE 04 — HOLD</text>
          <text x="708" y="552">00:24</text>
        </g>
      </g>
    </svg>
  );
}

export function TypeArt({ className, fit = "slice" }: ArtProps) {
  return (
    <svg className={`art-svg ${className ?? ""}`} viewBox="0 0 800 500" preserveAspectRatio={fit === "meet" ? "xMidYMid meet" : "xMidYMid slice"} aria-hidden="true">
      <rect width="800" height="500" fill="#EFE6D7" />

      <g stroke={INK} opacity="0.16" strokeWidth="0.8">
        <path d="M40 90h720M40 155h720M40 220h720M40 285h720M40 350h720M40 415h720" />
        <path d="M60 24v452M740 24v452" />
      </g>

      <rect x="408" y="92" width="332" height="258" fill="#EBC369" />
      <circle cx="748" cy="68" r="13" fill="#E24A2A" />

      <text x="56" y="348" className="svg-serif" fontSize="300" letterSpacing="-18" fill={INK}>Aa</text>
      <text x="424" y="342" className="svg-sans" fontWeight="700" fontSize="238" letterSpacing="-15" fill={INK}>Aa</text>

      <g fill="#E24A2A">
        <circle cx="73" cy="356" r="4" />
        <circle cx="455" cy="356" r="4" />
      </g>
      <path d="M56 356h680" stroke={INK} strokeWidth="0.8" opacity="0.35" strokeDasharray="2 6" />

      <g fill={INK} fontSize="10" letterSpacing="2" className="svg-sans" fontWeight="600">
        <text x="40" y="42">PALATE STUDY / 04</text>
        <text x="520" y="42">TYPOGRAPHY &amp; COMPOSITION</text>
      </g>

      <g fill={INK} opacity="0.8">
        <text x="62" y="384" fontSize="9" letterSpacing="1.6" className="svg-mono">LORA / 400</text>
        <text x="438" y="384" fontSize="9" letterSpacing="1.6" className="svg-mono">MANROPE / 700</text>
      </g>

      <text x="42" y="456" className="svg-serif" fontStyle="italic" fontSize="28" fill={INK}>
        Contrast, with manners.
      </text>
      <g fill={INK} fontSize="9.5" letterSpacing="1.6" className="svg-mono" opacity="0.72">
        <text x="570" y="452">GRID 12 · BASELINE 8</text>
        <text x="662" y="476">04 / 06</text>
      </g>
    </svg>
  );
}

const codeLines: { n: number; parts: [string, string][] }[] = [
  { n: 1, parts: [["const", "#E58B6C"], [" layout = {", "#F3ECDE"]] },
  { n: 2, parts: [["  rhythm", "#D9D2C3"], [": ", "#9C9587"], ["8", "#E8C36D"], [",", "#9C9587"]] },
  { n: 3, parts: [["  columns", "#D9D2C3"], [": ", "#9C9587"], ["12", "#E8C36D"], [",", "#9C9587"]] },
  { n: 4, parts: [["  contrast", "#D9D2C3"], [": ", "#9C9587"], ["'quiet'", "#A8C095"], [",", "#9C9587"]] },
  { n: 5, parts: [["};", "#F3ECDE"]] },
  { n: 6, parts: [["", "#F3ECDE"]] },
  { n: 7, parts: [["export function", "#E58B6C"], [" compose", "#E8C36D"], ["(content) {", "#F3ECDE"]] },
  { n: 8, parts: [["  return", "#E58B6C"], [" place", "#F3ECDE"], ["(content, layout);", "#F3ECDE"]] },
  { n: 9, parts: [["}", "#F3ECDE"]] },
];

export function CodeArt({ className, fit = "slice" }: ArtProps) {
  return (
    <svg className={`art-svg ${className ?? ""}`} viewBox="0 0 800 500" preserveAspectRatio={fit === "meet" ? "xMidYMid meet" : "xMidYMid slice"} aria-hidden="true">
      <defs>
        <pattern id="code-grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M32 0H0V32" fill="none" stroke="#F6EFE2" strokeWidth="0.5" opacity="0.05" />
        </pattern>
      </defs>
      <rect width="800" height="500" fill="#23221E" />
      <rect width="800" height="500" fill="url(#code-grid)" />

      <g>
        <circle cx="38" cy="36" r="4.5" fill="#E2573A" />
        <circle cx="55" cy="36" r="4.5" fill="#E8C36D" />
        <circle cx="72" cy="36" r="4.5" fill="#9DB28C" />
        <text x="96" y="40" className="svg-mono" fontSize="10" fill={CREAM} opacity="0.64">compose.ts</text>
        <path d="M32 62h470" stroke={CREAM} strokeWidth="1" opacity="0.12" />
      </g>

      <g className="svg-mono" fontSize="15.5">
        {codeLines.map((line) => (
          <g key={line.n} transform={`translate(0 ${104 + (line.n - 1) * 29})`}>
            <text x="44" fill={CREAM} opacity="0.3" fontSize="11">{line.n}</text>
            <text x="84">
              {line.parts.map(([text, color], i) => (
                <tspan key={i} fill={color}>{text}</tspan>
              ))}
            </text>
          </g>
        ))}
      </g>

      <g transform="translate(556 470) rotate(-3)">
        <rect x="-132" y="-184" width="258" height="318" rx="7" fill="#EFE6D7" />
        <circle cx="-100" cy="-152" r="6" fill="#E24A2A" />
        <text x="-84" y="-148" className="svg-mono" fontSize="9" fill={INK} letterSpacing="1.4">NOTE / 03</text>
        <text x="-106" y="-104" className="svg-serif" fontStyle="italic" fontSize="27" fill={INK}>
          <tspan x="-106" dy="0">Less, but in</tspan>
          <tspan x="-106" dy="31">the right place.</tspan>
        </text>
        <g stroke={INK} strokeWidth="1" opacity="0.22">
          <path d="M-106 -48h200M-106 -20h200M-106 8h148" />
        </g>
        <g fill={INK} fontSize="9" letterSpacing="1.5" className="svg-mono">
          <text x="-106" y="48">ONE JOB</text>
          <text x="-42" y="48">ONE NAME</text>
          <text x="30" y="48">ONE PATH</text>
        </g>
        <g fill={INK} opacity="0.35">
          <circle cx="0" cy="84" r="2" />
          <circle cx="18" cy="84" r="2" />
          <circle cx="36" cy="84" r="2" />
        </g>
      </g>

      <text x="38" y="478" fill={CREAM} fontSize="9.5" letterSpacing="2" className="svg-sans" fontWeight="600" opacity="0.6">
        PALATE STUDY / 05
      </text>
    </svg>
  );
}

export function ThinkingArt({ className, fit = "slice" }: ArtProps) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={`art-svg ${className ?? ""}`} viewBox="0 0 600 750" preserveAspectRatio={fit === "meet" ? "xMidYMid meet" : "xMidYMid slice"} aria-hidden="true">
      <defs>
        <pattern id={`${id}-dots`} width="26" height="26" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill={CREAM} opacity="0.28" />
        </pattern>
      </defs>
      <rect width="600" height="750" fill="#D65838" />
      <rect width="600" height="750" fill={`url(#${id}-dots)`} />
      <rect x="24" y="24" width="552" height="702" fill="none" stroke={CREAM} strokeWidth="1" opacity="0.4" />

      <g fill={CREAM} fontSize="10" letterSpacing="2.2" className="svg-sans" fontWeight="600">
        <text x="42" y="53">PALATE STUDY / 06</text>
        <text x="432" y="53">PROBLEM SOLVING</text>
      </g>

      <circle cx="300" cy="302" r="190" fill="none" stroke={CREAM} strokeWidth="1.4" opacity="0.65" />
      <circle cx="300" cy="302" r="160" fill="none" stroke={CREAM} strokeWidth="1" opacity="0.25" strokeDasharray="3 7" />
      <path d="M300 112a190 190 0 0 1 165 94" fill="none" stroke={CREAM} strokeWidth="8" strokeLinecap="round" />

      <circle cx="398" cy="370" r="112" fill="#1F43AA" />
      <circle cx="398" cy="370" r="70" fill="none" stroke={CREAM} strokeWidth="1" opacity="0.35" />
      <circle cx="232" cy="252" r="50" fill="#EFC36C" />

      <path d="M88 486c56-104 108-78 148-146 42-70 104-84 159-34 46 42 26 108 104 110" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="88" cy="486" r="10" fill={CREAM} stroke={INK} strokeWidth="3" />
      <circle cx="236" cy="340" r="8" fill={INK} />
      <circle cx="395" cy="306" r="8" fill={CREAM} stroke={INK} strokeWidth="2.5" />
      <path d="M478 408l24 8-10 22" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />

      <g className="svg-mono" fill={CREAM} fontSize="9.5" letterSpacing="1.5" opacity="0.9">
        <text x="64" y="512">01 NOTICE</text>
        <text x="258" y="186">02 REFRAME</text>
        <text x="462" y="452">03 RESOLVE</text>
      </g>

      <text x="42" y="586" className="svg-serif" fontStyle="italic" fontSize="38" fill={CREAM}>
        <tspan x="42" dy="0">Change the frame,</tspan>
        <tspan x="42" dy="43">not the facts.</tspan>
      </text>

      <path d="M42 664h316" stroke={CREAM} strokeWidth="1" opacity="0.35" />
      <g fill={CREAM} fontSize="9.5" letterSpacing="1.7" className="svg-sans" fontWeight="600" opacity="0.85">
        <text x="42" y="690">CONSTRAINT IS A MATERIAL.</text>
        <text x="488" y="712">06 / 06</text>
      </g>
    </svg>
  );
}
