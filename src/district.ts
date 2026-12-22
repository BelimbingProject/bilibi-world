import * as THREE from 'three'
import { box, cyl, group, rod } from './kit.ts'

// Dimensions match the four-metre units of the main site. The through road
// at x=10 and both service roads at z=1 and z=9.44 remain unobstructed.
const concrete = '#a29f93'
const steel = '#657071'
const glass = '#415960'
const road = '#5b6061'

/** Framing, roller doors, ridge cap, rooflights and rainwater leaders. */
function shed(p: THREE.Group, w: number, d: number, h: number, colour: string) {
  box(p, 0, 0, 0, w + 0.73, 0.072, d + 1.25, concrete)
  box(p, 0, h / 2, 0, w, h, d, '#b7b9b1')
  const rise = (0.108 * w) / 2
  const gable = new THREE.Shape()
  gable.moveTo(-w / 2, 0)
  gable.lineTo(w / 2, 0)
  gable.lineTo(0, rise)
  gable.closePath()
  const infill = new THREE.Mesh(
    new THREE.ExtrudeGeometry(gable, { depth: d, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: '#b7b9b1' }),
  )
  infill.position.set(0, h, -d / 2)
  p.add(infill)
  for (const s of [-1, 1]) {
    const roof = group(p, (s * w) / 4, h + rise / 2, 0)
    roof.rotation.z = -s * Math.atan(0.108)
    box(roof, 0, 0.038, 0, w * 0.504 + 0.163, 0.082, d + 0.24, colour)
    for (const dz of [-0.28, 0, 0.28]) box(roof, 0, 0.091, dz * d, w * 0.32, 0.024, 0.238, '#bec9c9')
    box(p, s * (w / 2 + 0.097), h - 0.052, 0, 0.08, 0.125, d + 0.19, steel)
    for (const f of [-1, 1]) {
      box(p, s * (w / 2 + 0.043), h / 2, f * (d / 2 - 0.13), 0.078, h, 0.073, steel)
    }
    const face = group(p, 0, 0, (s * d) / 2)
    box(face, 0, h - 0.3, 0.023 * s, w - 0.066, 0.23, 0.057, glass)
    for (let j = -2; j <= 2; j++) {
      box(face, j * w * 0.186, h * 0.5, 0.029 * s, 0.077, h, 0.059, '#d4d2c9')
    }
    for (let j = -1; j <= 1; j++) {
      box(face, j * w * 0.265, 0.561, 0.081 * s, 0.873, 1.1, 0.06, j === 0 ? glass : '#7b8281')
      box(face, j * w * 0.265, 1.164, 0.171 * s, 1.036, 0.057, 0.401, steel)
    }
  }
  box(p, 0, h + rise + 0.059, 0, 0.17, 0.058, d + 0.232, colour)
}

/** Elevated service reservoir and concrete frame. */
function reservoir(p: THREE.Group) {
  box(p, 0, 0.032, 0, 2.32, 0.093, 2.32, concrete)
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) box(p, 0.555 * i, 1.972, 0.555 * j, 0.154, 3.944, 0.154, '#aaa89c')
    for (const y of [1.36, 2.62, 3.89]) {
      box(p, 0.555 * i, y, 0, 0.132, 0.127, 1.131, concrete)
      box(p, 0, y, 0.555 * i, 1.131, 0.127, 0.132, concrete)
    }
  }
  cyl(p, 0, 2.016, 0, 0.131, 4.032, steel, 8)
  cyl(p, 0, 4.125, 0, 0.825, 0.48, '#b3b9b9', 16, 1.152)
  cyl(p, 0, 4.836, 0, 1.15, 0.96, '#bec7c6', 16)
  for (const h of [4.42, 5.231]) cyl(p, 0, h, 0, 1.16, 0.114, '#627c88', 16)
  cyl(p, 0, 5.42, 0, 1.186, 0.217, '#a5a9a4', 16, 0.348)
  cyl(p, 0, 5.574, 0, 0.161, 0.142, steel, 8)
  for (const x of [0.252, 0.437]) cyl(p, x, 2.25, 0.856, 0.018, 4.5, steel, 6)
  for (let i = 1; i <= 26; i++) box(p, 0.344, 0.163 * i, 0.856, 0.185, 0.018, 0.018, steel)
}

/** Monsoon drains with concrete curbs and regularly spaced culvert crossings. */
function drain(p: THREE.Group, length: number) {
  box(p, 0, 0.002, 0, length, 0.052, 0.351, '#485551')
  for (const s of [-1, 1]) box(p, 0, 0.044, 0.19 * s, length, 0.123, 0.063, '#9e9d91')
  for (let i = 1; i < length / 5; i++)
    box(p, i * 5 - length * 0.5, 0.107, 0, 1.283, 0.057, 0.528, concrete)
}

