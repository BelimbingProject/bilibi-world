import { route } from './story.ts'
import * as THREE from 'three'
import { ball, box, cyl, group, label, star } from './kit.ts'
import { office, shop, warehouse } from './buildings.ts'
import { orchard, tree, worker, bush } from './flora.ts'
import { factory } from './factory.ts'

const cream = 0xfff2d5,
  pine = 0x115741,
  gold = 0xffb721
function slab(
  root: THREE.Group,
  w: number,
  d: number,
  r: number,
  top: number,
  h: number,
  color: number,
) {
  const shape = new THREE.Shape()
  const a = w / 2,
    b = d / 2
  shape.moveTo(-a + r, -b)
  shape.lineTo(a - r, -b)
  shape.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false)
  shape.lineTo(a, b - r)
  shape.absarc(a - r, b - r, r, 0, Math.PI / 2, false)
  shape.lineTo(-a + r, b)
  shape.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false)
  shape.lineTo(-a, -b + r)
  shape.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false)
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: h - 0.1,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 3,
  })
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color }))
  m.rotation.x = -Math.PI / 2
  m.position.y = top - h + 0.05
  root.add(m)
}
function lane(root: THREE.Group) {
  slab(root, 17, 13, 1.2, -0.14, 0.88, 0xd0945a)
  slab(root, 17.1, 13.1, 1.22, -0.26, 0.44, 0xe8b776)
  slab(root, 17.2, 13.2, 1.24, 0, 0.37, 0xa2cc56)
  box(root, 0, 0.016, 0.99, 17.22, 0.036, 2.7, 0xd5d4bb)
  box(root, 0, 0.042, 0.99, 17.26, 0.03, 2.15, 0x65767a)
  for (const z of [0.02, 1.96]) {
    box(root, 0, 0.065, z, 17.25, 0.013, 0.031, cream)
    for (let i = -14; i <= 14; i++)
      box(root, i * 0.593, 0.065, z + (z < 1 ? -0.13 : 0.13), 0.57, 0.095, 0.17, 0xffedcf, 0.022)
  }
  for (let i = -8; i <= 8; i++)
    if (i !== -2 && i !== -3) box(root, i, 0.065, 0.99, 0.48, 0.01, 0.054, cream)
  for (let i = 0; i < 8; i++) box(root, -2.49, 0.065, 0.2 + i * 0.226, 1.04, 0.01, 0.11, cream)
  for (const x of [-7.7, -3.1, 3.22, 7.94]) {
    const z = x < 0 ? 2.32 : -0.36
    cyl(root, x, 0.85, z, 0.048, 1.7, pine)
    cyl(root, x, 0.2, z, 0.1, 0.33, pine)
    cyl(root, x, 1.74, z, 0.16, 0.11, pine)
    ball(root, x, 1.93, z, 0.17, 0.225, 0.17, 0xfff8d7)
    cyl(root, x, 2.13, z, 0.24, 0.17, pine, 8, 0.055)
  }
}

function van(root: THREE.Group) {
  const g = group(root, 5.4, 0.07, 0.52)
  g.userData.dynamic = true
  const steel = 0x324650
  box(g, 0, 0.275, 0, 2.2, 0.18, 0.81, steel, 0.05)
  box(g, 0.4, 0.851, 0, 1.48, 1.03, 0.97, cream, 0.08)
  box(g, 0.4, 0.46, 0, 1.5, 0.2, 0.98, 0x118a73, 0.04)
  box(g, -0.763, 0.54, 0, 0.77, 0.49, 0.94, gold, 0.09)
  box(g, -0.695, 0.88, 0, 0.648, 0.52, 0.88, 0x24535d, 0.09)
  box(g, -0.7, 1.146, 0, 0.733, 0.133, 0.957, gold, 0.062)
  box(g, -1.125, 0.38, 0, 0.14, 0.13, 0.94, cream, 0.04)
  for (const side of [-1, 1]) {
    box(g, -0.45, 0.9, side * 0.435, 0.1, 0.43, 0.052, gold)
    box(g, -1.148, 0.556, side * 0.292, 0.036, 0.125, 0.188, 0xfff9ce, 0.02)
    const badge = group(g, 0.4, 0.924, side * 0.49)
    if (side < 0) badge.rotation.y = Math.PI
    star(badge, -0.411, 0, 0, 0.225, gold)
    label(badge, 0.19, 0, 0.012, 0.73, 0.303, 'bilibi', '#115741')
    for (const x of [-0.762, 0.787]) {
      cyl(g, x, 0.209, side * 0.435, 0.216, 0.156, 0x253539).rotation.x = Math.PI / 2
      cyl(g, x, 0.209, side * 0.517, 0.112, 0.02, cream).rotation.x = Math.PI / 2
      cyl(g, x, 0.209, side * 0.535, 0.06, 0.02, steel).rotation.x = Math.PI / 2
    }
  }
  return g
}

