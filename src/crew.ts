import * as T from 'three'
import { batch, box, cyl, group, rod } from './kit.ts'

type Role = 'warehouse' | 'qa' | 'driver' | 'office'
type Ring = [y: number, width: number, depth: number, z?: number]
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
function form(p: T.Group, color: number, rows: Ring[], n = 10) {
  const vertices: number[] = [],
    faces: number[] = []
  for (const [row, [y, w, d, z = 0]] of rows.entries()) {
    for (let k = 0; k < n; k++) {
      const a = (k * tau) / n
      vertices.push(w * Math.sin(a), y, z + d * Math.cos(a))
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
  form(
    p,
    skin,
    [
      [-0.026, 0.007, 0.011, -0.011],
      [-0.022, 0.012, 0.017, -0.007],
      [-0.013, 0.017, 0.022, -0.002],
      [0, 0.019, 0.024],
      [0.012, 0.018, 0.023, 0.002],
      [0.023, 0.013, 0.018, 0.003],
      [0.026, 0.006, 0.011, 0.003],
    ],
    12,
  )
  form(
    p,
    skin,
    [
      [-0.01, 0.003, 0.003, -0.024],
      [-0.007, 0.003, 0.004, -0.025],
      [0.002, 0.001, 0.002, -0.023],
    ],
    6,
  )
  box(p, 0, -0.015, -0.024, 0.009, 0.001, 0.001, 0x854638)
  for (const s of [-1, 1]) {
    cyl(p, s * 0.018, -0.004, 0, 0.0038, 0.011, skin, 6)
    const eye = group(p, s * 0.0078, 0.0001, -0.0217)
    eye.rotation.y = -s * 0.48
    box(eye, 0, 0, 0, 0.0057, 0.0018, 0.0012, 0xf5e7cd)
    box(eye, -s * 0.00025, 0, -0.00072, 0.0026, 0.0023, 0.0008, hair)
    box(eye, 0, 0.0035, 0, 0.008, 0.0014, 0.0014, hair).rotation.z = -s * 0.08
  }
  form(
    p,
    hair,
    [
      [-0.012, 0.017, 0.012, 0.011],
      [0.007, 0.0205, 0.02, 0.006],
      [0.021, 0.019, 0.024, 0.002],
      [0.029, 0.012, 0.016, 0.003],
    ],
    12,
  )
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
      box(p, 0.009 * s, -0.005, -0.026, 0.016, 0.001, 0.001, slate)
    }
    box(p, 0, 0.005, -0.026, 0.038, 0.002, 0.002, slate)
  } else if (variant % 2) {
    form(p, hair, [
      [-0.025, 0.019, 0.014, 0.016],
      [0.008, 0.021, 0.018, 0.012],
      [0.023, 0.016, 0.014, 0.01],
    ])
  }
  batch(p)
}

const cream = 0xf1f0e7,
  slate = 0x526668
function uniform(p: T.Group, role: Role, shirt: number, vest: number, skin: number) {
  const safety = role === 'warehouse' || role === 'driver'
  const coat = role === 'qa'
  const hem = coat ? -0.027 : 0
  form(
    p,
    shirt,
    [
      [hem, 0.043, 0.033],
      [0.019, 0.042, 0.032],
      [0.044, 0.038, 0.029],
      [0.081, 0.046, 0.032, -0.004],
      [0.103, 0.05, 0.028, -0.005],
      [0.114, 0.042, 0.024, -0.005],
      [0.121, 0.021, 0.019, -0.006],
    ],
    12,
  )
  cyl(p, 0, 0.13, -0.009, 0.014, 0.034, skin, 10)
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
    for (const y of [0.022, 0.043]) cyl(p, 0, y, -0.001, 0.046, 0.009, reflective, 12).scale.z = 0.785
    for (const x of [-0.025, 0.025]) {
      box(p, x, 0.079, -0.031, 0.009, 0.073, 0.004, reflective).rotation.x = -0.055
      box(p, x, 0.079, 0.023, 0.009, 0.07, 0.004, reflective).rotation.x = -0.09
      box(p, x, 0.115, -0.004, 0.009, 0.004, 0.047, reflective)
    }
    box(p, 0, 0.057, -0.036, 0.0025, 0.1, 0.004, navy).rotation.x = -0.053
  } else {
    // Folded collar and placket.
    for (const s of [-1, 1]) {
      box(p, 0.012 * s, 0.109, -0.031, 0.014, 0.021, 0.004, coat ? 0xd2dcd8 : shirt).rotation.z =
        -s * 0.5
      if (coat) box(p, 0.025 * s, 0.018, -0.027, 0.024, 0.028, 0.004, 0xdce5e3)
    }
    for (let i = 0; i < 4; i++)
      box(p, 0, 0.023 + i * 0.021, -0.032 - i * 0.0013, 0.0025, 0.0025, 0.003, 0xb6c7bc)
  }
  box(p, -0.018, 0.079, -0.038, 0.021, 0.014, 0.002, cream)
  box(p, -0.018, 0.084, -0.039, 0.021, 0.004, 0.001, mint)
  box(p, -0.023, 0.077, -0.039, 0.006, 0.005, 0.001, slate)
  box(p, -0.013, 0.077, -0.039, 0.008, 0.002, 0.001, navy)
  batch(p)
}

