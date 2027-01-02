import { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

const fontFiles = [
  { family: "Launch Sans", path: "fonts/launch-sans.woff2", weight: "100 900" },
  { family: "Launch Display", path: "fonts/launch-display.woff2", weight: "100 900" },
];

export function useLaunchFonts() {
  const [handle] = useState(() => delayRender("Loading launch fonts"));

  useEffect(() => {
    let active = true;
    Promise.all(
      fontFiles.map(async (font) => {
        try {
          const face = new FontFace(
            font.family,
            `url(${staticFile(font.path)}) format("woff2")`,
            { weight: font.weight },
          );
          const loaded = await face.load();
          if (active) {
            const fonts = document.fonts as unknown as { add: (face: FontFace) => void };
            fonts.add(loaded);
          }
        } catch {
          // Missing brand files should not block rendering; the CSS stack falls back.
        }
      }),
    ).finally(() => {
      if (active) continueRender(handle);
    });
    return () => {
      active = false;
    };
  }, [handle]);
}
