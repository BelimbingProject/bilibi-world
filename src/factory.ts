import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, cyl, group, label, logo, rod } from './kit.ts'

// All dimensions share the site's four metres per unit. The north yard
// contains process storage only. Juice filling stays inside the clean hall.
type Group = THREE.Group
type Point = [number, number, number]
const panel = 0xe4e7e4
const aluminium = 0xbfc8ca
const pewter = 0x89999e
const frame = 0x39494d
const graphite = 0x243238
const recess = 0x17242b
const safety = 0xe77324
const jade = 0x18594f
const glazing = 0x668a95
const inox = new THREE.MeshStandardMaterial({ color: 0xc9d3d6, metalness: 0.31, roughness: 0.35 })

// Preserve brushed steel as a separate surface through the colour bake.
function combineSteel(root: Group) {
  const parts: THREE.Mesh[] = []
  root.traverse((m) => {
    if (m instanceof THREE.Mesh && m.material === inox) parts.push(m)
  })
  root.updateWorldMatrix(true, true)
  const local = root.matrixWorld.clone().invert()
  const pieces = parts.map((part) => {
    const src = part.geometry
    const g = src.index ? src.toNonIndexed() : src.clone()
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(local, part.matrixWorld))
    part.removeFromParent()
    src.dispose()
    return g
  })
  const steel = new THREE.Mesh(mergeGeometries(pieces), inox)
  steel.castShadow = steel.receiveShadow = true
  root.add(steel)
  pieces.forEach((piece) => piece.dispose())
}

function pipe(p: Group, points: Point[], r = 0.018, color: number | THREE.Material = inox) {
  for (let i = 1; i < points.length; i++) rod(p, points[i - 1], points[i], r, color, 10)
}

function shutter(p: Group, w: number, h: number) {
  box(p, 0, h / 2, 0, w + 0.1, h + 0.08, 0.045, graphite)
  box(p, 0, h / 2, 0.023, w, h, 0.026, aluminium)
  for (let i = 1; i < 11; i++) box(p, 0, (i * h) / 11, 0.039, w, 0.007, 0.008, pewter)
  box(p, 0, h + 0.044, 0.03, w + 0.12, 0.084, 0.115, frame)
  for (const side of [-1, 1]) {
    const x = side * (w / 2 + 0.099)
    cyl(p, x, 0.105, 0.111, 0.021, 0.21, safety)
    cyl(p, x, 0.154, 0.111, 0.022, 0.04, graphite)
  }
}

function envelope(p: Group) {
  // Epoxy floor, cast concrete plinth and insulated composite walls.
  box(p, 0, 0.019, -0.18, 7.37, 0.046, 6.39, 0xb4bab9)
  box(p, 0, 0.046, 0.58, 7.14, 0.014, 4.34, 0xbdc9c8)
  for (let x = -3; x < 3.5; x++) box(p, x, 0.054, 0.58, 0.006, 0.002, 4.31, 0x97a8ac)
  for (const z of [-0.94, 0.06, 1.06, 2.06]) box(p, 0, 0.054, z, 7.08, 0.002, 0.006, 0x97a8ac)
  box(p, 0, 1.06, -1.615, 7.23, 2.04, 0.1, panel)
  box(p, 0, 0.47, -1.552, 7.14, 0.053, 0.03, jade)
  for (const sign of [-1, 1]) {
    const side = group(p, 3.57 * sign, 0, 0.58)
    side.rotation.y = (sign * Math.PI) / 2
    box(side, 0, 1.06, 0, 4.39, 2.04, 0.1, panel)
    for (let i = -21; i <= 21; i++) box(side, 0.1 * i, 1.145, 0.059, 0.021, 1.85, 0.026, aluminium)
    box(side, 0, 0.145, 0.065, 4.39, 0.21, 0.034, pewter)
    for (const z of [-2.16, -0.72, 0.72, 2.16]) {
      box(side, z, 1.06, -0.062, 0.076, 2.04, 0.066, frame)
    }
    box(side, 0, 0.48, -0.067, 4.26, 0.048, 0.029, jade)
    box(side, 0, 2.082, -0.009, 4.39, 0.055, 0.146, frame)
    box(side, 0, 1.67, -0.056, 3.99, 0.36, 0.024, glazing)
    for (let j = -5; j <= 5; j++) box(side, j * 0.395, 1.67, -0.079, 0.023, 0.36, 0.026, frame)
  }
  const door = group(p, 3.48, 0.058, -0.42)
  door.rotation.y = -Math.PI / 2
  shutter(door, 0.9, 0.9)
  for (let i = -3; i <= 3; i++) {
    box(p, i * 1.14, 1.06, -1.512, 0.062, 2.04, 0.1, frame)
    box(p, i * 1.14, 1.06, -1.73, 0.052, 2.04, 0.12, pewter)
  }
  box(p, 0, 2.05, -1.598, 7.2, 0.106, 0.143, frame)
  for (const y of [1.57, 1.68, 1.79]) {
    rod(p, [-3.35, y, -1.39], [2.62, y, -1.39], 0.035, inox, 12)
  }
  for (let i = 0; i < 6; i++) box(p, -2.92 + 1.08 * i, 1.68, -1.352, 0.044, 0.363, 0.04, frame)
  // Tall hollow sections support the pipe header.
  for (const x of [-3.23, 0.62, 2.54]) box(p, x, 0.962, -1.36, 0.068, 1.811, 0.07, pewter)
}

