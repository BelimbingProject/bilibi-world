# Rebuild the artwork

Optional. Run from the repository root with Node 24, Blender 4.3 (Cycles
with NumPy) and ImageMagick 7 with WebP. Both `blender` and `magick` must
be on PATH.

```sh
npm ci
npm install --prefix tools/render --no-package-lock
node --experimental-strip-types tools/render/render.mjs dist/draft --draft
node --experimental-strip-types tools/render/render.mjs public
```

The two-sample draft checks composition. The last command replaces the eleven
WebPs in `public/`. Add `--interior`, `--exterior`, `--desk` or `--office` to limit either command.
Intermediate files stay in a temporary directory. Fonts and Cycles versions
can change individual pixels.

The exporter builds the Three.js scene at 32.8 seconds. The poster shows
the van mid-route. The animated fallback composites a base or cutaway
image, the van and the foreground in that order. Only descendants of
`userData.shell` disappear in the cutaway. Keep the 1680 × 1200 exterior
frame, foreground mask and van crop in sync with `src/fallback.ts`.

For the indoor view, adjust `EYE`, `TARGET` and horizontal `FOV` in
`scene.py`. The coordinates are local to the factory, in Three.js units.

The interior render includes `line.webp`, a sheet of 12 frames in three
columns and four rows. Each 840 × 440 tile covers a 1260 × 660 region of
the still at (420, 420). The renderer samples one conveyor cycle starting
at 15 seconds. The same animation drives the 3D scene. If you move the
camera, update the crop, feather mask and placement together.

The desktop view renders `src/workstation.ts` separately with a 60° horizontal
field of view at 1920 × 1200. Its monitor is centred at the origin and faces
the camera so the app can place live HTML directly over the display.

## Sales office

To rebuild only the two desks and the meeting room, run

```sh
node --experimental-strip-types tools/render/render.mjs public --office
```

The office cameras in `src/office-views.ts` supply the Three.js scene and
the three 1920 × 1080 stills (`sales.webp`, `manager.webp`, `meeting.webp`).
Use `--draft` for 960 × 540 previews. Blender renders the staff at time zero.
The glass on each display is intentionally dark. The browser projects the
interactive Bilibi screen onto it using the same camera and panel coordinates.
Keep the full 16:9 frame when exporting so text and controls stay aligned.