function park(root: THREE.Group) {
  // The plaza's starfruit fountain also serves as a landmark when orbiting.
  box(root, 0, 0.021, 3.53, 1.4, 0.05, 2.44, 0xf1d59e)
  cyl(root, 0, 0.043, 4.59, 1.85, 0.11, 0xf8e2b1, 40)
  cyl(root, 0, 0.18, 4.59, 1.35, 0.22, cream, 32)
  cyl(root, 0, 0.293, 4.59, 1.22, 0.019, 0x40bfcd, 32)
  cyl(root, 0, 0.47, 4.59, 0.37, 0.39, cream)
  cyl(root, 0, 0.669, 4.59, 0.544, 0.086, pine)
  const sculpture = star(root, 0, 1.272, 4.59, 0.604)
  sculpture.rotation.y = 0.33
  for (let n = 0; n < 8; n++) {
    const a = (2 * Math.PI * n) / 8
    const path = []
    for (let j = 0; j < 11; j++) {
      const t = j / 10,
        r = 0.36 + t * 0.72
      path.push(
        new THREE.Vector3(
          Math.cos(a) * r,
          0.52 + 0.52 * Math.sin(Math.PI * t) - 0.22 * t,
          4.59 + Math.sin(a) * r,
        ),
      )
    }
    root.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 16, 0.033, 6),
        new THREE.MeshStandardMaterial({ color: 0xacf4f2 }),
      ),
    )
  }
  for (const side of [-1, 1]) {
    const bench = group(root, side * 2.12, 0, 4.55)
    bench.rotation.y = -side * 1.26
    for (let j = 0; j < 3; j++) box(bench, 0, 0.307, j * 0.14, 1.42, 0.079, 0.12, 0xb66027, 0.02)
    box(bench, 0, 0.565, -0.04, 1.42, 0.207, 0.075, 0xcd7439, 0.025)
    for (const x of [-0.53, 0.53]) box(bench, x, 0.137, 0.128, 0.09, 0.274, 0.41, pine)
  }
  for (const [x, z, s] of [
    [-7.75, 4.12, 1.06],
    [-2.31, 3.14, 0.86],
    [2.25, 3.1, 1.16],
    [7.86, 4.57, 0.97],
    [-7.65, -5.09, 1.45],
    [2.83, -5.51, 1.27],
    [-3.2, -5.5, 1.34],
    [7.86, -4.56, 0.99],
  ]) {
    tree(root, x, z, s)
  }
  for (const [x, z] of [
    [-7.45, 5.54],
    [7.39, 5.64],
    [-2.61, 5.82],
    [2.62, 5.84],
    [7.81, -1.38],
    [-7.97, -1.79],
    [1.45, 2.68],
    [-1.43, 2.74],
  ]) {
    for (let i = -1; i <= 1; i++) bush(root, x + i * 0.39, z + 0.092 * i, i === 0 ? 1.1 : 0.72)
    for (let i = 0; i < 6; i++)
      ball(
        root,
        x + Math.cos(i * 4) * 0.51,
        0.23,
        z + 0.41 + i * 0.04,
        0.086,
        0.105,
        0.083,
        [gold, 0xff8159, cream][i % 3],
      )
  }
  worker(root, 1.11, 2.69, -1.5, '#f77949')
  worker(root, -0.92, 2.59, 1.4, '#128074')
}

export function buildWorld(root: THREE.Group) {
  lane(root)
  park(root)
  orchard(group(root, -5.52, 0, -3.17))
  const animate = factory(group(root, 0, 0, -3.17))
  warehouse(group(root, 5.52, 0, -3.17))
  shop(group(root, -5.04, 0, 4.34))
  office(group(root, 5.04, 0, 4.34))
  worker(root, 2.21, -1.09, -1.1, '#ef802d').position.y = 0.12
  worker(root, 5.41, -2.22, 0.24, '#248977').position.y = 0.106
  worker(root, -5.61, 5.8, 2.88, '#168b89').position.y = 0.131
  worker(root, 4.21, 5.6, -1, '#fdba30').position.y = 0.244
  const truck = van(root)
  return (time: number, story: number) => {
    animate(time, story)
    const { x, z, yaw } = route(story)
    truck.position.x = x
    truck.position.z = z
    truck.rotation.y = yaw
  }
}
