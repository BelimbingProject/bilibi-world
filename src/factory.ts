import * as THREE from 'three'
import { ball, box, cyl, group, label, rod, star } from './kit.ts'

const pine = 0x155849,
  teal = 0x178777,
  mint = 0x58b7a3
const cream = 0xffedc7,
  white = 0xfff9e9,
  amber = 0xffba23
const steel = 0xa5c2c4,
  shade = 0x537278,
  glass = 0x295968

// One revolved mesh for each bottle, including the label, shoulders and cap.
// Vertex colours keep a whole line of changing bottles to a single draw call.
function bottles(parent: THREE.Group) {
  const profile = [
    [0, 0, amber],
    [0.105, 0.002, amber],
    [0.128, 0.027, amber],
    [0.128, 0.088, amber],
    [0.13, 0.089, white],
    [0.13, 0.22, white],
    [0.128, 0.221, amber],
    [0.128, 0.274, amber],
    [0.113, 0.307, amber],
    [0.065, 0.347, amber],
    [0.063, 0.4, amber],
    [0.076, 0.401, pine],
    [0.076, 0.458, pine],
    [0.064, 0.464, mint],
    [0, 0.464, mint],
  ]
  const segments = 12
  const geometry = new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  )
  const colors = new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3)
  profile.forEach(([, , hex], row) => {
    const c = new THREE.Color(hex)
    for (let i = 0; i <= segments; i++) {
      colors.setXYZ(i * profile.length + row, c.r, c.g, c.b)
    }
  })
  geometry.setAttribute('color', colors)
  const line = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }),
    8,
  )
  line.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  line.castShadow = line.receiveShadow = true
  line.frustumCulled = false
  line.userData.dynamic = true
  parent.add(line)
  const matrix = new THREE.Matrix4()
  return (position: number) => {
    for (let i = 0; i < line.count; i++) {
      const distance = (i + position) % line.count
      matrix.makeTranslation(-2.42 + distance * 0.5, 0.64, 1.55)
      line.setMatrixAt(i, matrix)
    }
    line.instanceMatrix.needsUpdate = true
  }
}

