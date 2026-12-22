import { walkableWarehouse, walkableShop } from './places.ts'
import * as THREE from 'three'
import { box, cyl, group, label, logo, rod } from './kit.ts'
import type { Parent } from './kit.ts'

// One unit is four metres. All three buildings face the positive Z axis.
const steel = '#39464a',
  black = '#1e292d',
  silver = '#aeb7b7',
  zinc = '#828e90'
const limestone = '#dedcd3',
  chalk = '#f3f1e9',
  ash = '#a49e93',
  cedar = '#a2734c'
const amber = '#d79b32',
  safety = '#e8be57',
  glass = '#375560'
const halfTurn = Math.PI,
  rightAngle = halfTurn / 2

function randomSequence(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

// Low contrast aggregate, small patches of staining and rain streaks along panel joints.
function finish(base: string, roof = false) {
  const rand = randomSequence(398)
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = base
  g.fillRect(0, 0, 512, 512)
  for (let j = 0; j < 340; j++) {
    const u = rand() * 512,
      v = rand() * 512,
      r = rand() * 55 + 4
    const stain = g.createRadialGradient(u, v, 0, u, v, r)
    stain.addColorStop(0, rand() > 0.42 ? '#4a40390b' : '#ffffff15')
    stain.addColorStop(1, '#66514300')
    g.fillStyle = stain
    g.fillRect(u - r, v - r, 2 * r, 2 * r)
  }
  if (!roof)
    for (let j = 0; j < 120; j++) {
      g.fillStyle = '#34322706'
      g.fillRect(Math.floor(rand() * 9) * 64 + rand() * 11 - 5, 0, rand() * 7 + 1, rand() ** 4 * 360)
    }
  const data = g.getImageData(0, 0, 512, 512)
  for (let k = 0; k < data.data.length; k += 4) {
    const d = (rand() - 0.5) * 27
    for (let j = 0; j < 3; j++) data.data[k + j] += d
  }
  g.putImageData(data, 0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })
}

// Blue sky, an uneven treeline and a ceiling shadow reflected in the glass.
// One texture runs behind the entire curtain wall, spanning all the mullions.
function glazing() {
  const rand = randomSequence(782)
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 144
  const ctx = c.getContext('2d')!
  const sky = ctx.createLinearGradient(0, 0, 0, c.height)
  for (const [pos, col] of [
    [0, '#243940'],
    [0.16, '#466577'],
    [0.65, '#86a3ae'],
    [0.78, '#a5b6ba'],
    [1, '#596e70'],
  ] as const)
    sky.addColorStop(pos, col)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, c.width, c.height)
  for (let i = 0; i < 60; i++) {
    const x = rand() * 780
    const y = 115 - 22 * (Math.sin(0.03 * x) + Math.cos(0.08 * x)) * rand()
    ctx.fillStyle = i % 2 ? '#1f3438ad' : '#33464398'
    for (let j = 0; j < 80; j++) {
      ctx.beginPath()
      ctx.arc(x + (rand() - 0.5) * 37, y + rand() * 65, 2 + rand() * 6, 0, 2 * Math.PI)
      ctx.fill()
    }
  }
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#aec2c619' : '#19262938'
    ctx.fillRect(i * 48, 0, 48, 144)
    ctx.fillStyle = '#13303b75'
    ctx.fillRect(i * 48, 0, 48, rand() * 21 + 3)
    if (i % 4 === 0) {
      ctx.fillStyle = '#f7c87b82'
      ctx.fillRect(i * 48 + 8, 23, 30, 2)
    }
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return new THREE.MeshStandardMaterial({ map, color: '#c3d3dd', roughness: 0.22, metalness: 0.1 })
}

function curtain(p: Parent, width: number, h: number, count: number, material: THREE.Material) {
  box(p, 0, h / 2, 0, width, h, 0.035, material)
  for (let i = 0; i <= count; i++)
    box(p, width * (i / count - 0.5), h / 2, 0.027, 0.017, h, 0.036, black)
  for (const y of [0.015, h * 0.78, h - 0.015]) box(p, 0, y, 0.022, width, 0.023, 0.024, steel)
}

// A narrow planted trough with fans of lanceolate leaves.
function planter(p: Parent, length: number) {
  box(p, 0, 0.077, 0, length, 0.154, 0.278, '#b9b6a9')
  box(p, 0, 0.156, 0, length - 0.04, 0.008, 0.237, '#4b463a')
  const rand = randomSequence(Math.round(length * 217))
  for (let i = 0; i < Math.floor(length * 7); i++) {
    const start = (i + 0.5) / Math.floor(length * 7) - 0.5
    const plant = group(p, start * length, 0.16, (rand() - 0.5) * 0.123)
    for (let j = 0; j < 10; j++) {
      const cluster = group(plant)
      cluster.rotation.y = j * 2.399
      const h = 0.072 + rand() * 0.161
      const blade = cyl(
        cluster,
        0.035,
        h * 0.365,
        0,
        0.023,
        h,
        ['#55683f', '#7b874d', '#3e573a', '#738451'][j % 4],
        4,
        0.001,
      )
      blade.rotation.z = -(0.18 + rand() * 0.98)
      blade.scale.z = 0.38
    }
  }
}

