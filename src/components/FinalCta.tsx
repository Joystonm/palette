import { ArrowRight, ArrowUpRight } from "./Icons";
import { Reveal } from "./Reveal";

const WORDS = ["Start creating", "Stop generating", "Taste over volume", "Make it mean something"];

type FinalCtaProps = {
  onGetStarted: () => void;
};

function Marquee({ reverse = false }: { reverse?: boolean }) {
  return (
    <div className={`cta__marquee ${reverse ? "cta__marquee--bottom" : "cta__marquee--top"}`} aria-hidden="true">
      <div className="cta__marquee-track">
        {[0, 1].map((group) => (
          <div className="cta__marquee-group" key={group}>
            {WORDS.map((word) => (
              <span key={word}>
                {word}
                <i>✦</i>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function FinalCta({ onGetStarted }: FinalCtaProps) {
  return (
    <section className="section cta" aria-labelledby="cta-title">
      <div className="cta__orb cta__orb--one" aria-hidden="true" />
      <div className="cta__orb cta__orb--two" aria-hidden="true" />
      <Marquee />
      <div className="shell cta__inner">
        <Reveal>
          <p className="eyebrow">
            <span className="eyebrow__num">07</span> A better starting point
          </p>
          <h2 className="display cta__title" id="cta-title">
            Stop generating.
            <em>Start creating.</em>
          </h2>
          <p className="cta__lead">
            Give your agents the taste, judgment, and skills to make work worth looking at.
          </p>
          <div className="cta__actions">
            <button type="button" className="btn btn--paper btn--large btn--cut" onClick={onGetStarted}>
              Get started
              <ArrowRight size={16} />
            </button>
            <a className="btn btn--ghost-light btn--large btn--cut" href="#library">
              Explore the library
              <ArrowUpRight size={16} />
            </a>
          </div>
        </Reveal>
        <Reveal delay={140}>
          <p className="cta__note">Free to explore · No account needed for the preview</p>
        </Reveal>
      </div>
      <Marquee reverse />
    </section>
  );
}