function hall(p: THREE.Group) {
  box(p, 0, 0.06, -0.05, 5.75, 0.12, 4.94, 0xe6d4b2, 0.06)
  box(p, -0.65, 1.31, -1, 4.14, 2.44, 3, cream, 0.09)
  box(p, -0.65, 0.28, -1, 4.18, 0.38, 3.05, teal, 0.04)
  box(p, -0.65, 1.76, -1, 4.27, 0.11, 3.2, white, 0.04)
  box(p, -0.65, 2.49, -1, 4.27, 0.14, 3.2, pine, 0.05)

  // Sawtooth roof. Each bay has a clerestory on its tall side.
  const wedge = new THREE.Shape()
  wedge.moveTo(0, 0)
  wedge.lineTo(1.38, 0)
  wedge.lineTo(0, 0.66)
  wedge.closePath()
  const tooth = new THREE.ExtrudeGeometry(wedge, { depth: 3, bevelEnabled: false })
  const material = new THREE.MeshStandardMaterial({ color: white })
  const pitch = -Math.atan2(0.66, 1.38)
  for (let i = 0; i < 3; i++) {
    const x = -2.72 + 1.38 * i
    const gable = new THREE.Mesh(tooth, material)
    gable.position.set(x, 2.52, -2.5)
    gable.castShadow = gable.receiveShadow = true
    p.add(gable)
    box(p, x - 0.01, 2.91, -1, 0.05, 0.38, 2.8, glass)
    for (let k = 0; k < 6; k++) {
      box(p, x - 0.04, 2.91, -2.4 + k * 0.56, 0.05, 0.4, 0.044, cream)
    }
    const roof = group(p, x + 0.69, 2.9, -1)
    roof.rotation.z = pitch
    box(roof, 0, 0, 0, 1.64, 0.14, 3.28, 0x117469, 0.045)
    box(roof, -0.78, 0.07, 0, 0.09, 0.08, 3.28, teal, 0.035)
    for (let j = -3; j <= 3; j++) {
      box(roof, 0, 0.066, j * 0.48, 1.57, 0.048, 0.044, teal)
    }
  }

  // Repeated glazed bays are visible from the back when orbiting.
  for (const front of [1, -1]) {
    const facade = group(p, -0.65, 0, -1 + 1.5 * front)
    facade.rotation.y = front === 1 ? 0 : Math.PI
    for (let i = -1; i <= 1; i++) {
      const x = i * 1.3
      box(facade, x, 1.09, 0.02, 1.13, 1.03, 0.08, pine, 0.035)
      box(facade, x, 1.1, 0.065, 1.02, 0.9, 0.035, glass)
      box(facade, x, 1.4, 0.091, 1, 0.22, 0.025, 0x709da3)
      box(facade, x, 1.28, 0.109, 1.06, 0.06, 0.032, cream)
      box(facade, x, 1.1, 0.11, 0.055, 0.94, 0.04, cream)
      box(facade, x, 0.57, 0.055, 1.2, 0.08, 0.2, white, 0.025)
    }
  }
  for (const side of [-1, 1]) {
    const x = -0.65 + 2.07 * side
    box(p, x, 0.96, -1, 0.064, 1.72, 1.53, pine)
    box(p, x + 0.038 * side, 0.92, -1, 0.04, 1.62, 1.34, 0xf0a634)
    for (let i = 0; i < 8; i++) {
      box(p, x + 0.061 * side, 0.21 + 0.19 * i, -1, 0.024, 0.048, 1.35, 0xffc55a)
    }
  }
  box(p, -0.65, 2.15, 0.65, 3.46, 0.84, 0.27, pine, 0.11)
  star(p, -1.84, 2.15, 0.83, 0.335, amber)
  label(p, -0.23, 2.14, 0.795, 2.11, 0.63, 'BILIBI', '#fff9e9')
}

function boiler(p: THREE.Group) {
  // The brick chimney pokes through the left roof bay.
  const x = -1.91,
    z = -1.72
  cyl(p, x, 3.33, z, 0.32, 1.56, 0xdb603d, 20, 0.245)
  for (let i = 0; i < 2; i++) {
    cyl(p, x, 3.37 + 0.43 * i, z, 0.298 - 0.021 * i, 0.18, white, 20, 0.29 - 0.021 * i)
  }
  cyl(p, x, 4.095, z, 0.298, 0.14, 0xbc472e, 20)
  cyl(p, x, 4.17, z, 0.185, 0.012, shade, 20)

  // Boiler, reservoir and pipework down the side of the building.
  for (const [tz, height] of [
    [-1.67, 2.38],
    [-0.26, 1.73],
  ]) {
    const tank = group(p, 2.1, 0.13, tz)
    cyl(tank, 0, 0.14, 0, 0.48, 0.28, shade, 20)
    cyl(tank, 0, height / 2 + 0.09, 0, 0.595, height - 0.18, steel, 24)
    ball(tank, 0, height, 0, 0.595, 0.34, 0.595, 0xc9dddd)
    for (const h of [0.23, height - 0.21, height]) {
      cyl(tank, 0, h, 0, 0.612, 0.081, shade, 24)
    }
    cyl(tank, 0, height + 0.34, 0, 0.187, 0.14, teal, 16)
    rod(tank, [0, height + 0.4, 0], [0, height + 0.62, 0], 0.062, amber)
    rod(tank, [0, height + 0.62, 0], [-0.77, height + 0.62, 0], 0.062, amber)
    ball(tank, 0, height + 0.62, 0, 0.087, 0.087, 0.087, amber)
    rod(tank, [-0.76, height + 0.62, 0], [-0.76, 1.7, 0], 0.062, amber)
    const badge = group(tank, 0, height / 2, 0)
    badge.rotation.y = 0.55
    cyl(badge, 0, 0, 0.6, 0.225, 0.048, pine, 20).rotation.x = Math.PI / 2
    star(badge, 0, 0, 0.64, 0.165, amber)
  }

  const puffs = Array.from({ length: 4 }, () => {
    const cloud = ball(p, x, 4.18, z, 1, 1, 1, white)
    cloud.castShadow = false
    cloud.userData.dynamic = true
    return cloud
  })
  return (time: number) => {
    puffs.forEach((puff, i) => {
      const u = (time * 0.26 + i / puffs.length) % 1
      const radius = 0.29 * Math.sin(Math.PI * u)
      puff.scale.set(radius * 1.3, radius, radius)
      puff.position.set(x - u * u * 0.95, 4.18 + u * 1.35, z + Math.sin(6 * u) * 0.09)
    })
  }
}

