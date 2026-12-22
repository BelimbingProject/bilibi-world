import * as THREE from 'three'
import { ball, box, cyl, group, rod } from './kit.ts'

// Dimensions here are metres. The camera looks along −Z at the glass. The
// monitor is on a low stand so all six rows of keys fit within a 16:9 crop.
const charcoal = '#262c2c',
  steel = '#949895',
  aluminium = '#b3b6b2',
  green = '#204e42'
const ivory = '#d8d3c6',
  maple = '#b89470',
  surface = -0.264

function monitor(root: THREE.Group) {
  const frame = group(root, 0, 0, 0)
  box(frame, 0, surface + 0.003, -0.019, 0.248, 0.006, 0.161, steel, 0.0029)
  box(frame, 0, surface + 0.006, -0.019, 0.241, 0.004, 0.154, aluminium, 0.0019)
  box(frame, 0, -0.175, -0.062, 0.064, 0.175, 0.031, steel, 0.006)
  box(frame, 0, -0.145, -0.062, 0.058, 0.145, 0.034, aluminium, 0.006)
  box(frame, 0, -0.025, -0.039, 0.404, 0.213, 0.036, charcoal, 0.017)
  box(frame, 0, -0.004, -0.019, 0.801, 0.467, 0.031, '#5d6162', 0.006)
  box(frame, 0, -0.004, -0.011, 0.799, 0.465, 0.018, '#181e21', 0.004)
  // The matte frame protrudes by a millimetre. HTML aligns to z=0.
  box(frame, 0, 0, -0.001, 0.78, 0.43875, 0.002, '#111c20')
  // Four narrow trim rails leave the entire active panel unobstructed.
  for (const s of [-1, 1]) box(frame, s * 0.39475, 0, 0.0002, 0.0095, 0.448, 0.002, '#212628', 0.0008)
  box(frame, 0, 0.224, 0.0002, 0.786, 0.009, 0.002, '#202629')
  box(frame, 0, -0.228, 0.0005, 0.798, 0.0172, 0.003, '#292f31', 0.001)
  box(frame, 0, -0.236, 0.001, 0.788, 0.0009, 0.0032, steel)
  box(frame, 0.377, -0.2285, 0.0025, 0.0036, 0.001, 0.001, '#b6ead1')
  for (let i = 0; i < 4; i++)
    box(frame, 0.3 + i * 0.012, -0.237, 0.0008, 0.008, 0.002, 0.004, steel, 0.0008)
}

