import * as T from 'three'
import { portrait } from './portraits.ts'
import { batch, box, cyl, group, rod } from './kit.ts'

type Role = 'warehouse' | 'qa' | 'driver' | 'office'
type Ring = [y: number, width: number, depth: number, z?: number, x?: number]
const navy = 0x263947,
  boot = 0x202428,
  reflective = 0xe5e6d9,
  mint = 0x1a6358
const skinTones = [0xbe8359, 0xe2ae87, 0x95593f, 0xb47455, 0xd99b70]
const tau = 2 * Math.PI

// Local -Z is forward. All distances are in the same four-metre units as
// the campus. Each joint owns one rigid vertex-coloured batch.
function joint(p: T.Group, x: number, y: number, z = 0) {
  const pivot = group(p, x, y, z)
  pivot.userData.dynamic = true
  return pivot
}

// Closed elliptical sections. Width and depth are radii. A shifted centre
// allows the same construction to describe a boot toe, jaw or hard hat.
export function form(p: T.Group, color: number, rows: Ring[], n = 10) {
  const vertices: number[] = [],
    faces: number[] = []
  for (const [row, [y, w, d, z = 0, x = 0]] of rows.entries()) {
    for (let k = 0; k < n; k++) {
      const a = (k * tau) / n
      vertices.push(x + w * Math.sin(a), y, z + d * Math.cos(a))
      if (!row) continue
      const i = (row - 1) * n + k,
        j = (row - 1) * n + ((k + 1) % n)
      faces.push(i, j, i + n, j, j + n, i + n)
    }
  }
  const end = (rows.length - 1) * n
  for (let i = 1; i < n - 1; i++) faces.push(0, i + 1, i, end, end + i, end + i + 1)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  p.add(new T.Mesh(geo, new T.MeshStandardMaterial({ color })))
}

function headgear(p: T.Group, role: Role, variant: number, skin: number) {
  const hair = variant % 3 === 0 ? 0x2e211e : 0x1e1a17
  const { eyes } = portrait(p, variant, skin, hair, role)
  if (role === 'driver' || role === 'warehouse') {
    const color = role === 'driver' ? 0xf6bb37 : variant % 2 ? 0xf5efdf : 0xed9f1e
    form(
      p,
      color,
      [
        [0.008, 0.024, 0.035, -0.006],
        [0.01, 0.024, 0.035, -0.006],
        [0.011, 0.024, 0.028],
        [0.023, 0.022, 0.026],
        [0.03, 0.016, 0.019],
        [0.033, 0.009, 0.011],
      ],
      12,
    )
    box(p, 0, 0.032, 0, 0.008, 0.004, 0.034, color)
    box(p, 0, 0.017, -0.028, 0.012, 0.007, 0.001, cream)
    for (const s of [-1, 1]) box(p, s * 0.022, 0.017, 0.002, 0.002, 0.004, 0.021, navy)
  } else if (role === 'qa') {
    // Bouffant cap, elastic trim, mask and clear protective spectacle rims.
    form(
      p,
      0x92cdd5,
      [
        [0.006, 0.021, 0.026],
        [0.01, 0.026, 0.03, 0.002],
        [0.022, 0.025, 0.03, 0.002],
        [0.032, 0.016, 0.021, 0.002],
        [0.034, 0.009, 0.012, 0.002],
      ],
      12,
    )
    cyl(p, 0, 0.007, 0, 0.026, 0.003, cream, 12).scale.x = 0.84
    form(
      p,
      0xc2e2de,
      [
        [-0.025, 0.01, 0.012, -0.012],
        [-0.02, 0.015, 0.018, -0.01],
        [-0.009, 0.017, 0.02, -0.01],
        [-0.006, 0.015, 0.016, -0.014],
      ],
      10,
    )
    for (const s of [-1, 1]) {
      rod(p, [0.014 * s, -0.011, -0.02], [0.02 * s, 0, 0], 0.0009, cream, 4)
      box(p, 0.018 * s, 0.004, -0.009, 0.002, 0.003, 0.032, navy)
      rod(p, [s * 0.018, 0.004, -0.025], [s * 0.016, -0.005, -0.025], 0.00084, slate, 5)
      rod(p, [s * 0.016, -0.005, -0.025], [s * 0.003, -0.005, -0.027], 0.0007, slate, 5)
      rod(p, [s * 0.003, -0.005, -0.027], [s * 0.0018, 0.004, -0.026], 0.00065, slate, 5)
    }
    box(p, 0, 0.005, -0.026, 0.038, 0.002, 0.002, slate)
  }
  batch(p)
  return eyes
}