// Fan deck, insulated supply pipe and side intake grille of a roof condenser.
function chiller(p: Parent) {
  for (const x of [-0.221, 0.221]) box(p, x, 0.026, 0, 0.05, 0.052, 0.4, steel)
  box(p, 0, 0.16, 0, 0.639, 0.222, 0.366, '#b1b5b1')
  box(p, 0, 0.27, 0, 0.646, 0.018, 0.371, limestone)
  box(p, 0, 0.166, 0.185, 0.574, 0.156, 0.01, steel)
  for (let i = 0; i < 6; i++) box(p, 0, 0.108 + i * 0.023, 0.197, 0.574, 0.01, 0.017, zinc)
  for (const x of [-0.151, 0.151]) {
    cyl(p, x, 0.285, 0, 0.127, 0.018, zinc, 20)
    cyl(p, x, 0.295, 0, 0.111, 0.008, black, 20)
    for (let j = 0; j < 5; j++)
      box(p, x, 0.299, 0, 0.204, 0.006, 0.009, '#647477').rotation.y = (j * Math.PI) / 5
    cyl(p, x, 0.305, 0, 0.026, 0.012, silver, 12)
  }
  for (const z of [-0.07, 0.02]) {
    rod(p, [0.31, 0.14, z], [0.446, 0.14, z], 0.024, silver)
    rod(p, [0.446, 0.14, z], [0.446, 0, z], 0.024, silver)
  }
}

function pallet(p: Parent, x: number, z: number, layers = 4) {
  const load = group(p, x, 0, z)
  for (const dx of [-0.125, 0, 0.125]) box(load, dx, 0.016, 0, 0.032, 0.032, 0.243, '#986a47')
  box(load, 0, 0.036, 0, 0.3, 0.012, 0.25, '#cdac7e')
  for (let j = 0; j < layers; j++) {
    const y = 0.078 + j * 0.073
    for (const dx of [-0.074, 0.074])
      for (const dz of [-0.061, 0.061]) {
        box(load, dx, y, dz, 0.145, 0.071, 0.12, j % 2 ? '#b98b5a' : '#c59566')
        box(load, dx, y, dz + 0.061, 0.04, 0.035, 0.002, '#eee0c3')
      }
  }
  for (const dx of [-0.055, 0.055])
    box(load, dx, 0.043 + layers * 0.0365, 0, 0.008, layers * 0.073 + 0.004, 0.245, '#455751')
}

// Standard counterbalanced forklift. The mast faces +x and the two tines fit a pallet.
function forklift(p: Parent) {
  box(p, -0.027, 0.133, 0, 0.53, 0.14, 0.257, '#d6992a', 0.028)
  box(p, -0.208, 0.196, 0, 0.176, 0.152, 0.27, '#cf8d1f', 0.027)
  box(p, -0.298, 0.187, 0, 0.009, 0.073, 0.214, black)
  for (let i = 0; i < 4; i++) box(p, -0.304, 0.166 + i * 0.014, 0, 0.006, 0.005, 0.203, steel)
  box(p, -0.027, 0.09, 0, 0.483, 0.043, 0.264, steel)
  for (const side of [-1, 1]) {
    for (const x of [-0.186, 0.167]) {
      const r = x > 0 ? 0.083 : 0.065
      const z = side * 0.123
      cyl(p, x, r, z, r, 0.068, '#1e2325', 20).rotation.x = rightAngle
      cyl(p, x, r, z + side * 0.036, r * 0.51, 0.015, '#8b969b', 16).rotation.x = rightAngle
      cyl(p, x, r, z + side * 0.044, r * 0.26, 0.012, steel, 12).rotation.x = rightAngle
      rod(p, [x, 0.157, side * 0.124], [x * 0.79, 0.526, side * 0.115], 0.011, steel)
    }
    box(p, 0.256, 0.29, side * 0.09, 0.034, 0.58, 0.032, steel)
    box(p, 0.278, 0.25, side * 0.09, 0.012, 0.491, 0.02, silver)
    box(p, 0.427, 0.029, side * 0.067, 0.293, 0.013, 0.028, steel)
    box(p, 0.293, 0.098, side * 0.067, 0.021, 0.147, 0.028, steel)
    box(p, -0.026, 0.526, side * 0.124, 0.37, 0.017, 0.022, black)
  }
  for (let i = 0; i < 6; i++) box(p, -0.203 + i * 0.068, 0.527, 0, 0.032, 0.015, 0.233, steel)
  box(p, 0.256, 0.564, 0, 0.034, 0.036, 0.218, steel)
  box(p, 0.263, 0.135, 0, 0.053, 0.047, 0.251, black)
  box(p, -0.033, 0.225, 0, 0.133, 0.032, 0.157, black, 0.01)
  box(p, -0.096, 0.281, 0, 0.027, 0.123, 0.151, black, 0.01).rotation.z = 0.102
  rod(p, [0.168, 0.186, 0], [0.112, 0.317, 0], 0.015, steel)
  cyl(p, 0.108, 0.328, 0, 0.048, 0.012, black, 12).rotation.z = 0.39
  cyl(p, -0.151, 0.552, 0.061, 0.024, 0.038, '#e68428', 10, 0.017)
}

