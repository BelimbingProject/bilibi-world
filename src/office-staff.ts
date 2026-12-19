import * as T from 'three'
import { portrait } from './portraits.ts'
import { batch, box, group } from './kit.ts'

type Point = [number, number, number]
// Height, horizontal and sagittal radii, fore/aft offset, lateral offset.
type Ring = [number, number, number, number?, number?]
const tau = Math.PI * 2
const up = new T.Vector3(0, 1, 0)

const male = (id: number) => id === 1 || id === 3 || id === 6
const breadth = [0.88, 0.995, 0.932, 1.045, 0.932, 0.95, 0.962]
const cast = [
  { shirt: 0x286e69, skin: 0xc48964, hair: 0x241c19, trousers: 0x21323b },
  { shirt: 0x8caec5, skin: 0xd6a07b, hair: 0x211f1f, trousers: 0x31343a },
  { shirt: 0x9f6543, skin: 0xbe8260, hair: 0xd2b397, trousers: 0x4c4741 },
  { shirt: 0x304462, skin: 0x8f593d, hair: 0x241e1b, trousers: 0x4b4542 },
  { shirt: 0xc3a68f, skin: 0xd99b79, hair: 0x462b23, trousers: 0x424249 },
  { shirt: 0x894738, skin: 0xcc926e, hair: 0x362115, trousers: 0x403b41 },
  { shirt: 0x315771, skin: 0x9d6551, hair: 0x201d1b, trousers: 0x252e33 },
]

// The boardroom note-taker and the sales manager share a rig.
const manager = { shirt: 0x565961, skin: 0xbc8163, hair: 0x665854, trousers: 0x333944 }
function palette(id: number, typing: boolean) {
  return id === 1 && typing ? manager : cast[id]
}

function shade(color: number, amount: number) {
  return new T.Color(color).multiplyScalar(amount).getHex()
}
function solid(p: T.Group, g: T.BufferGeometry, color: number) {
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: 0.77 }))
  m.castShadow = m.receiveShadow = true
  p.add(m)
  return m
}

// A closed run of vertices per ring keeps the normals continuous at the seam.
function loft(p: T.Group, rows: Ring[], color: number, steps = 20, fold = 0) {
  const pos: number[] = []
  const index: number[] = []
  rows.forEach(([y, rx, rz, z = 0, x = 0], row) => {
    for (let k = 0; k < steps; k++) {
      const a = (k * tau) / steps
      const ripple =
        fold *
        (0.68 * Math.cos(7 * a + y * 8) +
          0.26 * Math.sin(11 * a - y * 13) +
          0.18 * Math.sin(4 * a + y * 57))
      pos.push(x + rx * Math.sin(a) * (1 + ripple), y, z + rz * Math.cos(a) * (1 + ripple))
      if (row === 0) continue
      const i = (row - 1) * steps + k,
        j = (row - 1) * steps + ((k + 1) % steps)
      index.push(i, j, i + steps, j, j + steps, i + steps)
    }
  })
  const end = (rows.length - 1) * steps
  for (let i = 1; i < steps - 1; i++) index.push(0, i + 1, i, end, end + i, end + i + 1)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return solid(p, g, color)
}

function oval(p: T.Group, pt: Point, size: Point, color: number, detail = 8) {
  const m = solid(p, new T.SphereGeometry(1, detail, Math.max(5, detail * 0.66)), color)
  m.position.set(...pt)
  m.scale.set(...size)
  return m
}

function ribbon(p: T.Group, pts: Point[], width: number, color: number, segments = 7) {
  const c = new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v)))
  return solid(p, new T.TubeGeometry(c, segments, width, 5), color)
}

function taper(p: T.Group, a: Point, b: Point, radii: number[], color: number, steps = 11, fold = 0) {
  const base = new T.Vector3(...a)
  const d = new T.Vector3(...b).sub(base)
  const length = d.length()
  const m = loft(
    p,
    radii.map((r, i) => [(i * length) / (radii.length - 1), r, r]),
    color,
    steps,
    fold,
  )
  m.position.copy(base)
  m.quaternion.setFromUnitVectors(up, d.normalize())
  return m
}