function front(p: Group) {
  // Flush, insulated cladding around a continuous view of production.
  const facade = group(p, 0, 0, 2.745)
  box(facade, 0, 0.145, 0, 7.24, 0.21, 0.12, pewter)
  box(facade, 0, 1.794, 0, 7.24, 0.576, 0.134, panel)
  box(facade, 0, 1.496, 0, 7.24, 0.044, 0.15, frame)
  for (let i = -34; i <= 34; i++) box(facade, i * 0.104, 1.792, 0.07, 0.017, 0.542, 0.018, 0xd1d8d7)
  box(facade, -0.99, 0.875, 0, 5.26, 1.254, 0.056, graphite)
  // Lightly varying glazing gives the reflections a readable rhythm even
  // on renderers without an environment texture.
  for (let i = 0; i < 10; i++) {
    const x = -3.345 + i * 0.522
    box(facade, x, 0.746, 0.032, 0.499, 0.933, 0.019, [0x446374, 0x4c6a79, 0x496776][i % 3])
    box(facade, x, 1.36, 0.032, 0.499, 0.235, 0.019, glazing)
    box(facade, x - 0.261, 0.871, 0.04, 0.026, 1.24, 0.066, frame)
    box(facade, x - 0.246, 0.871, 0.075, 0.006, 1.24, 0.006, pewter)
    box(facade, x, 1.046, 0.044, 0.494, 0.042, 0.006, 0x557888)
  }
  for (const y of [0.247, 1.224]) box(facade, -0.99, y, 0.041, 5.26, 0.044, 0.087, frame)
  // An aluminium sign tray stands proud of the fascia.
  box(facade, -1.734, 1.789, 0.102, 3.05, 0.561, 0.063, 0xf1f2ed)
  logo(facade, -1.734, 1.797, 0.147, 0.435)
  // Recessed service entrance with glazed personnel door, projecting
  // cantilever, stainless pull bars and a flush accessible threshold.
  box(facade, 2.597, 1.058, 0.06, 2.046, 2.04, 0.194, frame)
  for (let i = 0; i < 30; i++) box(facade, 1.6 + i * 0.068, 1.064, 0.174, 0.021, 2.017, 0.042, graphite)
  box(facade, 2.54, 0.505, 0.207, 1.178, 0.935, 0.093, recess)
  for (let i = 0; i < 4; i++) {
    const x = 2.117 + i * 0.281
    box(facade, x, 0.502, 0.258, 0.266, 0.886, 0.024, 0x486370)
    box(facade, x, 0.696, 0.278, 0.268, 0.016, 0.044, frame)
  }
  for (const x of [2.489, 2.592]) rod(facade, [x, 0.249, 0.296], [x, 0.464, 0.296], 0.009, aluminium)
  box(facade, 2.56, 1.031, 0.322, 1.695, 0.071, 0.53, graphite)
  box(facade, 2.56, 1.044, 0.586, 1.694, 0.031, 0.016, safety)
  box(facade, 2.55, 0.02, 0.414, 1.65, 0.054, 0.466, aluminium)
  for (const x of [1.877, 3.221]) rod(facade, [x, 1.374, 0.205], [x, 1.059, 0.532], 0.012, pewter)
}