function dock(p: Parent, index: number, open = false) {
  const floor = index === 3 ? 0 : 0.267
  const opening = 0.88
  if (!open) box(p, 0, 0.137, 0, 0.984, 0.272, 0.182, '#7a7870')
  if (!open) box(p, 0, floor + 0.447, 0.093, 0.885, 0.892, 0.033, '#172025')
  for (const side of [-1, 1]) {
    box(p, side * 0.432, floor + 0.459, 0.143, 0.068, 0.923, 0.168, '#2e3538')
    box(p, side * 0.428, floor + 0.444, 0.23, 0.01, 0.862, 0.008, '#ced4c9')
    if (floor) {
      box(p, side * 0.339, 0.167, 0.173, 0.089, 0.185, 0.064, '#26292a')
      box(p, side * 0.339, 0.206, 0.207, 0.081, 0.026, 0.006, amber)
    }
    cyl(p, side * 0.472, 0.136, 0.32, 0.022, 0.272, safety, 10)
    cyl(p, side * 0.472, 0.176, 0.32, 0.023, 0.061, steel, 10)
    box(p, side * 0.454, 0.003, 1.388, 0.024, 0.005, 1.735, '#f2e5ba')
  }
  const rows = index === 1 ? 8 : index === 2 ? 5 : 1
  for (let k = 0; k < rows; k++) {
    const y = floor + opening - (k + 0.5) * 0.11
    box(p, 0, y, 0.123, 0.806, 0.107, 0.029, k % 2 ? '#abaea9' : '#b6bcb9')
    if (k === 4)
      for (const x of [-0.256, 0, 0.256]) box(p, x, y, 0.141, 0.18, 0.062, 0.009, glass, 0.004)
  }
  box(p, 0, floor + 0.894, 0.153, 0.939, 0.091, 0.201, steel)
  box(p, 0, 1.357, 0.061, 0.336, 0.155, 0.059, '#485959')
  label(p, 0, 1.361, 0.094, 0.151, 0.119, '0' + index, chalk)
  box(p, 0, 1.477, 0.089, 0.194, 0.03, 0.08, steel)
  box(p, 0, 1.465, 0.106, 0.161, 0.018, 0.046, '#faefcf')
  if (floor) box(p, 0, 0.255, 0.16, 0.573, 0.034, 0.186, steel)
}

export function warehouse(parent: THREE.Group, flight = false) {
  box(parent, 0, 0.009, 0, 5, 0.018, 6.8, finish('#a5a39d', true))
  const p = group(parent, 0, 0.018, 0)
  for (let i = -2; i <= 2; i++) box(p, i, 0.001, 2.171, 0.008, 0.002, 2.457, '#817f79')
  for (const z of [1.483, 2.487]) box(p, 0, 0.001, z, 4.99, 0.002, 0.006, '#817f79')
  const z = -1.2
  if (flight) walkableWarehouse(p)
  else box(p, -0.05, 1.113, z, 4.892, 2.226, 4.26, finish('#cecdc4'))
  // Precast vertical panels, horizontal reveal and a continuous clerestory strip.
  const panes = glazing()
  for (const s of [-1, 1]) {
    const face = group(p, -0.05, 0, z + s * 2.13)
    if (s < 0) face.rotation.y = halfTurn
    if (!flight || s < 0) box(face, 0, 0.115, 0, 4.898, 0.23, 0.03, '#878983')
    for (let i = 1; i < 8; i++)
      if (!flight || s < 0 || i !== 5)
        box(face, 4.9 * (i / 8 - 0.5), 1.108, 0.004, 0.013, 2.206, 0.009, '#999c95')
    curtain(group(face, 0, 1.702, 0.02), 4.858, 0.289, 16, panes)
    box(face, 0, 1.656, 0.031, 4.898, 0.066, 0.074, '#475b56')
    const side = group(p, s > 0 ? 2.4 : -2.478, 0, z)
    side.rotation.y = s * rightAngle
    if (s < 0) {
      // Shared wall to the bottling hall, with a roll door on the transfer axis.
      box(side, 0.78, 0.45, 0.018, 0.9, 0.9, 0.008, steel)
      continue
    }
    for (let i = -3; i <= 3; i++) box(side, i * 0.53, 1.093, 0.018, 0.024, 2.182, 0.044, '#a5a8a3')
    curtain(group(side, 0, 1.702, 0.02), 4.171, 0.289, 13, panes)
    box(side, 0, 0.114, 0.007, 4.24, 0.228, 0.038, ash)
    for (const x of [-1.957, 1.935]) {
      cyl(side, x, 1.1, 0.048, 0.023, 2.2, silver, 8)
      for (let i = 0; i < 4; i++) cyl(side, x, 0.229 + i * 0.523, 0.048, 0.027, 0.022, zinc, 8)
    }
  }
  for (const [i, x] of [-1.77, -0.46, 0.85].entries())
    dock(group(p, x, 0, 0.93), i + 1, flight && i === 2)
  box(p, 1.932, 0.3, 0.956, 0.343, 0.6, 0.055, black)
  box(p, 1.932, 0.291, 0.986, 0.311, 0.574, 0.013, '#687b76')
  box(p, 1.932, 0.417, 0.998, 0.201, 0.159, 0.014, glass)
  box(p, 1.932, 0.669, 1.097, 0.559, 0.041, 0.38, steel)
  for (let i = 0; i < 8; i++) box(p, 1.927, 0.006, 1.437 + i * 0.237, 0.565, 0.007, 0.037, limestone)
  if (!flight) {
    for (let i = 0; i < 4; i++) pallet(p, -1.109, 1.283 + i * 0.329, i === 3 ? 2 : 5)
    for (let i = 0; i < 2; i++) pallet(p, 0.635 + i * 0.347, 1.336, 4)
    const lift = group(p, 0.66, 0, 2.45)
    lift.rotation.y = halfTurn + 0.264
    forklift(lift)
    pallet(p, -0.007, 2.63, 4)
  }
  // Standing seam deck, translucent rooflights and service plant.
  const roof = group(p, -0.037, 2.223, z)
  box(roof, 0, 0.025, 0, 4.924, 0.05, 4.306, finish('#bdc3c2', true))
  for (let i = -17; i <= 17; i++) box(roof, i * 0.138, 0.059, 0, 0.011, 0.022, 4.24, '#9da9a9')
  for (const s of [-1, 1]) {
    box(roof, 0, 0.06, s * 2.138, 4.921, 0.149, 0.055, '#899696')
    box(roof, s * 2.426, 0.06, 0, 0.062, 0.149, 4.245, zinc)
    const light = group(roof, s * 1.14, 0.065, 0.374)
    box(light, 0, 0.032, 0, 0.546, 0.064, 2.566, zinc)
    box(light, 0, 0.081, 0, 0.502, 0.035, 2.512, '#d3e0de')
    for (let k = -3; k <= 3; k++) box(light, 0, 0.103, k * 0.409, 0.524, 0.02, 0.017, '#889895')
  }
  for (const x of [-1.27, -0.413, 0.444]) chiller(group(roof, x, 0.062, -1.523))
  box(roof, -0.292, 0.162, -1.85, 2.785, 0.146, 0.146, silver)
}

