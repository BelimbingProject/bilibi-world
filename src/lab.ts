import * as T from 'three'
import { batch, box, cyl, group, label, rod } from './kit.ts'
import { crew } from './crew.ts'

// One campus unit is four metres. Keep the entrance lined up with the gap
// in the orchard fence and the central aisle clear through to the lot board.
const pearl = '#e8ece7',
  silver = '#adbcbc',
  frame = '#374b51',
  ink = '#1a2b30'
const jade = '#00685e',
  teal = '#23988b',
  amber = '#f4ad31',
  blue = '#2677a4'
const pane = new T.MeshStandardMaterial({
  color: '#82cbd7',
  roughness: 0.09,
  opacity: 0.094,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
})
function glass(p: T.Group, x: number, y: number, z: number, w: number, h: number) {
  const window = new T.Mesh(new T.PlaneGeometry(w, h), pane)
  window.position.set(x, y, z)
  window.raycast = () => {}
  p.add(window)
}

function building(p: T.Group) {
  box(p, 0, -0.05, 0, 2.41, 0.1, 2.02, '#aeb4b2')
  box(p, 0, -0.04, 1.313, 0.69, 0.08, 0.632, '#c0c4bf')
  box(p, 0, 0.003, 0, 2.36, 0.006, 1.96, '#b9d0cf')
  for (let i = -3; i <= 3; i++) {
    box(p, i * 0.3, 0.006, 0, 0.002, 0.001, 1.94, '#96afb0')
    box(p, 0, 0.006, i * 0.3, 2.32, 0.001, 0.002, '#96afb0')
  }
  box(p, 0, 0.413, -0.975, 2.4, 0.826, 0.05, pearl)
  box(p, 0, 0.329, -0.945, 2.35, 0.202, 0.012, '#a8cec5')
  for (const sign of [-1, 1]) {
    const side = group(p, sign * 1.176, 0, 0)
    side.rotation.y = (sign * Math.PI) / 2
    box(side, 0, 0.084, 0, 2, 0.168, 0.046, pearl)
    glass(side, 0, 0.47, 0, 1.96, 0.603)
    for (let i = -2; i <= 2; i++) box(side, 0.489 * i, 0.472, 0, 0.024, 0.61, 0.048, frame)
    for (const y of [0.168, 0.773]) box(side, 0, y, 0, 2, 0.027, 0.048, frame)
    // Laminated viewing panels, etched bands and two open sliding doors.
    const bay = group(p, sign * 0.756, 0, 0.975)
    glass(bay, 0, 0.379, 0, 0.844, 0.738)
    for (const x of [-0.427, 0, 0.427]) box(bay, x, 0.38, 0, 0.024, 0.76, 0.049, frame)
    for (const y of [0.019, 0.738]) box(bay, 0, y, 0, 0.85, 0.038, 0.045, frame)
    for (const y of [0.244, 0.265]) box(bay, 0, y, 0.003, 0.84, 0.006, 0.005, '#bee0dd')
    box(bay, -sign * 0.399, 0.328, 0.049, 0.01, 0.135, 0.012, frame)
    for (const h of [0.267, 0.389]) box(bay, -sign * 0.399, h, 0.025, 0.008, 0.009, 0.049, frame)
    // Hanging LED panels and return vents.
    for (const z of [-0.48, 0.43]) {
      const x = 0.61 * sign
      box(p, x, 0.791, z, 0.63, 0.025, 0.148, silver)
      box(p, x, 0.775, z, 0.612, 0.01, 0.127, '#fffdf5')
      for (let i = -3; i <= 3; i++) box(p, x + i * 0.047, 0.791, z - 0.213, 0.026, 0.008, 0.126, frame)
    }
  }
  box(p, 0, 0.82, 0, 2.42, 0.051, 2.03, pearl)
  box(p, 0, 0.8, 0.992, 2.42, 0.166, 0.071, jade)
  box(p, 0, 0.887, 0.999, 2.43, 0.015, 0.079, teal)
  label(p, 0, 0.803, 1.03, 1.285, 0.099, 'Quality Assurance', pearl)
  box(p, 0, 0.714, 1.044, 2.438, 0.019, 0.137, silver)
  for (const x of [-1.19, 1.19]) box(p, x, 0.853, 0, 0.036, 0.081, 2.01, silver)
  for (let i = -7; i <= 7; i++) box(p, i * 0.15, 0.85, 0, 0.012, 0.015, 1.94, silver)
  // Fresh-air intakes on the standing-seam roof.
  for (const x of [-0.75, -0.32]) {
    box(p, x, 0.916, -0.42, 0.37, 0.13, 0.433, '#a7b5ba')
    cyl(p, x, 0.981, -0.42, 0.135, 0.012, frame, 16)
    cyl(p, x, 0.99, -0.42, 0.032, 0.01, silver, 10)
    for (let i = -4; i <= 4; i++) box(p, x + i * 0.028, 0.994, -0.42, 0.006, 0.004, 0.266, silver)
  }
}