const lane = 1.21
const pitch = 0.08
const deck = 0.345
const juice = 0xf9a71c
const cap = 0x1c664d

// One revolved bottle per slot. The profile changes at each station, so a
// clear preform acquires juice, a green cap, then its cream wraparound label.
function conveyor(p: Group) {
  box(p, 0, deck - 0.041, lane, 6.3, 0.071, 0.22, inox)
  box(p, 0, deck - 0.006, lane, 6.264, 0.012, 0.16, frame)
  for (const side of [-1, 1]) {
    const z = lane + side * 0.058
    rod(p, [-3.14, deck + 0.037, z], [3.14, deck + 0.037, z], 0.005, inox)
    for (let i = -9; i <= 9; i++) {
      const x = i * 0.33
      box(p, x, 0.339, z, 0.017, 0.091, 0.011, pewter)
      box(p, x, 0.305, z + side * 0.029, 0.015, 0.022, 0.061, graphite)
      if (i % 2 === 0) {
        box(p, x, 0.169, z, 0.029, 0.224, 0.03, inox)
        cyl(p, x, 0.073, z, 0.025, 0.034, graphite, 10)
      }
    }
  }
  const matrix = new THREE.Matrix4()
  // Slot boundaries coincide with a nozzle or a packing enclosure.
  const slots = [-38, -24, -5, 19, 38]
  const bottleMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.07,
  })
  const lines = slots.slice(0, -1).map((start, stage) => {
    const liquid = stage === 0 ? 0xd9f2f5 : juice
    const band = stage === 3 ? 0xfff5dc : liquid
    const closure = stage >= 2 ? cap : 0xbed6db
    const profile = [
      [0, 0, liquid],
      [0.016, 0, liquid],
      [0.019, 0.004, liquid],
      [0.019, 0.014, liquid],
      [0.019, 0.015, band],
      [0.019, 0.053, band],
      [0.019, 0.054, liquid],
      [0.019, 0.061, liquid],
      [0.017, 0.066, liquid],
      [0.009, 0.073, liquid],
      [0.009, 0.08, liquid],
      [0.011, 0.081, closure],
      [0.011, 0.09, closure],
      [0, 0.09, closure],
    ]
    const geometry = new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
      10,
    )
    const colors = new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3)
    for (let i = 0; i < colors.count; i++) {
      const row = i % profile.length
      const c = new THREE.Color(profile[row][2])
      colors.setXYZ(i, c.r, c.g, c.b)
    }
    geometry.setAttribute('color', colors)
    const line = new THREE.InstancedMesh(geometry, bottleMaterial, slots[stage + 1] - start)
    line.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    line.userData.dynamic = true
    line.frustumCulled = false
    line.castShadow = line.receiveShadow = true
    p.add(line)
    return { line, start }
  })
  return (phase: number) => {
    for (const { line, start } of lines) {
      for (let i = 0; i < line.count; i++) {
        matrix.makeTranslation((i + start + phase) * pitch, deck, lane)
        line.setMatrixAt(i, matrix)
      }
      line.instanceMatrix.needsUpdate = true
    }
  }
}

function signal(p: Group, x: number, h: number, z: number) {
  cyl(p, x, h + 0.052, z, 0.008, 0.104, frame, 8)
  for (const [i, color] of [0x4ac380, 0xb79143, 0xa54035].entries())
    cyl(p, x, h + 0.121 + i * 0.03, z, 0.017, 0.027, color, 10)
  cyl(p, x, h + 0.2, z, 0.018, 0.009, frame, 10)
}