function clothes(p: T.Group, legs: T.Group, id: number, h: number, typing: boolean) {
  const { shirt, skin, hair, trousers } = palette(id, typing)
  const b = breadth[id]
  const seam = shade(shirt, 0.75)
  // Sloped shoulders narrow towards the collar. The seated waist
  // compresses into small folds immediately above the belt.
  const body = group(p)
  body.scale.x = b
  loft(
    body,
    [
      [0.537, 0.163, 0.129, 0.052],
      [0.581, 0.173, 0.129, 0.05],
      [0.622, 0.17, 0.119, 0.052],
      [0.642, 0.16, 0.115, 0.045],
      [0.662, 0.156, 0.122, 0.043],
      [0.677, 0.155, 0.111, 0.041],
      [0.69, 0.157, 0.117, 0.037],
      [0.707, 0.151, 0.108, 0.036],
      [0.735, 0.146, 0.111, 0.028],
      [0.792, 0.157, 0.112, 0.011],
      [0.837, 0.168, 0.117, -0.004],
      [h - 0.13, 0.174, 0.122, -0.017],
      [h - 0.075, 0.18, 0.114, -0.02],
      [h - 0.023, 0.191, 0.102, -0.026],
      [h + 0.014, 0.188, 0.09, -0.027],
      [h + 0.036, 0.157, 0.081, -0.028],
      [h + 0.054, 0.102, 0.074, -0.032],
      [h + 0.058, 0.071, 0.063, -0.035],
    ],
    shirt,
    22,
    0.024,
  )
  const yoke = shade(shirt, 1.15)
  ribbon(
    body,
    [
      [-0.152, h - 0.044, 0.032],
      [-0.085, h - 0.049, 0.068],
      [0, h - 0.053, 0.081],
      [0.085, h - 0.049, 0.067],
      [0.152, h - 0.044, 0.032],
    ],
    0.0026,
    seam,
    16,
  )
  for (const s of [-1, 1]) {
    ribbon(
      body,
      [
        [s * 0.069, h + 0.052, -0.034],
        [s * 0.14, h + 0.04, -0.023],
        [s * 0.182, h + 0.016, -0.005],
      ],
      0.002,
      seam,
    )
    // Pleat across the yoke and a soft fold down the sides of the shirt.
    ribbon(
      body,
      [
        [s * 0.063, h - 0.052, 0.073],
        [s * 0.064, 0.876, 0.1],
        [s * 0.055, 0.789, 0.118],
        [s * 0.059, 0.712, 0.133],
      ],
      0.0035,
      yoke,
    )
  }
  // Turned collars read from behind. The inner shirt and lapels open
  // across the chest when the presenter turns towards the screen.
  const formal = id === 3 || id === 5 || (id === 1 && typing)
  const trim = formal ? 0xe5e2d9 : yoke
  if (id !== 2) {
    const collar = group(body, 0, h, -0.058)
    for (const side of [-1, 1]) {
      loft(
        collar,
        [
          [-0.043, 0.004, 0.003, -0.087, side * 0.061],
          [-0.018, 0.018, 0.008, -0.083, side * 0.057],
          [0.012, 0.033, 0.008, -0.069, side * 0.052],
          [0.042, 0.042, 0.007, -0.046, side * 0.048],
          [0.068, 0.03, 0.013, -0.046, side * 0.047],
          [0.082, 0.02, 0.012, -0.052, side * 0.043],
        ],
        trim,
        10,
      )
      if (formal) {
        loft(
          collar,
          [
            [-0.225, 0.004, 0.004, -0.05, side * 0.01],
            [-0.124, 0.034, 0.009, -0.086, side * 0.051],
            [-0.055, 0.048, 0.011, -0.08, side * 0.083],
            [-0.035, 0.044, 0.011, -0.07, side * 0.094],
            [-0.032, 0.032, 0.011, -0.073, side * 0.09],
            [-0.021, 0.047, 0.012, -0.07, side * 0.092],
            [0.051, 0.015, 0.008, -0.036, side * 0.087],
          ],
          shade(shirt, 1.32),
          12,
        )
      }
    }
    if (formal)
      loft(
        collar,
        [
          [-0.206, 0.005, 0.004, -0.05],
          [-0.139, 0.023, 0.014, -0.074],
          [-0.053, 0.043, 0.013, -0.081],
          [0.031, 0.042, 0.01, -0.057],
          [0.073, 0.039, 0.011, -0.059],
        ],
        trim,
        12,
      )
    for (let j = 0; j < 3; j++) {
      oval(
        collar,
        [0, -0.018 - j * 0.054, -0.089 - j * 0.001],
        [0.005, 0.005, 0.003],
        formal ? 0xbcbaa7 : 0xd9d6ca,
      )
    }
    if (id === 1 || id === 6) {
      const t = shade(shirt, 0.8)
      for (const side of [-1, 1]) {
        ribbon(
          body,
          [
            [side * 0.024, h - 0.063, 0.077],
            [side * 0.025, 0.91, 0.102],
            [side * 0.018, 0.801, 0.12],
            [side * 0.017, 0.738, 0.139],
          ],
          0.004,
          t,
          10,
        )
      }
    }
  }
  // Neck, shirt collar and a wrapped scarf for one of the attendees.
  taper(body, [0, h + 0.02, -0.034], [0, h + 0.147, -0.089], [0.068, 0.059, 0.052, 0.056], skin, 22)
  loft(
    body,
    [
      [h + 0.035, 0.092, 0.081, -0.046],
      [h + 0.059, 0.083, 0.076, -0.044],
      [h + 0.091, 0.076, 0.069, -0.057],
      [h + 0.094, 0.068, 0.065, -0.057],
    ],
    trim,
    20,
  )
  if (id === 2) {
    loft(
      body,
      [
        [h - 0.07, 0.177, 0.127, -0.022],
        [h - 0.05, 0.193, 0.131, -0.022],
        [h, 0.197, 0.134, -0.029],
        [h + 0.048, 0.14, 0.123, -0.026],
        [h + 0.069, 0.113, 0.11, -0.034],
        [h + 0.13, 0.094, 0.113, -0.055],
        [h + 0.154, 0.079, 0.084, -0.062],
      ],
      hair,
      24,
      0.07,
    )
    for (let i = 0; i < 4; i++)
      ribbon(
        body,
        [
          [-0.125, h + 0.038 - 0.017 * i, 0.045],
          [-0.08, h + 0.006 - 0.016 * i, 0.093],
          [0, h - 0.017 * i, 0.106],
          [0.095, h + 0.025 - 0.016 * i, 0.087],
          [0.123, h + 0.046 - 0.017 * i, 0.022],
        ],
        0.006,
        shade(hair, 0.92 + 0.04 * i),
        16,
      )
  }
  if (id === 5 || id === 6) {
    // Woven staff lanyard and ID badge, with department colour tab.
    const strap = id === 5 ? 0x5a3430 : 0x1c363c
    for (const side of [-1, 1]) {
      ribbon(
        body,
        [
          [0.068 * side, h + 0.056, -0.068],
          [0.064 * side, h - 0.01, -0.122],
          [0.034 * side, h - 0.1, -0.152],
          [0, h - 0.17, -0.136],
        ],
        0.005,
        strap,
      )
    }
    const badge = group(body, 0, h - 0.17, -0.136)
    badge.rotation.x = -0.27
    box(badge, 0, 0, 0, 0.014, 0.016, 0.006, 0x777a75)
    box(badge, 0, -0.042, 0, 0.053, 0.073, 0.005, 0xf5f2ea)
    box(badge, 0, -0.02, -0.003, 0.027, 0.019, 0.002, 0x94a8ad)
    for (let j = 0; j < 3; j++) box(badge, 0, -0.04 - 0.006 * j, -0.003, 0.033, 0.002, 0.002, strap)
    box(badge, 0, -0.07, -0.003, 0.053, 0.013, 0.002, strap)
  }
  loft(
    legs,
    [
      [0.451, 0.138, 0.099, 0.06],
      [0.468, 0.169, 0.122, 0.055],
      [0.54, 0.173, 0.133, 0.053],
      [0.594, 0.155, 0.112, 0.051],
    ],
    trousers,
  )
  for (const s of [-1, 1]) {
    const hip: Point = [s * 0.082, 0.55, 0.039]
    const shift = Math.sin(id * 1.26 + 0.25)
    const knee: Point = [s * (male(id) ? 0.128 : 0.082) + 0.032 * shift, 0.499, -0.34 + 0.03 * s * shift]
    const ankle: Point = [s * (male(id) ? 0.14 : 0.081) + 0.06 * shift, 0.086, -0.27 - 0.104 * s * shift]
    taper(legs, hip, knee, [0.088, 0.087, 0.085, 0.074, 0.067, 0.066, 0.068], trousers, 16, 0.032)
    oval(legs, knee, [0.066, 0.067, 0.064], trousers)
    taper(
      legs,
      knee,
      ankle,
      [0.068, 0.063, 0.059, 0.057, 0.054, 0.051, 0.049, 0.052, 0.048, 0.051],
      trousers,
      16,
      0.041,
    )
    const shoe = group(legs, ankle[0], 0, ankle[2])
    shoe.rotation.y = -s * 0.115
    loft(
      shoe,
      [
        [0.012, 0.047, 0.126, -0.062],
        [0.026, 0.051, 0.132, -0.065],
        [0.042, 0.05, 0.129, -0.064],
        [0.059, 0.048, 0.118, -0.053],
        [0.08, 0.046, 0.09, -0.027],
        [0.103, 0.041, 0.054, 0],
      ],
      male(id) ? 0x302822 : 0x272728,
      12,
    )
    oval(shoe, [0, 0.013, -0.066], [0.052, 0.012, 0.132], 0x1e2021)
  }
}