const cream = 0xf1f0e7,
  slate = 0x526668
function uniform(p: T.Group, role: Role, shirt: number, vest: number, skin: number) {
  const safety = role === 'warehouse' || role === 'driver'
  const coat = role === 'qa'
  const hem = coat ? -0.022 : 0
  form(
    p,
    shirt,
    [
      [hem, coat ? 0.054 : 0.043, coat ? 0.049 : 0.033],
      [0.019, 0.042, 0.032],
      [0.026, 0.041, 0.031, 0.001],
      [0.032, 0.042, 0.032],
      [0.044, 0.038, 0.029],
      [0.06, 0.04, 0.03, -0.002],
      [0.081, 0.046, 0.032, -0.004],
      [0.103, 0.05, 0.028, -0.005],
      [0.114, 0.044, 0.025, -0.005],
      [0.121, 0.021, 0.019, -0.006],
    ],
    12,
  )
  // The neck follows the slope from the clavicle to the back of the
  // skull so tipping the chin leaves a continuous nape.
  form(
    p,
    skin,
    [
      [0.108, 0.026, 0.021, -0.004],
      [0.124, 0.015, 0.014, -0.006],
      [0.134, 0.0125, 0.013, -0.007],
      [0.146, 0.012, 0.013, -0.009],
      [0.157, 0.011, 0.012, -0.012],
    ],
    12,
  )
  cyl(p, 0, 0.121, -0.006, 0.021, 0.012, shirt, 10, 0.018)
  if (safety) {
    form(
      p,
      vest,
      [
        [0.007, 0.045, 0.035],
        [0.039, 0.041, 0.032],
        [0.083, 0.048, 0.035, -0.004],
        [0.107, 0.049, 0.03, -0.005],
        [0.117, 0.032, 0.022, -0.006],
      ],
      12,
    )
    for (const y of [0.022, 0.043]) {
      const r = y < 0.03 ? 0.0446 : 0.043
      cyl(p, 0, y, 0, r, 0.0085, reflective, 12).scale.z = 0.787
    }
    // High-visibility tape follows the vest over the shoulder and back.
    const tape = [
      [0.043, -0.027],
      [0.083, -0.035],
      [0.107, -0.031],
      [0.115, -0.025],
      [0.119, -0.007],
      [0.115, 0.012],
      [0.107, 0.021],
      [0.083, 0.027],
      [0.043, 0.027],
    ]
    for (const x of [-0.025, 0.025]) {
      for (let i = 1; i < tape.length; i++) {
        const [y, z] = tape[i - 1]
        const [y2, z2] = tape[i]
        box(
          p,
          x,
          (y + y2) / 2,
          (z + z2) / 2,
          0.009,
          Math.hypot(y2 - y, z2 - z) + 0.001,
          0.002,
          reflective,
        ).rotation.x = Math.atan2(z2 - z, y2 - y)
      }
    }
    rod(p, [0, 0.007, -0.035], [0, 0.039, -0.032], 0.0016, navy, 5)
    rod(p, [0, 0.039, -0.032], [0, 0.083, -0.039], 0.0016, navy, 5)
    rod(p, [0, 0.083, -0.039], [0, 0.107, -0.035], 0.0016, navy, 5)
  } else {
    // Folded collar and placket.
    for (const s of [-1, 1]) {
      box(p, 0.012 * s, 0.109, -0.031, 0.014, 0.021, 0.004, coat ? 0xd2dcd8 : shirt).rotation.z =
        -s * 0.5
      if (coat) box(p, 0.025 * s, 0.018, -0.027, 0.024, 0.028, 0.004, 0xdce5e3)
    }
    if (coat) {
      rod(p, [0, 0.028, -0.031], [0, -0.021, -0.049], 0.0011, 0xcbd8de, 5)
      for (const s of [-1, 1])
        box(p, s * 0.024, 0.011, -0.032, 0.022, 0.018, 0.003, 0xd3deda).rotation.x = 0.29
    }
    for (let i = 0; i < 4; i++)
      box(p, 0, 0.023 + i * 0.021, -0.032 - i * 0.0013, 0.0025, 0.0025, 0.003, 0xb6c7bc)
  }
  box(p, -0.018, 0.079, -0.038, 0.021, 0.014, 0.002, cream)
  box(p, -0.018, 0.084, -0.039, 0.021, 0.004, 0.001, mint)
  box(p, -0.023, 0.077, -0.039, 0.006, 0.005, 0.001, slate)
  box(p, -0.013, 0.077, -0.039, 0.008, 0.002, 0.001, navy)
  if (!coat) {
    const belt = 0x3e3831
    cyl(p, 0, 0.003, 0, 0.044, 0.009, belt, 12).scale.z = 0.77
    box(p, 0, 0.003, -0.034, 0.012, 0.008, 0.002, slate)
    if (safety) {
      // A radio clipped to one hip, clear of the arm swing.
      box(p, 0.033, 0.007, 0.024, 0.017, 0.026, 0.011, navy)
      cyl(p, 0.035, 0.026, 0.024, 0.0015, 0.02, navy, 5)
      box(p, 0.033, 0.01, 0.03, 0.011, 0.005, 0.001, reflective)
    }
  }
  batch(p)
}

