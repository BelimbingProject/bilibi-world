import * as T from 'three'
import { batch, box, group } from './kit.ts'

type Point = [number, number, number]
// Height, horizontal and sagittal radii, fore/aft offset, lateral offset.
type Ring = [number, number, number, number?, number?]
const tau = Math.PI * 2
const up = new T.Vector3(0, 1, 0)

const male = (id: number) => id === 1 || id === 3 || id === 6
const cast = [
  { shirt: 0x286e69, skin: 0xc48964, hair: 0x241c19, trousers: 0x21323b },
  { shirt: 0x8caec5, skin: 0xd6a07b, hair: 0x211f1f, trousers: 0x31343a },
  { shirt: 0x9f6543, skin: 0xbe8260, hair: 0xd2b397, trousers: 0x4c4741 },
  { shirt: 0x39495b, skin: 0x8f593d, hair: 0x241e1b, trousers: 0x4b4542 },
  { shirt: 0xc5b5a5, skin: 0xd99b79, hair: 0x462b23, trousers: 0x424249 },
  { shirt: 0x99604c, skin: 0xcc926e, hair: 0x362115, trousers: 0x403b41 },
  { shirt: 0x315771, skin: 0x9d6551, hair: 0x201d1b, trousers: 0x252e33 },
]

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