const { lerp, clamp, smoothstep } = T.MathUtils
const down = new T.Vector3(0, -1, 0)
const forward = new T.Vector3(0, 0, -1)
type Pose = 'typing' | 'talking' | 'listening'
function moving(parent: T.Group, ...offset: Point | []) {
  const node = group(parent, ...offset)
  node.userData.dynamic = true
  return node
}

// Keep still fingers in the palm mesh. One small group articulates
// the typing fingers or curls the last three to point at the screen.
function fingers(
  hand: T.Group,
  s: number,
  skin: number,
  typing: boolean,
  writing: boolean,
  leading: boolean,
) {
  oval(hand, [0, 0, -0.044], [0.04, 0.019, 0.057], skin, 12)
  oval(hand, [-s * 0.022, -0.005, -0.044], [0.017, 0.015, 0.039], skin, 8)
  const still = group(hand, 0, 0, -0.072)
  const flexor = typing || leading ? moving(hand, 0, 0, -0.072) : still
  const knuckles = !typing && leading ? moving(flexor, 0, 0, -0.031) : null
  for (let i = 0; i < 4; i++) {
    const cluster = (typing ? i < 2 : i > 0) ? flexor : still
    const x = s * (i - 1.5) * 0.018
    const length = [0.071, 0.079, 0.073, 0.053][i]
    const reach = length * (writing ? 0.73 : typing ? 0.89 : 1)
    const spread = writing ? 0.92 : typing ? 1.21 : 1.34
    const base: Point = [x, 0, 0.009]
    const mid: Point = [(x * (spread + 1)) / 2, 0.003 - i * 0.001, -reach * 0.45]
    const tip: Point = [x * spread, writing ? -0.036 : typing ? -0.029 : -0.014 - i * 0.001, -reach]
    taper(cluster, base, mid, [0.0099, 0.0092, 0.0085], skin, 8)
    oval(cluster, mid, [0.0088, 0.0085, 0.0087], skin, 7)
    const distal = knuckles && i ? knuckles : cluster
    if (distal === knuckles) {
      mid[2] += 0.031
      tip[2] += 0.031
    }
    taper(distal, mid, tip, [0.0088, 0.008, 0.0064], skin, 8)
    oval(distal, tip, [0.0066, 0.0062, 0.0066], skin, 7)
    oval(
      distal,
      [tip[0], tip[1] + 0.005, tip[2] + 0.003],
      [0.0046, 0.0011, 0.005],
      shade(skin, 1.24),
      6,
    ).rotation.x = -0.45
  }
  const thumb: Point = [s * (writing ? -0.038 : -0.051), -0.012, -0.09]
  taper(hand, [-s * 0.026, -0.005, -0.041], thumb, [0.015, 0.012, 0.0094], skin, 9)
  oval(hand, thumb, [0.009, 0.009, 0.009], skin, 7)
  if (writing) {
    // Tip reaches the notebook while its owner is taking minutes.
    taper(hand, [-0.038, -0.042, -0.145], [-0.032, 0.051, -0.031], [0.001, 0.004, 0.004], 0x1d303c, 7)
    taper(hand, [-0.033, 0.035, -0.051], [-0.032, 0.051, -0.031], [0.0045, 0.0045], 0xcbaf7e, 7)
  }
  if (knuckles) batch(knuckles)
  if (flexor !== still) batch(flexor)
  batch(hand)
  return (curl: number, tap: number) => {
    if (flexor !== still) flexor.rotation.x = -curl - tap * 0.14
    if (knuckles) knuckles.rotation.x = -1.26 * curl
  }
}

