import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Nav } from "./components/Nav";
import { Hero } from "./components/Hero";
import { Ticker } from "./components/Ticker";
import { Gallery } from "./components/Gallery";
import { SkillBridge } from "./components/SkillBridge";
import { AgentSkills } from "./components/AgentSkills";
import { HowItWorks } from "./components/HowItWorks";
import { FieldGuide } from "./components/FieldGuide";
import { RuleBoard } from "./components/RuleBoard";
import { FinalCta } from "./components/FinalCta";
import { Footer } from "./components/Footer";
import { Cursor } from "./components/Cursor";
import { StartModal } from "./components/StartModal";

const SkillIndex = lazy(() => import("./components/SkillIndex").then((module) => ({ default: module.SkillIndex })));
const McpPage = lazy(() => import("./components/McpPage").then((module) => ({ default: module.McpPage })));

type SitePage = "home" | "skills" | "mcp";

const getSitePage = (): SitePage => {
  const pathname = window.location.pathname.replace(/\/+$/, "");
  if (pathname === "/skills") return "skills";
  if (pathname === "/mcp") return "mcp";
  return "home";
};

export default function App() {
  const [startOpen, setStartOpen] = useState(false);
  const [page] = useState<SitePage>(getSitePage);
  const standalone = page !== "home";
  const openStart = useCallback(() => setStartOpen(true), []);
  const closeStart = useCallback(() => setStartOpen(false), []);

  useEffect(() => {
    document.title =
      page === "skills"
        ? "The skill index — Palette"
        : page === "mcp"
          ? "Connect your agent — Palette"
          : "Palette — Agents with taste. Not just output.";
  }, [page]);

  useEffect(() => {
    if (standalone) return;
    const { hash } = window.location;
    if (!hash) return;
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!target) return;
    const frame = window.requestAnimationFrame(() => {
      target.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [standalone]);

  return (
    <div className={`site ${page === "skills" ? "site--skills" : page === "mcp" ? "site--mcp" : ""}`}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Nav onGetStarted={openStart} standalone={standalone} currentPage={page} />
      <main id="main">
        {page === "skills" ? (
          <Suspense fallback={<div className="index-loading index-loading--page" aria-hidden="true" />}>
            <SkillIndex standalone />
          </Suspense>
        ) : page === "mcp" ? (
          <Suspense fallback={<div className="index-loading index-loading--page" aria-hidden="true" />}>
            <McpPage />
          </Suspense>
        ) : (
          <>
            <Hero />
            <Ticker />
            <Gallery />
            <div className="hatch-band" aria-hidden="true" />
            <SkillBridge />
            <AgentSkills />
            <HowItWorks />
            <FieldGuide />
            <RuleBoard />
            <FinalCta onGetStarted={openStart} />
          </>
        )}
      </main>
      <Footer standalone={standalone} />
      <StartModal open={startOpen} onClose={closeStart} standalone={standalone} />
      <Cursor />
    </div>
  );
}