function leg(p: T.Group, side: number, trousers: number) {
  const thigh = joint(p, side * 0.023, 0)
  thigh.rotation.order = 'ZXY'
  const shin = joint(thigh, 0, -0.104)
  const ankle = joint(shin, 0, -0.104)
  ankle.name = side < 0 ? 'Left boot' : 'Right boot'
  form(
    thigh,
    trousers,
    [
      [-0.115, 0.011, 0.011],
      [-0.102, 0.018, 0.018],
      [-0.076, 0.017, 0.019, -0.001],
      [-0.055, 0.019, 0.021, -0.003],
      [-0.031, 0.022, 0.023],
      [0, 0.023, 0.024],
      [0.012, 0.017, 0.016],
    ],
    8,
  )
  form(
    shin,
    trousers,
    [
      [-0.097, 0.015, 0.014],
      [-0.092, 0.0165, 0.016],
      [-0.087, 0.015, 0.015],
      [-0.081, 0.016, 0.015],
      [-0.075, 0.013, 0.014],
      [-0.053, 0.015, 0.016, 0.003],
      [-0.037, 0.017, 0.018, 0.004],
      [-0.019, 0.016, 0.017],
      [0, 0.017, 0.018],
      [0.009, 0.011, 0.012],
    ],
    8,
  )
  form(
    ankle,
    boot,
    [
      [-0.018, 0.015, 0.033, -0.015],
      [-0.012, 0.016, 0.034, -0.015],
      [-0.005, 0.016, 0.031, -0.014],
      [0.006, 0.014, 0.021, -0.004],
      [0.018, 0.013, 0.014],
    ],
    10,
  )
  form(
    ankle,
    0x151b1d,
    [
      [-0.018, 0.015, 0.033, -0.015],
      [-0.015, 0.016, 0.034, -0.015],
    ],
    10,
  )
  for (const z of [-0.02, -0.026]) box(ankle, 0, 0.002, z, 0.017, 0.002, 0.002, slate)
  batch(ankle)
  batch(shin)
  batch(thigh)
  const shoe = new T.Quaternion()
  const angles = new T.Euler(0, 0, 0, 'YXZ')
  // A two-link leg reaches an absolute shoe target, independent of pelvic
  // sway. Counter-rotate the ankle to keep the sole planted through a turn.
  return (height: number, offset: number, foot: Foot) => {
    const down = height - foot.y
    const dx = foot.x - thigh.position.x - offset
    const rise = Math.hypot(down, dx)
    const bend = Math.acos(Math.min(1, Math.hypot(rise, foot.z) / 0.208))
    const stride = Math.atan2(-foot.z, rise)
    thigh.rotation.x = stride + bend
    thigh.rotation.z = Math.atan2(dx, down)
    shin.rotation.x = -2 * bend
    angles.set(foot.pitch, foot.yaw - 0.088 * side, 0, 'YXZ')
    shoe.setFromEuler(angles)
    ankle.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert().multiply(shoe)
  }
}