function cabinet(p: Group, x: number, z: number, w: number, h: number, d: number) {
  box(p, x, 0.1, z, w - 0.058, 0.094, d - 0.05, frame)
  box(p, x, (h + 0.124) / 2, z, w, h - 0.124, d, inox, 0.009)
  const n = Math.ceil(w / 0.482)
  for (let i = 0; i < n; i++) {
    const dx = x - w / 2 + ((i + 0.5) * w) / n
    box(p, dx, (h + 0.125) / 2, z + d / 2, w / n - 0.022, h - 0.15, 0.009, pewter)
    box(p, dx, (h + 0.125) / 2, z + d / 2 + 0.006, w / n - 0.03, h - 0.159, 0.011, aluminium)
    box(p, dx + w / n / 2 - 0.048, (h + 0.126) / 2, z + d / 2 + 0.017, 0.009, 0.047, 0.009, frame)
  }
}

function control(p: Group, x: number, y: number, z: number) {
  box(p, x, y, z, 0.142, 0.123, 0.039, graphite, 0.007)
  box(p, x, y + 0.009, z + 0.021, 0.109, 0.066, 0.003, 0x80b9c6)
  for (let i = 0; i < 5; i++)
    box(p, x - 0.037 + i * 0.019, y, z + 0.023, 0.012, 0.011 + i * 0.005, 0.003, jade)
  for (let i = 0; i < 3; i++)
    cyl(
      p,
      x - 0.037 + i * 0.036,
      y - 0.041,
      z + 0.022,
      0.009,
      0.013,
      [0x66c891, 0xeeba3d, 0xd7341c][i],
      10,
    ).rotation.x = Math.PI / 2
}

