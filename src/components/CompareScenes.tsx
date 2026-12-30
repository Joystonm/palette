import { useId } from "react";

export function WebBeforeScene() {
  return (
    <div className="scene web-before" aria-hidden="true">
      <div className="wb__orb wb__orb--a" />
      <div className="wb__orb wb__orb--b" />
      <div className="wb__nav">
        <strong><i />NovaAI</strong>
        <span>Product</span>
        <span>Solutions</span>
        <span>Pricing</span>
        <span className="wb__navbtn">Get started</span>
      </div>
      <div className="wb__body">
        <span className="wb__pill">The AI-powered platform</span>
        <h4>
          Build <span>faster</span> with AI
        </h4>
        <p>The all-in-one platform for modern teams to create content, automate workflows, and unlock growth.</p>
        <div className="wb__actions">
          <span className="wb__btn">Start free trial</span>
          <span className="wb__link">Book a demo →</span>
        </div>
        <div className="wb__cards">
          <div className="wb__card"><i /><strong>Smart workflows</strong><span /></div>
          <div className="wb__card"><i /><strong>Instant insights</strong><span /></div>
          <div className="wb__card"><i /><strong>Scale faster</strong><span /></div>
        </div>
      </div>
      <span className="wb__watermark">NovaAI 2.0</span>
    </div>
  );
}

export function WebAfterScene() {
  return (
    <div className="scene web-after" aria-hidden="true">
      <div className="wa__nav">
        <strong>Hearth <i>&amp;</i> Form</strong>
        <div>
          <span>Collection</span>
          <span>Journal</span>
          <span>Studio</span>
        </div>
        <span className="wa__visit">Visit the studio ↗</span>
      </div>
      <div className="wa__body">
        <div className="wa__copy">
          <span className="wa__kicker">Studio No. 04 — Stoneware</span>
          <h4>
            Objects for <em>slower</em> mornings.
          </h4>
          <p>Hand-thrown vessels, glazed in ash and clay. Made in small batches for the rituals that anchor a day.</p>
          <span className="wa__link">View the collection <i>→</i></span>
        </div>
        <div className="wa__art">
          <div className="wa__arch" />
          <div className="wa__plinth" />
          <div className="wa__vase wa__vase--tall">
            <span />
          </div>
          <div className="wa__vase wa__vase--round" />
          <div className="wa__bowl" />
          <span className="wa__caption">Ash glaze, pit fired — 2026</span>
        </div>
      </div>
    </div>
  );
}

export function VideoBeforeScene() {
  return (
    <div className="scene video-before" aria-hidden="true">
      <div className="vb__glow vb__glow--a" />
      <div className="vb__glow vb__glow--b" />
      <span className="vb__side vb__side--left">WAIT FOR IT...</span>
      <div className="vb__phone">
        <div className="vb__phone-glow" />
        <div className="vb__badge">PART 3</div>
        <div className="vb__shock">SHOCKING</div>
        <div className="vb__headline">
          YOU WON’T
          <br />
          BELIEVE
          <br />
          <span>THIS!!</span>
        </div>
        <div className="vb__scribble">
          <svg viewBox="0 0 120 70">
            <path d="M8 58C26 20 64 8 104 14M84 2l22 12-14 20" fill="none" stroke="#D7FF45" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="vb__bar"><span /></div>
        <div className="vb__ticks"><i /><i /><i /></div>
      </div>
      <span className="vb__side vb__side--right">100% REAL · NO CAP</span>
      <div className="vb__arrow vb__arrow--one" />
      <div className="vb__arrow vb__arrow--two" />
    </div>
  );
}

