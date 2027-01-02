import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { useLaunchFonts } from "./fonts";
import { theme } from "./theme";

export type LaunchVideoProps = {
  brand: string;
  hook: string;
  subhead: string;
  features: string[];
  before: string;
  after: string;
  cta: string;
  url: string;
};

export const defaultLaunchProps: LaunchVideoProps = {
  brand: "Your product",
  hook: "Your product, on screen in three seconds.",
  subhead: "Replace this line with the real promise from your launch brief.",
  features: ["Real feature one", "Real feature two", "Real feature three"],
  before: "Before",
  after: "After",
  cta: "Start building",
  url: "yourproduct.com",
};

const FADE = 12;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

function FadeScene({
  children,
  duration,
}: {
  children: React.ReactNode;
  duration: number;
}) {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [0, FADE, Math.max(FADE, duration - FADE), duration],
    [0, 1, 1, 0],
    clamp,
  );
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
}

function TopBar({ brand, dark = false }: { brand: string; dark?: boolean }) {
  return (
    <div
      style={{
        position: "absolute",
        top: 40,
        left: 56,
        right: 56,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        color: dark ? theme.colors.paper : theme.colors.ink,
        fontFamily: theme.fonts.display,
        fontWeight: 800,
        fontSize: 26,
        letterSpacing: "-0.04em",
      }}
    >
      <span>{brand}</span>
      <span style={{ fontFamily: theme.fonts.body, fontSize: 18, fontWeight: 600, opacity: 0.65 }}>
        launch film
      </span>
    </div>
  );
}

function HookScene({ hook, subhead, brand, vertical }: LaunchVideoProps & { vertical: boolean }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rise = spring({ frame, fps, config: { damping: 18, stiffness: 150, mass: 0.7 } });
  const subRise = spring({
    frame: frame - 10,
    fps,
    config: { damping: 20, stiffness: 130, mass: 0.8 },
  });
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.cobalt, color: theme.colors.paper }}>
      <TopBar brand={brand} dark />
      <div
        style={{
          padding: vertical ? "220px 70px 150px" : "170px 140px 140px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          height: "100%",
        }}
      >
        <p
          style={{
            margin: 0,
            fontFamily: theme.fonts.display,
            fontSize: vertical ? 78 : 110,
            lineHeight: 0.98,
            letterSpacing: "-0.055em",
            maxWidth: vertical ? 900 : 1450,
            transform: `translateY(${(1 - rise) * 30}px)`,
          }}
        >
          {hook}
        </p>
        <p
          style={{
            margin: vertical ? "34px 0 0" : "32px 0 0",
            fontFamily: theme.fonts.body,
            fontSize: vertical ? 30 : 34,
            lineHeight: 1.35,
            maxWidth: 780,
            color: theme.colors.butter,
            opacity: subRise,
            transform: `translateY(${(1 - subRise) * 16}px)`,
          }}
        >
          {subhead}
        </p>
      </div>
    </AbsoluteFill>
  );
}

function ProductScene({ features, brand, vertical }: LaunchVideoProps & { vertical: boolean }) {
  const frame = useCurrentFrame();
  const enter = spring({ frame, fps: 30, config: { damping: 20, stiffness: 110, mass: 0.9 } });
  const shown = Math.min(features.length, 3);
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.paper, color: theme.colors.ink }}>
      <TopBar brand={brand} />
      <div
        style={{
          padding: vertical ? "170px 60px 120px" : "130px 130px 100px",
          height: "100%",
          boxSizing: "border-box",
          display: "flex",
          gap: vertical ? 40 : 70,
          flexDirection: vertical ? "column" : "row",
          alignItems: "center",
        }}
      >
        <div style={{ flex: 1 }}>
          <p
            style={{
              margin: 0,
              fontFamily: theme.fonts.body,
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: theme.colors.cobalt,
            }}
          >
            The product
          </p>
          <p
            style={{
              margin: "18px 0 34px",
              fontFamily: theme.fonts.display,
              fontSize: vertical ? 58 : 78,
              lineHeight: 0.98,
              letterSpacing: "-0.05em",
              maxWidth: vertical ? 900 : 720,
            }}
          >
            Three things to know.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {features.slice(0, 3).map((feature, index) => (
              <div
                key={feature}
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 18,
                  padding: "16px 0",
                  borderTop: `1px solid ${theme.colors.ink}22`,
                  fontFamily: theme.fonts.body,
                  fontSize: vertical ? 28 : 30,
                  fontWeight: 650,
                  opacity: interpolate(frame, [12 + index * 10, 28 + index * 10], [0, 1], clamp),
                  transform: `translateY(${interpolate(
                    frame,
                    [12 + index * 10, 28 + index * 10],
                    [14, 0],
                    clamp,
                  )}px)`,
                }}
              >
                <span
                  style={{
                    minWidth: 34,
                    fontFamily: theme.fonts.display,
                    fontSize: 20,
                    color: theme.colors.cobalt,
                  }}
                >
                  0{index + 1}
                </span>
                {feature}
              </div>
            ))}
          </div>
        </div>
        <div
          style={{
            flex: vertical ? "none" : 0.9,
            width: vertical ? "100%" : "auto",
            maxWidth: vertical ? 900 : 640,
            height: vertical ? 420 : 520,
            borderRadius: 28,
            background: theme.colors.ink,
            boxShadow: `0 40px 90px ${theme.colors.ink}2A`,
            transform: `translateY(${(1 - enter) * 30}px) scale(${0.96 + enter * 0.04})`,
            padding: 24,
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            color: theme.colors.paper,
          }}
        >
          <div style={{ display: "flex", gap: 8 }}>
            {[theme.colors.terracotta, theme.colors.butter, theme.colors.sage].map((color) => (
              <span key={color} style={{ width: 12, height: 12, borderRadius: 99, background: color }} />
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ height: 12, width: "56%", borderRadius: 99, background: theme.colors.butter }} />
            <div style={{ height: 12, width: "84%", borderRadius: 99, background: `${theme.colors.paper}55` }} />
            <div style={{ height: 12, width: "68%", borderRadius: 99, background: `${theme.colors.paper}33` }} />
            <div
              style={{
                height: 128,
                marginTop: 14,
                borderRadius: 16,
                background: `linear-gradient(135deg, ${theme.colors.cobalt}, ${theme.colors.terracotta})`,
              }}
            />
          </div>
          <p style={{ margin: 0, fontFamily: theme.fonts.body, fontSize: 18, opacity: 0.65 }}>
            Replace this panel with a real product recording or UI crop.
          </p>
        </div>
      </div>
    </AbsoluteFill>
  );
}

