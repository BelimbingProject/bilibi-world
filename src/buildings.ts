import * as THREE from 'three'
import { ball, box, cyl, group, label, rod, star } from './kit.ts'
import type { Parent } from './kit.ts'

const cream = '#fff1d2',
  white = '#fffcef',
  concrete = '#e6d6b9'
const teal = '#117469',
  pine = '#0c4b45',
  windowBlue = '#479799',
  glass = '#234f58'
const timber = '#bf7745',
  mango = '#ffb629',
  tangerine = '#f07f31',
  ink = '#263d3d'

/** A pitched roof with a solid triangular gable and an overhanging eave. */
function roof(p: Parent, span: number, depth: number, rise: number, tile: boolean) {
  const half = span / 2
  const triangle = new THREE.Shape()
  triangle.moveTo(-half, 0)
  triangle.lineTo(half, 0)
  triangle.lineTo(0, rise)
  triangle.closePath()
  const gable = new THREE.Mesh(
    new THREE.ExtrudeGeometry(triangle, { depth, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: cream }),
  )
  gable.position.z = -depth / 2
  gable.castShadow = gable.receiveShadow = true
  p.add(gable)
  const slope = Math.atan2(rise, half)
  const length = Math.hypot(rise, half) + 0.15
  const surface = tile ? '#c45a33' : teal
  const seam = tile ? '#ed824b' : '#278f7e'
  for (const side of [-1, 1]) {
    const leaf = group(p, 0, rise, 0)
    leaf.rotation.z = -side * slope
    const mid = (side * length) / 2
    box(leaf, mid, 0.025, 0, length, 0.12, depth + 0.28, surface, 0.035)
    box(leaf, mid, -0.016, depth / 2 + 0.13, length, 0.108, 0.052, tile ? '#9f452c' : pine)
    const n = tile ? 12 : 9
    for (let i = 0; i <= n; i++) {
      const z = (depth + 0.18) * (i / n - 0.5)
      if (tile) {
        rod(leaf, [0, 0.077, z], [side * length, 0.077, z], 0.065, seam, 8)
      } else {
        box(leaf, mid, 0.097, z, length, 0.042, 0.043, seam)
      }
    }
  }
  rod(
    p,
    [0, rise + 0.07, -depth / 2 - 0.13],
    [0, rise + 0.07, depth / 2 + 0.13],
    tile ? 0.093 : 0.071,
    seam,
    10,
  )
}

function planter(p: Parent, x: number, y: number, z: number, radius = 0.2) {
  const pot = group(p, x, y, z)
  pot.scale.setScalar(radius)
  cyl(pot, 0, 0.6, 0, 0.75, 1.2, '#da8053', 10, 1)
  cyl(pot, 0, 1.2, 0, 1.08, 0.21, '#ffad73', 10)
  for (let i = 0; i < 5; i++) {
    const a = (2 * Math.PI * i) / 5
    const branch = group(pot, 0, 1.22, 0)
    branch.rotation.y = a
    ball(branch, 0.55, 0.72, 0, 0.43, 1.09, 0.37, i % 2 ? '#5fa75b' : '#308158').rotation.z = -0.69
  }
  ball(pot, 0, 1.95, 0, 0.51, 1.4, 0.54, '#9fc94b')
}

function carton(p: Parent, x: number, y: number, z: number) {
  box(p, x, y + 0.17, z, 0.42, 0.34, 0.39, '#dc9851', 0.015)
  box(p, x, y + 0.176, z, 0.09, 0.348, 0.394, '#ffd38a')
  box(p, x - 0.118, y + 0.18, z + 0.2, 0.105, 0.08, 0.01, white)
}

function pallet(p: Parent, x: number, z: number) {
  for (const dx of [-0.4, 0, 0.4]) box(p, x + dx, 0.045, z, 0.108, 0.09, 0.88, timber)
  box(p, x, 0.112, z, 0.965, 0.063, 0.88, '#f8bb77')
  for (const dx of [-0.222, 0.222]) {
    for (const dz of [-0.205, 0.205]) carton(p, x + dx, 0.146, z + dz)
  }
  carton(p, x + 0.21, 0.49, z)
}