function counter(p: T.Group, x: number, z: number, n: number) {
  const w = 0.256 * n
  const top = group(p, x, 0.237, z)
  box(top, 0, -0.132, 0, w - 0.04, 0.196, 0.211, frame)
  box(top, 0, -0.109, 0, w - 0.01, 0.188, 0.249, '#c6d6d4')
  box(top, 0, -0.01, 0, w + 0.016, 0.022, 0.281, '#3f5658')
  for (let i = 0; i < n; i++) {
    const xx = (i + 0.5) * 0.256 - w / 2
    for (const y of [-0.066, -0.159]) {
      box(top, xx, y, 0.128, 0.25, 0.088, 0.012, i % 3 === 1 ? teal : pearl)
      box(top, xx, y + 0.019, 0.138, 0.097, 0.008, 0.009, frame)
    }
  }
  return top
}

function sample(p: T.Group, x: number, z: number, color = amber) {
  const bottle = group(p, x, 0, z)
  // The small, repeated samples only need an outer shell and cap.
  const profile = [new T.Vector2(0.011, 0), new T.Vector2(0.011, 0.041), new T.Vector2(0.006, 0.047)]
  bottle.add(new T.Mesh(new T.LatheGeometry(profile, 8), new T.MeshStandardMaterial({ color })))
  cyl(bottle, 0, 0.05, 0, 0.007, 0.006, pearl, 6)
  for (const [h, tint, depth] of [
    [0.017, pearl, 0.011],
    [0.004, jade, 0.012],
  ] as const) {
    const label = new T.Mesh(new T.PlaneGeometry(0.015, h), new T.MeshStandardMaterial({ color: tint }))
    label.position.set(0, 0.024, depth)
    bottle.add(label)
  }
}
function rack(p: T.Group, x: number, z: number) {
  const holder = group(p, x, 0, z)
  box(holder, 0, 0.002, 0, 0.197, 0.005, 0.059, silver)
  for (let i = -3; i <= 3; i++)
    sample(holder, 0.026 * i, 0, [amber, '#ee7e2e', '#ebce42'][Math.abs(i) % 3])
  for (const s of [-1, 1]) {
    box(holder, 0.093 * s, 0.013, 0, 0.005, 0.024, 0.059, frame)
    box(holder, 0, 0.017, 0.023 * s, 0.186, 0.006, 0.005, frame)
  }
}

function microscope(p: T.Group, x: number, z: number) {
  const unit = group(p, x, 0, z)
  unit.rotation.y = 0.48
  box(unit, 0, 0.009, 0, 0.082, 0.018, 0.119, pearl, 0.004)
  box(unit, 0, 0.065, -0.039, 0.03, 0.11, 0.021, pearl)
  box(unit, 0, 0.05, 0.008, 0.084, 0.009, 0.078, ink)
  cyl(unit, 0, 0.056, 0.012, 0.023, 0.004, '#96d9dd', 10)
  box(unit, 0, 0.114, -0.003, 0.032, 0.022, 0.083, pearl)
  cyl(unit, 0, 0.096, 0.018, 0.023, 0.016, frame, 10)
  for (const side of [-1, 1]) {
    rod(unit, [0, 0.093, 0.018], [side * 0.019, 0.066, 0.013], 0.007, silver, 8)
    cyl(unit, 0.027 * side, 0.078, -0.039, 0.014, 0.021, ink, 10).rotation.z = Math.PI / 2
    rod(unit, [0, 0.118, 0.017], [0.014 * side, 0.152, 0.046], 0.011, pearl, 10)
    rod(unit, [0.014 * side, 0.152, 0.046], [0.014 * side, 0.164, 0.056], 0.012, ink, 10)
  }
}