function bistroSet(p: Parent) {
  cyl(p, 0, 0.012, 0, 0.09, 0.021, steel, 16)
  cyl(p, 0, 0.098, 0, 0.013, 0.18, steel, 10)
  cyl(p, 0, 0.184, 0, 0.123, 0.014, '#b28254', 20)
  for (const s of [-1, 1]) {
    const chair = group(p, s * 0.197, 0, 0)
    chair.rotation.y = s * (rightAngle + 0.18)
    for (const x of [-0.049, 0.049]) {
      for (const z of [-0.045, 0.045]) {
        rod(chair, [x * 1.15, 0, z * 1.12], [x, 0.112, z], 0.006, steel, 6)
      }
      rod(chair, [x, 0.107, 0.042], [x, 0.212, 0.061], 0.006, steel, 6)
    }
    box(chair, 0, 0.111, 0, 0.123, 0.014, 0.113, '#a97750')
    for (const h of [0.169, 0.2]) box(chair, 0, h, 0.057, 0.129, 0.023, 0.013, '#a97750')
  }
  for (const x of [-0.066, 0.063]) {
    cyl(p, x, 0.218, 0.028, 0.013, 0.051, x < 0 ? amber : '#a65a32', 10, 0.017)
    cyl(p, x, 0.244, 0.028, 0.018, 0.004, chalk, 10)
  }
}