function arm(p: T.Group, role: Role, side: number, shirt: number, skin: number, clipboard: boolean) {
  const seated = role === 'driver'
  const lab = role === 'qa'
  const upper = joint(p, side * 0.047, 0.103, -0.005)
  const elbow = joint(upper, 0, -0.069)
  const grip = group(elbow, 0, -0.077)
  const glove = lab ? 0x4d96b9 : seated ? boot : skin
  form(
    upper,
    shirt,
    [
      [-0.078, 0.011, 0.012],
      [-0.067, 0.015, 0.015],
      [-0.05, 0.014, 0.014],
      [-0.018, 0.017, 0.018],
      [0.004, 0.015, 0.015],
      [0.012, 0.008, 0.009],
    ],
    8,
  )
  form(
    elbow,
    shirt,
    [
      [-0.063, 0.01, 0.011],
      [-0.057, 0.012, 0.012],
      [-0.043, 0.011, 0.012],
      [-0.025, 0.013, 0.014],
      [-0.009, 0.014, 0.015],
      [0.006, 0.012, 0.011],
    ],
    8,
  )
  cyl(elbow, 0, -0.059, 0, 0.012, 0.006, lab ? 0xd6dfde : slate, 8)
  form(
    grip,
    glove,
    [
      [-0.005, 0.006, 0.01],
      [0.002, 0.007, 0.011],
      [0.011, 0.007, 0.01],
      [0.018, 0.0075, 0.008],
    ],
    8,
  )
  const relaxed = side < 0 && !clipboard && !seated
  rod(grip, [-side * 0.004, 0.011, -0.004], [-side * 0.009, -0.002, -0.008], 0.0038, glove, 6)
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.00495
    const extent = relaxed ? 0.013 - 0.0018 * Math.abs(i - 1.3) : 0.008
    rod(grip, [0, 0, z], [-side * (relaxed ? 0.003 : 0.006), -extent, z + 0.001], 0.0028, glove, 6)
  }

  // Props are parented to the wrist and follow the forearm through a full stride.
  const item = joint(grip, 0, 0)
  if (!seated && clipboard && side < 0) {
    const board = group(item, 0.029, 0.002, 0)
    board.rotation.x = 0.64
    box(board, 0, 0, 0, 0.066, 0.004, 0.084, navy)
    box(board, 0, 0.0025, 0, 0.059, 0.001, 0.077, cream)
    box(board, 0, 0.004, -0.033, 0.022, 0.003, 0.008, slate)
    for (let j = 0; j < 5; j++) box(board, -0.004, 0.0035, -0.021 + j * 0.01, 0.044, 0.001, 0.002, slate)
  }
  if (!seated && side > 0) {
    if (clipboard) rod(item, [-0.017, -0.011, -0.002], [0.013, 0.029, 0.011], 0.002, mint, 6)
    else if (lab) {
      cyl(item, 0, 0.004, 0, 0.009, 0.042, 0xe7a036, 10)
      cyl(item, 0, 0.003, 0, 0.0095, 0.016, cream, 10)
      cyl(item, 0, 0.028, 0, 0.006, 0.007, 0x97abb4, 8)
      cyl(item, 0, 0.034, 0, 0.007, 0.006, cream, 8)
    } else {
      box(item, 0, 0.005, 0, 0.013, 0.038, 0.012, iron).rotation.x = -0.19
      box(item, 0, 0.024, -0.008, 0.023, 0.018, 0.039, navy)
      box(item, 0, 0.024, -0.028, 0.019, 0.012, 0.003, 0x843028)
      box(item, 0, 0.025, 0.012, 0.017, 0.011, 0.002, 0x95d8c8)
      box(item, 0, 0.034, -0.011, 0.016, 0.003, 0.022, 0xe9a43d)
    }
  }
  if (item.children.length) batch(item)
  batch(elbow)
  batch(upper)
  // Reach a point relative to the chest, using the actual segment lengths.
  // The pen and sample keep their orientation as the elbow flexes.
  upper.rotation.order = 'YXZ'
  const stationary = new T.Quaternion()
  const itemAngles = new T.Euler()
  function reach(x: number, y: number, z: number, amount = 1) {
    const dx = x - upper.position.x,
      down = upper.position.y - y,
      dz = z - upper.position.z
    const span = Math.hypot(dx, dz)
    const r = T.MathUtils.clamp(Math.hypot(span, down), 0.01, 0.146)
    const flex = Math.acos(
      T.MathUtils.clamp((r * r - 0.069 ** 2 - 0.077 ** 2) / (2 * 0.069 * 0.077), -1, 1),
    )
    const shoulder =
      Math.atan2(span, down) -
      Math.acos(T.MathUtils.clamp((r * r + 0.069 ** 2 - 0.077 ** 2) / (2 * r * 0.069), -1, 1))
    upper.rotation.x = mix(upper.rotation.x, shoulder, amount)
    upper.rotation.y = mix(0, Math.atan2(-dx, -dz), amount)
    upper.rotation.z *= 1 - amount
    elbow.rotation.x = mix(elbow.rotation.x, flex, amount)
  }
  return (t: number, gait: number, pace: number, checking: number, steering: number, lean: number) => {
    const swing = -side * Math.sin(gait - 0.21)
    const carry = lab || clipboard
    const angle = pace * swing * (carry ? 0.22 : 0.34) + 0.025 * Math.sin(1.73 * t + side)
    upper.rotation.set(angle - 0.06, 0, side * (0.085 + 0.029 * pace), 'YXZ')
    elbow.rotation.x = 0.23 + 0.16 * pace + 0.05 * Math.sin(1.38 * t)
    let tilt = 0,
      twist = 0
    if (seated) {
      // Hands ride the tilt of the steering wheel. A reverse glance rotates
      // the chest away from it, so compensate the wrist targets.
      const rim = 0.042 * side
      const x = rim * Math.cos(steering * 0.79)
      const track = rim * Math.sin(steering * 0.79)
      const z = -0.118 + track * 0.873
      reach(
        x * Math.cos(lean) - z * Math.sin(lean),
        0.079 - track * 0.488,
        z * Math.cos(lean) + x * Math.sin(lean),
      )
    } else if (clipboard) {
      const height = 0.045 + 0.034 * checking + 0.002 * Math.sin(t * 1.14)
      const distance = -0.093 + 0.007 * checking
      if (side < 0) reach(-0.035, height, distance)
      else {
        // Lift the pen between rows and rest the writing hand on long walks.
        const stroke = (t * 1.44) % 1
        const penDown = smooth(stroke, 0.03, 0.18) - smooth(stroke, 0.8, 0.91)
        const scribble = Math.sin(52 * t) * 0.0017
        const lineNo = Math.floor(t * 1.44) % 3
        const reset = smooth(stroke, 0.8, 1)
        const line = mix(lineNo - 1, ((lineNo + 1) % 3) - 1, reset) * 0.009
        const off = 0.007 * (1 - penDown)
        reach(
          0.013 + 0.024 * (stroke - reset - 0.5),
          height + 0.017 - line * 0.6 + off + scribble,
          distance + 0.004 + line * 0.8 + off + scribble,
          0.28 + 0.72 * checking - 0.28 * pace,
        )
      }
    } else if (side > 0) {
      if (lab) {
        // Carry the sample upright while walking. Raise it to the light
        // before turning the vial to read its label.
        reach(0.042 - 0.026 * checking, 0.049 + 0.086 * checking, -0.103 + 0.019 * checking)
        twist = checking * (0.34 * Math.sin(3.7 * t) - 0.13)
        tilt = -checking * 0.12
      } else {
        reach(
          0.048 - 0.014 * checking,
          0.02 + 0.056 * checking,
          -0.062 - 0.07 * checking,
          1 - 0.67 * pace,
        )
        tilt = 0.46 - 0.67 * checking
        twist = 0.16 * Math.sin(2.35 * t) * checking
      }
    }
    stationary.setFromEuler(itemAngles.set(tilt, twist, 0))
    item.quaternion.copy(upper.quaternion).multiply(elbow.quaternion).invert().multiply(stationary)
  }
}
const iron = 0x293438
const { lerp: mix, smoothstep: smooth, euclideanModulo: mod } = T.MathUtils
const delta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
type Station = [x: number, z: number]
type Track = (time: number) => { x: number; z: number; yaw: number }
type Foot = { x: number; y: number; z: number; yaw: number; pitch: number }

