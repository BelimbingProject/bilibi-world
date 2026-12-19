# Bilibi World

Can Grove Beverages deliver 500 bottles of starfruit juice by Friday?

![Grove Beverages, from the orchard and bottling hall to the loading bays and office](public/world.webp)

Follow one order through [Bilibi](https://bilibi.app) in 45 seconds. The depot has 200 bottles in stock. On Tuesday, Line 01 fills another 300. Staff pack the order into 25 cartons and deliver it to Sunrise Juice Bar on Thursday.

## Explore the demo

- Choose **Open Bilibi** at any point to pause the story and inspect the current record on the office computer. The menu includes AI Chat, sales orders, stock, production orders, shop floor, delivery orders and invoices.
- Choose **Production** to enter the bottling hall. Tap the overhead display or **Line dashboard** to inspect output, speed, power, energy and downtime. Line 02 has a separate order and a cap feeder fault. **View section** removes the roof and front wall so you can inspect the equipment layout.
- Choose **Explore** to visit the orchard, factory, depot, juice bar or office. **Story** returns to the same point in the order.
- Drag to orbit, pinch or scroll to zoom, or focus the scene and use arrow keys, +, − and Home. Space pauses or resumes the story. Escape closes the computer or leaves the selected location.
- Sound starts muted. The story starts paused when the device requests reduced motion.

The screens illustrate one possible Bilibi setup. The businesses, records, AI Bot replies and machine readings are fictional. Five minutes of production play in ten seconds. The demo runs in the browser with no credentials, backend, analytics or calls to an AI service.

Three.js renders the campus with WebGL 2. Devices without WebGL use layered Blender renders with a moving truck, conveyor animation and the same live dashboard. Dragging pans these views. Both modes use the same office render with interactive HTML on the monitor.

## Run locally

With Node.js 22.13+ or 24 and npm installed, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Append `?chapter=production` to start inside the plant. Any chapter name in the player works.

## Test and serve

```sh
npm test
npm run build
npm run preview
```

Serve the contents of `dist/` from a static HTTP server. Asset paths are relative. To embed the compact player in a homepage served alongside `/world/`, use

```html
<iframe
  src="/world/?embed"
  title="A starfruit juice order in Bilibi"
  style="border:0;width:100%;aspect-ratio:1"
></iframe>
```

## Make it your own

| File                                                                      | What to change                                           |
| ------------------------------------------------------------------------- | -------------------------------------------------------- |
| [story.ts](src/story.ts)                                                  | Chapter timing, inventory, map locations and truck route |
| [screens.ts](src/screens.ts) and [computer.ts](src/computer.ts)           | Bilibi records and computer controls                     |
| [dashboard.ts](src/dashboard.ts) and [board.ts](src/board.ts)             | Meter readings, downtime alert and physical monitor      |
| [world.ts](src/world.ts) and [district.ts](src/district.ts)               | Site plan, roads and surrounding industrial district     |
| [factory.ts](src/factory.ts)                                              | Building shell, tanks and bottling line                  |
| [buildings.ts](src/buildings.ts) and [workstation.ts](src/workstation.ts) | Depot, office, juice bar and desk                        |
| [flora.ts](src/flora.ts)                                                  | Workers, orchard, trees and fruit                        |
| [vehicles.ts](src/vehicles.ts) and [traffic.ts](src/traffic.ts)           | Refrigerated truck and passing cars                      |
| [kit.ts](src/kit.ts)                                                      | Geometry helpers and static batching                     |
| [scene.ts](src/scene.ts) and [tour.ts](src/tour.ts)                       | Lighting, camera, animation and touch input              |
| [fallback.ts](src/fallback.ts)                                            | Camera-matched layers for devices without WebGL          |

After changing the campus or desk geometry, refresh the matching assets using the [offline render tools](tools/render/). The HTML screens and dashboard update independently.

## Licence

[MIT](LICENSE) © 2026 Belimbing Project. [Notices](public/notices.txt) include the licences for Three.js, Lucide, DM Sans and Newsreader.