function BeforeAfterScene({
  before,
  after,
  brand,
  vertical,
}: LaunchVideoProps & { vertical: boolean }) {
  const frame = useCurrentFrame();
  const reveal = interpolate(frame, [16, 56], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.ink, color: theme.colors.paper }}>
      <TopBar brand={brand} dark />
      <div
        style={{
          position: "absolute",
          inset: vertical ? "170px 56px 100px" : "130px 130px 90px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 1450,
            height: vertical ? 1000 : 620,
            borderRadius: 30,
            overflow: "hidden",
            position: "relative",
            border: `1px solid ${theme.colors.paper}22`,
            background: theme.colors.paper,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: `${theme.colors.ink}E8`,
              color: theme.colors.paper,
              fontFamily: theme.fonts.display,
              fontSize: vertical ? 76 : 92,
            }}
          >
            {before}
          </div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              clipPath: `inset(0 ${Math.round((1 - reveal) * 100)}% 0 0)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: `linear-gradient(135deg, ${theme.colors.cobalt}, ${theme.colors.terracotta})`,
              color: theme.colors.paper,
              fontFamily: theme.fonts.display,
              fontSize: vertical ? 76 : 92,
            }}
          >
            {after}
          </div>
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: `${reveal * 100}%`,
              width: 3,
              background: theme.colors.butter,
              boxShadow: `0 0 24px ${theme.colors.butter}`,
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
}

function EndcardScene({ cta, url, brand, vertical }: LaunchVideoProps & { vertical: boolean }) {
  const frame = useCurrentFrame();
  const pop = spring({ frame, fps: 30, config: { damping: 16, stiffness: 150, mass: 0.8 } });
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.cobalt, color: theme.colors.paper }}>
      <TopBar brand={brand} dark />
      <div
        style={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-start",
          padding: vertical ? "220px 70px 150px" : "170px 140px 120px",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            width: 110,
            height: 10,
            background: theme.colors.butter,
            marginBottom: 42,
            transform: `scaleX(${pop})`,
            transformOrigin: "left",
          }}
        />
        <p
          style={{
            margin: 0,
            fontFamily: theme.fonts.display,
            fontSize: vertical ? 94 : 138,
            lineHeight: 0.9,
            letterSpacing: "-0.06em",
            maxWidth: vertical ? 900 : 1400,
            transform: `translateY(${(1 - pop) * 24}px)`,
          }}
        >
          {cta}
        </p>
        <p
          style={{
            marginTop: 38,
            fontFamily: theme.fonts.body,
            fontSize: vertical ? 30 : 34,
            fontWeight: 700,
            color: theme.colors.butter,
          }}
        >
          {url}
        </p>
      </div>
    </AbsoluteFill>
  );
}

export function LaunchVideo(props: LaunchVideoProps) {
  useLaunchFonts();
  const { width, height } = useVideoConfig();
  const vertical = width < height;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.paper }}>
      <Sequence from={0} durationInFrames={90 + FADE}>
        <FadeScene duration={90 + FADE}>
          <HookScene {...props} vertical={vertical} />
        </FadeScene>
      </Sequence>
      <Sequence from={90} durationInFrames={420 + FADE}>
        <FadeScene duration={420 + FADE}>
          <ProductScene {...props} vertical={vertical} />
        </FadeScene>
      </Sequence>
      <Sequence from={510} durationInFrames={180 + FADE}>
        <FadeScene duration={180 + FADE}>
          <BeforeAfterScene {...props} vertical={vertical} />
        </FadeScene>
      </Sequence>
      <Sequence from={690} durationInFrames={210 + FADE}>
        <FadeScene duration={210 + FADE}>
          <EndcardScene {...props} vertical={vertical} />
        </FadeScene>
      </Sequence>
    </AbsoluteFill>
  );
}