function sleeves(
  upper: T.Group,
  lower: T.Group,
  id: number,
  s: number,
  a: number,
  d: number,
  typing: boolean,
) {
  const { shirt, skin } = palette(id, typing)
  const cuff = shade(shirt, 1.17)
  // A single shaped sleeve runs from the curved shoulder to the elbow.
  // Compression folds cluster near the elbow and underarm.
  loft(
    upper,
    [
      [-a - 0.039, 0.017, 0.02],
      [-a - 0.028, 0.045, 0.041],
      [-a, 0.056, 0.055],
      [-a + 0.016, 0.058, 0.059],
      [-a + 0.024, 0.053, 0.054],
      [-a + 0.035, 0.059, 0.06],
      [-a + 0.048, 0.055, 0.054],
      [-a + 0.076, 0.059, 0.057],
      [-0.116, 0.062, 0.063],
      [-0.078, 0.068, 0.071],
      [-0.042, 0.071, 0.074],
      [-0.009, 0.067, 0.074],
      [0.015, 0.056, 0.069, 0, -s * 0.01],
      [0.034, 0.039, 0.053, 0, -s * 0.023],
      [0.046, 0.017, 0.021, 0, -s * 0.033],
    ],
    shirt,
    16,
    0.044,
  )
  function sleeve(start: number, end: number, radii: number[], color: number, fold = 0.035) {
    taper(lower, [0, 0, -d * start], [0, 0, -d * end], radii, color, 14, fold)
  }
  if ((id === 1 && !typing) || id === 4 || id === 6) {
    sleeve(0.22, 1.065, [0.045, 0.041, 0.039, 0.034, 0.028, 0.026, 0.025], skin, 0)
    sleeve(0, 0.39, [0.056, 0.061, 0.058, 0.056, 0.054, 0.058], shirt)
    sleeve(0.22, 0.43, [0.059, 0.06, 0.054, 0.055], cuff)
    sleeve(0.34, 0.4, [0.057, 0.057], shade(cuff, 0.95))
  } else {
    sleeve(0, 0.805, [0.055, 0.06, 0.058, 0.055, 0.049, 0.048, 0.046, 0.043, 0.039], shirt)
    sleeve(0.76, 0.933, [0.044, 0.042, 0.039], id === 3 ? 0xe5e2d9 : cuff, 0.012)
    sleeve(0.91, 1.08, [0.027, 0.025, 0.024], skin, 0)
    oval(lower, [s * 0.039, 0, -d * 0.852], [0.003, 0.005, 0.005], 0xd1d1c2)
  }
  if (s === -1 && id !== 2) {
    sleeve(0.942, 1.018, [0.029, 0.03, 0.029], id === 0 ? 0xa98964 : 0x262c2b)
    oval(lower, [0, 0.028, -0.98 * d], [0.021, 0.006, 0.021], 0xb7ab87)
    oval(lower, [0, 0.034, -0.98 * d], [0.018, 0.003, 0.018], 0x161e29)
  }
  batch(upper)
  batch(lower)
}