function instruments(p: T.Group) {
  const rear = counter(p, 0, -0.807, 9)
  const west = counter(p, -0.701, 0.221, 3)
  const east = counter(p, 0.716, 0.221, 3)
  // Backlit sample inspection cabinet with a bay of retained juice lots.
  box(rear, -0.622, 0.202, -0.103, 0.789, 0.401, 0.036, '#c6e5e3')
  for (const x of [-1, -0.244]) box(rear, x, 0.192, 0, 0.03, 0.384, 0.223, silver)
  box(rear, -0.622, 0.398, 0, 0.789, 0.052, 0.238, teal)
  box(rear, -0.622, 0.369, 0, 0.711, 0.007, 0.201, '#fffff0')
  for (let i = 0; i < 3; i++) {
    const level = group(rear, -0.622, 0.024 + i * 0.113, 0.009)
    box(level, 0, -0.006, 0, 0.731, 0.012, 0.178, frame)
    rack(level, -0.191, 0.036)
    rack(level, 0.12, 0.036)
  }
  // Inline fill gauge with a lit reader, clamp bar and measuring scale.
  const gauge = group(east, -0.179, 0, 0)
  box(gauge, 0, 0.023, 0, 0.15, 0.046, 0.178, pearl)
  box(gauge, 0, 0.027, 0.09, 0.095, 0.023, 0.004, ink)
  box(gauge, 0, 0.027, 0.093, 0.073, 0.016, 0.002, '#67d5b1')
  for (const x of [-0.06, 0.06]) cyl(gauge, x, 0.123, -0.042, 0.006, 0.155, silver, 8)
  box(gauge, 0, 0.195, -0.018, 0.14, 0.027, 0.103, blue)
  cyl(gauge, 0, 0.143, 0, 0.009, 0.079, frame, 10)
  cyl(gauge, 0, 0.051, 0, 0.043, 0.01, silver, 12)
  const bottle = group(gauge, 0, 0.057, 0)
  sample(bottle, 0, 0)
  rack(east, 0.096, 0.03)
  rack(east, 0.096, -0.071)
  // Optical bench and instrument with a sloped control fascia.
  microscope(west, 0.225, 0.023)
  const reader = group(west, -0.121, 0, 0)
  box(reader, 0, 0.056, 0, 0.224, 0.113, 0.177, pearl, 0.006)
  box(reader, 0, 0.111, -0.016, 0.206, 0.013, 0.124, blue)
  box(reader, 0, 0.058, 0.09, 0.178, 0.059, 0.007, frame)
  box(reader, -0.028, 0.057, 0.095, 0.094, 0.035, 0.006, '#80cfb6')
  for (let i = 0; i < 3; i++)
    box(reader, 0.029 + i * 0.022, 0.054, 0.095, 0.014, 0.016, 0.006, i === 2 ? amber : pearl)
  rack(rear, 0.91, 0.055)
  // Wash station beside the monitor with its own gooseneck tap.
  box(rear, -0.037, 0.002, 0.012, 0.182, 0.007, 0.159, silver)
  box(rear, -0.037, 0.007, 0.012, 0.147, 0.004, 0.126, frame)
  cyl(rear, -0.037, 0.053, -0.086, 0.006, 0.106, silver, 8)
  rod(rear, [-0.037, 0.104, -0.086], [-0.037, 0.104, 0.016], 0.006, silver, 8)
  cyl(rear, -0.037, 0.091, 0.016, 0.006, 0.028, silver, 8)
}

function lotBoard(p: T.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 540
  const c = canvas.getContext('2d')!
  c.fillStyle = '#f3f7f4'
  c.fillRect(0, 0, 960, 540)
  c.fillStyle = '#123e39'
  c.fillRect(0, 0, 960, 86)
  function text(
    str: string,
    x: number,
    y: number,
    size: number,
    color: string,
    align: CanvasTextAlign = 'left',
  ) {
    c.font = `700 ${size}px DM,Arial,sans-serif`
    c.textAlign = align
    c.fillStyle = color
    c.fillText(str, x, y)
  }
  text('bilibi   /   Quality Assurance', 40, 57, 36, pearl)
  text('PO-0318', 918, 57, 35, pearl, 'right')
  text('Lot SF-0318', 40, 187, 62, ink)
  text('Passed', 918, 187, 53, jade, 'right')
  for (const [i, [name, result]] of [
    ['Fill volume', '250 ml'],
    ['Cap seals', 'Intact'],
  ].entries()) {
    const y = 226 + 107 * i
    c.fillStyle = '#d2e3df'
    c.fillRect(40, y, 878, 3)
    text(name, 40, y + 72, 44, frame)
    text(result, 918, y + 72, 49, ink, 'right')
  }
  c.fillStyle = '#d6f0e6'
  c.fillRect(0, 446, 960, 94)
  text('Starfruit juice   ·   Line 01', 40, 507, 37, jade)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const frameGroup = group(p, 0.41, 0.456, -0.69)
  box(frameGroup, 0, 0, -0.022, 0.662, 0.384, 0.039, ink)
  for (const x of [-0.2, 0.2]) box(frameGroup, x, 0, -0.147, 0.031, 0.083, 0.255, frame)
  const display = new T.Mesh(
    new T.PlaneGeometry(0.64, 0.36),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  )
  display.userData.display = 'qa'
  frameGroup.add(display)
  return display
}

export function lab(parent: T.Group) {
  const p = group(parent, -5.44, 0.084, -2.15)
  building(p)
  instruments(p)
  const display = lotBoard(p)
  batch(p)
  const inspector = crew(p, 'qa', 0)
  const recorder = crew(p, 'qa', 1)
  recorder.root.position.set(0.616, 0.006, -0.129)
  recorder.root.rotation.y = Math.PI - 0.21
  // The inspector carries a sample between the retained lots and optical bench.
  function tick(time: number) {
    const s = (time + 1) % 10
    const forward = T.MathUtils.smoothstep(s, 1.5, 3.5)
    const back = T.MathUtils.smoothstep(s, 6.5, 8.5)
    inspector.root.position.set(-0.55, 0.006, -0.526 + 0.479 * (forward - back))
    inspector.root.rotation.y =
      Math.PI * (T.MathUtils.smoothstep(s, 1, 1.75) - T.MathUtils.smoothstep(s, 6, 6.75))
    inspector.tick(time, (s > 1.5 && s < 3.5) || (s > 6.5 && s < 8.5))
    recorder.tick(time, false)
  }
  tick(0)
  return { tick, display }
}