// Integrated linear speed ramp. The middle of each leg has a constant
// pace, with time reserved to gather the feet before the next task.
function distanceFraction(t: number, duration: number) {
  const ramp = Math.min(duration * 0.29, 0.49)
  const d = Math.min(duration, t)
  const start = (d * d) / (2 * ramp)
  const end = (duration - d) ** 2 / (2 * ramp)
  return d < ramp
    ? start / (duration - ramp)
    : d > duration - ramp
      ? 1 - end / (duration - ramp)
      : (d - 0.5 * ramp) / (duration - ramp)
}

// A worker follows a route between two points with independent dwell times.
// Optionally turn towards a machine at each end and do the checks facing it.
export function workRoute(
  a: Station,
  b: Station,
  duration: number,
  atB: number,
  atA: number,
  inspect?: number,
): Track {
  const heading = Math.atan2(a[0] - b[0], a[1] - b[1])
  const end = duration + atB
  return (time) => {
    const t = mod(time, end + duration + atA)
    const out = t < end,
      stop = out ? atB : atA
    const leg = out ? t : t - end
    const travel = distanceFraction(leg, duration)
    const f = out ? travel : 1 - travel
    const current = heading + (out ? 0 : Math.PI)
    const next = heading + (out ? Math.PI : 0)
    const wait = leg - duration
    const focus = inspect ?? current + (out ? 0.29 : -0.26)
    const yaw =
      current +
      delta(focus - current) * smooth(wait, -0.16, 0.63) +
      delta(next - focus) * smooth(wait, stop - (inspect == null ? 1.38 : 0.91), stop - 0.02)
    return { x: mix(a[0], b[0], f), z: mix(a[1], b[1], f), yaw }
  }
}