// The truck faces local +x. Its forks sit just below the bottom pallet board.
function forklift(p: Parent) {
  box(p, -0.09, 0.305, 0, 1, 0.27, 0.7, mango, 0.085)
  box(p, -0.444, 0.53, 0, 0.362, 0.317, 0.72, '#ffae19', 0.07)
  box(p, -0.624, 0.5, 0, 0.04, 0.07, 0.59, ink)
  for (const side of [-1, 1]) {
    for (const x of [-0.412, 0.302]) {
      const front = x > 0
      const r = front ? 0.196 : 0.15
      const z = side * 0.346
      cyl(p, x, r, z, r, 0.154, '#293336', 12).rotation.x = Math.PI / 2
      cyl(p, x, r, z + side * 0.081, r * 0.54, 0.025, '#f8cf76', 10).rotation.x = Math.PI / 2
      box(p, x, 0.833, side * 0.28, 0.046, 0.76, 0.046, ink)
    }
    box(p, 0.471, 0.679, side * 0.197, 0.083, 1.266, 0.068, ink)
    box(p, 0.81, 0.059, side * 0.197, 0.675, 0.055, 0.078, ink)
  }
  box(p, 0.47, 1.285, 0, 0.086, 0.076, 0.451, ink)
  box(p, -0.057, 1.197, 0, 0.89, 0.082, 0.707, mango, 0.034)
  cyl(p, -0.303, 1.277, 0.12, 0.069, 0.112, '#fd6e24', 10, 0.052)
  box(p, -0.112, 0.487, 0, 0.335, 0.112, 0.4, ink, 0.044)
  box(p, -0.26, 0.619, 0, 0.091, 0.292, 0.401, ink, 0.034)
  rod(p, [0.235, 0.42, 0], [0.172, 0.773, 0], 0.031, ink)
  cyl(p, 0.172, 0.77, 0, 0.115, 0.033, ink, 10).rotation.z = 0.58
}

export function warehouse(parent: THREE.Group) {
  box(parent, 0, 0.053, 0, 4.46, 0.106, 5.25, concrete, 0.05)
  const depot = group(parent, 0, 0.106, 0)
  const z = -0.891
  box(depot, 0, 1.028, z, 4, 2.056, 3.12, cream, 0.058)
  roof(group(depot, 0, 2.04, z), 4, 3.12, 0.777, false)
  // Corrugated siding and daylight windows on both sides.
  for (const side of [-1, 1]) {
    box(depot, side * 2, 0.126, z, 0.052, 0.25, 3.14, teal)
    for (let i = -6; i <= 6; i++)
      box(depot, side * 2, 1.116, z + i * 0.247, 0.053, 1.74, 0.039, '#decda9')
    box(depot, side * 2.04, 1.58, z, 0.065, 0.592, 2.685, pine)
    for (let i = -2; i <= 2; i++)
      box(depot, side * 2.08, 1.58, z + i * 0.52, 0.032, 0.48, 0.468, windowBlue)
  }
  // Roll-up shutters at different heights reveal the two bays.
  for (const x of [-0.93, 0.93]) {
    box(depot, x, 0.808, 0.673, 1.621, 1.609, 0.065, pine)
    box(depot, x, 0.777, 0.712, 1.398, 1.554, 0.043, ink)
    const rows = x < 0 ? 3 : 7
    for (let i = 0; i < rows; i++) {
      box(depot, x, 1.452 - i * 0.161, 0.756, 1.401, 0.151, 0.072, '#78b3a5', 0.014)
    }
    box(depot, x, 1.505 - rows * 0.161, 0.757, 1.402, 0.049, 0.087, mango)
    box(depot, x, 1.73, 0.786, 0.44, 0.093, 0.143, pine, 0.029)
    box(depot, x, 1.725, 0.858, 0.352, 0.055, 0.026, white)
    for (const dx of [-0.76, 0.76]) {
      cyl(depot, x + dx, 0.256, 0.865, 0.054, 0.512, mango, 10)
      cyl(depot, x + dx, 0.357, 0.865, 0.056, 0.103, ink, 10)
      box(depot, x + dx, 0.005, 1.827, 0.059, 0.01, 1.417, white)
    }
  }
  box(depot, 0, 2.121, 0.767, 2.149, 0.547, 0.156, pine, 0.064)
  label(depot, 0, 2.12, 0.849, 1.873, 0.45, 'DEPOT', white)
  pallet(depot, -0.89, 1.27)
  carton(depot, -1.09, 0.49, 1.108)
  const truck = group(depot, 0.993, 0, 1.673)
  truck.rotation.y = -Math.PI + 0.201
  forklift(truck)
  planter(depot, -1.965, 0, 2.234, 0.164)
}

