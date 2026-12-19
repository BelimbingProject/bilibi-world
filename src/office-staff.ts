import * as T from 'three'
import { batch, box, group } from './kit.ts'

type Point = [number, number, number]
// Height, horizontal and sagittal radii, fore/aft offset, lateral offset.
type Ring = [number, number, number, number?, number?]
const tau = Math.PI * 2
const up = new T.Vector3(0, 1, 0)

const cast = [
  { shirt: 0x286e69, skin: 0xc48964, hair: 0x241c19, trousers: 0x21323b },
  { shirt: 0x8caec5, skin: 0xd6a07b, hair: 0x211f1f, trousers: 0x31343a },
  { shirt: 0x9f6543, skin: 0xbe8260, hair: 0xd2b397, trousers: 0x4c4741 },
  { shirt: 0x39495b, skin: 0x8f593d, hair: 0x241e1b, trousers: 0x4b4542 },
  { shirt: 0xc5b5a5, skin: 0xd99b79, hair: 0x462b23, trousers: 0x424249 },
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

function oval(p: T.Group, pt: Point, size: Point, color: number, detail = 10) {
  const m = solid(p, new T.SphereGeometry(1, detail, Math.max(5, detail * 0.66)), color)
  m.position.set(...pt)
  m.scale.set(...size)
  return m
}

function ribbon(p: T.Group, pts: Point[], width: number, color: number, segments = 9) {
  const c = new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v)))
  return solid(p, new T.TubeGeometry(c, segments, width, 5), color)
}