function face(p: T.Group, id: number) {
  const { skin, hair } = cast[id]
  const dim = shade(skin, 0.59)
  loft(
    p,
    [
      [-0.105, 0.018, 0.026, -0.061],
      [-0.101, 0.031, 0.043, -0.05],
      [-0.089, 0.046, 0.063, -0.031],
      [-0.062, 0.061, 0.079, -0.014],
      [-0.037, 0.069, 0.087, -0.007],
      [-0.018, 0.073, 0.094, -0.002],
      [0.004, 0.072, 0.095, 0.001],
      [0.015, 0.072, 0.098, 0],
      [0.035, 0.071, 0.094, 0.002],
      [0.07, 0.056, 0.075, 0.009],
      [0.09, 0.039, 0.054, 0.011],
      [0.103, 0.029, 0.044, 0.01],
      [0.111, 0.005, 0.011, 0.01],
    ],
    skin,
    24,
  )
  loft(
    p,
    [
      [-0.038, 0.013, 0.006, -0.093],
      [-0.032, 0.016, 0.011, -0.097],
      [-0.025, 0.011, 0.013, -0.101],
      [0.008, 0.008, 0.004, -0.094],
    ],
    skin,
    12,
  )
  // Tilt the eyes around the face. Both lids share one scale pivot for each blink.
  const eyes = group(p)
  eyes.userData.dynamic = true
  const lips = group(p, 0, -0.06, -0.094)
  lips.userData.dynamic = id === 3 || id === 4
  const rim = id === 5 ? 0x9f7c4f : 0x302f2d
  const glasses = id === 1 || id === 3 || id === 5
  ribbon(
    lips,
    [
      [-0.019, 0.001, 0.003],
      [0, -0.001, -0.001],
      [0.019, 0.001, 0.003],
    ],
    0.0017,
    shade(skin, 0.32),
    6,
  )
  oval(lips, [0, -0.005, 0.001], [0.015, 0.002, 0.002], dim)
  for (const s of [-1, 1]) {
    const eye = group(eyes, s * 0.031, 0, -0.0845)
    eye.rotation.y = -0.49 * s
    oval(eye, [0, 0, 0], [0.014, 0.0044, 0.0037], 0xe8d6c0)
    oval(eye, [-s * 0.001, 0, -0.0034], [0.0045, 0.0043, 0.002], 0x30231e)
    oval(eye, [-s * 0.001 + 0.0015, 0.0015, -0.0052], [0.0008, 0.0008, 0.0006], 0xf9eade, 5)
    ribbon(
      eye,
      [
        [-0.014 * s, 0, -0.0007],
        [0, 0.0036, -0.0018],
        [0.016 * s, 0.001, 0.0007],
      ],
      0.00145,
      hair,
      6,
    )
    ribbon(
      p,
      [
        [0.018 * s, -0.001, -0.093],
        [0.032 * s, -0.001, -0.085],
        [0.044 * s, 0.001, -0.075],
      ],
      0.001,
      dim,
      5,
    )
    ribbon(
      p,
      [
        [s * 0.014, 0.014, -0.097],
        [s * 0.032, 0.019, -0.089],
        [s * 0.051, 0.015, -0.071],
      ],
      0.0026,
      0x392722,
      7,
    )
    if (id !== 2) {
      oval(p, [s * 0.072, -0.012, 0.003], [0.011, 0.028, 0.018], skin, 10).rotation.x = 0.21
      oval(p, [s * 0.081, -0.011, 0.002], [0.003, 0.016, 0.011], dim)
      ribbon(
        p,
        [
          [s * 0.082, -0.026, 0],
          [s * 0.084, -0.007, 0.008],
          [s * 0.08, 0.007, 0],
          [s * 0.079, -0.004, -0.006],
        ],
        0.0023,
        skin,
      )
      if (id === 0 || id === 4) oval(p, [s * 0.082, -0.033, -0.003], [0.0037, 0.0037, 0.0037], 0xecd0a1)
    }
    if (glasses) {
      // Slender browline glasses. The temple arms rest just above the ears.
      ribbon(
        p,
        [
          [s * 0.006, 0.009, -0.104],
          [s * 0.028, 0.013, -0.101],
          [s * 0.056, 0.01, -0.092],
          [s * 0.07, 0.006, -0.065],
          [s * 0.078, 0.002, 0.012],
        ],
        0.0022,
        rim,
        15,
      )
      ribbon(
        p,
        [
          [s * 0.006, 0.009, -0.104],
          [s * 0.012, -0.015, -0.101],
          [s * 0.044, -0.018, -0.096],
          [s * 0.056, 0.01, -0.092],
        ],
        0.0012,
        0x695248,
        14,
      )
      oval(p, [s * 0.067, 0.006, -0.078], [0.002, 0.002, 0.006], 0xb6ac90)
    }
  }
  if (glasses)
    ribbon(
      p,
      [
        [-0.007, 0.005, -0.104],
        [0, 0.008, -0.105],
        [0.007, 0.005, -0.104],
      ],
      0.0016,
      rim,
    )
  // Curved hairline over temples and nape. Thin highlight ridges follow
  // the sweep over the crown, converging into the tie for the ponytail.
  const cap = group(p)
  const scarf = id === 2
  const bob = id === 4
  const short = male(id)
  const height = scarf ? 0.137 : short ? 0.13 : 0.131
  const w = scarf ? 0.106 : short ? 0.085 : bob ? 0.096 : 0.085
  const d = scarf ? 0.132 : short ? 0.116 : 0.118
  function surface(a: number, v: number): Point {
    const back = Math.cos(a)
    const side = Math.sin(a)
    const hairline = scarf
      ? 1.48 + 0.49 * back + 0.2 * side * side
      : 1.55 + 0.57 * back + 0.045 * side * side + 0.045 * Math.sin(a * 6)
    const u = v * hairline
    const co = Math.cos(u),
      si = Math.sin(u)
    const flow = 1 + 0.014 * Math.sin(a * 17 + u * 2.5) + 0.011 * Math.sin(a * 9 + u)
    return [
      si * side * w * flow + 0.003 * co,
      co * height - 0.002 + (!short && back > 0 ? -0.016 * back * v : 0),
      0.009 + si * back * d * flow,
    ]
  }
  const verts: number[] = [],
    idx: number[] = []
  const n = 32
  for (let j = 0; j <= 13; j++)
    for (let i = 0; i < n; i++) {
      const angle = (tau * i) / n
      const xyz = surface(angle, (j + 0.07) / 13.07)
      verts.push(...xyz)
      const a = j * n + i,
        b = j * n + ((i + 1) % n)
      if (j < 13) idx.push(a, a + n, b, b, a + n, b + n)
    }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geom.setIndex(idx)
  geom.computeVertexNormals()
  solid(cap, geom, hair)
  for (let i = 0; i < n; i += 2) {
    const a = (tau * i) / n
    const strand = [0.04, 0.24, 0.48, 0.7, 0.87, 0.98].map((t) => surface(a + 0.09 * (1 - t), t))
    ribbon(cap, strand, scarf ? 0.0016 : 0.00082, shade(hair, 1.1 + 0.28 * Math.cos(i * 11)), 8)
  }
  if (id === 5) {
    // Wrapped bun, clasp and brass earrings.
    oval(p, [0, 0.059, 0.102], [0.054, 0.055, 0.05], hair, 14)
    for (let i = 0; i < 4; i++) {
      const ring = new T.TorusGeometry(0.052 - i * 0.004, 0.0035, 4, 18)
      const twist = solid(p, ring, shade(hair, 1.23))
      twist.rotation.x = -0.45
      twist.position.set(0, 0.061 + i * 0.006, 0.108 + i * 0.009)
    }
    box(p, 0, 0.031, 0.144, 0.065, 0.008, 0.007, 0xb89052).rotation.z = 0.12
    for (const side of [-1, 1]) {
      const loop = solid(p, new T.TorusGeometry(0.009, 0.0016, 4, 12), 0xc2a35d)
      loop.position.set(side * 0.082, -0.04, 0)
      loop.rotation.y = side * 0.5
    }
  }
  if (id === 6) {
    // The operations coordinator takes calls on a single-ear headset.
    const band: Point[] = []
    for (let k = 0; k <= 12; k++) {
      const a = (Math.PI * k) / 12
      band.push([Math.cos(a) * 0.093, Math.sin(a) * 0.137, 0.014])
    }
    ribbon(p, band, 0.007, 0x282e33, 18)
    oval(p, [-0.092, -0.01, 0.009], [0.009, 0.015, 0.022], 0x242728)
    oval(p, [0.091, -0.009, 0.009], [0.018, 0.045, 0.036], 0x242728, 12)
    oval(p, [0.105, -0.009, 0.009], [0.011, 0.032, 0.026], 0x46545a)
    oval(p, [0.116, -0.009, 0.009], [0.001, 0.002, 0.005], 0x8ab6b3)
    ribbon(
      p,
      [
        [0.108, -0.025, 0.003],
        [0.101, -0.045, -0.062],
        [0.069, -0.061, -0.094],
        [0.042, -0.063, -0.105],
      ],
      0.0022,
      0x3c4248,
    )
    oval(p, [0.042, -0.063, -0.105], [0.012, 0.005, 0.006], 0x28292d)
  }
  if (id === 0) {
    oval(p, [0, 0.004, 0.11], [0.045, 0.042, 0.043], hair, 12)
    oval(p, [0, 0.002, 0.146], [0.028, 0.03, 0.013], 0x8c754e)
    loft(
      p,
      [
        [-0.23, 0.007, 0.006, 0.163, 0.024],
        [-0.204, 0.024, 0.016, 0.177, 0.013],
        [-0.16, 0.037, 0.027, 0.192],
        [-0.128, 0.041, 0.033, 0.192],
        [-0.086, 0.045, 0.034, 0.19],
        [-0.05, 0.045, 0.034, 0.183],
        [-0.012, 0.036, 0.024, 0.173],
        [0.012, 0.022, 0.022, 0.157],
        [0.021, 0.014, 0.01, 0.155],
      ],
      hair,
      20,
      0.088,
    )
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      ribbon(
        p,
        [
          [0.02 * Math.sin(a), 0.014, 0.157 + 0.013 * Math.cos(a)],
          [0.04 * Math.sin(a), -0.056, 0.186 + 0.033 * Math.cos(a)],
          [0.041 * Math.sin(a), -0.13, 0.19 + 0.032 * Math.cos(a)],
          [0.01 + 0.025 * Math.sin(a), -0.2, 0.177 + 0.015 * Math.cos(a)],
          [0.02 + 0.009 * Math.sin(a), -0.226 + Math.sin(i * 7) * 0.012, 0.163],
        ],
        0.0016,
        shade(hair, 1.4 + 0.5 * Math.sin(i * 8)),
        8,
      )
    }
  }
  if (bob || scarf) {
    loft(
      p,
      [
        [-0.157, 0.085, 0.06, 0.055],
        [-0.131, 0.096, 0.067, 0.05],
        [-0.086, 0.104, 0.072, 0.042],
        [-0.027, 0.098, 0.076, 0.04],
        [0.029, 0.089, 0.075, 0.033],
        [0.058, 0.079, 0.062, 0.032],
      ],
      hair,
      22,
      0.032,
    )
    for (const s of [-1, 1]) {
      oval(p, [s * 0.079, -0.055, -0.014], [0.026, 0.092, 0.055], hair, 11).rotation.x = -0.46
      if (scarf)
        ribbon(
          p,
          [
            [s * 0.066, 0.082, -0.062],
            [s * 0.082, 0.012, -0.087],
            [s * 0.073, -0.07, -0.046],
            [s * 0.027, -0.112, -0.077],
            [0, -0.114, -0.085],
          ],
          0.009,
          shade(hair, 0.96),
          16,
        )
    }
  }
  batch(eyes)
  if (lips.userData.dynamic) batch(lips)
  return { eyes, lips }
}