function cue(t: number, start: number, end: number, fade = 0.42) {
  return smoothstep(t, start, start + fade) * (1 - smoothstep(t, end - fade, end))
}
function beat(t: number, at: number, span = 0.49) {
  const x = (t - at) / span
  return Math.abs(x) < 1 ? (1 - x * x) ** 3 : 0
}

type Motion = {
  t: number
  cycle: number
  speech: number
  gesture: number
  emphasis: number
  reading: number
  notes: number
  handoff: number
  phone: number
}
function arm(
  parent: T.Group,
  hinge: T.Group,
  head: T.Group,
  id: number,
  h: number,
  s: number,
  pose: Pose,
) {
  const typing = pose === 'typing'
  const writing = !typing && id === 1 && s === 1
  const leading = (id === 4 || id === 1 ? s < 0 : s > 0) && !writing
  const a = male(id) ? 0.289 : 0.272,
    b = male(id) ? 0.255 : 0.243
  const upper = moving(parent),
    lower = moving(parent),
    hand = moving(parent)
  sleeves(upper, lower, id, s, a, b, typing)
  const flex = fingers(hand, s, palette(id, typing).skin, typing, writing, leading)
  const shoulder = new T.Vector3(s * 0.174 * breadth[id], h - 0.007, -0.022).sub(hinge.position)
  const reach = new T.Vector3()
  const pole = new T.Vector3()
  const touch = new T.Vector3()
  const lateral = new T.Vector3()
  return (motion: Motion) => {
    const { t, cycle, gesture, emphasis, reading, notes, handoff, phone } = motion
    const wrist = hand.position
    const start = upper.position
    const elbow = lower.position
    start.copy(shoulder).applyQuaternion(hinge.quaternion).add(hinge.position)
    let curl = 0,
      strike = 0
    if (typing) {
      const shift = s > 0 ? handoff : 0
      const calc = id === 5
      const call = s > 0 ? phone : 0
      const work = (1 - reading) * (1 - shift) * (1 - call)
      // Several keystrokes between thoughts. Fingers alternate on the keys
      // and both palms settle when reading a screen or using the mouse.
      const step = (t * (s > 0 ? 2.8 : 3.14) + 0.19 * Math.sin(t * 4.3 + s)) % 1
      strike = work * beat(step, 0.42, 0.39)
      const arc = 4 * shift * (1 - shift)
      wrist.set(
        lerp(s * 0.086 + 0.013 * work * Math.sin(t * 3.7 + s), calc ? 0.5 : 0.249, shift),
        0.801 + 0.003 * work - 0.003 * strike + 0.044 * arc,
        lerp(-0.282 + 0.01 * work * Math.sin(t * 2.7 + s), calc ? -0.326 : -0.304, shift),
      )
      hand.rotation.set(
        -0.014 - 0.01 * strike,
        lerp(s * 0.132, calc ? -0.65 : 0, shift),
        s * 0.034,
        'YXZ',
      )
      if (calc && shift > 0.8) {
        const key = smoothstep(shift, 0.8, 1)
        strike = key * beat((t * 2.67) % 1, 0.45, 0.44)
        wrist.y += 0.005 * key - 0.008 * strike
        wrist.z += 0.013 * key * Math.sin(t * 3.2)
      }
      if (call) {
        // The right hand travels over the mouse to the headset. The target
        // follows the ear even while the coordinator nods at the caller.
        touch
          .set(0.119, -0.019, 0.008)
          .applyQuaternion(head.quaternion)
          .add(head.position)
          .sub(hinge.position)
          .applyQuaternion(hinge.quaternion)
          .add(hinge.position)
        touch.addScaledVector(forward, 0.015)
        touch.y -= 0.111
        touch.x += 0.027
        wrist.lerp(touch, call)
        wrist.x += 0.056 * 4 * call * (1 - call)
        hand.rotation.set(
          lerp(hand.rotation.x, 1.94, call),
          lerp(hand.rotation.y, 0, call),
          lerp(hand.rotation.z, 0.25, call),
          'ZXY',
        )
        curl = 0.15 * call
      }
    } else if (writing) {
      const scribble = notes * Math.sin(t * 22)
      wrist.set(
        0.05 + 0.035 * notes * Math.sin(t * 1.53) + 0.003 * scribble,
        0.803 - 0.009 * notes + 0.003 * scribble,
        -0.358 - 0.008 * notes * Math.sin(t * 5.4),
      )
      hand.rotation.set(0.035 * (1 - notes), 0.037, 0.04, 'YXZ')
    } else {
      const lift = leading ? gesture : 0.2 * emphasis
      const point = id === 3 && leading ? cue(cycle, 1.05, 3.44, 0.66) : 0
      const sweep = lift * Math.sin(3.17 * cycle + s)
      wrist.set(
        s * (0.132 + 0.047 * lift + 0.14 * point * lift + 0.032 * sweep),
        0.78 + (0.146 + 0.07 * emphasis + 0.082 * point) * lift,
        -0.334 + lift * (-0.048 + 0.038 * sweep),
      )
      hand.rotation.set(
        -0.056 + lift * (0.55 + 0.21 * emphasis + 0.27 * point),
        s * (0.17 - 0.39 * lift - 0.31 * point),
        s * (0.11 - lift * (1.48 + 0.39 * sweep)),
        'YXZ',
      )
      curl = 0.046 + lift * (0.21 - 0.15 * emphasis + 0.72 * point)
    }
    flex(curl, strike)
    // Two-bone inverse kinematics. Keep the wrist in desk coordinates while
    // the shoulder follows the spine. The elbow is free to turn outwards.
    reach.subVectors(wrist, start)
    const distance = reach.length()
    reach.divideScalar(distance)
    const alongside = (a * a - b * b + distance * distance) / (2 * distance)
    const height = Math.sqrt(Math.max(0, a * a - alongside * alongside))
    const ear = s > 0 ? phone : 0
    pole.set(s * (0.415 + 0.36 * ear), -1, 0.39 - 1.69 * ear)
    pole.addScaledVector(reach, -pole.dot(reach)).normalize()
    // Rest forearms on the meeting table by swinging each elbow out
    // on its bend circle without shortening the upper arm or forearm.
    if (!typing && start.y + alongside * reach.y + pole.y * height < 0.796) {
      const y = (0.796 - start.y - alongside * reach.y) / height
      const sine = clamp(y / Math.sqrt(1 - reach.y * reach.y), -1, 1)
      lateral.set(-reach.z, 0, reach.x).normalize()
      pole.copy(up).addScaledVector(reach, -reach.y).normalize().multiplyScalar(sine)
      pole.addScaledVector(lateral, s * Math.sqrt(1 - sine * sine))
    }
    elbow.copy(start).addScaledVector(reach, alongside).addScaledVector(pole, height)
    upper.quaternion.setFromUnitVectors(down, reach.subVectors(elbow, start).normalize())
    lower.quaternion.setFromUnitVectors(forward, reach.subVectors(wrist, elbow).normalize())
    lower.rotateZ(hand.rotation.z * 0.55)
  }
}
// Local seconds in the discussion, speaker and the stressed words in each
// phrase. Heads turn towards the next person before the arms follow.
const discussion = [
  { id: 3, start: 0.08, end: 4.8, accents: [1.34, 2.91, 3.72] },
  { id: 4, start: 5.12, end: 8.57, accents: [6.04, 6.56, 8.01] },
  { id: 1, start: 9.19, end: 10.81, accents: [9.93] },
  { id: 3, start: 11.12, end: 14.36, accents: [11.76, 13.59] },
  { id: 2, start: 14.64, end: 18.45, accents: [15.67, 16.84, 17.49] },
  { id: 4, start: 19.25, end: 21.95, accents: [19.93, 20.54] },
]