function bottling(p: Group) {
  const move = conveyor(p)
  const heads = group(p)
  heads.userData.dynamic = true
  // Fixed overhead manifold and an indexing cylinder bank below each beam.
  for (const [x, n, tag] of [
    [-1.92, 9, 'FILL'],
    [-0.4, 5, 'CAP'],
  ] as const) {
    const w = (n + 3) * pitch
    cabinet(p, x, lane - 0.14, w, 0.276, 0.68)
    box(p, x, 0.298, lane - 0.36, w, 0.058, 0.202, frame)
    for (const side of [-1, 1]) {
      for (const z of [lane - 0.42, lane + 0.136]) {
        const dx = x + side * (w / 2 - 0.032)
        box(p, dx, 0.513, z, 0.038, 0.469, 0.035, inox)
        box(p, dx, 0.304, z, 0.055, 0.053, 0.048, frame)
      }
    }
    box(p, x, 0.722, lane - 0.142, w, 0.091, 0.626, panel, 0.009)
    box(p, x, 0.675, lane + 0.166, w, 0.017, 0.022, jade)
    label(p, x, 0.728, lane + 0.174, 0.19, 0.049, tag, '#233739')
    signal(p, x - w / 2 + 0.041, 0.767, lane - 0.38)
    control(p, x + w / 2 - 0.026, 0.552, lane + 0.166)
    // The nozzles, caps and bottles share one pitch and the same dwell.
    box(heads, x, 0.554, lane, w - 0.17, 0.049, 0.118, aluminium)
    for (let i = 0; i < n; i++) {
      const cx = x + (i - (n - 1) / 2) * pitch
      cyl(p, cx, 0.617, lane, 0.021, 0.166, inox, 10)
      cyl(heads, cx, 0.5, lane, 0.017, 0.077, frame, 10)
      cyl(heads, cx, 0.463, lane, tag === 'FILL' ? 0.007 : 0.015, 0.021, pewter, 10)
      pipe(
        p,
        [
          [cx, 0.61, lane - 0.037],
          [cx, 0.644, lane - 0.103],
          [cx, 0.644, lane - 0.236],
        ],
        0.008,
        graphite,
      )
    }
    if (tag === 'FILL') {
      rod(p, [x - 0.38, 0.816, lane - 0.24], [x + 0.38, 0.816, lane - 0.24], 0.065, inox, 20)
      pipe(
        p,
        [
          [x, 0.816, 0.975],
          [x, 0.816, 0.741],
          [x, 0.965, 0.612],
          [x, 0.965, -0.35],
        ],
        0.029,
      )
    } else {
      cyl(p, x, 0.793, lane - 0.166, 0.127, 0.045, frame, 22)
      cyl(p, x, 0.87, lane - 0.166, 0.097, 0.12, inox, 24, 0.173)
      cyl(p, x, 0.931, lane - 0.166, 0.155, 0.006, cap, 24)
    }
  }
  // Inspection bridge, label reels and the tunnel to the case packer.
  for (const z of [lane - 0.162, lane + 0.162]) box(p, 0.65, 0.395, z, 0.034, 0.372, 0.043, frame)
  box(p, 0.65, 0.601, lane, 0.084, 0.054, 0.397, inox)
  cyl(p, 0.65, 0.544, lane, 0.028, 0.066, graphite)
  box(p, 0.65, 0.503, lane, 0.064, 0.016, 0.064, 0x73d4b4)
  cabinet(p, 1.58, 0.895, 0.771, 0.279, 0.658)
  for (const x of [1.421, 1.753]) {
    cyl(p, x, 0.433, 0.813, 0.021, 0.317, inox)
    cyl(p, x, 0.418, 0.813, 0.126, 0.118, panel, 20)
    for (const y of [0.357, 0.483]) cyl(p, x, y, 0.813, 0.139, 0.009, frame, 20)
    cyl(p, x, 0.492, 0.813, 0.022, 0.02, aluminium)
    cyl(p, x, 0.421, 1.11, 0.035, 0.143, graphite, 14)
  }
  box(p, 1.58, 0.431, 1.139, 0.336, 0.081, 0.008, panel)
  box(p, 1.52, 0.419, 1.159, 0.092, 0.133, 0.058, inox)
  for (const x of [-3, 2.988]) {
    cabinet(p, x, lane, 0.481, 0.305, 0.533)
    box(p, x, 0.577, lane, 0.459, 0.214, 0.513, panel, 0.012)
    for (const z of [lane - 0.236, lane + 0.236]) box(p, x, 0.402, z, 0.442, 0.18, 0.035, frame)
    box(p, x, 0.514, lane + 0.259, 0.45, 0.029, 0.011, jade)
    signal(p, x + 0.12, 0.685, lane)
  }
  // Packaged cases leave the line on a perpendicular gravity conveyor.
  for (const x of [2.829, 3.146]) box(p, x, 0.279, 0.607, 0.028, 0.076, 0.745, frame)
  for (let i = 0; i < 15; i++)
    rod(p, [2.837, 0.31, 0.27 + i * 0.047], [3.14, 0.31, 0.27 + i * 0.047], 0.019, inox)
  for (const z of [0.38, 0.712]) carton(p, 2.99, 0.338, z)
  return (story: number) => {
    const cycle = 3 * Math.max(0, Math.min(10, story - 15))
    const phase = cycle % 1
    const t = Math.min(1, phase * 1.65)
    move(t * t * (3 - 2 * t))
    heads.position.y = -0.018 * Math.sin(Math.max(0, (phase * 1.65 - 1) / 0.65) * Math.PI)
  }
}

function carton(p: Group, x: number, y: number, z: number) {
  box(p, x, y + 0.069, z, 0.211, 0.137, 0.249, 0xba8b54, 0.004)
  box(p, x, y + 0.139, z, 0.034, 0.003, 0.242, 0xe0c195)
  box(p, x, y + 0.087, z + 0.126, 0.098, 0.057, 0.003, 0xf5f1e1)
  box(p, x, y + 0.095, z + 0.129, 0.072, 0.011, 0.002, jade)
}

