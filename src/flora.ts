import * as THREE from 'three'
import { attendant } from './places.ts'
import { ball, batch, box, cyl, group } from './kit.ts'

type Vec = THREE.Vector3
type Random = () => number
const V = THREE.Vector3
const tau = Math.PI * 2

// Stable across renders, including the pre-rendered still.
function seed(x: number, z: number): Random {
  let n = Math.imul(183823, Math.round(x * 1000)) ^ Math.imul(12491, Math.round(z * 1000)) ^ 43
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}

// Build many small organic features without allocating a scene node per blade or leaf.
class Foliage {
  facets = new Map<number, number[]>()

  face(color: number, a: Vec, b: Vec, c: Vec) {
    let positions = this.facets.get(color)
    if (!positions) {
      positions = []
      this.facets.set(color, positions)
    }
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
  }

  // Four facets form a tapered, folded spray with a raised midrib.
  spray(origin: Vec, angle: number, length: number, rise: number, width: number, tone: number) {
    const x = Math.sin(angle),
      z = Math.cos(angle)
    const tip = origin.clone().add(new V(x * length, rise, z * length))
    const left = origin
      .clone()
      .lerp(tip, 0.45)
      .add(new V(-z * width, width * 0.25, x * width))
    const right = origin
      .clone()
      .lerp(tip, 0.61)
      .add(new V(z * width, -width * 0.48, -x * width))
    // The two top faces share the midrib. The underside closes the volume.
    this.face(tone, origin, tip, right)
    this.face(tone, origin, left, tip)
    this.face(tone, origin, right, left)
    this.face(tone, tip, left, right)
  }

  emit(parent: THREE.Group) {
    for (const [color, points] of this.facets) {
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
      geo.computeVertexNormals()
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.9 }))
      mesh.castShadow = mesh.receiveShadow = true
      parent.add(mesh)
    }
  }
}

const up = new V(0, 1, 0)
function taper(
  parent: THREE.Group,
  from: Vec,
  to: Vec,
  r0: number,
  r1: number,
  color: number | string,
  sides = 6,
) {
  const axis = to.clone().sub(from)
  const midpoint = from.clone().lerp(to, 0.5)
  const stem = cyl(parent, midpoint.x, midpoint.y, midpoint.z, r0, axis.length(), color, sides, r1)
  stem.quaternion.setFromUnitVectors(up, axis.normalize())
  return stem
}

const greens = [
  [0x263c21, 0x405925, 0x556f30, 0x6c8035, 0x7c9244, 0x95a848],
  [0x1f3724, 0x334c26, 0x4a632e, 0x597541, 0x69884a, 0x859842],
  [0x2d3d21, 0x435927, 0x556634, 0x727d38, 0x848f43, 0x9aab5c],
]

function carambola(f: Foliage, origin: Vec, r: Random) {
  const skin = r() > 0.52 ? 0xd59a21 : 0xdcb837
  const top = origin.clone().add(new V(0, -0.012, 0))
  const bottom = top.clone().add(new V(0.004, -0.049, 0.005))
  const edge = Array.from({ length: 10 }, (_, i) => {
    const a = (i * tau) / 10
    const d = i % 2 ? 0.011 : 0.019
    return top.clone().add(new V(Math.sin(a) * d, -0.024, Math.cos(a) * d))
  })
  for (let i = 0; i < edge.length; i++) {
    const next = edge[(i + 1) % edge.length]
    f.face(skin, top, edge[i], next)
    f.face(skin, bottom, next, edge[i])
  }
}