function clothes(p: T.Group, legs: T.Group, id: number, h: number) {
  const { shirt, skin, hair, trousers } = cast[id]
  const b = male(id) ? 1 : 0.91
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
      [0.853, 0.168, 0.117, -0.004],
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
    0.038,
  )
  const yoke = shade(shirt, 1.08)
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
    ribbon(
      body,
      [
        [s * 0.063, h - 0.052, 0.073],
        [s * 0.064, 0.876, 0.094],
        [s * 0.055, 0.789, 0.121],
        [s * 0.059, 0.712, 0.14],
      ],
      0.0035,
      yoke,
    )
    if (s === 1)
      for (let j = 0; j < 5; j++)
        oval(body, [0, 0.7 + 0.068 * j, -0.079 - 0.014 * j], [0.005, 0.005, 0.003], 0xd9d6ca)
  }
  // Neck, shirt collar and a wrapped scarf for one of the attendees.
  taper(body, [0, h + 0.02, -0.034], [0, h + 0.147, -0.089], [0.068, 0.059, 0.052, 0.056], skin, 22)
  loft(
    body,
    [
      [h + 0.039, 0.083, 0.078, -0.046],
      [h + 0.051, 0.087, 0.077, -0.044],
      [h + 0.094, 0.072, 0.069, -0.064],
      [h + 0.096, 0.069, 0.067, -0.065],
    ],
    yoke,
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
          [0.034 * side, h - 0.1, -0.144],
          [0, h - 0.17, -0.131],
        ],
        0.005,
        strap,
      )
    }
    box(body, 0, h - 0.17, -0.132, 0.014, 0.016, 0.006, 0x777a75)
    box(body, 0, h - 0.212, -0.132, 0.053, 0.073, 0.005, 0xf5f2ea)
    box(body, 0, h - 0.19, -0.135, 0.027, 0.019, 0.002, 0x94a8ad)
    for (let j = 0; j < 3; j++) box(body, 0, h - 0.21 - 0.006 * j, -0.135, 0.033, 0.002, 0.002, strap)
    box(body, 0, h - 0.24, -0.135, 0.053, 0.013, 0.002, strap)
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
    const knee: Point = [s * 0.104, 0.499, -0.34]
    const ankle: Point = [s * 0.126, 0.086, -0.299]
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

