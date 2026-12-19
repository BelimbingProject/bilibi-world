# Bilibi World

Can we deliver 500 bottles of starfruit juice by Friday?

![The Starfruit Juice Co. orchard, bottling line, depot, office and juice bar](public/world.webp)

Follow a single order through a miniature business in 45 seconds. There are 200 bottles on hand. The factory makes 300 more, the depot packs 25 cartons, and the juice bar gets its order a day early.

The [Bilibi](https://bilibi.app) screens are illustrative. All customers, transactions and AI replies are fictional. The demo runs locally in a browser, with no credentials, backend, analytics or calls to an AI service.

## Try it

With Node.js 22.13+ or 24 and npm installed, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Use a chapter or drag the timeline to jump to a moment in the order. Choose **Explore** and pick one of the five buildings to inspect its work. Choose **Story** to return to where you left off.

- Drag to orbit in 3D. Pinch, scroll or use the zoom buttons to move closer.
- Focus the world and use the arrow keys, +, − and Home to adjust the camera.
- Press Space to pause or resume the story. Escape returns from a building to the map.
- Sound starts muted. The story starts paused if your system requests reduced motion.

Three.js renders the scene with WebGL 2. Without WebGL, the same camera view uses layered Blender renders with moving steam and a delivery van. In this mode, dragging pans the scene. The timeline and building controls work in both modes.

## Test and serve

```sh
npm test
npm run build
npm run preview
```

The production build in `dist/` uses relative asset paths. Serve that directory from a static HTTP server. For a compact, transparent version in a homepage hero, use the `?embed` query parameter. For example, with the build served at `/world/`, use

```html
<iframe
  src="/world/?embed"
  title="A starfruit juice order in Bilibi"
  style="border:0;width:100%;aspect-ratio:1"
></iframe>
```

## Make it your own

| File                             | What to change                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------ |
| [story.ts](src/story.ts)         | Chapter timing, inventory counts, map locations and vehicle path               |
| [screens.ts](src/screens.ts)     | AI conversation, sales order, stock, production, packing, delivery and invoice |
| [world.ts](src/world.ts)         | Town layout, road, van and starfruit fountain                                  |
| [factory.ts](src/factory.ts)     | Factory equipment, steam, bottle geometry and capper                           |
| [buildings.ts](src/buildings.ts) | Depot, office and juice bar                                                    |
| [flora.ts](src/flora.ts)         | Workers, orchard, trees and fruit                                              |
| [kit.ts](src/kit.ts)             | Geometry helpers and static batching                                           |
| [scene.ts](src/scene.ts)         | Lighting, camera, animation and touch input                                    |
| [fallback.ts](src/fallback.ts)   | Fixed-camera layers for devices without WebGL                                  |

The simulated screens are HTML, independent of the 3D geometry. Changing their layout does not require a render. After changing the town itself, refresh the fallback assets using the [offline render tools](tools/render/).

## Licence

[MIT](LICENSE) © 2026 Belimbing Project. The Bilibi mark comes from [bilibi-site](https://github.com/BelimbingProject/bilibi-site). [Notices](public/notices.txt) include the licences for Three.js, Lucide, DM Sans and Newsreader.