// Sample consecutive footfalls in the parent's coordinates. During stance
// the same ground point is used every frame, even on a bend or a slow start.
// Only during swing does the foot travel to its next print.
function print(
  track: Track,
  time: number,
  phase: number,
  cycle: number,
  side: number,
  size: number,
  width: number,
  now: ReturnType<Track>,
): Foot {
  const f = mod(phase + (side > 0 ? 0.5 : 0), 1)
  const contact = time - f * cycle
  const a = track(contact),
    b = track(contact + cycle)
  const swing = smooth(f, 0.27, 0.73)
  const rise = Math.sin(Math.PI * swing)
  const turn = delta(b.yaw - a.yaw)
  const yaw = a.yaw + turn * swing
  const effort = Math.min(1, Math.hypot(b.x - a.x, b.z - a.z) * 3.85 + Math.abs(turn) * 0.37)
  const x = side * width * (0.022 + 0.005 * rise * effort)
  const z = side * 0.006 * size
  const dx = mix(a.x, b.x, swing) - now.x + x * Math.cos(yaw) + z * Math.sin(yaw)
  const dz = mix(a.z, b.z, swing) - now.z - x * Math.sin(yaw) + z * Math.cos(yaw)
  const c = Math.cos(now.yaw),
    s = Math.sin(now.yaw)
  return {
    x: (c * dx - s * dz) / width,
    z: (s * dx + c * dz) / size,
    y: 0.018 + rise * effort * (0.03 - 0.012 * swing),
    pitch: rise * effort * (swing - 0.57) * 0.85,
    yaw: delta(yaw - now.yaw),
  }
}