function arm(p: T.Group, id: number, h: number, s: number, pose: string) {
  const { shirt, skin } = cast[id]
  const typing = pose === 'typing'
  const mouse = typing && s === 1 && (id === 1 || id === 6)
  const gesture = (pose === 'talking' && s === 1) || (pose === 'listening' && id === 4 && s === -1)
  const elbow: Point = [s * 0.236, typing ? 0.784 : 0.766, -0.074]
  const shoulder: Point = [s * (male(id) ? 0.184 : 0.167), h - 0.007, -0.021]
  const cuff = shade(shirt, 1.1)
  oval(p, shoulder, [0.063, 0.056, 0.072], shirt, 11)
  taper(
    p,
    shoulder,
    elbow,
    [0.068, 0.071, 0.067, 0.062, 0.062, 0.056, 0.058, 0.054, 0.059, 0.057],
    shirt,
    14,
    0.068,
  )
  oval(p, elbow, [0.056, 0.054, 0.055], shirt)
  // Elbow is the pivot so the cuff, wrist and all five digits move together.
  const lower = group(p, ...elbow)
  lower.userData.dynamic = true
  const wrist: Point = [
    mouse ? 0.248 : s * (typing ? 0.093 : 0.112),
    gesture ? 0.839 : typing ? 0.806 : 0.786,
    mouse ? -0.309 : typing ? -0.326 : -0.313,
  ]
  const tip = new T.Vector3(...wrist).sub(new T.Vector3(...elbow))
  const forearm = group(lower)
  forearm.quaternion.setFromUnitVectors(new T.Vector3(0, 0, -1), tip.clone().normalize())
  const d = tip.length()
  function sleeve(from: number, to: number, r: number[], color: number) {
    taper(forearm, [0, 0, -d * from], [0, 0, -d * to], r, color, 12, 0.035)
  }
  const rolled = id === 1 || id === 4 || id === 6
  if (rolled) {
    sleeve(0.17, 1.14, [0.045, 0.041, 0.038, 0.034, 0.029, 0.026, 0.025], skin)
    sleeve(0, 0.43, [0.059, 0.061, 0.056, 0.058, 0.053, 0.057], shirt)
    sleeve(0.3, 0.46, [0.057, 0.058, 0.055, 0.054], cuff)
  } else {
    sleeve(0, 0.91, [0.055, 0.06, 0.058, 0.056, 0.05, 0.047, 0.049, 0.039, 0.042, 0.04], shirt)
    sleeve(0.76, 0.945, [0.042, 0.041, 0.039], cuff)
    sleeve(0.92, 1.15, [0.026, 0.025, 0.024], skin)
    oval(forearm, [s * 0.04, 0, -0.855 * d], [0.002, 0.005, 0.005], 0xd1d1c2)
  }
  if (s === -1 && id !== 2) {
    sleeve(0.945, 1.016, [0.029, 0.03, 0.029], id === 0 ? 0xa98964 : 0x262c2b)
    const watch = group(forearm, 0, 0.028, -0.98 * d)
    watch.rotation.x = Math.PI / 2
    oval(watch, [0, 0, 0], [0.021, 0.021, 0.006], 0xb7ab87)
    oval(watch, [0, 0, -0.005], [0.018, 0.018, 0.003], 0x161e29)
  }
  const hand = group(forearm, 0, 0, -d)
  hand.rotation.y = mouse ? 0 : -s * (typing ? 0.32 : 0.25)
  hand.rotation.x = gesture ? 0.05 : typing ? -0.1 : -0.12
  hand.rotation.z = gesture ? 1.04 * s : 0.08 * s
  oval(hand, [0, 0, -0.042], [0.039, 0.021, 0.054], skin, 10)
  oval(hand, [-s * 0.025, -0.005, -0.037], [0.016, 0.016, 0.032], skin)
  for (let i = 0; i < 4; i++) {
    const x = s * (i - 1.5) * 0.018
    const reach = [0.068, 0.077, 0.071, 0.055][i]
    const knuckle: Point = [x, 0.003, -0.071]
    const mid: Point = [x * 1.1, 0.004, -0.071 - reach * 0.5]
    const end: Point = [
      x * (gesture ? 1.582 : 1.16),
      gesture ? 0.01 : mouse ? -0.021 : typing ? -0.029 : -0.014,
      -0.071 - reach,
    ]
    taper(hand, knuckle, mid, [0.0097, 0.0088, 0.0087], skin, 8)
    taper(hand, mid, end, [0.0087, 0.008, 0.0066], skin, 8)
    oval(hand, mid, [0.0088, 0.0086, 0.0087], skin, 7)
    oval(hand, end, [0.0065, 0.0064, 0.0063], skin, 7)
  }
  taper(hand, [-s * 0.029, -0.004, -0.035], [-s * 0.048, -0.012, -0.088], [0.014, 0.011, 0.009], skin, 9)
  oval(hand, [-s * 0.048, -0.012, -0.088], [0.009, 0.008, 0.009], skin, 7)
  batch(lower)
  return (phase: number, lean: number, activity: number, speaking: number) => {
    // Counter the torso's tilt to keep the hands on the keys or tabletop.
    const beat = Math.max(0, Math.sin(phase * (s > 0 ? 18.3 : 13.4) + id))
    const sweep = Math.sin(phase * 3.7 + s)
    const lift = mouse
      ? 0
      : typing
        ? 0.038 * beat * activity
        : gesture
          ? -0.13 + speaking * (0.67 + 0.13 * sweep)
          : 0.012 + 0.012 * sweep
    lower.rotation.x = lift - lean * 1.25
    lower.rotation.y = mouse
      ? 0.075 * Math.sin(phase * 2.4) * activity
      : gesture
        ? s * speaking * 0.28 * Math.sin(phase * 2.1)
        : 0.04 * Math.sin(phase * 1.8 + s) * (activity + 0.15)
    lower.rotation.z = gesture ? s * speaking * (0.23 + sweep * 0.1) : 0
  }
}

