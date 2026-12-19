import * as T from 'three'
import { ball, box, cyl, group, label, logo, rod } from './kit.ts'
import { officeViews } from './office-views.ts'
import { staff } from './office-staff.ts'

type Space = T.Group
const maple = '#b89470'
const oak = '#99704c'
const steel = '#999f9d'
const graphite = '#262c2e'
const ivory = '#e1e0d8'
const forest = '#1b5447'
const linen = '#e1d8c5'
const paper = '#f6f5ed'
const deskTop = 0.74
const partition = -0.5

function windowBay(p: Space, w: number) {
  // Offset landscape and skyline behind partially tilted Venetian blinds.
  const sky = box(p, 0, 1.78, -0.41, w, 2.34, 0.035, new T.MeshBasicMaterial({ color: '#deebf5' }))
  sky.castShadow = false
  box(p, 0, 0.327, 0, w, 0.654, 0.14, ivory)
  box(p, 0, 0.652, 0.014, w, 0.048, 0.235, linen)
  box(p, 0, 2.933, 0, w, 0.14, 0.14, ivory)
  for (let i = 0; i < 12; i++) {
    const x = w * ((i + 0.5) / 12 - 0.5)
    const h = 0.52 + 0.41 * Math.cos(x * 7)
    box(p, x, 0.65 + h / 2, -0.33, w / 12 - 0.021, h, 0.07, i % 2 ? '#a7bcc0' : '#94abb3')
    for (let k = 0; k < Math.floor(h / 0.07); k++)
      box(p, x, 0.69 + k * 0.07, -0.29, w / 12 - 0.046, 0.022, 0.02, '#748f96')
    for (let j = 0; j < 4; j++)
      ball(
        p,
        x + 0.1 * j - 0.15,
        0.737 + 0.09 * Math.sin(i + j),
        -0.157,
        0.141,
        0.31,
        0.101,
        j % 2 ? '#68794a' : '#7e925e',
      )
  }
  for (let i = 0; i < 5; i++) box(p, w * (i / 4 - 0.5), 1.76, 0, 0.048, 2.2, 0.12, graphite)
  for (let b = 0; b < 4; b++) {
    const bay = group(p, w * ((b + 0.5) / 4 - 0.5), 0, 0.095)
    const count = b === 1 ? 55 : 75
    for (let j = 0; j < count; j++)
      box(bay, 0, 2.826 - 0.025 * j, 0, w / 4 - 0.036, 0.002, 0.034, ivory).rotation.x = 0.58
    const bottom = 2.826 - 0.025 * count
    box(bay, 0, bottom, 0, w / 4 - 0.036, 0.021, 0.046, '#cbc6b8')
    for (const side of [-1, 1])
      box(bay, side * w * 0.087, (bottom + 2.85) / 2, 0.022, 0.004, 2.85 - bottom, 0.004, '#a8a394')
  }
}