export function shop(parent: THREE.Group, flight = false) {
  box(parent, 0, 0.023, 0, 4.793, 0.046, 3.591, ash)
  const p = group(parent, 0, 0.06, 0)
  for (let i = 0; i < 32; i++)
    box(
      p,
      0,
      -0.008,
      (i - 15.5) * 0.111,
      4.773,
      0.016,
      0.108,
      ['#a98364', '#ac8965', '#ad8866', '#b28f70'][i % 4],
    )
  const glazingMat = glazing()
  // Stone shell and cedar battens flanking an open pass-through.
  if (flight) walkableShop(p)
  else box(p, 0, 0.522, -0.712, 4.187, 1.044, 1.751, finish('#d4c8b6'))
  for (const side of [-1, 1]) {
    const wall = group(p, 2.097 * side, 0.052, -0.636)
    wall.rotation.y = rightAngle * side
    curtain(wall, 1.377, 0.799, 4, glazingMat)
    if (!flight || side < 0) curtain(group(p, side * 1.448, 0.026, 0.178), 0.879, 0.834, 3, glazingMat)
    for (let j = 0; j < 6; j++)
      box(p, side * (1.916 + j * 0.037), 0.495, 0.213, 0.022, 0.99, 0.122, cedar)
    for (let j = 0; j < 4; j++)
      box(p, side * (0.888 + j * 0.037), 0.495, 0.213, 0.022, 0.99, 0.122, cedar)
  }
  if (!flight) box(p, 0, 0.498, 0.188, 1.735, 0.858, 0.04, '#313431')
  if (!flight)
    for (let j = 0; j < 12; j++) box(p, 0, 0.285 + j * 0.039, 0.218, 1.736, 0.027, 0.013, '#514436')
  box(p, 0, 0.128, 0.354, 1.768, 0.256, 0.36, '#81624a')
  for (let i = 0; i < 40; i++) box(p, (i - 19.5) * 0.044, 0.127, 0.542, 0.031, 0.239, 0.034, '#c39b70')
  box(p, 0, 0.262, 0.353, 1.834, 0.029, 0.477, '#e2ddd1')
  for (const x of [-0.686, 0, 0.686]) {
    cyl(p, x, 0.75, 0.411, 0.005, 0.323, black, 6)
    cyl(p, x, 0.58, 0.411, 0.074, 0.085, '#b98559', 16, 0.026)
    cyl(p, x, 0.533, 0.411, 0.068, 0.009, '#ffe8b3', 12)
  }
  if (!flight)
    for (const x of [-0.511, 0.512]) {
      box(p, x, 0.506, 0.243, 0.335, 0.346, 0.032, black)
      for (let i = 0; i < 6; i++)
        box(p, x, 0.39 + i * 0.044, 0.261, i % 2 ? 0.213 : 0.268, 0.008, 0.004, limestone)
    }
  // Ice well, bottle display and cashier terminal.
  for (const x of [-0.46, 0.541]) {
    box(p, x, 0.298, 0.423, 0.364, 0.045, 0.123, '#6b5040')
    for (let j = 0; j < 8; j++) {
      const dx = x + (j - 3.5) * 0.041
      cyl(p, dx, 0.343, 0.435, 0.016, 0.064, j % 2 ? '#cf7335' : '#d99f41', 8)
      cyl(p, dx, 0.38, 0.435, 0.011, 0.02, chalk, 8)
    }
  }
  box(p, 0.07, 0.313, 0.428, 0.025, 0.079, 0.022, steel)
  box(p, 0.07, 0.36, 0.431, 0.119, 0.079, 0.019, black, 0.005).rotation.x = -0.273
  // Deep eaves and a shallow standing seam roof with a warm timber soffit.
  box(p, 0, 0.931, -0.546, 4.577, 0.064, 2.375, cedar)
  box(p, 0, 1.047, -0.546, 4.613, 0.179, 2.396, steel)
  box(p, 0, 1.138, -0.546, 4.55, 0.028, 2.351, finish('#7d8380', true))
  for (let i = -17; i <= 17; i++) box(p, i * 0.131, 1.162, -0.546, 0.011, 0.027, 2.336, '#596567')
  for (const s of [-1, 1]) box(p, 0, 1.16, -0.546 + s * 1.177, 4.621, 0.038, 0.024, black)
  chiller(group(p, -1.489, 1.173, -1.282))
  for (const x of [-0.65, -0.239]) {
    cyl(p, x, 1.239, -1.295, 0.078, 0.18, zinc, 16)
    cyl(p, x, 1.329, -1.295, 0.123, 0.053, silver, 16, 0.074)
  }
  box(p, 0, 1.115, 0.666, 1.706, 0.387, 0.098, '#604933')
  label(p, 0, 1.12, 0.719, 1.304, 0.264, 'Sunrise', '#fff1cd')

  // Retractable linen shades on thin freestanding steel rails.
  for (const side of [-1, 1]) {
    const cover = group(p, 1.487 * side, 0.876, 1.02)
    cover.rotation.x = 0.128
    box(cover, 0, 0, 0, 1.422, 0.017, 1.093, '#dfc9a2')
    for (let i = -3; i <= 3; i++) box(cover, i * 0.202, 0.011, 0, 0.013, 0.007, 1.087, '#c1ab8c')
    for (const dx of [-0.721, 0.721]) {
      box(p, 1.487 * side + dx, 0.4, 1.566, 0.035, 0.8, 0.035, steel)
      box(cover, dx, 0, 0, 0.035, 0.043, 1.152, steel)
    }
    box(p, 1.487 * side, 0.785, 1.568, 1.48, 0.044, 0.039, black)
  }
  for (const x of [-1.687, -0.762, 1.515]) bistroSet(group(p, x, 0, 1.04))
  for (const x of [-1.533, 1.525]) planter(group(p, x, 0, 1.605), 1.229)
}

function photovoltaic(p: Parent) {
  const array = group(p, 0, 0.118, 0)
  array.rotation.x = 0.204
  for (let col = 0; col < 7; col++) {
    const m = group(array, (col - 3) * 0.272, 0, 0)
    box(m, 0, 0, 0, 0.269, 0.023, 0.512, silver)
    box(m, 0, 0.014, 0, 0.257, 0.007, 0.499, '#253e54')
    for (let k = 1; k <= 2; k++) box(m, (k - 1.5) * 0.086, 0.019, 0, 0.002, 0.002, 0.497, '#738599')
    for (let k = -2; k <= 2; k++) box(m, 0, 0.019, k * 0.084, 0.258, 0.002, 0.002, '#738599')
  }
  for (const x of [-0.764, 0.764]) box(p, x, 0.08, -0.199, 0.035, 0.16, 0.035, zinc)
}

