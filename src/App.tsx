import { lazy, Suspense, useEffect, useState } from "react";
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
import { PaletteDeck } from "./components/PaletteDeck";
import { Cursor } from "./components/Cursor";

const SkillIndex = lazy(() => import("./components/SkillIndex").then((module) => ({ default: module.SkillIndex })));
const McpPage = lazy(() => import("./components/McpPage").then((module) => ({ default: module.McpPage })));
const MotionKitPage = lazy(() =>
  import("./components/MotionKitPage").then((module) => ({ default: module.MotionKitPage })),
);

type SitePage = "home" | "skills" | "mcp" | "motion";

const getSitePage = (): SitePage => {
  const pathname = window.location.pathname.replace(/\/+$/, "");
  if (pathname === "/skills") return "skills";
  if (pathname === "/mcp") return "mcp";
  if (pathname === "/motion-kit" || pathname === "/papergrid") return "motion";
  return "home";
};

export default function App() {
  const [page] = useState<SitePage>(getSitePage);
  const standalone = page !== "home";

  useEffect(() => {
    document.title =
      page === "skills"
        ? "The skill index — Palette"
        : page === "mcp"
          ? "Connect your agent — Palette"
          : page === "motion"
            ? "Motion kit — Palette"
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
    <div
      className={`site ${
        page === "skills"
          ? "site--skills"
          : page === "mcp"
            ? "site--mcp"
            : page === "motion"
              ? "site--motion"
              : "site--home"
      }`}
    >
      <a className="skip-link" href="#main">Skip to content</a>
      <Nav standalone={standalone} currentPage={page} />
      <main id="main">
        {page === "skills" ? (
          <Suspense fallback={<div className="index-loading index-loading--page" aria-hidden="true" />}>
            <SkillIndex standalone />
          </Suspense>
        ) : page === "mcp" ? (
          <Suspense fallback={<div className="index-loading index-loading--page" aria-hidden="true" />}>
            <McpPage />
          </Suspense>
        ) : page === "motion" ? (
          <Suspense fallback={<div className="index-loading index-loading--page" aria-hidden="true" />}>
            <MotionKitPage />
          </Suspense>
        ) : (
          <>
            <Hero />
            <Ticker />
            <Gallery />
            <PaletteDeck />
            <SkillBridge />
            <AgentSkills />
            <HowItWorks />
            <FieldGuide />
            <RuleBoard />
            <FinalCta />
          </>
        )}
      </main>
      <Footer standalone={standalone} />
      <Cursor />
    </div>
  );
}