function shell(root: Space) {
  box(root, 0, -0.042, 0, 9.42, 0.08, 11.66, '#5f6060')
  for (let i = -7; i <= 7; i++)
    for (let j = -9; j <= 9; j++) {
      const shade = j < -1 ? ['#878b88', '#828783'] : ['#96918a', '#9b968e']
      box(root, i * 0.625, 0, j * 0.625, 0.624, 0.003, 0.624, shade[(j + i + 16) % 2])
    }
  box(root, 0, 3.09, 0, 9.5, 0.18, 11.72, '#e2e1d8')
  box(root, 0, 1.5, -5.85, 9.42, 3, 0.1, '#d7d5c9')
  box(root, 0, 1.5, 5.85, 9.42, 3, 0.1, ivory)
  for (const side of [-1, 1]) {
    for (const [z, w] of [
      [-3.15, 5.3],
      [2.65, 6.3],
    ]) {
      const window = group(root, 4.65 * side, 0, z)
      window.rotation.y = (-side * Math.PI) / 2
      windowBay(window, w)
    }
    for (const z of [-5.69, -0.5, 5.69]) box(root, 4.521 * side, 1.5, z, 0.253, 3, 0.235, ivory)
  }

  // Meeting room in glass with mullions, manifestation bands and door pulls.
  const glass = new T.MeshStandardMaterial({
    color: '#a0b9bc',
    transparent: true,
    opacity: 0.075,
    side: T.DoubleSide,
    depthWrite: false,
    roughness: 0.14,
  })
  const wall = group(root, 0, 0, partition)
  box(wall, 0, 2.91, 0, 9.32, 0.18, 0.113, graphite)
  box(wall, 0, 0.024, 0, 9.32, 0.048, 0.082, graphite)
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.13
    box(wall, x, 1.44, 0, 0.038, 2.8, 0.074, graphite)
    if (i === 4) continue
    box(wall, x + 0.565, 1.44, 0, 1.11, 2.8, 0.013, glass)
    for (const h of [1.044, 1.127]) box(wall, x + 0.565, h, 0.008, 1.09, 0.015, 0.001, '#d6dad5')
    if (i === -1 || i === 0) {
      const hand = i === -1 ? -1 : 1
      for (const side of [-1, 1]) {
        for (const y of [0.846, 1.28])
          rod(wall, [hand * 0.111, y, 0], [hand * 0.111, y, 0.074 * side], 0.013, graphite)
        cyl(wall, hand * 0.111, 1.06, side * 0.074, 0.014, 0.55, graphite, 12)
      }
    }
  }
  const diffuser = new T.MeshStandardMaterial({
    color: '#fcf7ed',
    emissive: '#fcf7ed',
    emissiveIntensity: 1.35,
  })
  for (const x of [-2.1, 2.1])
    for (const z of [-3.3, 1.7, 4.7]) {
      for (const side of [-1, 1]) cyl(root, x + side * 0.82, 2.914, z, 0.004, 0.17, graphite, 6)
      box(root, x, 2.849, z, 2.07, 0.052, 0.134, graphite)
      box(root, x, 2.821, z, 2.034, 0.009, 0.11, diffuser)
    }
  for (const z of [-4.67, -0.74, 3.42])
    for (const x of [-2.53, 2.53]) {
      box(root, x, 2.99, z, 1.493, 0.03, 0.286, ivory)
      for (let j = -4; j <= 4; j++) box(root, x, 2.973, z + j * 0.027, 1.42, 0.006, 0.016, '#63645e')
    }
}

// Ribbed pot and individually curved leaves. Leaf strips are double-sided
// geometry so the static batch can stay on one material.
function planter(p: Space, x: number, y: number, z: number, h: number) {
  const pot = group(p, x, y, z)
  pot.scale.setScalar(h)
  cyl(pot, 0, 0.139, 0, 0.115, 0.278, '#c8bcab', 22, 0.149)
  cyl(pot, 0, 0.28, 0, 0.143, 0.008, '#514337', 22)
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    const c = Math.cos(a),
      s = Math.sin(a)
    rod(pot, [c * 0.116, 0.013, s * 0.116], [c * 0.149, 0.273, s * 0.149], 0.003, linen, 5)
  }
  for (let i = 0; i < 31; i++) {
    const leaf = group(pot, 0, 0.28, 0)
    leaf.rotation.y = i * 2.39996
    const t = i / 31
    const rise = 0.21 + 0.46 * t
    const span = 0.272 - 0.142 * t + 0.036 * Math.cos(i)
    const shade = ['#54703b', '#386347', '#6a8848', '#295834', '#708341'][i % 5]
    const vertices: number[] = [],
      indices: number[] = []
    for (let k = 0; k <= 8; k++) {
      const u = k / 8
      const w = 0.057 * Math.pow(Math.sin(Math.PI * u), 0.82)
      const x = 0.023 + span * u * u
      const y = rise * (u + 0.285 * Math.sin(Math.PI * u)) - 0.12 * (1 - t) * u * u
      vertices.push(x, y, -w, x, y - w * 0.36, 0, x, y, w)
      for (let n = k * 3 - 3; n < k * 3 - 1 && k > 0; n++)
        indices.push(n, n + 1, n + 3, n + 1, n + 4, n + 3, n, n + 3, n + 1, n + 1, n + 3, n + 4)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setIndex(indices)
    const geo = g.toNonIndexed()
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ color: shade }))
    mesh.castShadow = mesh.receiveShadow = true
    leaf.add(mesh)
  }
}