export function office(parent: THREE.Group, walkable = false) {
  if (walkable) return openOffice(parent)
  box(parent, 0, 0.03, 0, 5.287, 0.06, 3.592, finish('#c6c1b4', true))
  const p = group(parent, 0, 0.06, 0)
  const windows = glazing()
  const facade = finish('#e5e4dd')
  // Continuous strip glazing and flush aluminium flashings on both storeys.
  for (let floor = 0; floor < 2; floor++) {
    const level = group(p, 0, 0.948 * floor, -0.302)
    box(level, 0, 0.464, 0, 4.773, 0.928, 2.379, black)
    for (const side of [-1, 1]) {
      const ends = group(level, 2.39 * side, 0, 0)
      ends.rotation.y = side * rightAngle
      curtain(ends, 2.36, 0.88, 7, windows)
      const face = group(level, 0, 0, side * 1.191)
      if (side < 0) face.rotation.y = halfTurn
      curtain(face, 4.778, 0.88, 14, windows)
      // Angled bronze fins on the east and west elevations.
      for (let i = -8; i <= 8; i++)
        box(
          ends,
          i * 0.131,
          0.445,
          0.102,
          0.024,
          0.884,
          0.151,
          i % 4 === 0 ? '#997553' : '#ba9163',
        ).rotation.y = -0.44
    }
    box(level, 0, 0.884, 0, 5.112, 0.058, 2.681, steel)
    box(level, 0, 0.951, 0, 5.196, 0.099, 2.754, facade)
  }
  const stair = group(p, 1.301, 0, 1.024)
  box(stair, 0, 1.069, 0, 1.664, 2.138, 0.41, facade)
  for (const y of [0.312, 0.893, 1.982]) box(stair, 0, y, 0.206, 1.652, 0.009, 0.005, '#c1bfb7')
  logo(stair, 0, 1.573, 0.212, 0.288)
  label(stair, 0, 1.281, 0.214, 1.059, 0.09, 'RESEARCH   +   DEVELOPMENT', steel)
  for (let i = 0; i < 7; i++) box(stair, (i - 3) * 0.203, 0.557, 0.213, 0.156, 0.313, 0.016, glass)
  // The west wing is shaded by a second skin of hardwood blades.
  for (let i = 0; i < 17; i++)
    box(
      p,
      -2.286 + i * 0.103,
      1.402,
      1.064,
      0.032,
      0.821,
      0.206,
      ['#987550', '#b28960', '#ad7954'][i % 3],
    ).rotation.y = 0.377
  for (const y of [0.264, 0.568, 0.766]) box(p, -1.448, y, 0.998, 1.761, 0.025, 0.151, '#73827e')
  // Recessed lobby, glazed sliding doors and cantilevered entrance canopy.
  box(p, 0, 0.317, 0.964, 0.795, 0.636, 0.102, black)
  for (const x of [-0.177, 0.177]) {
    box(p, x, 0.307, 1.022, 0.33, 0.591, 0.026, glass)
    box(p, x, 0.286, 1.041, 0.33, 0.015, 0.011, '#bbc5c2')
  }
  box(p, 0, 0.7, 1.211, 1.139, 0.054, 0.871, steel)
  box(p, 0, 0.671, 1.21, 1.105, 0.018, 0.825, cedar)
  for (const x of [-0.456, 0.456]) rod(p, [x, 0.727, 1.564], [x, 0.939, 1.034], 0.007, zinc)
  for (const x of [-1.502, 1.487]) planter(group(p, x, 0, 1.421), 1.671)
  serviceRoof(group(p, 0, 1.951, -0.302))
}

// Recessed service roof and south-facing PV array.
function serviceRoof(top: THREE.Group) {
  box(top, 0, 0.015, 0, 5.037, 0.03, 2.595, finish('#acaeaa', true))
  for (const s of [-1, 1]) {
    box(top, s * 2.553, 0.055, 0, 0.071, 0.141, 2.735, limestone)
    box(top, 0, 0.055, s * 1.329, 5.182, 0.14, 0.081, limestone)
    box(top, s * 2.553, 0.132, 0, 0.081, 0.014, 2.736, zinc)
    box(top, 0, 0.132, s * 1.329, 5.183, 0.014, 0.085, zinc)
  }
  for (const z of [-0.784, -0.037, 0.697]) photovoltaic(group(top, -1.163, 0.03, z))
  for (const x of [0.589, 1.419]) chiller(group(top, x, 0.03, -0.784))
  box(top, 1.111, 0.109, -1.078, 1.793, 0.138, 0.148, zinc)
  box(top, 1.36, 0.088, 0.528, 1.547, 0.124, 0.74, zinc)
  for (let i = -2; i <= 2; i++) box(top, 1.36 + i * 0.301, 0.154, 0.528, 0.281, 0.034, 0.69, '#93acb2')
}