function CinemaLandscape() {
  const id = useId().replace(/:/g, "");
  return (
    <svg className="cinema" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#91B5C4" />
          <stop offset="0.5" stopColor="#D9D6BA" />
          <stop offset="1" stopColor="#F1C980" />
        </linearGradient>
        <linearGradient id={`${id}-field`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D8A955" />
          <stop offset="0.6" stopColor="#A47A36" />
          <stop offset="1" stopColor="#4E3A1C" />
        </linearGradient>
        <radialGradient id={`${id}-sun`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFE8AF" />
          <stop offset="0.55" stopColor="#F5CE7F" />
          <stop offset="1" stopColor="#F5CE7F" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#${id}-sky)`} />
      <circle cx="1130" cy="310" r="250" fill={`url(#${id}-sun)`} />
      <circle cx="1130" cy="310" r="92" fill="#F8D891" />

      <path d="M0 520c180-86 330-84 495-24 142 52 284 62 426 8 172-66 338-84 679 12v384H0Z" fill="#7D9195" opacity="0.6" />
      <path d="M0 588c186-62 342-64 520-16 152 42 307 40 472-10 206-62 392-72 608 8v330H0Z" fill="#4F666C" opacity="0.8" />
      <path d="M0 672c212-66 380-64 566-18 172 42 348 36 534-18 182-52 350-44 500 6v258H0Z" fill={`url(#${id}-field)`} />
      <path d="M0 744c256-62 480-58 678-14 214 48 484 40 922-34v204H0Z" fill="#6B4D22" opacity="0.6" />
      <path d="M602 900c76-70 208-130 334-160 72-18 130-24 208-28" fill="none" stroke="#F2D493" strokeWidth="7" strokeLinecap="round" opacity="0.55" />

      <g transform="translate(502 628)">
        <circle cx="0" cy="0" r="16" fill="#22211D" />
        <path d="M-22 24c17-11 33-11 50 0l15 74-27 12-49-6Z" fill="#F0E3CB" />
        <path d="M-10 104h22l12 102h-24l-9-58-12 58h-21Z" fill="#22211D" />
        <path d="M-30 40l-26 62" stroke="#22211D" strokeWidth="9" strokeLinecap="round" />
        <path d="M29 108c16 28 24 58 20 90" fill="none" stroke="#B9583D" strokeWidth="8" strokeLinecap="round" />
      </g>

      <g fill="#352A18" opacity="0.7">
        <path d="M116 730c10-68 18-92 20-138 12 48 22 85 42 138ZM158 730c18-54 31-78 43-114 5 45 1 75-6 114ZM1408 740c-12-58-14-84-24-126-3 48-8 78-24 126ZM1358 740c-12-48-16-72-28-104-5 42-4 68-10 104Z" />
      </g>
    </svg>
  );
}

export function VideoAfterScene() {
  return (
    <div className="scene video-after" aria-hidden="true">
      <CinemaLandscape />
      <div className="va__shade" />
      <div className="va__bar va__bar--top">
        <span>SCENE 04 / 02:18</span>
        <span>24 FPS · 2.39 : 1</span>
      </div>
      <div className="va__title">
        <em>The long way</em> home.
      </div>
      <div className="va__credit">A short film by Mara Voss</div>
      <div className="va__timeline">
        <span />
        <i />
      </div>
      <div className="va__thirds">
        <i />
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}

export function CodeBeforeScene() {
  return (
    <div className="scene code-before" aria-hidden="true">
      <div className="code__chrome">
        <span className="code__dots"><i /><i /><i /></span>
        <span className="code__file">checkout.js</span>
        <span className="code__badge code__badge--warn">Generic draft</span>
      </div>
      <div className="code__stats">
        <span><b>34</b> lines</span>
        <span><b>2</b> loops</span>
        <span>unclear ownership</span>
      </div>
      <pre className="code__block">
        <code>
          <span className="tok-c">{"// calculate the total for the user's cart"}</span>{"\n"}
          <span className="tok-k">function</span> <span className="tok-f">calc</span>(a) {"{"}{"\n"}
          {"  "}<span className="tok-k">let</span> t = <span className="tok-n">0</span>;{"\n"}
          {"  "}<span className="tok-k">for</span> (<span className="tok-k">let</span> i = <span className="tok-n">0</span>; i &lt; a.length; i++) {"{"}{"\n"}
          {"    "}<span className="tok-k">if</span> (a[i].price) {"{"}{"\n"}
          {"      "}t = t + a[i].price * a[i].qty;{"\n"}
          {"    "}{"}"}{"\n"}
          {"  "}{"}"}{"\n"}
          {"  "}<span className="tok-c">{"// TODO: tax? discounts? maybe later"}</span>{"\n"}
          {"  "}<span className="tok-k">return</span> t;{"\n"}
          {"}"}{"\n"}
          {" "}{"\n"}
          <span className="tok-c">{"// and then calcAgain() does the same thing"}</span>
        </code>
      </pre>
      <div className="code__review">
        <span>Review</span>
        <p>“It works, but I’m not sure what it owns.”</p>
      </div>
    </div>
  );
}

export function CodeAfterScene() {
  return (
    <div className="scene code-after" aria-hidden="true">
      <div className="code__chrome">
        <span className="code__dots"><i /><i /><i /></span>
        <span className="code__file">cart.ts</span>
        <span className="code__badge">One clear purpose</span>
      </div>
      <div className="code__stats">
        <span><b>5</b> lines</span>
        <span><b>0</b> side effects</span>
        <span>easy to test</span>
      </div>
      <pre className="code__block">
        <code>
          <span className="tok-k">type</span> <span className="tok-f">Item</span> = {"{"} price: <span className="tok-k">number</span>; qty: <span className="tok-k">number</span> {"}"};{"\n"}
          {"\n"}
          <span className="tok-k">const</span> <span className="tok-f">lineTotal</span> = ({"{"} price, qty {"}"}: Item) =&gt; price * qty;{"\n"}
          {"\n"}
          <span className="tok-k">export function</span> <span className="tok-f">cartTotal</span>(items: Item[]): <span className="tok-k">number</span> {"{"}{"\n"}
          {"  "}<span className="tok-k">return</span> items.reduce((sum, item) =&gt; sum + lineTotal(item), <span className="tok-n">0</span>);{"\n"}
          {"}"}
        </code>
      </pre>
      <div className="code__review code__review--good">
        <span>Review</span>
        <p>“I know exactly what it does — and where to change it.”</p>
      </div>
    </div>
  );
}