function terrace(p: Parent) {
  cyl(p, 0, 0.053, 0, 0.194, 0.106, ink, 10)
  cyl(p, 0, 0.709, 0, 0.037, 1.417, timber, 10)
  cyl(p, 0, 0.475, 0, 0.401, 0.077, '#f8cb86', 16)
  for (const a of [-0.8, 1.1, 3.08]) {
    const seat = group(p, 0, 0, 0)
    seat.rotation.y = a
    cyl(seat, 0, 0.162, 0.541, 0.083, 0.322, timber, 8)
    cyl(seat, 0, 0.313, 0.541, 0.151, 0.078, teal, 12)
  }
  // Faceted parasol with a cream edge.
  cyl(p, 0, 1.226, 0, 0.672, 0.114, cream, 10, 0.531)
  cyl(p, 0, 1.391, 0, 0.532, 0.22, '#169982', 10, 0.032)
  ball(p, 0, 1.503, 0, 0.06, 0.07, 0.06, mango)
}

export function shop(parent: THREE.Group) {
  box(parent, 0, 0.06, 0, 3.975, 0.12, 3.348, '#dca66b', 0.06)
  for (let i = 0; i < 12; i++) {
    box(parent, 0, 0.12, (i - 5.5) * 0.272, 3.886, 0.025, 0.26, '#f0bd80')
  }
  const bar = group(parent, -0.538, 0.131, -0.415)
  box(bar, 0, 0.866, 0, 2.534, 1.732, 2, cream, 0.054)
  const pitched = group(bar, 0, 1.719, 0)
  pitched.rotation.y = Math.PI / 2
  roof(pitched, 2, 2.534, 0.52, true)
  for (const side of [-1, 1]) {
    box(bar, side * 1.267, 0.879, 0, 0.079, 0.917, 1.438, teal)
    for (const z of [-0.34, 0.34]) box(bar, side * 1.31, 0.893, z, 0.022, 0.772, 0.609, glass)
    box(bar, side * 1.295, 0.397, 0, 0.139, 0.094, 1.529, timber)
  }
  box(bar, 0, 0.69, 1.015, 2.261, 1.32, 0.071, pine)
  box(bar, -0.731, 0.649, 1.06, 0.554, 1.232, 0.061, teal)
  box(bar, -0.731, 0.765, 1.1, 0.413, 0.827, 0.027, glass)
  cyl(bar, -0.541, 0.594, 1.147, 0.025, 0.141, mango, 8)
  box(bar, 0.38, 0.813, 1.058, 1.322, 0.681, 0.024, glass)
  box(bar, 0.383, 0.247, 1.104, 1.451, 0.49, 0.202, '#4fa98a', 0.023)
  box(bar, 0.382, 0.495, 1.193, 1.565, 0.073, 0.456, '#a7653e', 0.028)
  // Row of starfruit juice bottles behind the counter.
  for (let i = 0; i < 5; i++) {
    const x = -0.115 + i * 0.203
    cyl(bar, x, 0.634, 1.192, 0.067, 0.195, i % 2 ? tangerine : mango, 8)
    cyl(bar, x, 0.751, 1.192, 0.044, 0.059, white, 8)
  }
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.281
    const stripe = i % 2 ? white : '#ffa21c'
    box(bar, x, 1.336, 1.298, 0.284, 0.088, 0.784, stripe, 0.013).rotation.x = 0.327
    box(bar, x, 1.154, 1.662, 0.279, 0.187, 0.089, stripe, 0.044)
  }
  box(bar, 0, 1.835, 1.123, 1.921, 0.603, 0.197, '#0f675c', 0.084)
  star(bar, -0.691, 1.839, 1.243, 0.19, '#ffdc38')
  label(bar, 0.216, 1.835, 1.225, 1.326, 0.468, 'JUICE', white)
  terrace(group(parent, 1.281, 0.131, 0.805))
  planter(parent, 1.483, 0.131, -0.827, 0.263)
  planter(parent, -1.728, 0.131, 1.079, 0.175)
}

