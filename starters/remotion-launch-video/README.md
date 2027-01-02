# Palette Remotion Launch Video Starter

A minimal 30-second Remotion starter for product launch videos. It includes:

- a theme token file (`src/theme.ts`)
- a font loader with a safe fallback (`src/fonts.ts`)
- a 16:9 and a 9:16 composition (`src/Root.tsx`)
- four editable scenes: hook, product, before/after, and endcard

## Use it

1. Copy the files in this starter into a new folder.
2. Add your font files to `public/fonts/` (optional; the layout falls back to system fonts).
3. Replace the props in `src/Root.tsx` with your real headline, features, before/after labels, CTA, and URL.
4. Run:

```bash
npm install
npm run start
npm run still
npm run render:16x9
npm run render:9x16
```

Do not put invented product labels in the sample UI panel. Replace the panel in `ProductScene` with a real recording or a crop from the product.

The `LaunchVideo` component is shared by both compositions. Use `useVideoConfig()` to adapt layout to the current aspect ratio.