function leg(p: T.Group, side: number, trousers: number) {
  const thigh = joint(p, side * 0.023, 0)
  const shin = joint(thigh, 0, -0.104)
  const ankle = joint(shin, 0, -0.104)
  form(
    thigh,
    trousers,
    [
      [-0.115, 0.011, 0.011],
      [-0.102, 0.018, 0.018],
      [-0.076, 0.017, 0.018],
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
      [-0.094, 0.014, 0.015],
      [-0.088, 0.016, 0.016],
      [-0.078, 0.014, 0.014],
      [-0.043, 0.016, 0.018, 0.001],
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
  box(ankle, 0, -0.013, -0.017, 0.03, 0.002, 0.053, slate)
  for (const z of [-0.02, -0.026]) box(ankle, 0, 0.002, z, 0.017, 0.002, 0.002, slate)
  batch(ankle)
  batch(shin)
  batch(thigh)
  return (height: number, phase: number, pace: number, seated: boolean) => {
    // Stance moves at constant ground speed. During the return stroke the
    // boot follows a raised arc before setting down on its heel.
    const f = (phase + (side > 0 ? 0.5 : 0)) % 1
    const lift = f > 0.5 ? pace * Math.sin((f - 0.5) * tau) : 0
    const reach = f < 0.5 ? 0.26 * (f - 0.25) : 0.065 * Math.cos((f - 0.5) * tau)
    const z = seated ? -0.137 : T.MathUtils.lerp(side * 0.006, reach, pace)
    const rise = height - 0.018 - 0.033 * lift
    const bend = Math.acos(Math.min(1, Math.hypot(rise, z) / 0.208))
    const stride = Math.atan2(-z, rise)
    thigh.rotation.x = stride + bend
    shin.rotation.x = -2 * bend
    ankle.rotation.x = bend - stride + lift * (f - 0.8) * 1.35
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
      [0.004, 0.016, 0.015],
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
      [-0.009, 0.006, 0.007],
      [-0.004, 0.01, 0.012],
      [0.009, 0.009, 0.011],
      [0.023, 0.008, 0.009],
    ],
    8,
  )
  cyl(grip, -side * 0.008, 0.002, -0.006, 0.004, 0.014, glove, 6).rotation.x = 0.63

  // Props are parented to the wrist and follow the forearm through a full stride.
  const item = group(grip)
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
  batch(elbow)
  batch(upper)
  return (t: number, gait: number, pace: number, checking: number) => {
    const swing = side * Math.cos(gait)
    let a = 0.045,
      b = 0.27
    let inward = 0.02
    if (seated) {
      const turn = 0.056 * Math.sin(t * 1.23) * side
      a = 0.672 + turn
      b = 2.04 + turn
      inward = 0.14
    } else if (clipboard && side < 0) {
      a = 0.36 + 0.025 * Math.sin(t * 2)
      b = 1.85 + checking * 0.15
      inward = 0.17
    } else if (clipboard) {
      const write = Math.sin(t * 10)
      a = 0.38 + 0.03 * write
      b = 1.99 + 0.14 * checking + 0.045 * Math.sin(t * 3)
      inward = 0.45 + 0.12 * write
    } else if (side > 0) {
      a = 0.24 + checking * (lab ? 0.73 : 0.67)
      b = 1.34 + checking * (lab ? 1.2 : 0.43)
      inward = 0.25 + 0.08 * Math.sin(t * 2)
    } else {
      a = 0.04 * Math.sin(t * 1.3)
      b = 0.21 + a
    }
    if (!clipboard || side > 0) {
      a = T.MathUtils.lerp(a, 0.32 * swing, pace)
      b = T.MathUtils.lerp(b, 0.36 + 0.32 * swing, pace)
      inward = T.MathUtils.lerp(inward, 0.02, pace)
    }
    upper.rotation.x = a
    elbow.rotation.order = 'YXZ'
    elbow.rotation.x = b - a
    elbow.rotation.y = inward * side
    item.rotation.x = -b + (!clipboard ? -0.53 * pace : 0)
  }
}
const iron = 0x293438

export function crew(parent: T.Group, role: Role, variant = 0) {
  const root = joint(parent, 0, 0)
  const seated = role === 'driver'
  if (!seated) root.userData.footprint = [0.33, 0.38, 0]
  const skin = skinTones[variant % skinTones.length]
  const shirt =
    role === 'qa' ? 0xeff1eb : role === 'office' ? [0x578699, 0xb87b55, 0x347975][variant % 3] : 0x405565
  const trousers = role === 'qa' ? 0x557582 : navy
  const clipboard = role === 'office' || variant % 2 === 1
  const hips = joint(root, 0, 0)
  const torso = joint(hips, 0, 0)
  const head = joint(torso, 0, 0.169, -0.015)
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
  const legs = [leg(hips, -1, trousers), leg(hips, 1, trousers)]
  const arms = [
    arm(torso, role, -1, shirt, skin, clipboard),
    arm(torso, role, 1, shirt, skin, clipboard),
  ]
  headgear(head, role, variant, skin)
  uniform(torso, role, shirt, variant % 2 ? 0xe4922c : 0xbfd34a, skin)
  batch(hips)

  let previous = -Infinity,
    pace = 0
  function tick(time: number, walking: boolean) {
    const t = time + variant * 1.319
    const phase = t - Math.floor(t)
    const gait = tau * phase
    // Blend from inspecting goods into a stride. A timeline seek applies the
    // target pose immediately, independent of the previous animation frame.
    const dt = time - previous
    const target = walking && !seated ? 1 : 0
    const step = dt > 0 ? dt * 4.8 : 1
    pace += T.MathUtils.clamp(target - pace, -step, step)
    previous = time
    const checking = seated ? 0 : (1 - pace) * T.MathUtils.smoothstep(Math.sin(t * 1.39), -0.55, 0.63)
    const height = seated ? 0.14 : T.MathUtils.lerp(0.225, 0.215 + 0.008 * Math.sin(gait) ** 2, pace)
    hips.position.y = height
    hips.position.x = 0.005 * Math.sin(gait) * pace
    torso.rotation.x = seated
      ? -0.052
      : T.MathUtils.lerp(-0.02 - 0.045 * checking + 0.012 * Math.sin(t * 2.12), -0.081, pace)
    torso.rotation.y = T.MathUtils.lerp(0.038 * Math.sin(t * 1.14), 0.087 * Math.cos(gait), pace)
    head.rotation.y = (seated ? 0.31 : 0.19) * Math.sin(t * 1.26) * (1 - 0.76 * checking)
    head.rotation.x = T.MathUtils.lerp(
      -0.067 - (clipboard ? 0.48 : 0.18) * checking,
      0.035 * Math.sin(2 * gait),
      pace,
    )
    for (const move of legs) move(height, phase, pace, seated)
    for (const move of arms) move(t, gait, pace, checking)
  }
  tick(0, false)
  return { root, tick }
}