// Handrails, checker plate and elevated service access to the vessels.
function walk(p: Group, x0: number, x1: number, y: number, z: number, depth: number) {
  const w = x1 - x0
  const n = Math.ceil(w / 0.4)
  box(p, (x0 + x1) / 2, y, z, w, 0.046, depth, frame)
  for (let i = 0; i < 2; i++) {
    const dz = z + depth * (i - 0.5)
    for (const dy of [0.145, 0.27]) rod(p, [x0, y + dy, dz], [x1, y + dy, dz], 0.009, safety)
    for (let j = 0; j <= n; j++) {
      const x = x0 + (w * j) / n
      box(p, x, y + 0.133, dz, 0.017, 0.274, 0.017, safety)
      if (j % 3 === 0) box(p, x, y / 2, dz, 0.039, y, 0.039, frame)
    }
  }
  for (let i = 0; i < w / 0.06; i++) box(p, x0 + i * 0.06, y + 0.024, z, 0.013, 0.006, depth, pewter)
}

function vessel(p: Group, x: number, z: number, r: number, h: number) {
  const v = group(p, x, 0, z)
  // Insulated stainless jacket, welded seams, taper and motor housing.
  for (const sign of [-1, 1]) {
    for (const side of [-1, 1]) {
      const dx = sign * r * 0.6,
        dz = side * r * 0.6
      box(v, dx, 0.166, dz, 0.041, 0.23, 0.041, frame)
      box(v, dx, 0.075, dz, 0.094, 0.044, 0.091, pewter)
    }
  }
  cyl(v, 0, 0.215, 0, 0.19 * r, 0.155, inox, 32, r)
  cyl(v, 0, (h + 0.288) / 2, 0, r, h - 0.288, inox, 40)
  cyl(v, 0, h + 0.033, 0, r, 0.067, inox, 40, r * 0.67)
  cyl(v, 0, h + 0.079, 0, r * 0.67, 0.026, inox, 40, r * 0.2)
  for (const y of [0.301, h * 0.55, h - 0.044]) cyl(v, 0, y, 0, r + 0.005, 0.017, pewter, 40)
  cyl(v, 0, h + 0.117, 0, 0.093, 0.053, frame)
  cyl(v, 0, h + 0.166, 0, 0.062, 0.071, pewter)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    box(v, 0.065 * Math.cos(a), h + 0.168, 0.065 * Math.sin(a), 0.012, 0.067, 0.012, frame)
  }
  const dz = r + 0.016
  cyl(v, 0, h * 0.56, dz, 0.056, 0.045, frame, 18).rotation.x = Math.PI / 2
  cyl(v, 0, h * 0.56, dz + 0.026, 0.046, 0.013, panel, 18).rotation.x = Math.PI / 2
  rod(v, [0, h * 0.56, dz + 0.035], [0.025, h * 0.56 + 0.022, dz + 0.035], 0.004, graphite)
  rod(v, [r * 0.51, 0.206, r * 0.917], [r * 0.51, h - 0.095, r * 0.917], 0.012, inox)
  for (const y of [0.294, h - 0.14]) box(v, r * 0.51, y, r * 0.917, 0.028, 0.034, 0.084, frame)
}