function keyboard(p: THREE.Group) {
  const keys = group(p, -0.044, 0, 0.146)
  box(keys, 0, 0.003, 0, 0.355, 0.006, 0.123, '#626b6b', 0.002)
  const slab = group(keys, 0, 0.007, 0)
  slab.rotation.x = 0.069
  box(slab, 0, 0, 0, 0.354, 0.01, 0.122, aluminium, 0.0045)
  box(slab, 0, 0.004, 0, 0.348, 0.005, 0.116, '#474e4e', 0.002)
  const rows = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
    [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
    [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
    [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
  ]
  const cap = (x: number, z: number, w: number, accent = false, printed = true) => {
    box(slab, x, 0.0097, z, w, 0.008, 0.0162, accent ? green : charcoal, 0.0021)
    if (printed) box(slab, x - w * 0.166, 0.01382, z - 0.002, 0.0027, 0.00045, 0.0009, '#c4cbc9')
  }
  for (const [i, row] of rows.entries()) {
    const z = (i - 2.5) * 0.019
    let x = -0.172
    for (const width of row) {
      cap(x + width * 0.0095, z, width * 0.019 - 0.0024, i === 0 && x < -0.17, width < 4)
      x += width * 0.019
    }
    for (let j = 0; j < 3; j++) if (i !== 3 && (i !== 4 || j === 1)) cap(0.124 + 0.019 * j, z, 0.0163)
  }
  const mouse = group(p, 0.213, 0, 0.15)
  mouse.rotation.y = -0.122
  ball(mouse, 0, 0.013, 0, 0.033, 0.014, 0.054, '#5d6362')
  ball(mouse, 0, 0.022, 0.003, 0.034, 0.018, 0.053, charcoal)
  box(mouse, 0, 0.033, -0.016, 0.003, 0.005, 0.033, '#14191b')
  cyl(mouse, 0, 0.036, -0.017, 0.009, 0.006, steel, 12).rotation.z = Math.PI / 2
}

function stationery(p: THREE.Group) {
  const pad = group(p, -0.322, 0, 0.134)
  pad.rotation.y = 0.174
  box(pad, 0, 0.009, 0, 0.152, 0.016, 0.207, '#e7dfca', 0.003)
  for (const y of [0.0015, 0.0179]) box(pad, 0, y, 0, 0.157, 0.003, 0.214, green, 0.0013)
  box(pad, -0.076, 0.01, 0, 0.008, 0.019, 0.214, green, 0.003)
  box(pad, 0.056, 0.011, 0, 0.007, 0.02, 0.215, '#162e2a', 0.001)
  box(pad, 0.019, 0.005, 0.114, 0.009, 0.002, 0.043, '#b89c5a')
  const pen = group(pad, 0.018, 0.024, 0)
  pen.rotation.y = -0.25
  rod(pen, [0, 0, -0.064], [0, 0, 0.062], 0.0052, charcoal, 12)
  rod(pen, [0, 0, -0.068], [0, 0, -0.032], 0.0056, steel, 12)
  rod(pen, [0, 0, 0.061], [0, 0, 0.068], 0.004, steel, 12)
  box(pen, 0, 0.005, -0.048, 0.003, 0.002, 0.032, aluminium)

  const cup = group(p, -0.473, 0, 0.046)
  cyl(cup, 0, 0.007, 0, 0.069, 0.011, '#846448', 32)
  cyl(cup, 0, 0.059, 0, 0.038, 0.092, '#ece6da', 32, 0.045)
  cyl(cup, 0, 0.105, 0, 0.041, 0.001, '#7d5b3e', 32)
  cyl(cup, 0, 0.106, 0, 0.038, 0.001, '#503326', 32)
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.025, 0.005, 7, 24),
    new THREE.MeshStandardMaterial({ color: '#ebe5d8' }),
  )
  handle.position.set(-0.042, 0.057, 0)
  handle.scale.x = 0.77
  handle.castShadow = handle.receiveShadow = true
  cup.add(handle)
}

