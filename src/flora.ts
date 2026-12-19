import * as THREE from 'three'
import { ball, box, cyl, group, label, rod } from './kit.ts'

const tau = Math.PI * 2
const timber = '#a9693b'
const wood = '#e8af68'
const cream = '#fff2cd'
const greens = [
  ['#246c43', '#39944c', '#65ad45', '#91c647', '#c1df55'],
  ['#246753', '#2d8954', '#52a955', '#7ac852', '#b7dc68'],
  ['#397b40', '#569c3b', '#7abb38', '#a1ce43', '#d4e95f'],
]

// Five distinct ribs run from the blossom end to the stem.
function carambola() {
  const points = []
  const faces = []
  const rings = [
    [-1, 0],
    [-0.76, 0.8],
    [-0.12, 1],
    [0.62, 0.83],
    [1, 0],
  ]
  for (const [y, width] of rings) {
    for (let i = 0; i < 10; i++) {
      const angle = (i * tau) / 10
      const radius = width * (i % 2 ? 0.53 : 1)
      const index = points.length / 3
      points.push(Math.cos(angle) * radius, y * 1.42, Math.sin(angle) * radius)
      if (index < 10) continue
      const next = i === 9 ? index - 9 : index + 1
      if (index >= 20) faces.push(index - 10, index, next - 10)
      if (index < 40) faces.push(next - 10, index, next)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(new Float32Array((points.length / 3) * 2), 2),
  )
  geometry.setIndex(faces)
  const fruit = geometry.toNonIndexed()
  fruit.computeVertexNormals()
  return fruit
}

const fruitShape = carambola()
const fruitTones = ['#ffca12', '#ffb51a', '#ffe02b'].map(
  (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.55 }),
)

function fruit(parent: THREE.Group, x: number, y: number, z: number, radius: number, index: number) {
  const mesh = new THREE.Mesh(fruitShape, fruitTones[index % fruitTones.length])
  mesh.position.set(x, y, z)
  mesh.scale.setScalar(radius)
  mesh.rotation.set(0.15 * Math.sin(index), index * 1.3, 0.26 * Math.cos(index))
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function crown(parent: THREE.Group, palette: number, bearingFruit: boolean) {
  const shade = greens[palette]
  cyl(parent, 0, 0.66, 0, 0.12, 1.32, timber, 9, 0.068)
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3
    rod(parent, [0, 0.63 + 0.09 * i, 0], [Math.sin(a) * 0.47, 1.41, Math.cos(a) * 0.47], 0.06, timber, 7)
    rod(parent, [0, 0.24, 0], [Math.cos(a) * 0.22, 0.03, Math.sin(a) * 0.22], 0.06, timber, 7)
  }

  ball(parent, 0, 1.36, 0, 0.65, 0.4, 0.58, shade[0])
  for (let i = 0; i < 7; i++) {
    const a = (tau * (i + 0.14)) / 7
    const dx = Math.sin(a)
    const dz = Math.cos(a)
    const h = 1.49 + 0.12 * Math.cos(2 * a + palette)
    const r = 0.395 + 0.052 * Math.sin(3 * a)
    ball(parent, dx * 0.46, h, dz * 0.42, r, r * 1.07, r, shade[(i % 2) + 1])
    if (bearingFruit) {
      const d = 0.39 + r
      fruit(parent, dx * d, h - 0.24, dz * d, 0.115, i)
      ball(parent, dx * d, h - 0.1, dz * d, 0.125, 0.047, 0.064, shade[3]).rotation.z = 0.48
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4 + palette
    ball(parent, Math.cos(a) * 0.29, 1.81, Math.sin(a) * 0.31, 0.44, 0.36, 0.39, shade[2 + (i % 2)])
  }
  ball(parent, 0.035, 1.97, 0, 0.45, 0.34, 0.47, shade[3])
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    const leaf = ball(parent, Math.cos(a) * 0.53, 2.066, Math.sin(a) * 0.5, 0.15, 0.05, 0.078, shade[4])
    leaf.rotation.set(0, -a, -0.56, 'YXZ')
    if (bearingFruit) fruit(parent, Math.cos(a) * 0.65, 1.83, Math.sin(a) * 0.67, 0.104, i + 1)
  }
}

export function tree(parent: THREE.Group, x: number, z: number, size: number) {
  const t = group(parent, x, 0, z)
  t.scale.set(size * 0.91, size, size * 0.91)
  t.rotation.y = x + 2.5 * z
  crown(t, Math.floor(Math.abs(11 * x + z)) % 3, false)
}

export function bush(parent: THREE.Group, x: number, z: number, size: number) {
  const b = group(parent, x, 0, z)
  b.scale.setScalar(size)
  b.rotation.y = x * 0.61 + z
  const shade = greens[Math.floor(Math.abs(x + z * 3)) % 3]
  ball(b, -0.19, 0.17, 0.015, 0.24, 0.19, 0.235, shade[1])
  ball(b, 0.055, 0.246, -0.07, 0.28, 0.26, 0.25, shade[2])
  ball(b, 0.225, 0.16, 0.09, 0.225, 0.19, 0.207, shade[3])
  ball(b, 0.055, 0.44, -0.106, 0.163, 0.081, 0.088, shade[4]).rotation.y = 0.4
}