function solarArray(p: Parent) {
  const panel = group(p, 0, 0.205, 0)
  panel.rotation.x = 0.205
  box(panel, 0, 0, 0, 2, 0.069, 1.189, '#a9d6d4', 0.029)
  for (let row = -1; row <= 1; row++) {
    for (let col = -2; col <= 2; col++) {
      box(panel, col * 0.39, 0.038, row * 0.381, 0.37, 0.021, 0.357, row === 1 ? '#315879' : '#294766')
    }
  }
  for (const x of [-0.762, 0.762]) box(p, x, 0.15, -0.46, 0.051, 0.3, 0.048, ink)
}

export function office(parent: THREE.Group) {
  box(parent, 0, 0.066, 0, 3.937, 0.132, 3.336, concrete, 0.065)
  const office = group(parent, 0, 0.132, -0.26)
  // Deep-set glazed bands, edged with projecting cream slabs.
  for (let floor = 0; floor < 2; floor++) {
    const y = 0.583 + floor * 1.207
    box(office, 0, y, 0, 3.306, 1.161, 2.232, glass, 0.056)
    for (const side of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        box(office, i * 0.633, y, side * 1.117, 0.573, 0.961, 0.035, i % 2 ? '#367a83' : '#4b9094')
      }
      for (const z of [-0.78, -0.26, 0.26, 0.78]) {
        box(office, side * 1.658, y, z, 0.033, 0.958, 0.452, '#326d74')
      }
      for (const z of [-1.078, 1.078]) {
        box(office, side * 1.597, y, z, 0.217, 1.17, 0.223, cream, 0.03)
      }
    }
    box(office, 0, y + 0.556, 0, 3.712, 0.18, 2.548, cream, 0.066)
  }
  // Wrapped timber sunbreaks on the west side.
  for (let i = 0; i < 5; i++) {
    box(office, 1.763, 1.18, -0.834 + i * 0.178, 0.223, 2.362, 0.076, '#d3975f', 0.018)
  }
  box(office, 0, 2.466, 0, 3.6, 0.091, 2.448, teal, 0.041)
  box(office, 0, 2.528, 0, 3.458, 0.05, 2.311, '#e8dbbd')
  solarArray(group(office, 0.518, 2.549, -0.254))
  for (const z of [-0.601, 0.168]) planter(office, -1.078, 2.549, z, 0.214)

  // Balcony, glazed entrance and roofline sign.
  box(office, -0.508, 1.121, 1.37, 2.537, 0.157, 0.648, cream, 0.044)
  for (const x of [-1.705, -1.113, -0.521, 0.071, 0.663]) {
    box(office, x, 1.39, 1.619, 0.047, 0.446, 0.054, teal)
  }
  for (const y of [1.431, 1.617]) box(office, -0.521, y, 1.619, 2.433, 0.05, 0.059, teal)
  for (const x of [-1.119, -0.677]) box(office, x, 0.499, 1.176, 0.424, 0.997, 0.096, pine)
  for (const x of [-1.119, -0.677]) box(office, x, 0.539, 1.234, 0.36, 0.83, 0.024, windowBlue)
  box(office, -0.894, 0.056, 1.444, 1.291, 0.112, 0.644, white, 0.044)
  box(office, 0.248, 2.246, 1.316, 2.095, 0.621, 0.163, cream, 0.062)
  star(office, -0.515, 2.247, 1.421, 0.201, mango)
  label(office, 0.45, 2.242, 1.401, 1.423, 0.565, 'bilibi', pine)
  box(office, 0.873, 0.161, 1.469, 1.614, 0.322, 0.437, teal, 0.052)
  for (let i = 0; i < 5; i++) {
    ball(
      office,
      0.226 + i * 0.323,
      0.368,
      1.471,
      0.215,
      0.235 - 0.051 * (i % 2),
      0.187,
      i % 2 ? '#8fbc40' : '#549842',
    )
  }
}