function process(p: Group) {
  // Bulk storage in the exterior utility yard. The common trunk passes
  // through the rear insulated wall into the pasteurisation area.
  for (const x of [-2.811, -1.436, -0.061, 1.314]) {
    vessel(p, x, -2.68, 0.575, 2.326)
    pipe(
      p,
      [
        [x - 0.203, 2.36, -2.68],
        [x - 0.203, 2.603, -2.68],
        [x - 0.203, 2.664, -2.607],
        [x - 0.203, 2.664, -1.854],
      ],
      0.032,
    )
    rod(p, [x, 0.157, -2.68], [x, 0.157, -1.895], 0.049, inox)
    cyl(p, x - 0.203, 2.517, -2.68, 0.058, 0.028, frame)
  }
  for (const y of [0.157, 2.665]) rod(p, [-3.224, y, -1.858], [2.676, y, -1.858], 0.047, inox, 14)
  pipe(
    p,
    [
      [2.676, 2.665, -1.858],
      [2.796, 2.549, -1.858],
      [2.796, 1.794, -1.858],
      [2.796, 1.678, -1.745],
      [2.796, 1.678, -1.411],
      [2.604, 1.678, -1.39],
    ],
    0.043,
  )
  walk(p, -3.26, 2.18, 2.241, -1.9, 0.313)
  for (const z of [-2.036, -1.758]) rod(p, [2.198, 0.051, z], [2.198, 2.535, z], 0.013, safety)
  for (let i = 1; i <= 26; i++) box(p, 2.208, i * 0.085, -1.898, 0.026, 0.021, 0.28, aluminium)
  for (const z of [-2.349, -2.955]) {
    box(p, 2.858, 0.52, z, 1.044, 0.91, 0.49, aluminium)
    for (let i = 0; i < 13; i++) box(p, 2.858, 0.202 + i * 0.052, z - 0.246, 0.88, 0.019, 0.019, frame)
    for (const dx of [-0.226, 0.226]) {
      cyl(p, 2.858 + dx, 0.982, z, 0.193, 0.04, frame)
      cyl(p, 2.858 + dx, 1.006, z, 0.132, 0.019, pewter)
    }
  }

  // Mixing and pasteurisation skids. Headroom above the motors is kept
  // clear of the overhead distribution lines.
  for (const x of [-2.88, -2.005, -1.13, -0.255]) {
    vessel(p, x, -0.861, 0.368, 1.234)
    pipe(
      p,
      [
        [x - 0.13, 1.279, -0.861],
        [x - 0.13, 1.521, -0.861],
        [x - 0.13, 1.574, -0.914],
        [x - 0.13, 1.574, -1.39],
      ],
      0.019,
    )
    pipe(
      p,
      [
        [x, 0.16, -0.861],
        [x, 0.16, -0.391],
        [x, 0.281, -0.287],
        [x, 0.952, -0.287],
      ],
      0.022,
    )
    cyl(p, x, 0.398, -0.287, 0.046, 0.059, jade)
  }
  rod(p, [-3.123, 0.963, -0.287], [-0.1, 0.963, -0.287], 0.037, inox)
  walk(p, -3.321, 0.116, 1.066, -0.225, 0.337)
  // Service stair to the catwalk, with continuous opposing handrails.
  for (let i = 0; i < 16; i++)
    box(p, 0.157 + i * 0.092, 1.067 - i * 0.064, -0.225, 0.094, 0.044, 0.336, aluminium)
  for (const z of [-0.394, -0.056]) {
    for (const [offset, color] of [
      [-0.042, frame],
      [0.255, safety],
    ]) {
      rod(p, [0.113, 1.084 + offset, z], [1.608, 0.062 + offset, z], 0.013, color)
    }
    for (const i of [0, 5, 10, 15])
      box(p, 0.157 + i * 0.092, 1.179 - i * 0.064, z, 0.018, 0.268, 0.016, safety)
  }
  cabinet(p, 1.615, -1.085, 1.892, 1.061, 0.54)
  for (const x of [0.909, 1.39, 1.868, 2.333]) {
    control(p, x, 0.778, -0.795)
    for (let i = 0; i < 5; i++) box(p, x, 0.203 + i * 0.036, -0.794, 0.198, 0.011, 0.008, frame)
  }
  for (const x of [2.14, 2.648]) {
    box(p, x, 0.079, 0.159, 0.478, 0.051, 0.535, 0x84683f)
    for (const y of [0.106, 0.246, 0.386])
      for (const dx of [-0.108, 0.108]) for (const z of [0.03, 0.29]) carton(p, x + dx, y, z)
  }
  // Clear walking aisle and guarded machine lines.
  for (const z of [0.521, 1.69, 2.387]) box(p, 0, 0.057, z, 6.61, 0.003, 0.025, safety)
  for (const x of [-3.291, 3.291]) box(p, x, 0.057, 1.106, 0.025, 0.003, 1.178, safety)
  for (const x of [-2.711, 0.286, 2.606]) {
    for (let i = -3; i <= 3; i++) box(p, x + 0.089 * i, 0.058, 2.036, 0.048, 0.003, 0.531, panel)
  }
  for (const x of [-2.02, -1.89, -1.76])
    box(p, x, 0.058, 2.597, 0.043, 0.003, 0.158, safety).rotation.y = 0.56
}