// The note-taker writes during two exchanges. Others glance down
// briefly while listening, at different points in the discussion.
function glance(id: number, t: number) {
  switch (id) {
    case 1:
      return cue(t, 2.84, 7.23) + cue(t, 15.6, 20.82)
    case 2:
      return cue(t, 6.94, 8.31)
    case 3:
      return cue(t, 17.24, 19.43)
    default:
      return cue(t, 9.16, 10.57)
  }
}

export function staff(
  parent: T.Group,
  x: number,
  z: number,
  yaw: number,
  variant: number,
  pose: Pose = 'typing',
) {
  const p = group(parent, x, 0, z)
  p.rotation.y = yaw
  const typing = pose === 'typing'
  const h = [1.007, 1.038, 0.986, 1.061, 1.012, 1.023, 1.036][variant]
  const hinge = moving(p, 0, 0.57, 0.04)
  const torso = group(hinge, 0, -0.57, -0.04)
  clothes(torso, p, variant, h, typing)
  const head = moving(torso, 0, h + 0.195, -0.099)
  const { skin, hair } = palette(variant, typing)
  const { eyes, lips } = portrait(head, variant, skin, hair, 'desk')
  const left = arm(p, hinge, head, variant, h, -1, pose)
  const right = arm(p, hinge, head, variant, h, 1, pose)
  batch(head)
  batch(hinge)
  const phase = Math.abs(x * 2 + z * 3)
  const motion: Motion = {
    t: 0,
    cycle: 0,
    speech: 0,
    gesture: 0,
    emphasis: 0,
    reading: 0,
    notes: 0,
    handoff: 0,
    phone: 0,
  }
  const direction = (dx: number, dz: number) => {
    const angle = Math.atan2(x - dx, z - dz) - yaw
    return clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), -1.18, 1.18)
  }
  const board = direction(0, -5.57)
  const partner = direction(-x, z)
  const gaze = discussion.map((turn) => ({
    ...turn,
    angle:
      turn.id === variant
        ? partner
        : direction(turn.id === 2 || turn.id === 3 ? 1 : -1, turn.id <= 2 ? -2.35 : -3.55),
  }))
  const update = (time: number) => {
    const t = time + phase
    motion.t = t
    // Each worker has a different rhythm and can stop, read and respond.
    const cycle = (motion.cycle = time % 23)
    const inhale = Math.sin(t * (1.41 + 0.042 * variant) + 0.14 * Math.sin(t))
    let turn = 0,
      tilt = 0,
      lean = 0,
      swivel = 0,
      roll = 0,
      nod = 0
    if (typing) {
      const u = t % (14.8 + 0.45 * variant)
      const mouse = (motion.handoff = cue(u, 2.47, 6.13, 0.62) + cue(u, 10.17, 13.88, 0.55))
      const phone = (motion.phone = variant === 6 ? cue(u, 7.1, 10.2, 0.59) : 0)
      const read = (motion.reading = cue(u, 1.89, 3.9) + cue(u, 5.15, 7.13) + cue(u, 11.41, 13.83))
      motion.speech = cue(u, 7.75, 8.66) * phone + cue(u, 9.02, 9.8, 0.23) * phone
      const keys = cue(u, 0.62, 1.61, 0.25) + cue(u, 8.62, 9.69, 0.24) * (1 - phone)
      const notes = variant === 5 ? mouse : cue(u, 4.52, 5.85, 0.3)
      const side = variant === 5 ? -1 : Math.sign(x)
      turn =
        Math.sign(x) * 0.172 + 0.046 * Math.sin(t * 2.61) + side * (variant === 5 ? 0.77 : 0.51) * notes
      tilt = -0.077 - 0.32 * keys - 0.41 * notes + 0.048 * read
      nod = phone * (beat(u, 8.7, 0.31) + beat(u, 9.15, 0.24))
      lean = -0.05 - 0.045 * keys - 0.073 * notes + 0.089 * read
      swivel = 0.34 * turn
      roll = side * 0.049 * notes
    } else {
      const delay = 0.078 * variant
      const focus =
        cue(cycle, 1.48 + delay, 4.82 + delay, 0.48) + cue(cycle, 11.92 + delay, 14.43 + delay, 0.49)
      const notes = (motion.notes = glance(variant, cycle))
      let look = partner
      motion.gesture = motion.speech = motion.emphasis = 0
      for (const { id, start, end, angle, accents } of gaze) {
        if (id === variant) {
          motion.speech += cue(cycle, start, end, 0.17)
          motion.gesture += cue(cycle, Math.max(0, start - 0.13), end + 0.18, 0.68)
          for (const at of accents) motion.emphasis += beat(cycle, at, 0.36)
        }
        look = lerp(look, angle, cue(cycle, Math.max(0, start - 0.29 + delay), end + 0.36 + delay, 0.46))
      }
      turn = lerp(lerp(look, board, focus), 0.045, notes)
      tilt = -0.04 + 0.205 * focus - 0.47 * notes
      const reaction = [0, 6.28, 4.32, 7.63, 13.95][variant]
      nod =
        beat(cycle, reaction, 0.31) +
        0.68 * beat(cycle, reaction + 0.53, 0.28) +
        (variant === 1 || variant === 4 ? 0.65 * beat(cycle, 17.55 + 3 * delay, 0.4) : 0)
      lean = -0.018 - 0.088 * motion.gesture - 0.095 * notes + 0.039 * focus
      swivel = turn * 0.29
      roll = (variant % 2 === 0 ? 1 : -1) * (0.019 + 0.047 * motion.gesture)
    }
    const stress = motion.emphasis
    hinge.rotation.set(
      lean + 0.007 * inhale - 0.014 * stress,
      swivel,
      roll + 0.009 * Math.sin(0.77 * t),
      'YXZ',
    )
    head.rotation.set(
      tilt - lean - 0.117 * nod - 0.047 * stress + 0.012 * Math.sin(t * 2.27),
      turn - swivel,
      0.025 * Math.cos(t * 0.96) - roll * 0.52,
      'YXZ',
    )
    left(motion)
    right(motion)
    // Uneven pauses, including the occasional double blink.
    const blink = t % (8.81 + variant * 0.273)
    eyes.scale.y =
      1 -
      0.958 *
        (beat(blink, 1.53, 0.105) +
          beat(blink, 4.87, 0.097) +
          beat(blink, 8.23, 0.11) +
          (variant % 2 === 1 ? beat(blink, 5.18, 0.089) : 0))
    const vowel = 0.47 + 0.31 * Math.sin(t * 23 + 0.96 * Math.sin(t * 5.3)) + 0.22 * Math.sin(t * 11)
    lips.scale.y = 1 + motion.speech * (0.065 + 0.535 * clamp(vowel, 0, 1))
  }
  update(0)
  return update
}