export function crew(parent: T.Group, role: Role, variant = 0) {
  const root = joint(parent, 0, 0)
  const seated = role === 'driver'
  if (!seated) root.userData.footprint = [0.33, 0.38, 0]
  const skin = skinTones[variant % skinTones.length]
  const shirt =
    role === 'qa' ? 0xebefea : role === 'office' ? [0x578699, 0xb87b55, 0x347975][variant % 3] : 0x405565
  const trousers = role === 'qa' ? 0x557582 : navy
  const clipboard = role === 'office' || variant % 2 === 1
  const seed = variant * 1.319 + { qa: 1.64, driver: 0.03, warehouse: 0.68, office: 2.49 }[role]
  const size = seated ? 1 : [1.036, 0.943, 0.987, 1.019, 0.975][variant % 5]
  const width = seated ? 1 : size * (0.984 + 0.077 * Math.sin(seed * 1.33))
  const hips = joint(root, 0, 0)
  hips.scale.set(width, size, size)
  const torso = joint(hips, 0, 0)
  const head = joint(torso, 0, 0.161, -0.013)
  form(
    hips,
    trousers,
    [
      [-0.02, 0.028, 0.023],
      [-0.011, 0.041, 0.029],
      [0.011, 0.041, 0.031],
      [0.018, 0.037, 0.028],
    ],
    10,
  )
  const left = leg(hips, -1, trousers),
    right = leg(hips, 1, trousers)
  const arms = [
    arm(torso, role, -1, shirt, skin, clipboard),
    arm(torso, role, 1, shirt, skin, clipboard),
  ]
  const eyes = headgear(head, role, variant, skin)
  uniform(torso, role, shirt, variant % 2 ? 0xe4922c : 0xbfd34a, skin)
  batch(hips)
  const cycle = 1.025 + 0.07 * Math.cos(1.4 * seed)
  const frequency = 0.97 + 0.09 * Math.cos(seed)
  const standing: Track = () => ({ x: root.position.x, z: root.position.z, yaw: root.rotation.y })
  const pedal = { x: 0.023, y: 0.018, z: -0.137, pitch: 0.17, yaw: 0 }
  function tick(time: number, track: Track = standing, steering = 0, reverse = 0) {
    const t = time * frequency + seed
    const now = track(time)
    root.position.x = now.x
    root.position.z = now.z
    root.rotation.y = now.yaw
    const before = track(time - 0.17)
    const after = track(time + 0.17)
    const lookAhead = delta(track(time + 0.22).yaw - now.yaw)
    const pace = smooth(Math.hypot(after.x - before.x, after.z - before.z), 0.005, 0.088)
    const pivot = Math.min(1, Math.abs(delta(after.yaw - before.yaw)) * 0.95)
    const phase = (time + seed) / cycle
    const gait = phase * tau
    const load = pace * Math.cos(gait)
    const idle = (1 - pace) * (1 - pivot)
    const moment = mod(t, 9.83)
    const glance = smooth(moment, 1.1, 1.43) - smooth(moment, 2.95, 3.33)
    const other = smooth(moment, 6.23, 6.5) - smooth(moment, 7.43, 7.91)
    const check = seated ? 0 : idle * (1 - 0.9 * glance - 0.68 * other)
    const breath = Math.sin(1.63 * t) + 0.19 * Math.sin(3.38 * t)
    const lean = seated ? -0.21 * reverse + 0.064 * steering : 0
    const shift = seated ? 0 : -0.008 * load + 0.008 * idle * Math.sin(0.86 * t)
    const a = seated ? { ...pedal, x: -0.023 } : print(track, time, phase, cycle, -1, size, width, now)
    const b = seated ? pedal : print(track, time, phase, cycle, 1, size, width, now)
    // The pelvis follows the supporting leg and dips at double support.
    const reach = (foot: Foot, side: number) =>
      foot.y + Math.sqrt(Math.max(0, 0.2075 ** 2 - (foot.x - shift - 0.023 * side) ** 2 - foot.z ** 2))
    const height = seated
      ? 0.14
      : Math.min(
          reach(a, -1),
          reach(b, 1),
          0.2248 - 0.011 * pace * Math.sin(gait) ** 2 - 0.006 * pivot + 0.00047 * breath,
        )
    hips.position.y = height * size
    hips.position.x = shift * width
    torso.rotation.set(
      -0.025 - 0.063 * pace - 0.06 * check - 0.032 * reverse + 0.009 * breath,
      lean + 0.084 * load + 0.074 * idle * (glance - other) + 0.2 * lookAhead,
      0.033 * load + shift * 0.73 + 0.009 * Math.sin(t * 0.91),
      'YXZ',
    )
    head.rotation.y = seated
      ? -0.84 * reverse + 0.34 * steering + 0.099 * (glance - other)
      : 0.57 * lookAhead +
        (0.48 * glance - 0.33 * other) * (1 - 0.57 * pace) +
        0.026 * Math.sin(2.41 * t) -
        0.05 * load
    head.rotation.x =
      (seated ? -0.09 : -(clipboard ? 0.49 : role === 'qa' ? 0.21 : 0.32) * check + 0.061 * pace) +
      0.018 * Math.sin(t * 3.43) +
      0.013 * breath
    head.rotation.z = -0.018 * load + 0.044 * (glance - other) + 0.021 * Math.sin(1.7 * t)
    const blink = mod(t, 3.87 + 0.16 * variant)
    eyes.scale.y = 1 - 0.96 * (smooth(blink, 0, 0.066) - smooth(blink, 0.074, 0.178))
    left(height, shift, a)
    right(height, shift, b)
    for (const move of arms) move(t, gait, pace, check, steering, lean)
  }
  tick(0)
  return { root, tick }
}