function roads(p: THREE.Group) {
  for (const s of [-1, 1]) {
    // East and west industrial collectors pass the ends of the existing paving.
    box(p, s * 22, 0.004, 0, 1.79, 0.085, 58, road)
    box(p, s * 18.5, -0.006, 9.44, 7, 0.081, 1.6, road)
    for (const z of [-14.46, 14.5]) {
      const x = s < 0 ? -6.555 : 17.055
      const span = s < 0 ? 30.89 : 11.89
      box(p, x, 0.001, z, span, 0.085, 1.57, road)
      drain(group(p, x, 0.001, z - Math.sign(z) * 1.017), span - 1.8)
      for (let i = 1; i < span - 1; i += 2)
        box(p, x - span / 2 + i, 0.05, z, 0.672, 0.006, 0.03, '#d4d2bd')
    }
    for (let i = -13; i <= 13; i++) box(p, s * 22, 0.05, 2 * i, 0.032, 0.007, 0.598, '#d4d2bd')
    for (const z of [-7.05, 5.52]) {
      const channel = group(p, s * 14.345, 0, z)
      channel.rotation.y = Math.PI / 2
      drain(channel, z < 0 ? 11.53 : 5.288)
    }
    // Concrete utility poles, double crossarms and wires.
    for (let j = -3; j <= 3; j++) {
      const x = s * 20.735,
        z = 2.876 + j * 4.42
      cyl(p, x, 1.264, z, 0.052, 2.589, concrete, 6, 0.027)
      box(p, x, 2.463, z, 0.595, 0.058, 0.052, steel)
      for (const dx of [-0.207, 0.207]) {
        box(p, x + dx, 2.531, z, 0.051, 0.099, 0.051, glass)
        if (j < 3) rod(p, [x + dx, 2.567, z], [x + dx, 2.567, z + 4.42], 0.008, '#474f4b', 4)
      }
    }
  }
}

// Undulating, continuous ridges. Smooth normals across the seam and a lower
// foothill in front give the skyline depth from every camera bearing.
function ridge(root: THREE.Group, radius: number, amplitude: number, colour: string) {
  const positions: number[] = []
  const indices: number[] = []
  const n = 144
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n
    const high =
      amplitude *
      (0.69 + 0.21 * Math.cos(7 * a + radius) + 0.15 * Math.sin(a * 13) + 0.07 * Math.cos(31 * a))
    const r = radius + 1.672 * Math.sin(5 * a + amplitude)
    for (const [distance, y] of [
      [r - 7, -0.172],
      [r - 4, high * 0.27],
      [r - 0.91, high * 0.88],
      [r, high],
      [r + 4, -0.252],
    ]) {
      positions.push(Math.sin(a) * distance, y, Math.cos(a) * distance)
    }
    for (let j = 0; j < 4; j++) {
      const a = i * 5 + j,
        b = ((i + 1) % n) * 5 + j
      indices.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: colour })))
}

export function district(root: THREE.Group) {
  const p = group(root)
  roads(p)
  const roofs = ['#8b9ba0', '#a3aea9', '#97796a', '#798689']
  let seed = 7353
  const rnd = () => {
    seed = (16807 * seed) % 2147483647
    return seed / 2147483647
  }
  for (const s of [-1, 1]) {
    for (const [i, x] of [-15.66, -6.83, 2.52, 16.01].entries()) {
      const lot = group(p, x, 0, s * (19.406 + rnd() * 0.63))
      if (s > 0) lot.rotation.y = Math.PI
      shed(
        lot,
        6.018 + rnd() * 1.286,
        5.219 + rnd(),
        1.713 + rnd() * 0.85,
        roofs[(i + (s < 0 ? 2 : 0)) % 4],
      )
    }
    for (const z of [-7.43, 5.55]) {
      const lot = group(p, s * 17.659, 0, z)
      lot.rotation.y = (s * Math.PI) / 2
      shed(lot, 4.671, 4.491, 1.72 + rnd() * 0.48, s < 0 ? roofs[1] : roofs[2])
    }
    for (let i = 0; i < 6; i++) {
      const z = [-19.75, -12.74, -5.73, 5.721, 12.11, 18.96][i]
      const block = group(p, s * (26.08 + rnd() * 2.59), 0, z)
      const h = 1.6 + rnd() * 2.83
      box(block, 0, h / 2, 0, 4.233, h, 4.954, '#bcbdb4')
      for (let j = 0.567; j < h - 0.24; j += 0.762) box(block, 0, j, 0, 4.263, 0.262, 4.989, '#556973')
      box(block, 0, h + 0.159, -1.38, 2.104, 0.344, 1.421, concrete)
    }
  }
  reservoir(group(p, -19.588, 0, -24.56))
  // Irregular crowns keep the outer tree belt soft without adding fine foliage.
  const crown = new THREE.IcosahedronGeometry(1, 0)
  const leaves = ['#425f42', '#566d45', '#697a4d', '#395b44'].map(
    (color) => new THREE.MeshStandardMaterial({ color }),
  )
  for (let i = 0; i < 296; i++) {
    const a = i * 2.39996,
      r = 27 + rnd() * 7
    const x = r * Math.sin(a),
      z = r * Math.cos(a)
    if (
      Math.abs(z - 1) < 3.128 ||
      Math.abs(Math.abs(x) - 22) < 2.98 ||
      (Math.abs(x) > 14 && Math.abs(z) < 25) ||
      Math.abs(x - 10) < 2.541
    )
      continue
    const tree = new THREE.Mesh(crown, leaves[i % 4])
    tree.position.set(x, 0.54 + rnd() * 0.75, z)
    tree.scale.set(1 + rnd(), 1.33 + rnd() * 1.34, 1 + rnd())
    tree.rotation.y = a
    p.add(tree)
  }
  ridge(p, 40.6, 5.2, '#537158')
  ridge(p, 47.8, 9.82, '#5f786e')
  ridge(p, 53, 13.07, '#748985')
}
