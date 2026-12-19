import * as T from 'three'

type Role = 'desk' | 'office' | 'driver' | 'warehouse' | 'qa'
type XYZ = [number, number, number]
type Vertex = [number, number, number, T.Color]
type Ring = [height: number, width: number, depth: number, centerZ: number, centerX?: number]
const tau = Math.PI * 2
const { sin, cos, abs, exp } = Math
const tint = (c: T.Color, n: number) => c.clone().multiplyScalar(n)
const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })

// Assemble the head, eyelids and mouth as three indexed surfaces. All
// measures below are in millimetres with the eye line at y = 0, facing -Z.
function surface(parent: T.Group) {
  const positions: number[] = [],
    colours: number[] = [],
    indices: number[] = []
  function panel(
    cols: number,
    rows: number,
    at: (u: number, v: number) => Vertex,
    reverse = false,
    wrap = false,
  ) {
    const first = positions.length / 3
    const stride = cols + Number(!wrap)
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < stride; i++) {
        const [x, y, z, c] = at(i / cols, j / rows)
        positions.push(x, y, z)
        colours.push(c.r, c.g, c.b)
        if (!j || i === cols) continue
        const a = first + (j - 1) * stride + i,
          b = a + (i === cols - 1 && wrap ? 1 - stride : 1)
        if (reverse) indices.push(a, b, a + stride, b, b + stride, a + stride)
        else indices.push(a, a + stride, b, b, a + stride, b + stride)
      }
  }
  function oval(center: XYZ, radius: XYZ, c: T.Color, sides = 8, levels = 5) {
    panel(
      sides,
      levels,
      (u, v) => {
        const h = (v - 0.5) * 3.14,
          r = cos(h)
        return [
          center[0] + radius[0] * sin(u * tau) * r,
          center[1] + radius[1] * sin(h),
          center[2] - radius[2] * cos(u * tau) * r,
          c,
        ]
      },
      false,
      true,
    )
  }
  function tube(path: XYZ[], width: number, c: T.Color) {
    const spline = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)))
    const steps = Math.max(5, path.length * 2)
    const { normals, binormals } = spline.computeFrenetFrames(steps, false)
    panel(
      5,
      steps,
      (u, v) => {
        const j = Math.round(v * steps)
        const pt = spline
          .getPointAt(v)
          .addScaledVector(normals[j], width * cos(tau * u))
          .addScaledVector(binormals[j], width * sin(tau * u))
        return [pt.x, pt.y, pt.z, c]
      },
      true,
      true,
    )
  }
  function finish() {
    if (!indices.length) return
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry, paint)
    mesh.userData.smooth = true
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
  }
  return { panel, oval, tube, finish }
}