// The detailed ground floor is attached separately in the real-time scene.
// These dimensions follow its 15.08 by 9.42 metre footprint at 0.305 units/m.
function openOffice(parent: THREE.Group) {
  const p = group(parent, 0.0115, 0, -0.3)
  const glazing = new THREE.MeshStandardMaterial({
    color: '#739daa',
    transparent: true,
    depthWrite: false,
    opacity: 0.078,
    roughness: 0.17,
  })
  box(p, 0, 0.029, 0, 5.21, 0.058, 3.42, finish('#c6c1b4', true))
  box(p, 0, 0.071, 0, 4.74, 0.026, 2.953, steel)
  // Narrow spandrels and glazing outside the existing blinds and frames.
  for (const side of [-1, 1]) {
    box(p, 0, 0.177, side * 1.449, 4.65, 0.196, 0.023, limestone)
    box(p, 0, 0.281, side * 1.451, 4.659, 0.023, 0.037, steel)
    box(p, 0, 0.622, side * 1.442, 4.61, 0.663, 0.005, glazing)
    box(p, 0, 0.969, side * 1.455, 4.69, 0.052, 0.06, steel)
    for (const end of [-1, 1]) box(p, side * 2.304, 0.533, end * 1.424, 0.071, 0.922, 0.079, steel)
    // Architectural fins on the lower east face and both upper ends.
    for (let i = -9; i <= 9; i++) {
      if (side === 1)
        box(p, 2.36, 0.533, i * 0.145, 0.119, 0.89, 0.022, i % 3 ? cedar : '#b08b62').rotation.y = 0.33
      if (side === 1 && i >= 5) continue // Leave the landing clear.
      box(p, side * 2.356, 1.51, i * 0.145, 0.116, 0.861, 0.023, i % 3 ? '#b7956b' : cedar).rotation.y =
        0.33
    }
  }

  // The fascia wraps the slab without closing off the rooms below.
  for (const y of [1.027, 1.983]) {
    box(p, 0, y, 0, 4.95, 0.067, 3.089, limestone)
    for (const side of [-1, 1]) {
      box(p, 0, y - 0.041, side * 1.485, 4.85, 0.025, 0.058, steel)
      box(p, side * 2.39, y - 0.041, 0, 0.068, 0.025, 2.917, steel)
    }
  }
  const roof = group(p, 0, 2.017, 0)
  roof.scale.z = 1.145
  serviceRoof(roof)

  // Front canopy and two sliding glass leaves parked beside the aisle.
  const west = group(p, -2.326, 0.085, 0)
  west.rotation.y = -rightAngle
  for (const side of [-1, 1]) {
    box(west, side * 0.886, 0.448, 0, 1.108, 0.906, 0.022, limestone)
    box(west, side * 0.345, 0.385, 0.019, 0.023, 0.771, 0.037, black)
    box(west, side * 0.514, 0.38, 0.046, 0.329, 0.743, 0.011, glazing)
    for (const y of [0.021, 0.756]) box(west, side * 0.514, y, 0.046, 0.328, 0.025, 0.023, steel)
    box(west, side * 0.514, 0.305, 0.054, 0.324, 0.022, 0.003, silver)
    box(west, side * 0.36, 0.38, 0.043, 0.013, 0.72, 0.023, black)
    rod(west, [side * 0.377, 0.245, 0.069], [side * 0.377, 0.415, 0.069], 0.006, steel, 6)
    for (let i = 0; i < 6; i++)
      box(west, side * (1.03 + 0.063 * i), 0.442, 0.043, 0.026, 0.864, 0.071, cedar)
    rod(west, [side * 0.491, 0.797, 0.479], [side * 0.491, 0.917, 0.048], 0.006, steel)
    planter(group(west, side * 0.983, -0.025, 0.182), 0.61)
  }
  box(west, 0, 0.783, 0.264, 1.205, 0.042, 0.56, steel)
  box(west, 0, 0.757, 0.264, 1.153, 0.012, 0.52, cedar)
  box(west, 0, 0.744, 0.423, 0.723, 0.012, 0.026, chalk)
  box(west, 0, -0.014, 0.239, 0.739, 0.027, 0.49, ash)
  logo(west, -0.803, 0.503, 0.015, 0.113)
  label(west, -0.803, 0.397, 0.015, 0.354, 0.045, 'BEVERAGES', steel)
  label(west, 0.784, 0.482, 0.015, 0.423, 0.09, 'OFFICE', steel)

  // The same projecting brand panel and bronze sun screen as the campus view.
  box(p, 1.236, 1.514, 1.52, 1.66, 1.039, 0.131, limestone)
  logo(p, 1.236, 1.606, 1.59, 0.284)
  label(p, 1.236, 1.325, 1.59, 0.802, 0.101, 'BEVERAGES', steel)
  for (let i = 0; i < 17; i++)
    box(
      p,
      -2.13 + i * 0.105,
      1.51,
      1.53,
      0.032,
      0.87,
      0.191,
      ['#987550', '#b28960', '#ad7954'][i % 3],
    ).rotation.y = 0.377
  for (const side of [-1, 1]) planter(group(p, side * 1.27, 0.06, 1.586), 1.56)

  const upper = group(p, 0, 1.061, 0)
  for (const side of [-1, 1]) {
    const end = group(upper, side * 2.29, 0, 0)
    end.rotation.y = side * rightAngle
    curtain(end, 2.824, 0.87, 9, glazing)
    const long = group(upper, 0, 0, side * 1.412)
    long.rotation.y = side < 0 ? halfTurn : 0
    curtain(long, 4.577, 0.87, 14, glazing)
  }
  trainingRoom(upper)
  fireStairs(p)
}