function canopy(parent: THREE.Group, r: Random, fruiting: boolean) {
  const f = new Foliage()
  const palette = greens[Math.floor(r() * greens.length)]
  const bark = r() > 0.5 ? 0x594637 : 0x665442
  const start = new V(0, 0.008, 0)
  const fork = new V(r() * 0.08 - 0.04, 0.41 + r() * 0.12, r() * 0.07 - 0.035)
  const stem = fork.clone().add(new V(r() * 0.12 - 0.06, 0.46, r() * 0.16 - 0.08))
  taper(parent, start, fork, 0.048, 0.029, bark, 8)
  taper(parent, fork, stem, 0.033, 0.018, bark)
  const spin = r() * tau
  // Ascending scaffold limbs give each specimen a distinct crown profile.
  for (let i = 0; i < 7; i++) {
    const a = spin + i * 2.4 + 0.24 * r()
    const branch = fork.clone().lerp(stem, i / 7)
    const reach = (0.36 + 0.09 * r()) * (1 - 0.6 * (i / 6) ** 2)
    const elbow = branch
      .clone()
      .add(new V(Math.sin(a) * reach * 0.63, 0.15 + 0.14 * r(), Math.cos(a) * reach * 0.63))
    taper(parent, branch, elbow, 0.021, 0.012, bark, 5)
    for (let j = -1; j <= 1; j++) {
      const az = a + j * 0.97 + r() * 0.4 - 0.2
      const shoot = elbow.clone().add(new V(Math.sin(az) * 0.19, 0.12 + 0.19 * r(), Math.cos(az) * 0.19))
      taper(parent, elbow, shoot, 0.012, 0.0035, bark, 4)
      for (let k = 0; k < 4; k++) {
        const bud = elbow.clone().lerp(shoot, 0.32 + k * 0.23)
        const direction = az + k * 2.4
        bud.x += Math.sin(direction) * 0.048
        bud.z += Math.cos(direction) * 0.048
        for (let leaf = 0; leaf < 6; leaf++) {
          const angle = direction + (leaf * tau) / 6 + r() * 0.5
          const pitch = r() * 0.24 - 0.14 + k * 0.022
          const grade = THREE.MathUtils.clamp(
            Math.floor((bud.y + pitch - 0.7) * 4 + r() * 3.5 - 0.9),
            0,
            5,
          )
          f.spray(bud, angle, 0.11 + r() * 0.129, pitch, 0.036 + r() * 0.035, palette[grade])
        }
        if (fruiting && k === 0 && r() < 0.62) {
          carambola(f, bud, r)
          if (r() > 0.5) carambola(f, bud.clone().add(new V(0.024, 0.005, -0.02)), r)
        }
      }
    }
  }
  f.emit(parent)
}

export function tree(parent: THREE.Group, x: number, z: number, size: number) {
  const trunk = group(parent, x, 0, z)
  trunk.scale.set(size, size * 1.06, size)
  canopy(trunk, seed(x, z), false)
}

export function bush(parent: THREE.Group, x: number, z: number, size: number) {
  const r = seed(x, z)
  const plant = group(parent, x, 0, z)
  plant.scale.setScalar(size)
  const f = new Foliage()
  const palette = greens[Math.floor(r() * greens.length)]
  for (let i = 0; i < 48; i++) {
    const angle = i * 2.4
    const d = 0.075 * r()
    const base = new V(Math.sin(angle) * d, 0.002, Math.cos(angle) * d)
    const length = 0.03 + r() * 0.16
    f.spray(
      base,
      angle,
      length,
      0.16 + r() * 0.115 - 0.52 * length,
      0.019 + 0.028 * r(),
      palette[Math.floor(r() * palette.length)],
    )
  }
  f.emit(plant)
}

// Four metres per model unit. A passing stride with opposing shoulders and hips.
export function worker(parent: THREE.Group, x: number, z: number, yaw: number, color: string) {
  const person = group(parent, x, 0, z)
  person.rotation.y = yaw
  const r = seed(x, z)
  const skin = [0xb4744d, 0xc48e69, 0x96623f][Math.floor(r() * 3)]
  const trousers = r() > 0.5 ? 0x364451 : 0x514e48
  const stride = 0.022 + r() * 0.035
  const side = r() > 0.5 ? 1 : -1
  const shirt = taper(person, new V(0, 0.205, 0), new V(0, 0.334, 0.013), 0.04, 0.052, color, 10)
  shirt.scale.z = 0.67
  ball(person, 0, 0.333, 0.011, 0.05, 0.018, 0.032, color)
  ball(person, 0, 0.207, 0, 0.041, 0.035, 0.03, trousers)
  for (const s of [-1, 1]) {
    const swing = s * side * stride
    const hip = new V(0.021 * s, 0.207, 0)
    const knee = new V(s * 0.023, 0.119, swing * 0.47 + 0.014)
    const ankle = new V(s * 0.024, swing < 0 ? 0.032 : 0.022, swing)
    taper(person, hip, knee, 0.024, 0.018, trousers, 8)
    taper(person, knee, ankle, 0.019, 0.014, trousers, 8)
    ball(person, knee.x, knee.y, knee.z, 0.0185, 0.017, 0.0185, trousers)
    const boot = ball(person, ankle.x, ankle.y - 0.008, ankle.z + 0.014, 0.016, 0.014, 0.033, 0x322d28)
    if (swing < 0) boot.rotation.x = 0.46
    const shoulder = new V(0.046 * s, 0.327, 0.012)
    const elbow = new V(0.057 * s, 0.258, -swing * 0.55)
    const wrist = new V(s * 0.062, 0.197 + (swing < 0 ? 0.018 : 0), -swing + 0.023)
    ball(person, shoulder.x, shoulder.y, shoulder.z, 0.018, 0.017, 0.019, color)
    taper(person, shoulder, elbow.clone().lerp(shoulder, 0.31), 0.019, 0.016, color)
    taper(person, shoulder.clone().lerp(elbow, 0.5), elbow, 0.014, 0.011, skin)
    taper(person, elbow, wrist, 0.012, 0.008, skin)
    ball(person, wrist.x, wrist.y - 0.012, wrist.z, 0.009, 0.018, 0.011, skin)
  }
  cyl(person, 0, 0.357, 0.016, 0.015, 0.037, skin, 8)
  ball(person, 0, 0.396, 0.019, 0.023, 0.032, 0.025, skin)
  ball(person, 0, 0.406, 0.013, 0.024, 0.025, 0.026, 0x2d2621)
  ball(person, 0, 0.39, 0.043, 0.005, 0.008, 0.006, skin)
  return person
}