function bottlingLine(p: THREE.Group) {
  // Recessed entry and exit hide the bottles returning to the infeed.
  for (const x of [-2.42, 1.58]) {
    box(p, x, 0.68, 1.01, 0.55, 1.11, 0.94, teal, 0.065)
    box(p, x, 1.24, 1.28, 0.65, 0.19, 1.44, mint, 0.065)
    box(p, x, 0.68, 1.88, 0.53, 1.16, 0.16, teal, 0.054)
    box(p, x + Math.sign(x) * 0.225, 0.86, 1.57, 0.11, 0.67, 0.62, pine)
    box(p, x, 0.93, 1.967, 0.34, 0.13, 0.03, amber, 0.013)
  }

  box(p, -0.42, 0.52, 1.55, 4.39, 0.21, 0.55, shade, 0.08)
  box(p, -0.42, 0.61, 1.55, 4.33, 0.054, 0.48, 0x213d42)
  for (const z of [1.287, 1.813]) {
    box(p, -0.42, 0.58, z, 4.26, 0.063, 0.061, steel)
    for (const x of [-1.6, -0.42, 0.76]) {
      box(p, x, 0.29, z, 0.16, 0.39, 0.14, pine)
      box(p, x, 0.158, z, 0.31, 0.077, 0.19, teal)
    }
  }
  for (let i = 0; i < 11; i++) {
    cyl(p, -1.92 + i * 0.3, 0.504, 1.836, 0.048, 0.036, steel, 8).rotation.x = Math.PI / 2
  }

  // Capper and the two guide columns.
  for (const z of [1.18, 1.92]) {
    cyl(p, -0.42, 0.794, z, 0.063, 1.32, steel)
    cyl(p, -0.42, 0.348, z, 0.109, 0.47, pine)
  }
  box(p, -0.42, 1.465, 1.55, 0.66, 0.28, 0.95, amber, 0.078)
  box(p, -0.42, 1.46, 2.024, 0.42, 0.112, 0.037, pine, 0.018)
  const press = cyl(p, -0.42, 1.36, 1.55, 0.117, 0.3, shade, 16)
  press.userData.dynamic = true
  const move = bottles(p)
  return (story: number) => {
    // Index the belt, dwell, lower the capper, raise, repeat.
    const cycle = Math.min(15, Math.max(0, story - 15)) * 1.6
    const phase = cycle % 1
    const t = Math.min(1, phase * 2)
    move(Math.floor(cycle) + t * t * (3 - 2 * t))
    press.position.y = 1.36 - 0.105 * Math.sin(Math.PI * Math.max(0, phase * 2 - 1))
  }
}

/** Build once. Animation follows the story clock so it is also seekable. */
export function factory(parent: THREE.Group) {
  hall(parent)
  const steam = boiler(parent)
  const produce = bottlingLine(parent)
  produce(0)
  steam(0)
  return (time: number, story: number) => {
    steam(time)
    produce(story)
  }
}