export function worker(parent: THREE.Group, x: number, z: number, yaw: number, color: string) {
  const person = group(parent, x, 0, z)
  person.rotation.y = yaw
  const skin = '#edb076'
  const dark = '#3e3531'
  const denim = '#245060'
  for (const side of [-1, 1]) {
    const offset = 0.072 * side
    box(person, offset, 0.05, 0.018, 0.119, 0.093, 0.17, dark, 0.03)
    cyl(person, offset, 0.159, 0, 0.057, 0.18, denim, 8)
    ball(person, side * 0.148, 0.402, 0, 0.063, 0.085, 0.072, cream)
    rod(person, [side * 0.16, 0.39, 0], [side * 0.181, 0.304, 0.071], 0.043, skin, 7)
    ball(person, side * 0.18, 0.3, 0.075, 0.05, 0.054, 0.05, skin)
  }
  cyl(person, 0, 0.366, 0, 0.156, 0.277, color, 12, 0.13)
  box(person, 0, 0.351, 0.138, 0.116, 0.078, 0.02, cream, 0.007)
  ball(person, 0, 0.628, 0.007, 0.184, 0.167, 0.168, skin)
  ball(person, 0, 0.658, -0.054, 0.19, 0.157, 0.149, dark)
  for (const side of [-1, 1]) {
    ball(person, side * 0.062, 0.622, 0.164, 0.016, 0.024, 0.013, dark)
    ball(person, side * 0.173, 0.613, 0.007, 0.035, 0.043, 0.038, skin)
  }
  ball(person, 0, 0.726, 0, 0.208, 0.148, 0.194, color)
  ball(person, 0, 0.729, 0.114, 0.203, 0.028, 0.177, color)
  ball(person, 0, 0.795, 0.17, 0.041, 0.041, 0.013, cream)
  return person
}

function crate(parent: THREE.Group, x: number, z: number, yaw: number) {
  const c = group(parent, x, 0.034, z)
  c.rotation.y = yaw
  box(c, 0, 0.055, 0, 0.65, 0.11, 0.41, timber)
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) box(c, side * 0.296, 0.14, end * 0.172, 0.056, 0.28, 0.058, timber)
    for (const h of [0.085, 0.212]) {
      box(c, 0, h, side * 0.214, 0.685, 0.104, 0.032, wood)
      box(c, side * 0.326, h, 0, 0.032, 0.104, 0.42, wood)
    }
  }
  for (let i = 0; i < 6; i++) {
    const f = fruit(c, ((i % 3) - 1) * 0.19, 0.228, i < 3 ? 0.093 : -0.093, 0.096, i)
    f.rotation.x = i * 0.51
  }
  fruit(c, 0.067, 0.349, 0.008, 0.095, 0).rotation.z = 1.33
}

function fence(parent: THREE.Group, x: number, z: number, span: number, yaw: number) {
  const rail = group(parent, x, 0, z)
  rail.rotation.y = yaw
  const count = Math.ceil(span / 0.74)
  for (let i = 0; i <= count; i++) {
    const u = (i * span) / count - span / 2
    box(rail, u, 0.255, 0, 0.088, 0.51, 0.088, wood)
    box(rail, u, 0.51, 0, 0.102, 0.062, 0.102, cream, 0.015)
  }
  for (const h of [0.18, 0.373]) box(rail, 0, h, 0.024, span, 0.087, 0.05, cream)
}

export function orchard(parent: THREE.Group) {
  const yard = group(parent)
  box(yard, 0, 0.003, -0.01, 4.39, 0.054, 5.27, '#aaca56', 0.026)
  box(yard, 0.02, 0.027, 0.35, 0.72, 0.013, 4.56, '#e5c580')
  box(yard, 1.21, 0.027, 2.03, 1.7, 0.014, 1.2, '#e5c580')
  fence(yard, 0, -2.53, 4.18, 0)
  fence(yard, -2.095, 0.01, 4.88, Math.PI / 2)
  fence(yard, 2.095, -0.62, 3.69, Math.PI / 2)
  fence(yard, -1.25, 2.51, 1.68, 0)

  const rows = [
    [-1.04, -1.38, 1.23, 1],
    [1.12, -1.42, 1.115, 0],
    [-1.09, 0.47, 1.006, 2],
    [1.11, 0.41, 1.036, 1],
  ]
  for (const [x, z, size, palette] of rows) {
    cyl(yard, x, 0.032, z, 0.69, 0.034, '#92b140', 24)
    const t = group(yard, x, 0.041, z)
    t.scale.setScalar(size)
    t.rotation.y = x + z
    crown(t, palette, true)
    bush(yard, x + 0.49, z - 0.49, 0.85)
    bush(yard, x - 0.5, z + 0.37, 0.6)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6
      const xx = x + Math.cos(a) * 0.61
      const zz = z + Math.sin(a) * 0.59
      ball(yard, xx, 0.078, zz, 0.062, 0.105, 0.042, '#4d9b39').rotation.z = 0.55
      ball(yard, xx + 0.07, 0.073, zz, 0.039, 0.097, 0.042, '#7aba33').rotation.z = -0.5
    }
  }

  const ladder = group(yard, -1.17, 0.037, 1.93)
  ladder.rotation.set(-0.51, 0.16, 0, 'YXZ')
  for (const side of [-1, 1]) box(ladder, side * 0.243, 0.89, 0, 0.063, 1.78, 0.064, '#b76d2b')
  for (let i = 1; i < 8; i++) box(ladder, 0, i * 0.216, 0, 0.48, 0.058, 0.064, wood)

  crate(yard, 0.83, 1.8, 0.05)
  crate(yard, 1.61, 1.8, -0.06)
  crate(yard, 1.26, 2.31, -0.09)
  worker(yard, 0.086, 1.92, 0.75, '#db632f').position.y = 0.034
  box(yard, -1.266, 0.346, 2.55, 1.39, 0.37, 0.081, '#28674b', 0.04)
  label(yard, -1.266, 0.347, 2.594, 1.22, 0.22, 'ORCHARD', cream)
}