function ground(parent: THREE.Group, r: Random) {
  const f = new Foliage()
  const soil = [0x817042, 0x87744a, 0x917d52, 0x99865b]
  const grass = [0x737537, 0x797d3e, 0x7e8149, 0x898b4e, 0x908e50]
  const gravel = [0x9b825e, 0xa68c67, 0xa98e67, 0xb29772]
  // Slightly raised beds, grassed alleys and a worn turning area at the headlands.
  const across = 55,
    along = 68
  const groundPoints: Vec[][] = []
  for (let i = 0; i <= across; i++) {
    groundPoints[i] = []
    for (let j = 0; j <= along; j++) {
      const x = -3.9 + (i * 7.8) / across + (i === 0 || i === across ? 0 : (r() - 0.5) * 0.088)
      const z = -4.8 + (j * 9.6) / along + (j === 0 || j === along ? 0 : (r() - 0.5) * 0.085)
      const edge = i === 0 || i === across || j === 0 || j === along
      const bed = Math.cos((x * tau) / 1.56)
      const y = edge ? 0.004 : 0.018 + r() * 0.009 + (z < 3.54 ? 0.014 * bed : 0)
      const p = new V(x, y, z)
      groundPoints[i].push(p)
      if (!i || !j) continue
      const tones = z > 3.58 + r() * 0.23 ? gravel : bed + r() * 0.45 > 0.71 ? soil : grass
      const tone = tones[Math.floor(r() * tones.length)]
      f.face(tone, groundPoints[i - 1][j - 1], groundPoints[i - 1][j], p)
      f.face(tone, groundPoints[i - 1][j - 1], p, groundPoints[i][j - 1])
      if (z < 3.49 && bed < 0.28 && Math.abs(x) < 3.78 && r() < 0.48) {
        for (let k = 0; k < 3; k++) {
          const a = r() * tau
          const tip = p.clone().add(new V(Math.sin(a) * 0.05, r() * 0.052 + 0.017, Math.cos(a) * 0.05))
          const b = p.clone().add(new V(0.013, 0, -0.011))
          const color = grass[Math.floor(r() * grass.length)]
          f.face(color, p, b, tip)
          f.face(color, p, tip, b)
        }
      }
    }
  }
  f.emit(parent)
}

function harvestBin(parent: THREE.Group, x: number, z: number, r: Random) {
  const g = group(parent, x, 0.027, z)
  g.rotation.y = (r() - 0.5) * 0.12
  box(g, 0, 0.07, 0, 0.273, 0.132, 0.229, 0x725029)
  for (const side of [-1, 1]) {
    for (const y of [0.053, 0.113, 0.173]) {
      box(g, 0, y, side * 0.117, 0.293, 0.049, 0.012, 0xb58852)
      box(g, side * 0.141, y, 0, 0.012, 0.049, 0.243, 0xab804e)
    }
    for (const end of [-1, 1]) box(g, side * 0.126, 0.11, end * 0.098, 0.023, 0.198, 0.022, 0x946a3b)
  }
  const fruit = new Foliage()
  for (let i = 0; i < 40; i++) {
    const point = new V(((i % 8) - 3.5) * 0.032, 0.21 + 0.027 * r(), (Math.floor(i / 8) - 2) * 0.04)
    carambola(fruit, point, r)
  }
  fruit.emit(g)
}

