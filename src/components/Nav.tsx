import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, CloseIcon, CoffeeIcon, MenuIcon } from "./Icons";

const links = [
  { label: "Explore", href: "#library", id: "library" },
  { label: "Skills", href: "/skills", id: "skills" },
  { label: "MCP", href: "/mcp", id: "mcp" },
];

type NavProps = {
  onGetStarted: () => void;
  standalone?: boolean;
  currentPage?: "home" | "skills" | "mcp";
};

export function Nav({ onGetStarted, standalone = false, currentPage = "home" }: NavProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState("");
  const progressRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
      if (window.scrollY < window.innerHeight * 0.7) setActive("");
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progressRef.current?.style.setProperty("--progress", progress.toFixed(4));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const sections = links
      .filter((link) => link.href.startsWith("#"))
      .map((link) => document.getElementById(link.id))
      .filter((el): el is HTMLElement => Boolean(el));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-38% 0px -52% 0px", threshold: [0, 0.2, 0.5] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);
  const currentSection = currentPage === "home" ? active : currentPage;
  const linkHref = (href: string) => (standalone && href.startsWith("#") ? `/${href}` : href);

  return (
    <header className={`nav ${scrolled || standalone ? "is-scrolled" : ""} ${menuOpen ? "menu-open" : ""}`}>
      <nav className="nav__inner" aria-label="Primary">
        <a className="nav__brand" href={standalone ? "/" : "#top"} aria-label="Palette home" onClick={closeMenu}>
          palette<span>.</span>
        </a>

        <div className="nav__links" aria-label="Sections">
          {links.map((link) => (
            <a
              key={link.href}
              href={linkHref(link.href)}
              className={currentSection === link.id ? "is-active" : undefined}
              aria-current={currentSection === link.id ? "location" : undefined}
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="nav__actions">
          <a
            className="nav__support"
            href="https://buymeacoffee.com/joystonjj77"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Buy me a coffee — support Palette"
            data-cursor="Support"
          >
            <CoffeeIcon size={16} />
            <span>Buy me a coffee</span>
          </a>
          <button className="nav__cta" type="button" onClick={onGetStarted}>
            Get started
            <ArrowUpRight size={14} />
          </button>
          <button
            className="nav__menu"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
          </button>
        </div>
      </nav>

      <span ref={progressRef} className="nav__progress" aria-hidden="true" />

      <div id="mobile-menu" className="nav__mobile" hidden={!menuOpen}>
        <div className="nav__mobile-links">
          {links.map((link, index) => (
            <a key={link.href} href={linkHref(link.href)} onClick={closeMenu}>
              <span>0{index + 1}</span>
              {link.label}
              <ArrowUpRight size={17} />
            </a>
          ))}
        </div>
        <button
          className="btn btn--ink nav__mobile-cta"
          type="button"
          onClick={() => {
            closeMenu();
            onGetStarted();
          }}
        >
          Get started
          <ArrowUpRight size={16} />
        </button>
        <p className="nav__mobile-note">Creative judgment for agents that make things.</p>
      </div>
    </header>
  );
}