function plant(p: THREE.Group) {
  const pot = group(p, 0.497, 0, 0.034)
  cyl(pot, 0, 0.006, 0, 0.073, 0.011, '#757569', 32)
  cyl(pot, 0, 0.067, 0, 0.056, 0.116, '#d4c9b5', 32, 0.07)
  for (let j = 0; j < 42; j++) {
    const angle = (j * Math.PI * 2) / 42
    rod(
      pot,
      [0.056 * Math.sin(angle), 0.01, 0.056 * Math.cos(angle)],
      [0.07 * Math.sin(angle), 0.125, 0.07 * Math.cos(angle)],
      0.0016,
      '#c5bba9',
      5,
    )
  }
  cyl(pot, 0, 0.126, 0, 0.071, 0.005, ivory, 32)
  cyl(pot, 0, 0.129, 0, 0.065, 0.002, '#4d4132', 32)
  const leafColours = ['#456239', '#3f693e', '#647e3a', '#294b35', '#567a48']
  // Gently arched blades with a central folded rib.
  for (let j = 0; j < 28; j++) {
    const blade = group(pot, 0, 0.13, 0)
    blade.rotation.y = j * 2.39996
    const t = j / 28
    const h = 0.085 + 0.175 * t + 0.022 * Math.sin(j)
    const span = 0.122 - 0.073 * t
    const points: number[] = [],
      indices: number[] = []
    for (let k = 0; k < 9; k++) {
      const a = k / 8
      const w = 0.019 * Math.pow(Math.sin(a * Math.PI), 0.74)
      const y = h * (a + 0.328 * Math.sin(Math.PI * a)) - 0.053 * (1 - t) * a * a
      const x = 0.014 + span * a * a
      points.push(x, y, -w, x, y - 0.38 * w, 0, x, y, w)
      if (k)
        for (const u of [k * 3 - 3, k * 3 - 2]) {
          indices.push(u, u + 1, u + 3, u + 1, u + 4, u + 3, u, u + 3, u + 1, u + 1, u + 3, u + 4)
        }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    geometry.setIndex(indices)
    const faces = geometry.toNonIndexed()
    faces.computeVertexNormals()
    const mesh = new THREE.Mesh(faces, new THREE.MeshStandardMaterial({ color: leafColours[j % 5] }))
    mesh.castShadow = mesh.receiveShadow = true
    blade.add(mesh)
  }
}

function windowWall(root: THREE.Group) {
  box(root, 0.748, 0.2, -0.692, 1.328, 2.64, 0.107, '#dfdacf')
  // Narrow oak acoustic fins on a felt backing.
  box(root, 0.953, 0.19, -0.624, 0.578, 2.606, 0.022, '#59524a')
  for (let j = 0; j < 14; j++) {
    box(root, 0.685 + 0.041 * j, 0.19, -0.593, 0.029, 2.604, 0.047, j % 3 === 0 ? '#997654' : '#ae896a')
  }
  box(root, 0.093, 0.052, -0.614, 0.056, 2.343, 0.1, ivory)
  box(root, -0.665, -0.292, -0.62, 1.52, 0.078, 0.176, ivory)
  box(root, -0.665, -0.873, -0.667, 1.52, 1.131, 0.078, '#e5ded0')
  box(root, -0.681, 0.169, -0.691, 1.511, 1.235, 0.01, '#deebf5')
  for (let i = 0; i < 22; i++) {
    const y = -0.197 + i * 0.041
    box(root, -0.663, y, -0.539, 1.506, 0.003, 0.065, '#ede9db', 0.0012).rotation.x = 0.492
  }
  for (const x of [-0.738, -0.121]) {
    for (const z of [-0.573, -0.508]) cyl(root, x, 0.232, z, 0.0014, 0.897, '#b8b29e', 6)
  }
  box(root, -0.664, -0.228, -0.539, 1.506, 0.016, 0.066, ivory)
  for (let i = 0; i < 9; i++) {
    const x = -1.256 + i * 0.156
    const y = -0.273 + 0.057 * Math.sin(i * 2.1)
    box(root, x, y, -0.667, 0.145, 0.507, 0.019, i % 3 ? '#9aafb3' : '#bcc6c6')
    for (let j = 0; j < 7; j++) box(root, x, y + j * 0.036, -0.652, 0.122, 0.016, 0.009, '#7f979e')
    for (let j = 0; j < 4; j++)
      ball(
        root,
        x + j * 0.037,
        -0.117 + 0.02 * Math.sin(i * j),
        -0.616,
        0.062,
        0.077,
        0.024,
        j % 2 ? '#78906d' : '#607f62',
      )
  }
}

export function workstation(root: THREE.Group) {
  const desk = group(root, 0, surface, 0)
  box(desk, 0, -0.022, 0.083, 1.805, 0.044, 0.821, maple, 0.004)
  for (let j = 0; j < 10; j++)
    box(desk, 0, 0.00016, -0.312 + j * 0.083, 1.784, 0.00022, 0.00046, '#927358')
  box(desk, 0.014, 0.00086, 0.169, 0.634, 0.0017, 0.243, '#52615c', 0.00084)
  monitor(root)
  keyboard(group(desk, 0, 0.0018, 0))
  stationery(desk)
  plant(desk)
  windowWall(root)
}