// Continuous ease between attention cues, in seconds.
function cue(t: number, start: number, end: number, fade = 0.42) {
  const f = Math.max(0, Math.min(1, (t - start) / fade, (end - t) / fade))
  return f * f * (3 - 2 * f)
}

export function staff(
  parent: T.Group,
  x: number,
  z: number,
  yaw: number,
  variant: number,
  pose: 'typing' | 'talking' | 'listening' = 'typing',
) {
  const p = group(parent, x, 0, z)
  p.rotation.y = yaw
  const h = male(variant) ? 1.047 : 1.008
  const hinge = group(p, 0, 0.57, 0.04)
  hinge.userData.dynamic = true
  const torso = group(hinge, 0, -0.57, -0.04)
  clothes(torso, p, variant, h)
  const left = arm(torso, variant, h, -1, pose),
    right = arm(torso, variant, h, 1, pose)
  const head = group(torso, 0, h + 0.195, -0.099)
  head.userData.dynamic = true
  const { eyes, lips } = face(head, variant)
  batch(head)
  batch(hinge)
  const typing = pose === 'typing'
  const phase = Math.abs(x * 2 + z * 3)
  const update = (time: number) => {
    const clock = time + phase
    const action = clock % (6.1 + 0.12 * variant)
    const activity = typing ? 1 - cue(action, 3.28, 5.62) : 0.4
    const glance = cue(action, 1.4, 2.29, 0.28)
    // A colleague responds to the presenter. The other attendees follow the
    // discussion, nod, and turn towards the wall display together.
    const cycle = time % 12.4
    const answer = cue(cycle, 4.25, 6.9)
    const speaking =
      pose === 'talking'
        ? cue(cycle, 0.17, 3.7) + cue(cycle, 8.05, 10.35)
        : !typing && variant === 4
          ? answer
          : 0
    const focus = cue(cycle, 7 + 0.13 * variant, 11.9, 0.75)
    const nod = cue(cycle, 3 + 0.19 * variant, 4.55 + 0.19 * variant) * Math.sin(clock * 8.7)
    const lean = 0.014 * Math.sin(clock * 1.28) - (typing ? (1 - activity) * 0.06 : speaking * 0.079)
    hinge.rotation.x = lean
    left(clock, lean, activity, speaking)
    right(clock, lean, activity, speaking)
    const across = (yaw > 0 ? 1 : -1) * 0.25
    const towardsBoard = -Math.sign(yaw) * 0.78
    // Orient desk staff to their offset monitors and a nearby notebook.
    head.rotation.y = typing
      ? Math.sign(x) * (0.16 + 0.22 * cue(action, 4.3, 5.55)) + 0.04 * Math.sin(clock * 1.8)
      : T.MathUtils.lerp(across + 0.26 * Math.sin(clock * 0.84), towardsBoard, focus)
    head.rotation.x =
      (typing
        ? -0.108 - 0.26 * glance
        : -0.042 + 0.13 * focus + 0.082 * nod + 0.05 * speaking * Math.sin(clock * 4.2)) - lean
    head.rotation.z = 0.04 * Math.cos(clock * 0.88)
    eyes.scale.y = 1 - 0.94 * cue(clock % (3.19 + 0.21 * variant), 0, 0.18, 0.087)
    if (lips.userData.dynamic) lips.scale.y = 1 + 1.05 * speaking * (1 + Math.sin(phase + time * 21))
  }
  update(0)
  return update
}
