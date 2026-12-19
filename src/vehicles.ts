import * as THREE from 'three'
import { box, cyl, group, logo, rod } from './kit.ts'

const graphite = '#25292c'
const rubber = '#17191c'
const alloy = '#a8b1b5'
const glass = '#2b404d'
const white = '#eaedeb'
const brake = '#a8221b'
const amber = '#ed941d'

// Longitudinal stations: x, half-width at the waist, half-width at the roof,
// sill elevation, roof elevation. The chamfers catch the low sun along the flanks.
type Station = [number, number, number, number, number]
function shell(g: THREE.Group, color: string, stations: Station[]) {
  const coords: number[] = []
  const indices: number[] = []
  for (const [x, w, roof, low, high] of stations) {
    const b = Math.min(0.021, (high - low) * 0.2)
    coords.push(
      x,
      low,
      w - b,
      x,
      low + b,
      w,
      x,
      high - b,
      roof,
      x,
      high,
      roof - b,
      x,
      high,
      b - roof,
      x,
      high - b,
      -roof,
      x,
      low + b,
      -w,
      x,
      low,
      b - w,
    )
  }
  const last = (stations.length - 1) * 8
  for (let i = 1; i < 7; i++) indices.push(0, i, i + 1, last, last + i + 1, last + i)
  for (let offset = 0; offset < last; offset += 8) {
    for (let i = 0; i < 8; i++) {
      const a = offset + i,
        b = offset + ((i + 1) % 8)
      indices.push(a, a + 8, b + 8, a, b + 8, b)
    }
  }
  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3))
  geom.setIndex(indices)
  const facets = geom.toNonIndexed()
  facets.computeVertexNormals()
  g.add(new THREE.Mesh(facets, new THREE.MeshStandardMaterial({ color })))
}

function wheel(g: THREE.Group, x: number, s: number, truck: boolean) {
  const radius = truck ? 0.106 : 0.079
  const width = truck ? 0.081 : 0.055
  const side = truck ? 0.276 : 0.212
  const rings = truck ? 20 : 14
  const disc = (r: number, h: number, z: number, color: string) => {
    cyl(g, x, radius, s * (side + z), r * radius, h, color, rings).rotation.x = Math.PI / 2
  }
  disc(1, width, -width / 2, rubber)
  disc(0.63, 0.006, 0.001, alloy)
  disc(0.51, 0.003, 0.005, truck ? '#596167' : '#40484e')
  disc(0.23, 0.012, 0.009, alloy)
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    const d = radius * 0.375
    const part = box(
      g,
      x + d * Math.cos(a),
      radius + d * Math.sin(a),
      s * (side + 0.009),
      truck ? 0.012 : 0.028,
      0.009,
      0.004,
      alloy,
    )
    part.rotation.z = a
  }
}

