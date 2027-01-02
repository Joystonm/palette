import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import skillsJson from "../data/skills.json";
import { ArrowUpRight, CheckIcon, ChevronDownIcon, CloseIcon, CopyIcon, DownloadIcon, SearchIcon } from "./Icons";
import { Reveal } from "./Reveal";

type SkillRecord = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  category: string;
  domain: string;
  niche: string | null;
  link: string | null;
  installCommand: string | null;
  tags: string[];
  hasTests: boolean;
  hasFullSkill: boolean;
  contentStatus: string;
  bundle: number;
};

type SkillData = {
  generatedAt: string;
  attribution: string;
  totals: { all: number; withFullSkill: number };
  categories: { id: string; label: string; count: number }[];
  skills: SkillRecord[];
};

const data = skillsJson as SkillData;
const PAGE_SIZE = 12;

const bundleCache = new Map<number, Promise<Record<string, string>>>();

const loadBundle = (bundle: number) => {
  let pending = bundleCache.get(bundle);
  if (!pending) {
    pending = fetch(`/skill-bundles/bundle-${bundle}.json`).then((response) =>
      response.ok ? response.json() : {},
    );
    bundleCache.set(bundle, pending);
  }
  return pending;
};

const loadSkillContent = async (skill: SkillRecord) => {
  const bundle = await loadBundle(skill.bundle);
  return typeof bundle[skill.slug] === "string" ? bundle[skill.slug] : "";
};

type Availability = "all" | "full" | "brief";
type SortMode = "relevance" | "az";

type CategoryTab = {
  key: string;
  label: string;
  count: number;
  match: (skill: SkillRecord) => boolean;
};

const textMatch = (pattern: RegExp) => (skill: SkillRecord) =>
  pattern.test([skill.niche ?? "", skill.name, ...(skill.tags ?? [])].join(" ").toLowerCase());

const DOMAIN_TYPES = ["Game Dev", "Finance", "Social Media", "Frontend", "Backend"];

const TYPE_DEFINITIONS: { key: string; label: string; match: CategoryTab["match"] }[] = [
  ...DOMAIN_TYPES.map((domain) => ({
    key: `type:${domain}`,
    label: domain,
    match: (skill: SkillRecord) => skill.domain === domain,
  })),
  {
    key: "type:ai-ml",
    label: "AI & ML",
    match: textMatch(/\b(ai|ml|llm|machine learning|deep research|notebooklm|ai \/ ml|prompt engineering)\b/),
  },
  {
    key: "type:3d-webgl",
    label: "3D & WebGL",
    match: textMatch(/\b(3d|webgl|threejs|three\.js|three|shader|godot|unity|unreal|voxel|gltf|lottie|spline|web game|scroll & gsap)\b/),
  },
  {
    key: "type:data",
    label: "Data & Analytics",
    match: textMatch(/\b(data|datasets|analytics|spreadsheet|sheets|equity|backtesting|financial modeling|visualization|data visualization|reports)\b/),
  },
  {
    key: "type:databases",
    label: "Databases",
    match: textMatch(/\b(databases|database|baas|sql|postgres|firebase|supabase|prisma|neon|convex)\b/),
  },
  {
    key: "type:devops",
    label: "DevOps & Cloud",
    match: textMatch(/\b(devops|cloud|infra|deploy|deployment|kubernetes|docker|terraform|server)\b/),
  },
  {
    key: "type:marketing",
    label: "Marketing",
    match: textMatch(/\b(marketing|copywriting|seo|content strategy|social listening|growth|branding|email)\b/),
  },
  {
    key: "type:mobile",
    label: "Mobile",
    match: textMatch(/\b(mobile|ios|android|flutter|swift|kotlin|expo|react native)\b/),
  },
  {
    key: "type:agents",
    label: "Agents",
    match: textMatch(/\b(agent|agents|mcp|orchestration|skill management)\b/),
  },
  {
    key: "type:scraping",
    label: "Web Scraping",
    match: textMatch(/\b(scraping|scrape|crawl|browser|playwright|puppeteer|selenium|firecrawl|apify)\b/),
  },
  {
    key: "type:ui-ux",
    label: "UI & UX",
    match: textMatch(/\b(ui|ux|design system|design systems|figma|tailwind|shadcn|component|components|web quality|accessibility)\b/),
  },
  {
    key: "type:accessibility",
    label: "Accessibility",
    match: textMatch(/\b(accessibility|a11y|wcag|aria)\b/),
  },
];

