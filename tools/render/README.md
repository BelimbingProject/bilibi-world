# Rebuild the fallback artwork

Optional. The app ships with the renders. Run from the repository root with
Node 24, Blender 4.3 (Cycles with NumPy) and ImageMagick 7 with WebP.
Both `blender` and `magick` must be on PATH.

```sh
npm ci
npm install --prefix tools/render --no-package-lock
node --experimental-strip-types tools/render/render.mjs dist/draft --draft
node --experimental-strip-types tools/render/render.mjs public
```

The two-sample draft is for checking composition. The last command replaces
the four WebPs in `public/`. Rendering uses temporary files outside the project.
Fonts and Cycles versions can change individual pixels.

The exporter builds the same Three.js scene as the app. The poster shows
the van mid-route. The animated fallback composites the base, van and front
in that order, then draws the steam in CSS. Keep the camera, 1680 × 1200
frame, foreground mask and van crop in sync with `src/fallback.ts`.