export function van(parent: THREE.Group) {
  const g = group(parent, 0, 0.07, 0)
  g.userData.dynamic = true
  box(g, 0, 0.16, 0, 1.69, 0.095, 0.36, graphite)
  // Cab-over chassis with raked glass and a roof-mounted refrigeration unit.
  box(g, -0.645, 0.249, 0, 0.462, 0.257, 0.509, white, 0.032)
  shell(g, glass, [
    [-0.876, 0.243, 0.238, 0.355, 0.385],
    [-0.817, 0.253, 0.235, 0.354, 0.543],
    [-0.475, 0.253, 0.235, 0.354, 0.543],
    [-0.43, 0.245, 0.232, 0.354, 0.537],
  ])
  box(g, -0.627, 0.548, 0, 0.42, 0.049, 0.493, white, 0.019)
  box(g, -0.431, 0.455, 0, 0.06, 0.181, 0.484, white, 0.01)
  box(g, -0.508, 0.697, 0, 0.281, 0.189, 0.423, white, 0.026)
  box(g, -0.65, 0.694, 0, 0.009, 0.1, 0.365, graphite)
  for (let i = 0; i < 5; i++) box(g, -0.657, 0.657 + 0.018 * i, 0, 0.006, 0.006, 0.36, alloy)
  for (const z of [-0.094, 0.094]) {
    cyl(g, -0.5, 0.795, z, 0.077, 0.012, alloy, 24)
    cyl(g, -0.5, 0.802, z, 0.064, 0.004, graphite, 24)
    for (let n = 0; n < 3; n++)
      box(g, -0.5, 0.806, z, 0.13, 0.004, 0.006, alloy).rotation.y = (n * Math.PI) / 3
  }
  box(g, -0.882, 0.175, 0, 0.045, 0.105, 0.505, graphite, 0.014)
  box(g, -0.878, 0.28, 0, 0.016, 0.086, 0.29, graphite)
  for (let i = 0; i < 3; i++) box(g, -0.89, 0.253 + 0.024 * i, 0, 0.009, 0.006, 0.28, alloy)
  box(g, -0.906, 0.171, 0, 0.007, 0.031, 0.127, '#ebecdb')
  // Insulated body, edge rails, liftgate and split rear doors.
  box(g, 0.254, 0.538, 0, 1.228, 0.578, 0.577, '#f3f4ee', 0.011)
  box(g, 0.866, 0.534, 0, 0.011, 0.568, 0.569, graphite)
  box(g, 0.859, 0.166, 0, 0.054, 0.094, 0.57, graphite)
  box(g, 0.864, 0.242, 0, 0.087, 0.025, 0.569, alloy)
  box(g, 0.89, 0.169, 0, 0.011, 0.035, 0.12, '#f6d373')
  for (const s of [-1, 1]) {
    wheel(g, -0.647, s, true)
    wheel(g, 0.531, s, true)
    rod(g, [-0.852, 0.357, s * 0.243], [-0.808, 0.532, s * 0.231], 0.012, white)
    rod(g, [-0.506, 0.357, s * 0.25], [-0.506, 0.533, s * 0.235], 0.013, white)
    rod(g, [-0.823, 0.402, s * 0.241], [-0.839, 0.4, s * 0.301], 0.006, graphite)
    box(g, -0.838, 0.443, s * 0.301, 0.033, 0.093, 0.047, graphite, 0.01)
    box(g, -0.82, 0.443, s * 0.301, 0.004, 0.079, 0.035, alloy)
    box(g, -0.523, 0.309, s * 0.257, 0.056, 0.014, 0.009, graphite)
    box(g, -0.884, 0.247, s * 0.198, 0.017, 0.052, 0.082, '#fff7d8', 0.008)
    box(g, -0.884, 0.29, s * 0.226, 0.017, 0.021, 0.03, amber)
    box(g, -0.644, 0.14, s * 0.257, 0.235, 0.04, 0.01, graphite)
    box(g, -0.222, 0.156, s * 0.2, 0.237, 0.135, 0.121, alloy, 0.022)
    box(g, 0.01, 0.123, s * 0.275, 0.6, 0.028, 0.02, alloy)
    box(g, 0.666, 0.119, s * 0.225, 0.016, 0.168, 0.101, rubber)
    box(g, 0.255, 0.269, s * 0.29, 1.23, 0.04, 0.012, alloy)
    box(g, 0.255, 0.82, s * 0.288, 1.23, 0.022, 0.013, alloy)
    box(g, 0.255, 0.326, s * 0.29, 1.21, 0.044, 0.007, '#204c3e')
    for (const x of [-0.349, 0.858]) box(g, x, 0.546, s * 0.288, 0.022, 0.552, 0.012, alloy)
    for (const x of [-0.311, 0.237, 0.81]) box(g, x, 0.27, s * 0.297, 0.045, 0.014, 0.006, amber)
    const brand = group(g, 0.255, 0.564, s * 0.291)
    if (s < 0) brand.rotation.y = Math.PI
    logo(brand, 0, 0, 0, 0.21)
    box(g, 0.878, 0.536, s * 0.141, 0.012, 0.541, 0.272, white)
    box(g, 0.891, 0.537, s * 0.096, 0.014, 0.54, 0.013, alloy)
    box(g, 0.896, 0.408, s * 0.151, 0.016, 0.016, 0.107, graphite)
    for (const y of [0.316, 0.54, 0.756]) box(g, 0.895, y, s * 0.255, 0.012, 0.025, 0.046, alloy)
    box(g, 0.89, 0.167, s * 0.209, 0.01, 0.045, 0.108, brake)
    box(g, 0.897, 0.167, s * 0.247, 0.005, 0.045, 0.033, amber)
  }
  return g
}

export function car(parent: THREE.Group, x: number, y: number, z: number, yaw: number, color: string) {
  const g = group(parent, x, y, z)
  g.rotation.y = yaw
  shell(g, color, [
    [-0.55, 0.173, 0.182, 0.077, 0.147],
    [-0.494, 0.206, 0.202, 0.055, 0.192],
    [-0.289, 0.208, 0.203, 0.051, 0.211],
    [0.349, 0.208, 0.205, 0.051, 0.226],
    [0.495, 0.202, 0.192, 0.056, 0.225],
    [0.549, 0.176, 0.172, 0.085, 0.189],
  ])
  shell(g, glass, [
    [-0.308, 0.185, 0.181, 0.201, 0.213],
    [-0.1, 0.196, 0.159, 0.203, 0.351],
    [0.016, 0.195, 0.157, 0.209, 0.364],
    [0.299, 0.193, 0.16, 0.215, 0.343],
    [0.475, 0.175, 0.157, 0.22, 0.235],
  ])
  shell(g, color, [
    [-0.113, 0.153, 0.15, 0.344, 0.35],
    [0.015, 0.161, 0.151, 0.351, 0.37],
    [0.302, 0.162, 0.15, 0.335, 0.351],
    [0.336, 0.144, 0.135, 0.319, 0.331],
  ])
  box(g, -0.549, 0.119, 0, 0.006, 0.044, 0.24, graphite)
  box(g, 0.548, 0.133, 0, 0.004, 0.029, 0.103, graphite)
  for (const s of [-1, 1]) {
    wheel(g, -0.346, s, false)
    wheel(g, 0.329, s, false)
    rod(g, [-0.291, 0.207, s * 0.188], [-0.095, 0.344, s * 0.157], 0.009, color, 5)
    rod(g, [0.073, 0.216, s * 0.193], [0.068, 0.354, s * 0.157], 0.012, graphite, 5)
    rod(g, [0.313, 0.334, s * 0.149], [0.437, 0.22, s * 0.178], 0.027, color, 6)
    box(g, -0.52, 0.157, s * 0.151, 0.013, 0.025, 0.094, '#f5efdb').rotation.y = s * 0.56
    box(g, 0.521, 0.181, s * 0.148, 0.019, 0.031, 0.093, brake).rotation.y = -s * 0.48
    box(g, -0.195, 0.229, s * 0.207, 0.048, 0.024, 0.041, color)
    box(g, 0.005, 0.067, s * 0.206, 0.498, 0.02, 0.006, graphite)
    for (const hx of [0.031, 0.266]) box(g, hx, 0.187, s * 0.206, 0.041, 0.008, 0.005, alloy)
  }
  return g
}