function display(root: Space, name: keyof typeof officeViews) {
  const {
    center: [x, y, z],
    width: w,
  } = officeViews[name]
  const h = (w * 9) / 16,
    d = name === 'meeting' ? 0.024 : 0.009
  const frame = group(root, x, y, z)
  box(frame, 0, -d * 0.37, -d * 1.38, w + d * 2.5, h + d * 3.11, d * 2.61, '#171d20', d * 0.59)
  box(frame, 0, 0, -d * 2.75, w * 0.63, h * 0.76, d * 2.16, graphite, d * 0.78)
  box(frame, w * 0.468, -h / 2 - d * 0.96, 0.0002, w * 0.0035, 0.001, w * 0.0018, '#abdbd1')
  const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: '#000000' }))
  panel.userData.display = name
  frame.add(panel)
  if (name === 'meeting') {
    // Conference bar with a central lens and side grilles.
    box(frame, 0, -0.823, -0.067, 0.762, 0.067, 0.091, graphite, 0.014)
    cyl(frame, 0, -0.823, -0.016, 0.024, 0.024, '#0c1215', 24).rotation.x = Math.PI / 2
    cyl(frame, 0, -0.823, -0.003, 0.015, 0.003, '#314853', 24).rotation.x = Math.PI / 2
    for (const s of [-1, 1])
      for (let j = 0; j < 33; j++)
        box(frame, (0.089 + j * 0.008) * s, -0.823, -0.021, 0.003, 0.035, 0.002, '#0e1517')
  } else {
    const gap = y - deskTop
    box(frame, 0, -gap + 0.006, -0.048, 0.255, 0.012, 0.197, steel, 0.005)
    box(frame, 0, -gap / 2, -0.076, 0.073, gap, 0.037, steel, 0.004)
    box(frame, 0, -0.069, -0.067, 0.128, 0.168, 0.039, '#505551', 0.009)
    const mount = group(frame, 0, h / 2 + 0.016, -0.014)
    box(mount, 0, 0, 0, 0.075, 0.023, 0.038, '#212728', 0.007)
    cyl(mount, 0, 0, 0.02, 0.008, 0.011, '#384649', 16).rotation.x = Math.PI / 2
    cyl(mount, 0, 0, 0.026, 0.005, 0.001, '#0d181d', 16).rotation.x = Math.PI / 2
  }
  return panel
}

function chair(root: Space, x: number, z: number, yaw: number) {
  const seat = group(root, x, 0, z)
  seat.rotation.y = yaw
  const color = yaw === 0 ? '#434a4d' : '#475854'
  for (let k = 0; k < 5; k++) {
    const foot = group(seat)
    foot.rotation.y = (k * 2 * Math.PI) / 5
    rod(foot, [0, 0.179, 0], [0.302, 0.093, 0], 0.022, graphite)
    cyl(foot, 0.301, 0.07, 0, 0.014, 0.064, steel)
    for (const s of [-1, 1])
      cyl(foot, 0.304, 0.038, s * 0.011, 0.038, 0.017, graphite, 12).rotation.x = Math.PI / 2
  }
  cyl(seat, 0, 0.26, 0, 0.032, 0.313, steel)
  cyl(seat, 0, 0.19, 0, 0.054, 0.134, graphite)
  box(seat, 0, 0.417, 0, 0.482, 0.086, 0.448, color, 0.039)
  box(seat, 0, 0.366, 0, 0.392, 0.037, 0.363, graphite, 0.015)
  const back = group(seat, 0, 0.675, 0.229)
  back.rotation.x = 0.117
  box(back, 0, 0, 0, 0.468, 0.472, 0.067, color, 0.033)
  box(back, 0, -0.193, 0.039, 0.118, 0.246, 0.037, graphite, 0.016)
  for (const s of [-1, 1]) {
    rod(seat, [s * 0.181, 0.354, 0], [s * 0.264, 0.436, 0], 0.013, graphite)
    rod(seat, [s * 0.264, 0.436, 0], [s * 0.264, 0.625, 0], 0.013, graphite)
    box(seat, s * 0.264, 0.632, 0, 0.054, 0.029, 0.23, graphite, 0.012)
    rod(back, [s * 0.02, -0.164, 0.047], [s * 0.175, 0.125, 0.036], 0.015, graphite)
    for (let k = 0; k < 19; k++)
      box(back, s * 0.11, k * 0.019 - 0.162, 0.033, 0.193, 0.003, 0.002, '#353e3f')
  }
}

