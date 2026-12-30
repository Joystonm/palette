import { useEffect, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowUpRight } from "./Icons";
import { Reveal } from "./Reveal";

const exploreLinks = [
  { label: "The library", href: "#library", index: "01" },
  { label: "Skill index", href: "/skills", index: "02" },
  { label: "MCP", href: "/mcp", index: "03" },
  { label: "Creative skills", href: "#skills", index: "04" },
  { label: "Taste lab", href: "#playground", index: "05" },
];

type FooterProps = {
  standalone?: boolean;
};

export function Footer({ standalone = false }: FooterProps) {
  const footerRef = useRef<HTMLElement>(null);
  const pointerFrame = useRef<number | null>(null);
  const pendingPoint = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      if (pointerFrame.current !== null) cancelAnimationFrame(pointerFrame.current);
    };
  }, []);

  const linkHref = (href: string) => (standalone && href.startsWith("#") ? `/${href}` : href);

  const backToTop = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;
    const footer = footerRef.current;
    if (!footer || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = footer.getBoundingClientRect();
    pendingPoint.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    if (pointerFrame.current !== null) return;
    pointerFrame.current = requestAnimationFrame(() => {
      pointerFrame.current = null;
      const point = pendingPoint.current;
      if (!point) return;
      footer.style.setProperty("--footer-x", `${point.x}px`);
      footer.style.setProperty("--footer-y", `${point.y}px`);
    });
  };

  return (
    <footer
      ref={footerRef}
      id="site-footer"
      className="footer"
      onPointerMove={handlePointerMove}
    >
      <div className="footer__grain" aria-hidden="true" />
      <div className="footer__spot" aria-hidden="true" />
      <div className="footer__ghost" aria-hidden="true">
        08
      </div>
      <div className="shell footer__shell">
        <div className="footer__top">
          <Reveal className="footer__lead">
            <p className="footer__kicker">
              <span>08</span> The last course
            </p>
            <h2 className="footer__headline">
              <span className="footer__line" style={{ "--line": 0 } as CSSProperties}>
                <span>Good work</span>
              </span>
              <span className="footer__line" style={{ "--line": 1 } as CSSProperties}>
                <span>starts with</span>
              </span>
              <span className="footer__line footer__line--em" style={{ "--line": 2 } as CSSProperties}>
                <span>
                  <em>good judgment.</em>
                </span>
              </span>
            </h2>
          </Reveal>

          <Reveal className="footer__nav" delay={120}>
            <div className="footer__nav-top">
              <button
                type="button"
                className="footer__orbit"
                onClick={backToTop}
                aria-label="Back to top"
              >
                <svg className="footer__orbit-text" viewBox="0 0 120 120" aria-hidden="true">
                  <defs>
                    <path
                      id="footer-orbit-path"
                      d="M 60,60 m -43,0 a 43,43 0 1,1 86,0 a 43,43 0 1,1 -86,0"
                    />
                  </defs>
                  <text>
                    <textPath href="#footer-orbit-path" startOffset="0%">
                      BACK TO TOP · BACK TO TOP · BACK TO TOP ·
                    </textPath>
                  </text>
                </svg>
                <span className="footer__orbit-arrow">
                  <ArrowUpRight size={20} />
                </span>
              </button>
            </div>

            <div className="footer__cols">
              <div className="footer__col">
                <p className="micro-label">Explore</p>
                <nav aria-label="Footer">
                  {exploreLinks.map((link) => (
                    <a key={link.label} href={linkHref(link.href)}>
                      <span className="footer__link-index">{link.index}</span>
                      {link.label}
                      <ArrowUpRight size={12} className="footer__link-arrow" />
                    </a>
                  ))}
                </nav>
              </div>
              <div className="footer__col footer__col--note">
                <p className="micro-label">A note on the name</p>
                <p>
                  A palette is what you reach for before the first mark. We think agents deserve one too.
                </p>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="footer__credit">
          <p className="micro-label">Skill credits</p>
          <p>
            Every skill in this library belongs to its original creator. Credit stays with the people
            who made it.
          </p>
        </div>

        <div className="footer__legal">
          <span>© 2026 Palette Studio</span>
          <span>Built with attention, not volume.</span>
        </div>
      </div>

      <Reveal className="footer__mega-wrap" delay={80} rootMargin="0px" threshold={0}>
        <div className="footer__mega" aria-hidden="true">
          {"palette".split("").map((letter, index) => (
            <span
              key={`${letter}-${index}`}
              className="footer__mega-letter"
              style={{ "--letter": index } as CSSProperties}
            >
              {letter}
            </span>
          ))}
          <span className="footer__mega-dot">.</span>
        </div>
      </Reveal>
    </footer>
  );
}