// East stairs to the training floor, with stringers and continuous rails.
function fireStairs(p: THREE.Group) {
  const step = 1 / 19
  for (let i = 0; i < 19; i++) {
    box(p, 2.61, 0.049 + (i + 1) * step, -1.273 + i * 0.107, 0.367, 0.023, 0.113, zinc)
  }
  box(p, 2.563, 1.049, 1.023, 0.532, 0.024, 0.621, zinc)
  for (const x of [2.446, 2.784]) {
    const z = -1.32
    for (const i of [0, 6, 12, 19]) {
      const y = 0.048 + i * step
      rod(p, [x, y, z + i * 0.107], [x, y + 0.329, z + i * 0.107], 0.008, steel)
    }
    for (const y of [0.022, 0.208, 0.377]) {
      rod(p, [x, y, z], [x, y + 1, z + 19 * 0.107], y < 0.1 ? 0.023 : 0.009, steel)
      if (x > 2.5) rod(p, [x, y + 1, z + 19 * 0.107], [x, y + 1, 1.326], 0.009, steel)
    }
    box(p, x, 0.524, 1.306, 0.038, 1.048, 0.038, steel)
    rod(p, [x, 1.045, 1.326], [x, 1.377, 1.326], 0.008, steel)
  }
  for (const y of [1.208, 1.377]) rod(p, [2.446, y, 1.326], [2.784, y, 1.326], 0.009, steel)
  box(p, 2.293, 1.45, 1.009, 0.07, 0.782, 0.474, steel)
  box(p, 2.334, 1.441, 1.009, 0.026, 0.751, 0.39, glass)
  box(p, 2.348, 1.354, 0.874, 0.018, 0.145, 0.018, silver)
}

// Lightweight furniture in campus units. The open centre connects the coffee
// counter and casual seating on the west with the induction tables on the east.
function trainingRoom(p: THREE.Group) {
  const timber = '#b99468',
    green = '#326457'
  box(p, 0, 0.005, 0, 4.556, 0.01, 2.805, '#b8b2a4')
  for (const x of [-1.69, -0.62, 0.61, 1.65]) {
    box(p, x, 0.84, 0, 0.047, 0.026, 2.18, steel)
    box(p, x, 0.822, 0, 0.039, 0.012, 2.165, chalk)
  }
  const board = group(p, 2.235, 0.509, -0.292)
  board.rotation.y = -rightAngle
  box(board, 0, 0, 0, 1.38, 0.687, 0.063, steel)
  box(board, 0, 0, 0.036, 1.338, 0.642, 0.014, chalk)
  logo(board, 0, 0.091, 0.047, 0.183)
  label(board, 0, -0.116, 0.047, 0.919, 0.087, 'TEAM INDUCTION', green)
  box(p, 2.157, 0.122, -0.29, 0.223, 0.228, 1.462, timber)
  for (const x of [0.343, 1.145]) {
    for (const z of [-0.736, 0.148]) {
      box(p, x, 0.23, z, 0.345, 0.022, 0.82, timber)
      for (const s of [-1, 1]) {
        box(p, x, 0.118, z + s * 0.349, 0.26, 0.218, 0.022, steel)
        const chair = group(p, x - 0.242, 0.01, z + s * 0.212)
        for (const f of [-1, 1]) box(chair, 0, 0.073, f * 0.052, 0.102, 0.145, 0.012, steel)
        box(chair, 0, 0.15, 0, 0.138, 0.028, 0.141, green, 0.008)
        box(chair, -0.063, 0.211, 0, 0.021, 0.119, 0.139, green, 0.008)
        box(p, x, 0.245, z + s * 0.212, 0.084, 0.006, 0.072, chalk)
      }
    }
  }

  box(p, -2.116, 0.15, 0, 0.285, 0.28, 2.21, '#45635e')
  box(p, -2.113, 0.296, 0, 0.308, 0.025, 2.253, chalk)
  for (let i = -4; i <= 4; i++) box(p, -1.962, 0.151, i * 0.242, 0.025, 0.26, 0.231, timber)
  box(p, -2.077, 0.386, -0.338, 0.145, 0.156, 0.162, steel)
  box(p, -1.998, 0.38, -0.338, 0.017, 0.089, 0.12, black)
  for (const z of [-0.28, 0.16, 0.215, 0.27]) cyl(p, -2.03, 0.334, z, 0.019, 0.049, chalk, 8)
  const lounge = group(p, -1.185, 0.012, 0.109)
  box(lounge, 0, 0.005, 0, 1.155, 0.009, 1.812, '#7a8b83')
  for (const s of [-1, 1]) {
    const sofa = group(lounge, 0, 0, s * 0.628)
    box(sofa, 0, 0.078, 0, 0.85, 0.122, 0.272, '#48696a', 0.018)
    box(sofa, 0, 0.187, s * 0.116, 0.851, 0.174, 0.065, green, 0.024)
    for (const f of [-1, 1])
      box(sofa, f * 0.203, 0.165, -s * 0.023, 0.394, 0.059, 0.204, '#63837c', 0.016)
  }
  cyl(lounge, 0, 0.076, 0, 0.044, 0.142, steel, 10)
  cyl(lounge, 0, 0.144, 0, 0.246, 0.025, timber, 20)
  for (const z of [-0.1, 0, 0.11]) cyl(lounge, 0.072, 0.181, z, 0.021, 0.047, chalk, 8)
}
