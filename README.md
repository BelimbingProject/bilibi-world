# <img src="public/bilibi.svg" width="30" alt=""> bilibi world

Explore Grove Beverages, a fictional starfruit juice business running on [Bilibi](https://bilibi.app). Fly down to the loading bays, follow a pallet or look over someone's shoulder. Start anywhere.

![Grove Beverages, from the orchard and bottling hall to the loading bays and office](public/world.webp)

## Fly through the campus

- **Touch** anywhere to move there, even through a wall. Slide up to rise, down to descend or sideways to turn. Pinch to zoom in or out. Drag with two fingers to look around without changing height.
- **Mouse** users can click to move, drag to turn or change height, and scroll to zoom at the pointer. Hold **Shift** while dragging to look up or down.
- **WASD** moves, **Shift** boosts speed, and **E** and **Q** raise and lower the camera. The left and right arrows turn. **+** and **−** zoom. **0** resets zoom.
- Tap a monitor to inspect it. Nearby displays also have a button and a keyboard shortcut, **F**. Close a record to return to the same spot.
- **Office** takes you through the entrance. The map button or **M** opens an optional directory. Steer to interrupt a flight. **Home** brings the campus back into view.
- **Story** follows a 500-bottle order in 45 seconds. Choose **Open Bilibi** to pause and inspect a record. During production, tap the line dashboard or choose **View section** for a cutaway. **Space** pauses playback. **Explore** returns to free flight.

## What connects the teams

Watch a grader check the fruit and a colleague record the result on a tablet. At receiving, the forklift driver looks over a shoulder before backing away with the crates. The QA team checks fill volume and cap seals for lot SF-0318. Line 01 makes 300 bottles. With 200 more from stock, dispatch can send 25 cartons of 20 bottles to Sunrise Juice Bar. Finance matches RM 3,000 to the invoice.

In the meeting room, the presenter and team discuss Central's sales target. At the manager's desk, compare territories and individual results. At the sales desk, ask AI Bot about Bayview Café. Compare quantities and assign a follow-up. The meeting board reflects the call while booked sales stay unchanged. Undo the assignment at the sales desk or reload to reset.

All businesses, staff, numbers, AI replies and actions are examples. The free-flight scene runs concurrent loops so visitors can discover each part of the work at any time. The order story presents the events in sequence. The demo makes no calls to an AI service, requires no credentials and writes no records. **Try Bilibi** opens the [trial](https://try.bilibi.app/) separately.

## Run locally

Use Node.js 22.13+ or 24 and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Append `?chapter=office` to fly through the entrance or `?chapter=production` to watch the order in the plant. Use `?place=docks` to start beside the forklift. Other places include `campus`, `orchard`, `plant`, `lab`, `depot`, `cafe`, `office`, `upstairs`, `meeting`, `manager`, `sales`, `operations` and `finance`.

## Test and serve

```sh
npm test
npm run build
npm run preview
```

Serve `dist/` on a static HTTP server. Asset paths are relative. For a homepage with the app under `/world/`, embed the interactive campus with

```html
<iframe
  src="/world/?embed&amp;place=campus"
  title="Explore Grove Beverages in bilibi world"
  style="border:0;width:100%;aspect-ratio:4/3"
></iframe>
```

Use `?embed` alone to start with the compact order story. Reduced motion disables ambient animation and camera transitions and starts the story paused.

## Make it your own

| File                                                                                                                             | What to change                                         |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| [world.ts](src/world.ts), [buildings.ts](src/buildings.ts), [places.ts](src/places.ts)                                           | Campus, buildings and interiors                        |
| [shift.ts](src/shift.ts), [crew.ts](src/crew.ts), [logistics.ts](src/logistics.ts)                                               | Staff routes, gait, cargo and forklift cycles          |
| [factory.ts](src/factory.ts), [lab.ts](src/lab.ts), [dashboard.ts](src/dashboard.ts)                                             | Enclosed plant, QA and machine telemetry               |
| [office-model.ts](src/office-model.ts), [office-staff.ts](src/office-staff.ts), [portraits.ts](src/portraits.ts)                 | Furniture, office staff and gestures                   |
| [sales.ts](src/sales.ts), [office-monitors.ts](src/office-monitors.ts), [office-screens.ts](src/office-screens.ts)               | Sales scenario, physical monitors and expanded records |
| [office-walk.ts](src/office-walk.ts), [flight-controls.ts](src/flight-controls.ts), [flight-gestures.ts](src/flight-gestures.ts) | Movement, map and input                                |
| [story.ts](src/story.ts), [screens.ts](src/screens.ts), [computer.ts](src/computer.ts)                                           | Order timeline and workstation                         |
| [scene.ts](src/scene.ts), [office-scene.ts](src/office-scene.ts), [office-cpu.ts](src/office-cpu.ts)                             | Cameras, lighting and rendering                        |

Three.js renders the campus with WebGL 2. Without WebGL, free flight uses a software renderer for the same 3D geometry, animation and displays. The optional order story uses layered Blender artwork on those devices. Rebuild those layers using the [offline tools](tools/render/).

## Licence

[MIT](LICENSE) © 2026 Belimbing Project. See [notices](public/notices.txt) for the Bilibi mark, Three.js, Lucide, DM Sans and Newsreader.