export function portrait(parent: T.Group, id: number, skin: number, hair: number, role: Role) {
  const desk = role === 'desk',
    bare = desk || role === 'office'
  const male = desk ? [1, 3, 6].includes(id) : role === 'driver' || id % 2 === 1
  const scarf = desk && id === 2,
    bob = desk && id === 4,
    bun = desk && id === 5
  const glasses = desk && [1, 3, 5].includes(id)
  const anchor = new T.Group()
  parent.add(anchor)
  const size = desk ? 0.001 : 0.000243
  anchor.scale.set(
    size * ((male ? 1.02 : 0.98) + 0.041 * sin(id * 2)),
    size * (1 + 0.032 * sin(id * 4)),
    size,
  )
  const eyes = new T.Group(),
    lips = new T.Group()
  eyes.userData.dynamic = true
  lips.userData.dynamic = bare
  lips.position.y = -55
  anchor.add(eyes, lips)
  const head = surface(anchor),
    eye = surface(eyes),
    mouth = surface(lips)
  const base = new T.Color(skin),
    locks = new T.Color(hair)
  const brow = new T.Color(scarf ? 0x301e19 : hair).lerp(base, 0.055)
  const masculineJaw = (male ? 4 : 0) + 2.5 * cos(id * 2.5)
  // The front and the back of the skull have different radii. The back
  // recedes towards the neck long before the mandible reaches the chin.
  const skull: Ring[] = [
    [-105, 2, 2, -68],
    [-103, 15, 14, -70],
    [-98, 25, 25, -65],
    [-87, 38 + masculineJaw, 45, -47],
    [-76, 48 + masculineJaw, 54, -35],
    [-65, 54 + masculineJaw, 61, -30],
    [-55, 58 + masculineJaw, 70, -22],
    [-43, 62 + masculineJaw, 78, -14],
    [-35, 66, 83, -8],
    [-25, 69, 89, -3],
    [-16, 71, 93, 0],
    [-8, 72, 94, 2],
    [0, 72, 93, 3],
    [7, 71, 95, 3],
    [16, 71, 98, 3],
    [27, 72, 99, 4],
    [45, 70, 96, 6],
    [66, 63, 86, 8],
    [85, 51, 69, 11],
    [101, 34, 46, 13],
    [110, 15, 24, 14],
    [112, 1, 1, 14],
  ]
  const socket = 31 + sin(id * 2.4) * 1.7
  // Paired orbital hollows, cheek fullness and brow ridge break up the
  // cylindrical outline and keep the same landmarks in profile.
  function relief(x: number, y: number) {
    const X = abs(x)
    const mound = (cx: number, cy: number, w: number, h: number) =>
      exp(-(((X - cx) / w) ** 2 + ((y - cy) / h) ** 2))
    return (
      3.8 * mound(socket, 0, 21, 9) -
      5 * mound(43, -19, 20, 17) -
      2.4 * mound(28, 15, 20, 10) -
      3 * mound(10, -48, 20, 19)
    )
  }
  function front(x: number, y: number) {
    const i = skull.findIndex(([h]) => h >= y)
    const [a, r, d, z] = skull[i - 1],
      [b, R, D, Z] = skull[i]
    const t = (y - a) / (b - a)
    const k = x / (r + (R - r) * t)
    return z + (Z - z) * t - (d + (D - d) * t) * Math.max(0, 1 - k * k) ** 0.38 + relief(x, y)
  }
  head.panel(
    desk ? 32 : 18,
    skull.length - 1,
    (u, v) => {
      const [y, r, d, cz] = skull[Math.round(v * (skull.length - 1))]
      const x = r * sin(u * tau),
        f = cos(u * tau)
      const z = cz - d * (f > 0 ? f ** 0.76 : f) + (f > 0 ? relief(x, y) : 0)
      const blush = exp(-(((abs(x) - 40) / 22) ** 2 + ((y + 23) / 17) ** 2))
      const occlusion = exp(-(((abs(x) - 31) / 22) ** 2 + (y / 10) ** 2))
      const c = tint(base, 0.93 + 0.15 * Math.max(0, f) - 0.34 * occlusion)
      if (f > 0.25) {
        c.g *= 1 - 0.17 * blush
        c.b *= 1 - 0.08 * blush
        if (desk && id === 3 && y < -30) {
          // A clipped beard along the jaw and up to the sideburns.
          const edge = 69 - 42 * (abs(x) / 68) ** 2
          c.lerp(locks, 0.26 * T.MathUtils.smoothstep(-y, edge - 19, edge + 8))
        }
      }
      return [x, y, z, c]
    },
    false,
    true,
  )

  // The bridge blends into the brow. The wings meet the cheeks just
  // outside the nostrils. Staff in the lab wear a mask over the tip.
  const nose: Ring[] = [
    [-37, 4, 4, -95],
    [-34, 10, 7, -99],
    [-30, 13, 10, -101],
    [-26, 11, 12, -102],
    [-20, 9, 10, -100],
    [-7, 7, 8, -95],
    [4, 7, 6, -92],
    [15, 10, 4, -91],
  ]
  head.panel(
    12,
    nose.length - 1,
    (u, v) => {
      const [y, r, d, z] = nose[Math.round(v * (nose.length - 1))]
      const stretch = (male ? 1 : 0.93) * (1 + 0.05 * sin(id))
      return [r * stretch * sin(u * tau), y, z - d * stretch * cos(u * tau), tint(base, 0.8 + v * 0.28)]
    },
    false,
    true,
  )
  const lash = tint(brow, 0.62)
  for (const s of [-1, 1]) {
    if (role !== 'qa') {
      head.oval([s * 10, -31, -98], [6, 5, 7], tint(base, 0.96))
      head.oval([s * 8, -34, -104], [3, 1.6, 2], tint(base, 0.23), 6, 4)
    }
    if (!scarf && !bob) {
      head.oval([s * 72, -10, 1], [10, 27, 16], tint(base, 0.92), 10, 7)
      head.oval([s * 80, -9, 0], [3, 17, 10], tint(base, 0.56))
      if (desk)
        head.tube(
          [
            [s * 82, -22, 2],
            [s * 84, -4, 8],
            [s * 80, 7, 1],
            [s * 80, -6, -5],
          ],
          2.2,
          base,
        )
      if (desk && !male) head.oval([s * 81, -32, -4], [3.5, 4, 3.5], new T.Color(0xe7b969))
    }
    // Eyebrows and lower lids follow the orbital contour. Shape the
    // eye as an almond around the iris, with a darker upper lash line.
    const arch = (t: number) => 15 + (male ? 4 : 6) * sin(t * 2.85) - 2 * t
    head.panel(
      8,
      1,
      (u, v) => {
        const x = s * (14 + 39 * u),
          y = arch(u) + v * (male ? 5 : 4) * (1 - u ** 3)
        return [x, y, front(x, y) - 2.2, brow]
      },
      s < 0,
    )
    const white = new T.Color(0xe9ddd1),
      iris = new T.Color(0x432b1d)
    const slant = 1 + 1.1 * cos(id)
    const eyeHeight = 4.2 + 0.4 * cos(id * 1.6)
    const lid = (u: number, upper: boolean) =>
      (u - 0.5) * slant + (upper ? eyeHeight : -3.5) * Math.pow(Math.max(0, sin(u * Math.PI)), 0.8)
    const depth = (x: number, y: number) =>
      front(x, 0) - 1.5 - 4.6 * (1 - ((abs(x) - socket) / 15) ** 2) + 0.085 * y * y
    eye.panel(
      10,
      3,
      (u, v) => {
        const x = s * (socket + 28 * (u - 0.5)),
          y = lid(u, false) * (1 - v) + lid(u, true) * v
        return [x, y, depth(x, y), tint(white, 0.91 - 0.2 * v)]
      },
      s < 0,
    )
    for (const [rx, ry, z, c] of [
      [5.4, 4.4, 1, iris],
      [3.2, 3.2, 1.5, lash],
    ] as const) {
      eye.panel(
        12,
        1,
        (u, v) => {
          const x = s * (socket - 0.65) + rx * sin(tau * u) * v,
            y = 0.35 + ry * cos(tau * u) * v
          return [x, y, depth(x, y) - z, c]
        },
        false,
        true,
      )
    }
    for (const upper of [false, true]) {
      eye.panel(
        10,
        1,
        (u, v) => {
          const x = s * (socket + 28 * (u - 0.5)),
            y = lid(u, upper) + (upper ? 1 : -1) * v * (upper ? 1.75 : 1.15)
          return [x, y, depth(x, y) - 1.75, upper ? lash : tint(base, 0.52)]
        },
        s < 0 === upper,
      )
    }
    const glint = s * (socket - 0.65) + 1.6
    eye.oval([glint, 1.25, depth(glint, 1.25) - 1.9], [0.9, 0.9, 0.65], new T.Color(0xffefd0), 5, 3)
    if (glasses) {
      const rim = new T.Color(id === 5 ? 0x906333 : 0x373537)
      const point = (x: number, y: number): XYZ => [s * x, y, -105 + 0.0039 * x * x]
      head.tube(
        [point(6, 7), point(24, 11), point(49, 10), point(58, 6), [s * 74, 4, -49], [s * 79, 4, 8]],
        1.9,
        rim,
      )
      head.tube([point(6, 7), point(11, -11), point(24, -17), point(47, -15), point(58, 6)], 1.15, rim)
    }
  }
  if (glasses)
    head.tube(
      [
        [-7, 5, -105],
        [0, 8, -107],
        [7, 5, -105],
      ],
      1.7,
      new T.Color(0x42403e),
    )
  if (role !== 'qa') {
    const rose = base.clone().multiply(new T.Color(male ? 0xe5b1ab : 0xe48995))
    if (desk && id === 3) {
      head.panel(32, 7, (u, v) => {
        const angle = (2 * u - 1) * 1.78
        const edge = -70 + 40 * sin(angle) ** 2
        const y = -105 + (edge + 105) * v
        const j = Math.max(
          1,
          skull.findIndex(([h]) => h >= y),
        )
        const [a, r, d, z] = skull[j - 1],
          [b, R, D, Z] = skull[j]
        const w = (y - a) / (b - a),
          f = cos(angle)
        const x = (r + (R - r) * w) * sin(angle)
        const shift = z + (Z - z) * w - (d + (D - d) * w) * (f > 0 ? f ** 0.76 : f) + relief(x, y)
        return [
          x * 1.021,
          y - 1.8 * (1 - v),
          shift - 1.7,
          tint(locks, 1.1 + 0.52 * v + 0.36 * cos(angle * 18)).lerp(base, 0.115),
        ]
      })
      for (const s of [-1, 1])
        head.panel(
          9,
          2,
          (u, v) => {
            const x = s * (1 + 23 * u),
              y = -45 - 11 * u ** 2 - 5.7 * v
            return [x, y, front(x, y) - 1.85, tint(locks, 2.1 - 0.5 * v)]
          },
          s > 0,
        )
    }
    const smile = 2.4 + 1.7 * cos(id * 2)
    for (const strip of [-1, 0, 1]) {
      mouth.panel(
        14,
        4,
        (u, v) => {
          const t = u * 2 - 1,
            x = t * (male ? 23 : 21),
            width = 1 - t * t
          const join = smile * t * t - 0.45 * cos(t * tau)
          const height = strip > 0 ? 3.6 + 1.6 * sin(abs(t) * Math.PI * 1.65) : 4.3
          const y = join + (strip === 0 ? (v - 0.5) * 1.7 : strip * (0.8 + height * v)) * width
          const c = strip === 0 ? tint(base, 0.12) : tint(rose, strip > 0 ? 0.81 : 1.08)
          const projection = strip === 0 ? 2.6 : 3.3 + sin(v * Math.PI) - 6 * v ** 5
          return [x, y, front(x, -55 + y) - 0.64 - width * projection, c]
        },
        strip < 0,
      )
    }
  }
  // Shape the parting, temples and nape around the same skull. The sides
  // of short cuts taper above the ears. Locks follow the sweep of the
  // parting rather than radiating from the centre of the head.
  const short = male || !bare
  const width = scarf ? 100 : bob ? 94 : short ? 82 : 83
  const height = !bare ? 104 : scarf ? 123 : short ? (id === 3 ? 113 : 116) : 122
  const depthR = scarf ? 128 : short ? 108 : 113
  const flow = (a: number, t: number): Vertex => {
    const part = short ? (id === 1 ? 0.4 : -0.43) : 0.12
    const temple = sin(a),
      f = cos(a)
    let hairline = 0.03 + 0.12 * temple
    if (!bare) hairline = -0.11
    else if (id === 1) hairline = 0.04 + 0.13 * sin(4 * a)
    else if (id === 3) hairline = -0.19 + 0.025 * cos(8 * a)
    else if (id === 6) hairline = -0.13 + 0.09 * cos(4 * a)
    else if (id === 5) hairline = -0.16
    const line = scarf
      ? 1.72 - 0.72 * f
      : bob
        ? 1.78 - 0.77 * f + 0.13 * sin(a * 3)
        : 1.59 -
          0.43 * f -
          0.115 * temple * temple +
          0.032 * sin(a * 4 + id) +
          Math.max(0, f) ** 4 * hairline
    const b = a + (1 - t) * part
    const lat = 0.002 + line * t
    const roll = sin(lat) ** 0.83
    const ridges = cos(a * 19 + 1.8 * t) * 0.018 + sin(a * 27 - 1.2 * t) * 0.011
    const fold = scarf ? 0.035 * cos(a * 9 + 2 * t) : ridges
    const extra =
      short && bare
        ? Math.max(0, f) * sin(Math.PI * t) ** 2 * (id === 1 ? 0.14 + 0.14 * temple : 0.04)
        : 0
    const taper = T.MathUtils.smoothstep(lat, 1.67, 2.11) * Math.max(0, -f)
    const crown = cos(lat) * (1 + (fold + extra) * sin(lat) ** 2)
    const shade = 0.95 + fold * 9 + 0.16 * sin(a * 7) + 1.1 * exp(-(((t - 0.59) / 0.21) ** 2))
    return [
      sin(b) * width * roll * (1 + fold) - part * (1 - t) * 12,
      height * crown + 3,
      7 - depthR * cos(b) * roll * (1 + fold + extra) * (1 - 0.23 * taper),
      tint(locks, shade),
    ]
  }
  const columns = desk ? 52 : bare ? 32 : 16,
    rows = desk ? 12 : 7
  head.panel(columns, rows, (u, v) => flow(tau * u, v), true, true)
  // Close the hairline beneath the silhouette so no light leaks in
  // through the forehead, even when seen from below.
  head.panel(
    columns,
    1,
    (u, v) => {
      const [x, y, z] = flow(tau * u, 1)
      const n = 1 - v * 0.53
      return [x * n, y * n, z * n, tint(locks, 0.76)]
    },
    true,
    true,
  )

  if (desk && !scarf) {
    // Narrow ribbons model highlights flowing over the crown. A short
    // side part sweeps forward and up; the tied styles sweep to the nape.
    const n = short ? 30 : 34
    for (let i = 0; i < n; i++) {
      const phase = (i * tau) / n + 0.024 * cos(i * 17)
      head.panel(
        1,
        8,
        (u, v) => {
          const t = 0.12 + 0.87 * v
          const a = phase + (u - 0.5) * (0.01 + 0.024 * sin(v * Math.PI))
          const [x, y, z] = flow(a, t)
          const glow = 0.67 + 0.33 * sin(v * Math.PI)
          return [x * 1.011, y * 1.01, z * 1.011, tint(locks, glow * (2.25 + 1.05 * cos(i * 31.7)))]
        },
        true,
      )
    }
  }
  if (!short && !scarf && !bob) {
    const band = new T.Color(0xb6905f)
    if (bun) {
      head.oval([0, 56, 104], [54, 51, 52], locks, 16, 10)
      for (let i = 0; i < 3; i++)
        head.tube(
          [
            [-47 + i * 3, 57 + i * 10, 121],
            [0, 42 + i * 10, 154],
            [47 - i * 3, 55 + i * 10, 122],
          ],
          2,
          tint(locks, 1.5),
        )
      head.tube(
        [
          [-33, 22, 137],
          [0, 27, 152],
          [32, 32, 139],
        ],
        4,
        band,
      )
    } else {
      const tail: Ring[] = [
        [-200, 2, 4, 148, 29],
        [-185, 23, 15, 158, 18],
        [-144, 35, 28, 167, 7],
        [-98, 40, 34, 163],
        [-54, 38, 37, 161],
        [-20, 29, 27, 146],
        [-7, 24, 21, 130],
        [6, 36, 31, 126],
        [24, 40, 27, 111],
        [42, 29, 18, 100],
        [55, 2, 3, 93],
      ]
      head.panel(
        desk ? 24 : 14,
        tail.length - 1,
        (u, v) => {
          const [y, x, d, z, c = 0] = tail[Math.round(v * (tail.length - 1))]
          const a = tau * u + 0.37 * v,
            wave = sin(11 * a + v)
          return [
            c + x * sin(a) * (1 + 0.06 * wave),
            y + 5 * cos(7 * a) * (1 - v),
            z - d * cos(a) * (1 + 0.06 * wave),
            tint(locks, 1.3 + 0.36 * wave),
          ]
        },
        false,
        true,
      )
      head.oval([0, -7, 130], [29, 9, 26], band)
    }
  }
  if (bob || scarf) {
    // Continue the cloth or bob past the ears, skimming the shoulders.
    head.panel(
      36,
      7,
      (u, v) => {
        const a = 0.79 + u * (tau - 1.58)
        const [x, y, z] = flow(a, 0.66)
        const k = sin(Math.PI * v)
        const w = 1 + 0.045 * sin(20 * a + 3 * v)
        const px = (scarf ? 90 : 96) * sin(a) * w
        const pz = 20 - (scarf ? 119 : 102) * cos(a) * w
        const h = (scarf ? -133 : -138) + 8 * sin(2 * a) + 4 * cos(6 * a)
        return [
          x + (px - x) * v + k * 10 * sin(a),
          y + (h - y) * v,
          z + (pz - z) * v - 12 * k * cos(a),
          tint(locks, 1.15 + (w - 1) * 5),
        ]
      },
      true,
    )
    for (const s of [-1, 1]) {
      if (scarf) {
        head.tube(
          [
            [s * 39, 72, -85],
            [s * 71, 28, -73],
            [s * 80, -22, -66],
            [s * 61, -78, -60],
            [s * 26, -108, -75],
            [0, -112, -78],
          ],
          12,
          tint(locks, 0.94),
        )
      } else {
        head.tube(
          [
            [s * 29, 92, -63],
            [s * 69, 45, -65],
            [s * 78, -21, -56],
            [s * 79, -83, -35],
            [s * 60, -133, -25],
          ],
          10,
          tint(locks, 1.36),
        )
      }
    }
  }
  if (desk && id === 6) {
    const dark = new T.Color(0x222930)
    const band: XYZ[] = Array.from({ length: 11 }, (_, i) => [
      87 * cos((Math.PI * i) / 10),
      125 * sin((Math.PI * i) / 10),
      14,
    ])
    head.tube(band, 6, dark)
    head.oval([-91, -8, 8], [10, 19, 22], dark)
    head.oval([93, -9, 8], [18, 45, 34], dark, 12, 8)
    head.oval([104, -9, 8], [12, 32, 26], new T.Color(0x46545a), 10, 6)
    head.oval([116, -10, 8], [1, 2, 5], new T.Color(0x8ab6b3))
    head.tube(
      [
        [108, -25, 3],
        [101, -45, -62],
        [69, -61, -94],
        [42, -63, -105],
      ],
      2.4,
      dark,
    )
    head.oval([42, -63, -105], [12, 5, 6], dark)
  }
  head.finish()
  eye.finish()
  mouth.finish()
  return { eyes, lips }
}