const PRIMARY_CATEGORIES: CategoryTab[] = data.categories.map((item) => ({
  key: item.id,
  label: item.label,
  count: item.count,
  match: (skill) => skill.category === item.id,
}));

const TYPE_TABS: CategoryTab[] = TYPE_DEFINITIONS.map((item) => ({
  ...item,
  count: data.skills.filter(item.match).length,
}));

const CATEGORY_TABS: CategoryTab[] = [...PRIMARY_CATEGORIES, ...TYPE_TABS];

function categoryLabel(id: string) {
  return data.categories.find((category) => category.id === id)?.label ?? id;
}

function CountUp({ value, start }: { value: number; start: boolean }) {
  const [display, setDisplay] = useState(start ? value : 0);

  useEffect(() => {
    if (!start) {
      setDisplay(0);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return;
    }
    let frame = 0;
    const duration = 950;
    const startedAt = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [start, value]);

  return <>{display}</>;
}

export function SkillIndex({ standalone = false }: { standalone?: boolean }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [availability, setAvailability] = useState<Availability>("all");
  const [installOnly, setInstallOnly] = useState(false);
  const [sort, setSort] = useState<SortMode>("relevance");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<SkillRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState("");
  const [statsVisible, setStatsVisible] = useState(false);

  const statsRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [query, category, availability, installOnly, sort]);

  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("skill");
    if (!slug) return;
    const match = data.skills.find((skill) => skill.slug === slug);
    if (match) setSelected(match);
  }, []);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "/" || selected) return;
      const target = event.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (typing) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  useEffect(() => {
    if (!selected) return;
    lastFocused.current = document.activeElement as HTMLElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setCopied(false);
    closeRef.current?.focus();

    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelected(null);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      lastFocused.current?.focus();
    };
  }, [selected]);

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!selected) {
      setPreview("");
      return;
    }
    let cancelled = false;
    setPreview("");
    loadSkillContent(selected)
      .then((text) => {
        if (!cancelled) setPreview(text);
      })
      .catch(() => {
        if (!cancelled) setPreview("");
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  useEffect(() => {
    const stats = statsRef.current;
    if (!stats) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStatsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setStatsVisible(true);
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(stats);
    return () => observer.disconnect();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const activeTab = category === "all" ? undefined : CATEGORY_TABS.find((tab) => tab.key === category);
    const matched = data.skills.filter((skill) => {
      if (activeTab && !activeTab.match(skill)) return false;
      if (availability === "full" && !skill.hasFullSkill) return false;
      if (availability === "brief" && skill.contentStatus !== "catalog-only") return false;
      if (installOnly && !skill.installCommand) return false;
      return true;
    });

    let results = matched;
    if (q) {
      const score = (skill: SkillRecord) => {
        const name = skill.name.toLowerCase();
        let value = 0;
        if (name === q) value += 100;
        else if (name.startsWith(q)) value += 60;
        else if (name.includes(q)) value += 40;
        if (skill.tags.some((tag) => tag.toLowerCase() === q)) value += 30;
        if (skill.domain.toLowerCase().includes(q) || skill.category.includes(q)) value += 20;
        const haystack = [skill.summary, skill.description, skill.niche ?? "", skill.installCommand ?? ""]
          .join(" ")
          .toLowerCase();
        if (haystack.includes(q)) value += 10;
        return value;
      };

      results = matched
        .map((skill) => ({ skill, score: score(skill) }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score || a.skill.name.localeCompare(b.skill.name))
        .map((item) => item.skill);
    }

    if (sort === "az") {
      results = [...results].sort((a, b) => a.name.localeCompare(b.name));
    }
    return results;
  }, [query, category, availability, installOnly, sort]);

  const shown = filtered.slice(0, visible);
  const hasQuery = query.trim().length > 0;

  const resetFacets = () => {
    setAvailability("all");
    setInstallOnly(false);
    setSort("relevance");
  };

  const clearAll = () => {
    setQuery("");
    setCategory("all");
    resetFacets();
    searchRef.current?.focus();
  };

  const activeFilters =
    Number(availability !== "all") +
    Number(installOnly) +
    Number(sort !== "relevance");

  const copyCommand = async () => {
    if (!selected?.installCommand) return;
    try {
      await navigator.clipboard.writeText(selected.installCommand);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = selected.installCommand;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    setCopied(true);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 2200);
  };

  const modalNote = (skill: SkillRecord) => {
    if (skill.contentStatus === "catalog-only") {
      return "Skill brief — save this overview to your library.";
    }
    return "Complete skill instructions — download the SKILL.md from the Palette library.";
  };

  const downloadSkill = async () => {
    if (!selected) return;
    const content = preview || (await loadSkillContent(selected));
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${selected.slug}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="index-section" id="skill-index" aria-labelledby="index-title">
      <div className="shell">
        {standalone && (
          <a className="index__back" href="/">
            <span aria-hidden="true">←</span> Back to Palette home
          </a>
        )}
        <div className="index__head">
          <Reveal>
            <p className="eyebrow">
              <span className="eyebrow__num">02</span> The skill index
            </p>
            <h2 className="display" id="index-title">
              The library, <em>in full.</em>
            </h2>
          </Reveal>
          <Reveal className="index__intro" delay={120}>
            <p>
              From art direction and motion to code, research, and security. Search the full
              collection or browse by discipline — every entry has a clear purpose.
            </p>
            <div
              className="index__stats"
              ref={statsRef}
              role="img"
              aria-label={`${data.totals.all} skills, ${data.totals.withFullSkill} full instructions, ${TYPE_TABS.length} types, ${Math.max(0, data.categories.length - 1)} disciplines`}
            >
              <div aria-hidden="true">
                <strong><CountUp value={data.totals.all} start={statsVisible} /></strong>
                <span>skills</span>
              </div>
              <div aria-hidden="true">
                <strong><CountUp value={data.totals.withFullSkill} start={statsVisible} /></strong>
                <span>full instructions</span>
              </div>
              <div aria-hidden="true">
                <strong><CountUp value={TYPE_TABS.length} start={statsVisible} /></strong>
                <span>types</span>
              </div>
              <div aria-hidden="true">
                <strong><CountUp value={Math.max(0, data.categories.length - 1)} start={statsVisible} /></strong>
                <span>disciplines</span>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal delay={100}>
          <div className="index__controls">
            <label className="index-search">
              <SearchIcon size={17} />
              <span className="sr-only">Search skills</span>
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search skills, tools, or outcomes…"
                autoComplete="off"
                spellCheck={false}
              />
              {query ? (
                <button
                  type="button"
                  className="index-search__clear"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery("");
                    searchRef.current?.focus();
                  }}
                >
                  <CloseIcon size={14} />
                </button>
              ) : (
                <kbd aria-hidden="true">/</kbd>
              )}
            </label>

            <div className="index-filters" role="group" aria-label="Filter skills by discipline">
              {PRIMARY_CATEGORIES.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`index-filter ${category === item.key ? "is-active" : ""}`}
                  aria-pressed={category === item.key}
                  onClick={() => setCategory(item.key)}
                >
                  {item.label}
                  <span className="index-filter__count">{item.count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="index-type-row">
            <span className="index-type-row__label">Browse by type</span>
            <div className="index-filters index-filters--types" role="group" aria-label="Filter skills by specialty type">
              {TYPE_TABS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`index-filter ${category === item.key ? "is-active" : ""}`}
                  aria-pressed={category === item.key}
                  onClick={() => setCategory(item.key)}
                >
                  {item.label}
                  <span className="index-filter__count">{item.count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="index__facets" role="group" aria-label="Refine skill results">
            <label className="index-select">
              <span className="sr-only">Filter by format</span>
              <select value={availability} onChange={(event) => setAvailability(event.target.value as Availability)}>
                <option value="all">Any format</option>
                <option value="full">Full instructions</option>
                <option value="brief">Brief only</option>
              </select>
              <ChevronDownIcon size={13} />
            </label>
            <button
              type="button"
              className={`index-toggle ${installOnly ? "is-active" : ""}`}
              aria-pressed={installOnly}
              onClick={() => setInstallOnly((value) => !value)}
            >
              Install command
            </button>
            <label className="index-select index-select--sort">
              <span className="sr-only">Sort skills</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
                <option value="relevance">Sort: Relevance</option>
                <option value="az">Sort: A–Z</option>
              </select>
              <ChevronDownIcon size={13} />
            </label>
            {activeFilters > 0 && (
              <button type="button" className="index__reset" onClick={resetFacets}>
                Reset refinements
              </button>
            )}
          </div>

          <div className="index__meta">
            <p aria-live="polite">
              Showing <strong>{shown.length}</strong> of <strong>{filtered.length}</strong>{" "}
              {filtered.length === 1 ? "skill" : "skills"}
              {hasQuery ? <> for “{query.trim()}”</> : null}
            </p>
          </div>

          {filtered.length > 0 ? (
            <>
              <ol className="index-list">
                {shown.map((skill, index) => (
                  <li
                    key={skill.id}
                    className="index-row"
                    style={{ "--row-index": Math.min(index, 12) } as CSSProperties}
                  >
                    <button
                      type="button"
                      className="index-row__button"
                      aria-haspopup="dialog"
                      aria-label={`View ${skill.name}`}
                      data-cursor="Open skill"
                      onClick={() => setSelected(skill)}
                    >
                      <span className="index-row__main">
                        <span className="index-row__dot" data-cat={skill.category} aria-hidden="true" />
                        <span className="index-row__title">
                          <strong>{skill.name}</strong>
                        </span>
                        <span className="index-row__summary">{skill.summary}</span>
                      </span>
                      <span className="index-row__meta">
                        <span className="index-row__domain">{skill.domain}</span>
                      </span>
                      <span className="index-row__arrow" aria-hidden="true">
                        <ArrowUpRight size={15} />
                      </span>
                    </button>
                  </li>
                ))}
              </ol>

              {shown.length < filtered.length ? (
                <button
                  type="button"
                  className="btn btn--outline index__more"
                  onClick={() => setVisible((value) => value + PAGE_SIZE)}
                >
                  Show {Math.min(PAGE_SIZE, filtered.length - shown.length)} more
                  <ChevronDownIcon size={16} />
                </button>
              ) : (
                <p className="index__end">You’ve reached the end of this shelf.</p>
              )}
            </>
          ) : (
            <div className="index__empty">
              <h3>
                Nothing matches <em>that brief.</em>
              </h3>
              <p>Try a broader term, or clear the filters to see the whole library.</p>
              <button type="button" className="btn btn--ink" onClick={clearAll}>
                Clear search &amp; filters
              </button>
            </div>
          )}
        </Reveal>
      </div>

      {selected &&
        createPortal(
          <div
            className="modal skill-modal-wrap"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSelected(null);
            }}
          >
            <div
              ref={dialogRef}
              className="skill-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="skill-modal-title"
              data-cat={selected.category}
            >
              <button
                ref={closeRef}
                type="button"
                className="modal__close"
                aria-label="Close skill details"
                onClick={() => setSelected(null)}
              >
                <CloseIcon size={19} />
              </button>

              <p className="eyebrow">
                <span className="eyebrow__num">{categoryLabel(selected.category)}</span>
                {selected.domain}
                {selected.niche ? ` · ${selected.niche}` : ""}
              </p>
              <h3 id="skill-modal-title" className="skill-modal__title">
                {selected.name}
              </h3>
              <p className="skill-modal__desc">{selected.description}</p>

              {selected.bundle !== undefined && (
                <div className="skill-modal__preview">
                  <div className="skill-modal__preview-head">
                    <p className="micro-label">
                      {selected.contentStatus === "catalog-only" ? "Skill brief" : "Skill instructions"}
                    </p>
                    <span>
                      {preview
                        ? `${preview.split(/\s+/).filter(Boolean).length} words`
                        : "Loading…"}
                    </span>
                  </div>
                  {preview ? (
                    <pre tabIndex={0}>
                      {preview.slice(0, 8000)}
                      {preview.length > 8000 ? "\n…" : ""}
                    </pre>
                  ) : (
                    <div className="skill-modal__preview-loading" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </div>
                  )}
                </div>
              )}

              {selected.tags.length > 0 && (
                <div className="skill-modal__tags" aria-label="Tags">
                  {selected.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              )}

              {selected.installCommand && (
                <div className="skill-modal__install">
                  <p className="micro-label">Install command</p>
                  <div className="skill-modal__command">
                    <code>{selected.installCommand}</code>
                    <button
                      type="button"
                      className={copied ? "is-copied" : undefined}
                      onClick={copyCommand}
                      aria-label={copied ? "Install command copied" : "Copy install command"}
                    >
                      {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
              )}

              <div className="skill-modal__foot">
                <div className="skill-modal__actions">
                  <button
                    type="button"
                    className="btn btn--ink btn--cut"
                    onClick={downloadSkill}
                    data-cursor="Download"
                  >
                    {selected.contentStatus === "catalog-only" ? "Download brief" : "Download skill"}
                    <DownloadIcon size={16} />
                  </button>
                  {selected.link ? (
                    <a className="btn btn--outline btn--cut" href={selected.link} target="_blank" rel="noopener noreferrer" data-cursor="Open source">
                      Open source
                      <ArrowUpRight size={16} />
                    </a>
                  ) : null}
                </div>
                <p className="skill-modal__note">{modalNote(selected)}</p>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