function taper(p: T.Group, a: Point, b: Point, radii: number[], color: number, steps = 14, fold = 0) {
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
    28,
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
  ribbon(
    p,
    [
      [-0.019, -0.061, -0.092],
      [0, -0.063, -0.095],
      [0.019, -0.061, -0.092],
    ],
    0.0017,
    shade(skin, 0.41),
    6,
  )
  oval(p, [0, -0.067, -0.092], [0.015, 0.003, 0.002], dim)
  for (const s of [-1, 1]) {
    oval(p, [s * 0.031, 0.0005, -0.084], [0.014, 0.004, 0.003], 0xe8d6c0)
    oval(p, [s * 0.031, 0, -0.087], [0.004, 0.004, 0.002], 0x291e1a)
    ribbon(
      p,
      [
        [s * 0.017, 0, -0.091],
        [s * 0.03, 0.0035, -0.088],
        [s * 0.048, 0.001, -0.071],
      ],
      0.00155,
      0x30201c,
      7,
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
      oval(p, [s * 0.072, -0.012, 0.003], [0.011, 0.028, 0.018], skin, 14).rotation.x = 0.21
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
    if (id === 1 || id === 3) {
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
        0x302f2d,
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
  if (id === 1 || id === 3)
    ribbon(
      p,
      [
        [-0.007, 0.005, -0.104],
        [0, 0.008, -0.105],
        [0.007, 0.005, -0.104],
      ],
      0.0016,
      0x2a2623,
    )
  // Curved hairline over temples and nape. Thin highlight ridges follow
  // the sweep over the crown, converging into the tie for the ponytail.
  const cap = group(p)
  const scarf = id === 2
  const bob = id === 4
  const short = id === 1 || id === 3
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
  const n = 44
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
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n
    const strand = [0.04, 0.24, 0.48, 0.7, 0.87, 0.98].map((t) => surface(a + 0.09 * (1 - t), t))
    ribbon(cap, strand, scarf ? 0.0016 : 0.00082, shade(hair, 1.1 + 0.28 * Math.cos(i * 11)), 11)
  }
  if (id === 0) {
    oval(p, [0, 0.004, 0.11], [0.045, 0.042, 0.043], hair, 18)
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
      28,
      0.088,
    )
    for (let i = 0; i < 14; i++) {
      const a = (i * tau) / 14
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
        15,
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
      32,
      0.032,
    )
    for (const s of [-1, 1]) {
      oval(p, [s * 0.079, -0.055, -0.014], [0.026, 0.092, 0.055], hair, 16).rotation.x = -0.46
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
}

function clothes(p: T.Group, id: number, h: number) {
  const { shirt, skin, hair, trousers } = cast[id]
  const male = id === 1 || id === 3
  const b = male ? 1 : 0.91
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
    32,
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
    30,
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
      36,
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
  loft(
    p,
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
    taper(p, hip, knee, [0.088, 0.087, 0.085, 0.074, 0.067, 0.066, 0.068], trousers, 16, 0.032)
    oval(p, knee, [0.066, 0.067, 0.064], trousers)
    taper(
      p,
      knee,
      ankle,
      [0.068, 0.063, 0.059, 0.057, 0.054, 0.051, 0.049, 0.052, 0.048, 0.051],
      trousers,
      16,
      0.041,
    )
    const shoe = group(p, ankle[0], 0, ankle[2])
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
      male ? 0x302822 : 0x272728,
      20,
    )
    oval(shoe, [0, 0.013, -0.066], [0.052, 0.012, 0.132], 0x1e2021)
  }
}

function arm(p: T.Group, id: number, h: number, s: number, pose: string) {
  const { shirt, skin } = cast[id]
  const typing = pose === 'typing'
  const mouse = typing && s === 1 && id === 1
  const gesture = pose === 'talking' && s === 1
  const elbow: Point = [s * 0.236, 0.766, -0.074]
  const shoulder: Point = [s * (id === 0 || id === 2 || id === 4 ? 0.167 : 0.184), h - 0.007, -0.021]
  const cuff = shade(shirt, 1.1)
  oval(p, shoulder, [0.063, 0.056, 0.072], shirt, 14)
  taper(
    p,
    shoulder,
    elbow,
    [0.068, 0.071, 0.067, 0.062, 0.062, 0.056, 0.058, 0.054, 0.059, 0.057],
    shirt,
    20,
    0.068,
  )
  oval(p, elbow, [0.056, 0.054, 0.055], shirt)
  // Elbow is the pivot so the cuff, wrist and all five digits move together.
  const lower = group(p, ...elbow)
  lower.userData.dynamic = true
  const wrist: Point = [
    mouse ? 0.248 : s * (typing ? 0.093 : 0.112),
    gesture ? 0.839 : typing ? 0.803 : 0.786,
    mouse ? -0.309 : typing ? -0.326 : -0.313,
  ]
  const tip = new T.Vector3(...wrist).sub(new T.Vector3(...elbow))
  const forearm = group(lower)
  forearm.quaternion.setFromUnitVectors(new T.Vector3(0, 0, -1), tip.clone().normalize())
  const d = tip.length()
  function sleeve(from: number, to: number, r: number[], color: number) {
    taper(forearm, [0, 0, -d * from], [0, 0, -d * to], r, color, 16, 0.035)
  }
  const rolled = id === 1 || id === 4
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
  hand.rotation.x = gesture ? 0.05 : typing ? -0.14 : -0.12
  hand.rotation.z = gesture ? 1.04 : 0.08 * s
  oval(hand, [0, 0, -0.042], [0.039, 0.021, 0.054], skin, 14)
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
  return (time: number) => {
    const wave = Math.sin(time * 4.75 + s)
    const beat = Math.max(0, Math.sin(time * (s > 0 ? 18.3 : 13.4) + id))
    const lift = typing ? 0.012 * beat * (1 + wave) * 0.5 : gesture ? 0.081 * wave : 0.003 * wave
    lower.rotation.x = lift
    lower.rotation.y = mouse
      ? 0.047 * Math.sin(time * 3.5)
      : gesture
        ? 0.095 * wave
        : 0.012 * Math.sin(time * 1.5)
  }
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
  const male = variant === 1 || variant === 3
  const h = male ? 1.047 : 1.008
  clothes(p, variant, h)
  const left = arm(p, variant, h, -1, pose),
    right = arm(p, variant, h, 1, pose)
  const head = group(p, 0, h + 0.195, -0.099)
  head.userData.dynamic = true
  face(head, variant)
  batch(head)
  const direction = pose === 'typing' ? 0 : -Math.sign(yaw) * 0.67
  const phase = x * 2 + z * 3
  const update = (time: number) => {
    left(time)
    right(time)
    head.rotation.y = direction + (pose === 'typing' ? 0.054 : 0.19) * Math.sin(time * 0.95 + phase)
    const glance = Math.pow(Math.max(0, Math.sin(phase + time * 1.18)), 4)
    head.rotation.x = pose === 'typing' ? -0.125 - 0.19 * glance : 0.042 - 0.09 * glance
    head.rotation.z = 0.023 * Math.cos(time * 0.88 + phase)
  }
  update(0)
  return update
}