function juice(p: Space, x: number, z: number) {
  const bottle = group(p, x, 0, z)
  const gold = '#ea962c'
  cyl(bottle, 0, 0.066, 0, 0.032, 0.132, gold, 28)
  cyl(bottle, 0, 0.141, 0, 0.032, 0.018, gold, 28, 0.016)
  cyl(bottle, 0, 0.154, 0, 0.016, 0.009, gold, 24)
  cyl(bottle, 0, 0.163, 0, 0.018, 0.014, forest, 28)
  cyl(bottle, 0, 0.066, 0, 0.0325, 0.085, paper, 28)
  for (let k = 0; k < 3; k++)
    box(bottle, 0, 0.06 - k * 0.006, 0.0325, 0.024 - k * 0.002, 0.0014, 0.0008, forest)
  logo(bottle, 0, 0.084, 0.034, 0.009)
}

function mug(p: Space, x: number, z: number) {
  const g = group(p, x, 0, z)
  cyl(g, 0, 0.003, 0, 0.063, 0.006, '#896448', 22)
  cyl(g, 0, 0.054, 0, 0.037, 0.096, paper, 26, 0.044)
  cyl(g, 0, 0.102, 0, 0.041, 0.001, '#936b47', 26)
  cyl(g, 0, 0.103, 0, 0.038, 0.001, '#563a2b', 26)
  const handle = new T.Mesh(
    new T.TorusGeometry(0.026, 0.005, 6, 18),
    new T.MeshStandardMaterial({ color: paper }),
  )
  handle.position.set(0.043, 0.057, 0)
  handle.scale.x = 0.77
  handle.castShadow = handle.receiveShadow = true
  g.add(handle)
}

function notes(p: Space, x: number, z: number, angle: number) {
  const pad = group(p, x, 0, z)
  pad.rotation.y = angle
  box(pad, 0, 0.003, 0, 0.162, 0.006, 0.211, forest, 0.002)
  box(pad, 0, 0.008, 0, 0.154, 0.006, 0.206, paper)
  for (let j = 0; j < 17; j++) box(pad, 0, 0.0112, -0.076 + j * 0.01, 0.132, 0.0003, 0.00046, '#a8afaa')
  for (let j = 0; j < 6; j++)
    box(
      pad,
      -0.019,
      0.0115,
      -0.08 + j * 0.01,
      0.075 + 0.031 * Math.sin(j * 3),
      0.0002,
      0.0014,
      '#82878d',
    )
  const pen = group(pad, -0.106, 0.006, 0.006)
  pen.rotation.y = -0.145
  rod(pen, [0, 0, -0.071], [0, 0, 0.065], 0.005, graphite, 10)
  rod(pen, [0, 0, 0.065], [0, 0, 0.075], 0.004, steel, 10)
  box(pen, 0, 0.005, -0.042, 0.003, 0.002, 0.039, steel)
}