// The grading pair stand on the far side of the bins, leaving the collection
// aisle clear. One turns a sample under the light, the other logs the grade.
function graders(parent: THREE.Group) {
  const sorter = group(parent, -0.64, 0.025, 3.695)
  sorter.rotation.y = Math.PI - 0.17
  const inspect = attendant(sorter, 1, 0xa86135)
  const sample = group(sorter)
  sample.userData.dynamic = true
  const fruit = new Foliage()
  carambola(fruit, new V(0, 0.036, 0), seed(-1, 4))
  fruit.emit(sample)
  const clerk = group(parent, -0.242, 0.025, 3.91)
  clerk.rotation.y = 1.24
  const log = attendant(clerk, 2, 0x436d73)
  const pad = group(clerk)
  pad.userData.dynamic = true
  box(pad, 0, 0, 0, 0.067, 0.006, 0.09, 0x252b2f)
  box(pad, 0, 0.0034, 0, 0.06, 0.001, 0.082, 0xf0f3e1)
  box(pad, 0, 0.0041, -0.035, 0.06, 0.001, 0.011, 0x245442)
  for (let i = 0; i < 5; i++) box(pad, -0.005, 0.0041, -0.021 + i * 0.012, 0.039, 0.001, 0.002, 0x578078)
  batch(pad)
  const touch = new V()
  return (time: number) => {
    const t = (time + 1.2) % 8.28
    const smooth = (a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b)
    const lift = smooth(0.2, 1.48) - smooth(5.42, 6.57)
    const roll = smooth(1.68, 2.71) - smooth(4.83, 5.95)
    const confer = smooth(2.87, 3.34) - smooth(4.53, 4.96)
    sample.position.set(
      0.026 * Math.sin(0.9 * t) * lift,
      0.258 + 0.082 * lift + 0.014 * confer,
      -0.136 + 0.042 * lift - 0.019 * confer,
    )
    sample.rotation.set(0.08 + 0.73 * roll, 0.35 + 1.68 * roll, 0.22 - 0.29 * roll)
    for (const side of [-1, 1]) {
      const hand = side < 0 ? inspect.left.position : inspect.right.position
      hand.copy(sample.position)
      hand.x += side * 0.02
      hand.y += side * (0.004 - 0.011 * roll)
      hand.z += 0.005
    }
    inspect.lips.scale.y = 1 + confer * (0.24 + 0.16 * Math.sin(time * 24) + 0.08 * Math.sin(time * 32))
    inspect.update(
      time,
      0.325 - 0.24 * lift,
      0.09 + 0.36 * confer,
      0.34 - 0.39 * confer,
      -0.09 + 0.7 * confer - 12 * sample.position.x * (1 - confer),
    )

    const watch = smooth(2.94, 3.67) - smooth(4.88, 5.22)
    const write = smooth(5.31, 5.65) - smooth(7.18, 7.75)
    pad.position.set(-0.018, 0.294 + 0.005 * Math.sin(time * 1.73), -0.102 + 0.012 * watch)
    pad.rotation.x = 0.47 - 0.21 * watch
    log.left.rotation.x = pad.rotation.x
    log.left.position.copy(pad.position)
    log.left.position.x -= 0.038
    log.left.position.z += 0.005
    touch.set(
      0.018 - 0.012 * write,
      0.032 - 0.01 * write + 0.007 * Math.sin(15 * time) * write,
      0.006 + 0.012 * Math.sin(5 * time) * write,
    )
    log.right.rotation.x = pad.rotation.x - 0.12 * write
    log.right.position.copy(touch).applyQuaternion(pad.quaternion).add(pad.position)
    log.update(
      time,
      0.092,
      0.059,
      0.46 - 0.37 * watch + 0.049 * watch * Math.sin(9 * time),
      0.075 - 0.25 * watch,
    )
  }
}

export function orchard(parent: THREE.Group, flight = false) {
  const r = seed(12.8, 5.2)
  ground(parent, r)
  for (let row = -2; row <= 2; row++) {
    const x = row * 1.56
    // Drip supply hose along each planting line.
    box(parent, x + 0.09, 0.044, -0.47, 0.014, 0.014, 8.24, 0x373629)
    for (let i = 0; i < 5; i++) {
      if (row >= 1 && i === 4) continue
      const z = -3.85 + i * 1.62
      const tree = group(parent, x + r() * 0.055 - 0.03, 0.022, z + r() * 0.1)
      const width = 0.92 + r() * 0.14
      tree.scale.set(width, width * 0.92, width)
      canopy(tree, r, true)
    }
  }
  for (const x of [-3.13, -2.81, -2.49, 1.16, 1.49, 1.82, 2.16]) {
    harvestBin(parent, x > 0 ? x - 2.8 : x, 3.94 + r() * 0.033, r)
  }
  if (flight) return graders(parent)
  worker(parent, -2.01, 4.09, 1.41, '#a36a38').position.y = 0.025
  worker(parent, 0.77, 3.89, -2.74, '#405e6b').position.y = 0.025
}