function roof(p: Group) {
  // Continuous metal standing seams surround three glazed daylight strips.
  const top = group(p, 0, 2.106, 0.576)
  box(top, 0, 0, 0, 7.254, 0.093, 4.492, 0xd5dcdd)
  for (let i = -29; i <= 29; i++) box(top, i * 0.122, 0.051, 0, 0.011, 0.024, 4.467, aluminium)
  for (const side of [-1, 1]) {
    box(top, 0, 0.081, side * 2.222, 7.311, 0.136, 0.064, frame)
    box(top, side * 3.613, 0.081, 0, 0.063, 0.136, 4.49, frame)
    box(top, 0, 0.151, side * 2.222, 7.321, 0.015, 0.087, aluminium)
    box(top, side * 3.613, 0.151, 0, 0.087, 0.015, 4.49, aluminium)
  }
  for (const x of [-2.579, -1.001, 0.577]) {
    box(top, x, 0.09, 0.188, 0.758, 0.126, 3.038, pewter)
    box(top, x, 0.157, 0.188, 0.695, 0.03, 2.953, 0x74a0af)
    for (let i = -4; i <= 4; i++) box(top, x, 0.182, 0.188 + i * 0.364, 0.722, 0.033, 0.021, frame)
    for (const dx of [-0.35, 0.35]) box(top, x + dx, 0.174, 0.188, 0.028, 0.045, 2.957, panel)
  }
  for (const z of [-1.133, 0.072]) {
    const unit = group(top, 2.319, 0, z)
    box(unit, 0, 0.113, 0, 1.528, 0.108, 0.854, frame)
    box(unit, 0, 0.329, 0, 1.451, 0.371, 0.763, panel, 0.012)
    for (const side of [-1, 1]) {
      box(unit, 0, 0.331, side * 0.384, 1.332, 0.242, 0.018, frame)
      for (let i = 0; i < 7; i++)
        box(unit, 0, 0.228 + 0.033 * i, side * 0.395, 1.329, 0.013, 0.019, pewter)
    }
    for (const x of [-0.351, 0.351]) {
      cyl(unit, x, 0.517, 0, 0.274, 0.039, frame, 28)
      cyl(unit, x, 0.537, 0, 0.24, 0.015, recess, 28)
      for (let i = 0; i < 4; i++)
        box(unit, x, 0.546, 0, 0.424, 0.016, 0.052, pewter).rotation.y = (i * Math.PI) / 4
      cyl(unit, x, 0.553, 0, 0.044, 0.025, aluminium)
      for (let i = -5; i <= 5; i++)
        box(unit, x, 0.568, 0.04 * i, 2 * Math.sqrt(0.0625 - 0.0016 * i * i), 0.006, 0.006, graphite)
    }
  }
  for (const x of [1.972, 2.642]) {
    box(top, x, 0.176, 1.007, 0.361, 0.255, 1.047, aluminium)
    for (let i = 0; i < 4; i++) box(top, x, 0.304, 0.626 + 0.231 * i, 0.376, 0.024, 0.024, pewter)
    box(top, x, 0.143, 1.516, 0.366, 0.181, 0.056, frame)
  }
  const light = new THREE.MeshStandardMaterial({
    color: 0xf5fcff,
    emissive: 0xf1f9ff,
    emissiveIntensity: 1.9,
  })
  for (const z of [-0.94, 0.09, 1.11, 2.18]) {
    box(p, 0, 1.983, z, 6.15, 0.058, 0.098, frame)
    box(p, 0, 1.946, z, 6.12, 0.02, 0.065, light)
    for (const x of [-2.996, 0, 2.996]) box(p, x, 2.04, z, 0.028, 0.068, 0.031, pewter)
  }
}

/** Independent shell makes the cutaway reversible and seekable. */
export function factory(parent: Group) {
  const shell = group(parent)
  shell.userData.dynamic = true
  shell.userData.shell = true
  front(shell)
  roof(shell)
  envelope(parent)
  process(parent)
  const run = bottling(parent)
  combineSteel(parent)
  run(0)
  return (_time: number, story: number) => {
    shell.visible = story < 15 || story >= 25
    run(story)
  }
}