function keyboard(p: Space, x: number) {
  const board = group(p, x, 0, 0.34)
  box(board, 0, 0.0012, 0.04, 0.66, 0.0024, 0.264, '#596561', 0.001)
  box(board, 0, 0.009, 0, 0.358, 0.014, 0.125, graphite, 0.006)
  const rows = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
    [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
    [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
    [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
  ]
  for (const [i, row] of rows.entries()) {
    let left = -0.169
    const z = (i - 2.5) * 0.019
    for (const [j, k] of row.entries()) {
      const w = 0.019 * k
      box(board, left + w / 2, 0.019, z, w - 0.002, 0.008, 0.016, i + j === 0 ? forest : '#414747')
      if (k < 4) box(board, left + 0.007, 0.0232, z - 0.002, 0.003, 0.0004, 0.001, '#d2d9d3')
      left += w
    }
    for (let j = 0; j < 3; j++)
      if (i !== 3 && (i !== 4 || j === 1))
        box(board, 0.127 + j * 0.019, 0.019, z, 0.016, 0.008, 0.016, '#414747')
  }
  const mouse = group(board, 0.25, 0.005, 0.02)
  ball(mouse, 0, 0.014, 0, 0.032, 0.016, 0.054, graphite)
  ball(mouse, 0, 0.022, 0.005, 0.033, 0.018, 0.053, '#42484b')
  box(mouse, 0, 0.035, -0.016, 0.003, 0.004, 0.027, '#171a1a')
  cyl(mouse, 0, 0.036, -0.018, 0.009, 0.006, steel, 12).rotation.z = Math.PI / 2
}

function desks(root: Space, poses: Array<(t: number) => void>) {
  for (const sign of [-1, 1]) {
    const x = 2.05 * sign
    const p = group(root, x, deskTop, 1.2)
    box(p, 0, -0.021, 0.064, 2.35, 0.042, 0.87, maple, 0.004)
    for (const end of [-1, 1]) {
      box(p, end * 1.07, -0.386, 0.064, 0.046, 0.69, 0.698, graphite)
      box(p, end * 1.07, -0.732, 0.064, 0.057, 0.016, 0.759, graphite)
    }
    box(p, 0, -0.196, -0.275, 2.19, 0.264, 0.036, '#727d79')
    box(p, 0, 0.147, -0.338, 2.322, 0.31, 0.033, '#9daca6', 0.016)
    const drawer = group(p, -sign * 0.835, -deskTop, 0.032)
    box(drawer, 0, 0.322, 0, 0.38, 0.573, 0.57, ivory, 0.013)
    for (let i = 0; i < 3; i++) {
      box(drawer, 0, 0.133 + i * 0.184, 0.284, 0.371, 0.176, 0.019, ivory, 0.007)
      box(drawer, 0, 0.189 + i * 0.184, 0.3, 0.105, 0.008, 0.013, steel)
    }
    keyboard(p, 0.125 * sign)
    if (sign < 0) {
      juice(p, 0.476, 0.13)
      juice(p, 0.555, 0.082)
      notes(p, 0.648, 0.327, 0.12)
      planter(p, 0.942, 0, 0.097, 0.577)
    } else {
      notes(p, -0.398, 0.32, -0.16)
      mug(p, -0.53, 0.105)
      const phone = group(p, -0.676, 0.324, -0.21)
      box(phone, 0, 0.005, 0, 0.08, 0.01, 0.164, '#202325', 0.004)
      box(phone, 0, 0.0104, 0, 0.073, 0.001, 0.149, '#3b4952')
      planter(p, -0.983, 0, 0.073, 0.666)
    }
    chair(root, x + sign * 0.125, 1.94, 0)
    poses.push(staff(root, x + sign * 0.125, 1.94, 0, sign === -1 ? 0 : 1, 'typing'))
  }
}

function boardroom(root: Space, poses: Array<(t: number) => void>) {
  // Timber batten wall and recessed media panel with flush casework.
  box(root, 0, 1.5, -5.777, 9.29, 3, 0.046, '#483830')
  for (let i = -68; i <= 68; i++) {
    box(root, i * 0.067, 1.5, -5.721, 0.042, 3, 0.067, i % 3 ? oak : maple)
  }
  box(root, 0, 1.581, -5.657, 3.286, 2.332, 0.081, '#d5c9b4', 0.022)
  box(root, 0, 0.311, -5.455, 5.695, 0.562, 0.542, oak, 0.012)
  for (let i = -4; i <= 4; i++) {
    box(root, i * 0.63, 0.313, -5.167, 0.625, 0.549, 0.039, maple, 0.003)
    box(root, i * 0.63, 0.561, -5.146, 0.101, 0.006, 0.014, graphite)
  }
  box(root, 0, 0.619, -5.44, 5.74, 0.056, 0.65, '#dbcab2', 0.005)
  const shelf = group(root, 0, 0.649, -5.363)
  const badge = group(root, -2.248, 1.786, -5.582)
  box(badge, 0, 0, 0, 1.114, 0.434, 0.031, ivory, 0.009)
  logo(badge, 0, 0.024, 0.019, 0.183)
  label(badge, 0, -0.114, 0.019, 0.46, 0.053, 'BEVERAGES', forest)
  planter(shelf, -2.497, 0, 0, 0.826)
  planter(shelf, 2.561, 0, 0, 1.208)
  for (let j = 0; j < 5; j++) juice(shelf, -2.033 + 0.089 * j, 0)
  for (let j = 0; j < 7; j++)
    box(shelf, 1.82 + j * 0.06, 0.152, 0, 0.055, 0.303, 0.214, [forest, ivory, '#aa7851'][j % 3])
  for (const s of [-1, 1]) planter(root, s * 3.752, 0, -4.907, 1.93)

  const top = group(root, 0, deskTop, -2.95)
  box(top, 0, -0.034, 0, 1.52, 0.068, 3.418, maple, 0.032)
  for (const s of [-1, 1]) {
    box(top, 0, -0.404, s * 1.132, 0.978, 0.67, 0.12, graphite, 0.04)
    box(top, 0, -0.733, s * 1.132, 1.19, 0.014, 0.264, graphite)
    for (const n of [-1, 1]) {
      const x = n === -1 ? s * 1.054 : s,
        z = -2.95 + n * 0.6,
        yaw = s * 1.28
      chair(root, x, z, yaw)
      const variant = n === 1 ? (s === 1 ? 2 : 1) : s === 1 ? 3 : 4
      poses.push(staff(root, x, z, yaw, variant, variant === 3 ? 'talking' : 'listening'))
      const stationery = group(root, x, deskTop + 0.001, z)
      stationery.rotation.y = yaw
      notes(stationery, 0, -0.523, n * 0.115)
      mug(stationery, 0.26, -0.5)
    }
    box(top, 0, 0.003, s * 1.066, 0.166, 0.006, 0.298, graphite, 0.002)
    box(top, 0, 0.006, s * 1.066, 0.143, 0.004, 0.261, '#3f4244')
    for (let k = 0; k < 4; k++)
      box(top, 0, 0.0082, s * 1.066 - 0.09 + k * 0.06, 0.082, 0.001, 0.006, steel)
  }
  cyl(top, 0, 0.022, 0, 0.102, 0.044, graphite, 32, 0.096)
  cyl(top, 0, 0.044, 0, 0.085, 0.004, '#4b5155', 32)
  cyl(top, 0, 0.047, 0, 0.016, 0.004, '#6cafa3', 24)
  juice(top, 0.155, -0.289)
  juice(top, 0.112, -0.39)
  juice(top, 0.201, -0.396)
}

export function officeModel(root: Space) {
  const poses: Array<(t: number) => void> = []
  shell(root)
  desks(root, poses)
  boardroom(root, poses)
  return {
    sales: display(root, 'sales'),
    manager: display(root, 'manager'),
    meeting: display(root, 'meeting'),
    tick(time: number) {
      for (const pose of poses) pose(time)
    },
  }
}
