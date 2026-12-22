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
  box(p, 0, 0.327, 0, w, 0.654, 0.14, ivory)
  box(p, 0, 0.652, 0.014, w, 0.048, 0.235, linen)
  box(p, 0, 0.058, 0.076, w, 0.114, 0.018, graphite)
  box(p, 0, 2.933, 0, w, 0.14, 0.14, ivory)
  for (let i = 0; i < 5; i++) box(p, w * (i / 4 - 0.5), 1.76, 0, 0.048, 2.2, 0.12, graphite)
  // The plates are only 1 mm thick. Model their upper and lower faces
  // together, so hundreds of slats contribute only four triangles each.
  const slats: number[] = []
  for (let b = 0; b < 4; b++) {
    const x = w * ((b + 0.5) / 4 - 0.5)
    const left = x - w / 8 + 0.019,
      right = x + w / 8 - 0.019
    const count = [33, 19, 22, 36][b]
    for (let j = 0; j < count; j++) {
      const y = 2.826 - 0.039 * j
      const a = [left, y + 0.012, 0.073],
        b = [right, y + 0.012, 0.073]
      const c = [right, y - 0.012, 0.116],
        d = [left, y - 0.012, 0.116]
      slats.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c)
    }
    const bottom = 2.826 - 0.039 * count
    box(p, x, bottom, 0.095, w / 4 - 0.036, 0.024, 0.048, '#c1c1b7')
    for (const side of [-1, 1])
      box(p, x + side * w * 0.087, (bottom + 2.85) / 2, 0.118, 0.004, 2.85 - bottom, 0.004, '#a8a394')
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(slats, 3))
  geometry.computeVertexNormals()
  const blinds = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: ivory }))
  blinds.castShadow = blinds.receiveShadow = true
  p.add(blinds)
}

function reception(root: Space) {
  const wall = group(root, 0, 0, 9.18)
  wall.rotation.y = Math.PI
  box(wall, 0, 2.775, 0, 2.22, 0.45, 0.032, oak)
  // The exit aligns with the aisle, between a brand panel and timber fins.
  for (let i = -52; i <= 52; i++) {
    if (Math.abs(i) < 13) continue
    box(wall, i * 0.087, 1.5, 0.036, 0.062, 3, 0.047, i % 4 ? maple : '#a8815f')
  }
  // Keep the doorway physically open through to the campus. The sliding
  // leaves park over the timber panels outside, clear of the displays.
  box(wall, 0, 2.526, 0.031, 2.3, 0.062, 0.05, graphite)
  for (const s of [-1, 1]) {
    box(wall, s * 2.89, 1.5, 0, 3.58, 3, 0.032, oak)
    box(wall, s * 1.11, 1.26, 0.03, 0.064, 2.52, 0.05, graphite)
  }
  box(wall, 0, 2.707, 0.062, 0.49, 0.17, 0.048, forest)
  label(wall, 0, 2.707, 0.088, 0.295, 0.112, 'EXIT', paper)
  box(wall, -2.82, 1.664, 0.081, 2.72, 1.23, 0.058, paper, 0.015)
  logo(wall, -2.82, 1.75, 0.114, 0.43)
  label(wall, -2.82, 1.381, 0.116, 1.04, 0.106, 'BEVERAGES', forest)
  // Three framed product studies opposite the corporate wordmark.
  for (let i = 0; i < 3; i++) {
    const frame = group(wall, 1.78 + i * 1.01, 1.62, 0.091)
    box(frame, 0, 0, 0, 0.86, 1.24, 0.036, graphite)
    box(frame, 0, 0, 0.02, 0.83, 1.21, 0.008, paper)
    box(frame, 0, 0, 0.025, 0.69, 1.066, 0.002, [forest, '#d99b45', '#789385'][i])
    const featured = group(frame, 0, -0.321, 0.029)
    featured.scale.set(3.88, 3.88, 0.6)
    juice(featured, 0, 0)
  }
}

function departmentSign(root: Space, x: number, z: number, name: string, color: string, width: number) {
  const panel = group(root, x, 2.35, z)
  for (const s of [-1, 1]) cyl(panel, s * width * 0.35, 0.39, 0, 0.007, 0.52, graphite, 6)
  box(panel, 0, 0, 0, width, 0.31, 0.044, color, 0.012)
  box(panel, 0, -0.138, 0.024, width - 0.022, 0.012, 0.004, '#e3b77d')
  label(panel, 0, 0.01, 0.026, width - 0.17, 0.172, name, paper)
  label(panel, 0, 0.01, -0.026, width - 0.17, 0.172, name, paper).rotation.y = Math.PI
}

function shell(root: Space) {
  box(root, 0, -0.042, 1.7, 9.42, 0.08, 15.08, '#5f6060')
  for (let i = -7; i <= 7; i++)
    for (let j = -9; j <= 15; j++) {
      const shade =
        j < -1
          ? ['#828785', '#7e8584']
          : Math.abs(i) < 2
            ? ['#c2b8a6', '#c5bcae']
            : ['#8a908c', '#848b87']
      box(
        root,
        i * 0.625,
        0,
        j === 15 ? 9.15 : j * 0.625,
        0.624,
        0.003,
        j === 15 ? 0.174 : 0.624,
        shade[Math.cos(i * 31 + j * 14) > 0 ? 1 : 0],
      )
    }
  box(root, 0, 3.09, 1.7, 9.5, 0.18, 15.08, '#e2e1d8')
  box(root, 0, 1.5, -5.85, 9.42, 3, 0.1, '#d7d5c9')
  for (const side of [-1, 1]) box(root, side * 2.9, 1.5, 9.25, 3.62, 3, 0.1, ivory)
  box(root, 0, 2.77, 9.25, 2.18, 0.46, 0.1, ivory)
  reception(root)
  for (const side of [-1, 1]) {
    for (const [z, w] of [
      [-3.15, 5.3],
      [1.925, 4.85],
      [6.775, 4.85],
    ]) {
      const window = group(root, 4.65 * side, 0, z)
      window.rotation.y = (-side * Math.PI) / 2
      windowBay(window, w)
    }
    for (const z of [-5.69, -0.5, 4.35, 9.08]) box(root, 4.521 * side, 1.5, z, 0.253, 3, 0.235, ivory)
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
  // The two door leaves have slid outside the opening on a parallel track.
  for (const sign of [-1, 1]) {
    box(wall, sign * 2.88, 0.024, 0, 3.5, 0.048, 0.082, graphite)
    for (let i = 1; i <= 4; i++) {
      const x = sign * i * 1.13
      box(wall, x, 1.44, 0, 0.038, 2.8, 0.074, graphite)
      if (i === 4) continue
      box(wall, x + sign * 0.565, 1.44, 0, 1.11, 2.8, 0.013, glass)
      for (const y of [1.044, 1.127])
        box(wall, x + sign * 0.565, y, 0.008, 1.09, 0.015, 0.001, '#d6dad5')
    }
    const leaf = group(wall, 1.68 * sign, 0, -0.067)
    box(leaf, 0, 1.42, 0, 1.12, 2.79, 0.013, glass)
    for (const y of [0.045, 2.795]) box(leaf, 0, y, 0, 1.13, 0.046, 0.036, steel)
    for (const y of [0.85, 1.28])
      rod(leaf, [-sign * 0.48, y, 0], [-sign * 0.48, y, -0.07], 0.012, graphite)
    cyl(leaf, -sign * 0.48, 1.065, -0.07, 0.014, 0.55, graphite, 12)
  }
  departmentSign(root, 0, partition, 'Meeting room', graphite, 1.52)
  // Warm oak ceiling strips guide the eye along the centre of the office.
  for (let i = -6; i <= 6; i++) {
    box(root, 0.115 * i, 2.961, 4.54, 0.062, 0.078, 9.28, i % 4 ? maple : oak)
  }
  const diffuser = new T.MeshStandardMaterial({
    color: '#fcf7ed',
    emissive: '#fcf7ed',
    emissiveIntensity: 1.35,
  })
  for (const s of [-1, 1]) {
    box(root, s * 0.858, 2.954, 4.48, 0.075, 0.087, 9.22, graphite)
    box(root, s * 0.858, 2.903, 4.48, 0.046, 0.016, 9.19, diffuser)
    box(root, s * 0.778, 0.003, 4.34, 0.018, 0.002, 9.66, '#b6966b')
  }
  for (const x of [-2.1, 2.1])
    for (const z of [-3.3, 1.2, 4.6, 7.7]) {
      for (const side of [-1, 1]) cyl(root, x + side * 0.82, 2.914, z, 0.004, 0.17, graphite, 6)
      box(root, x, 2.849, z, 2.07, 0.052, 0.134, graphite)
      box(root, x, 2.821, z, 2.034, 0.009, 0.11, diffuser)
    }
  for (const z of [-4.67, -0.74, 3.42, 6.8])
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
  for (let i = 0; i < 22; i++) {
    const a = (i * Math.PI) / 11
    const c = Math.cos(a),
      s = Math.sin(a)
    rod(pot, [c * 0.116, 0.013, s * 0.116], [c * 0.149, 0.273, s * 0.149], 0.003, linen, 4)
  }
  const leaves = h < 1 ? 17 : 26
  for (let i = 0; i < leaves; i++) {
    const leaf = group(pot, 0, 0.28, 0)
    leaf.rotation.y = i * 2.39996
    const t = i / leaves
    const rise = 0.21 + 0.46 * t
    const span = 0.272 - 0.142 * t + 0.036 * Math.cos(i)
    const shade = ['#54703b', '#386347', '#6a8848', '#295834', '#708341'][i % 5]
    const vertices: number[] = [],
      indices: number[] = []
    for (let k = 0; k <= 6; k++) {
      const u = k / 6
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
    for (let k = 0; k < 13; k++)
      box(back, s * 0.11, k * 0.027 - 0.162, 0.033, 0.193, 0.003, 0.002, '#353e3f')
  }
}

function juice(p: Space, x: number, z: number, branding = true) {
  const bottle = group(p, x, 0, z)
  const gold = '#ea962c'
  const facets = branding ? 20 : 10
  cyl(bottle, 0, 0.066, 0, 0.032, 0.132, gold, facets)
  cyl(bottle, 0, 0.141, 0, 0.032, 0.018, gold, facets, 0.016)
  cyl(bottle, 0, 0.154, 0, 0.016, 0.009, gold, facets)
  cyl(bottle, 0, 0.163, 0, 0.018, 0.014, forest, facets)
  cyl(bottle, 0, 0.066, 0, 0.0325, 0.085, paper, facets)
  for (let k = 0; k < 3; k++)
    box(bottle, 0, 0.06 - k * 0.006, 0.0325, 0.024 - k * 0.002, 0.0014, 0.0008, forest)
  if (branding) logo(bottle, 0, 0.084, 0.034, 0.009)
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

function financeDesk(p: Space) {
  // Two steel invoice trays with a raised lip and colour-coded folders.
  const trays = group(p, 0.876, 0, 0.04)
  for (const side of [-1, 1]) box(trays, side * 0.131, 0.064, 0, 0.005, 0.128, 0.29, graphite)
  for (const [i, colour] of [forest, '#304d66'].entries()) {
    const y = 0.014 + i * 0.065
    box(trays, 0, y, 0, 0.265, 0.005, 0.328, graphite)
    box(trays, 0, y + 0.01, 0.163, 0.265, 0.023, 0.004, graphite)
    box(trays, 0, y + 0.007, 0, 0.229, 0.008, 0.31, colour)
    box(trays, 0, y + 0.018, 0, 0.21, 0.013, 0.291, paper)
    box(trays, -0.041, y + 0.025, -0.095, 0.089, 0.001, 0.014, colour)
    for (let j = 0; j < 8; j++) box(trays, 0, y + 0.025, j * 0.021 - 0.06, 0.173, 0.001, 0.002, steel)
  }
  const pad = group(p, 0.464, 0, 0.314)
  pad.rotation.y = -0.17
  box(pad, 0, 0.011, 0, 0.123, 0.022, 0.164, graphite, 0.004)
  box(pad, 0, 0.023, -0.056, 0.104, 0.002, 0.026, '#97a293')
  for (let i = -2; i <= 2; i++)
    for (let j = 0; j < 5; j++)
      box(pad, i * 0.021, 0.025, j * 0.023 - 0.026, 0.017, 0.006, 0.017, i === 2 ? '#df9564' : '#a6afab')
  mug(p, -0.545, 0.06)
  planter(p, -0.914, 0, -0.062, 0.675)
}

function operationsDesk(p: Space) {
  // Packaging samples waiting for their labels.
  const samples = group(p, -0.866, 0, 0.04)
  samples.rotation.y = 0.15
  box(samples, 0, 0.063, 0, 0.33, 0.126, 0.212, '#ae7b4c')
  box(samples, 0, 0.126, 0, 0.309, 0.001, 0.196, '#624733')
  for (const x of [-0.108, 0, 0.108]) {
    juice(samples, x, -0.04, false)
    juice(samples, x, 0.045, false)
  }
  box(samples, 0, 0.077, 0.107, 0.143, 0.078, 0.001, paper)
  for (let j = 0; j < 27; j++)
    box(samples, (j - 13) * 0.004, 0.077, 0.108, j % 3 ? 0.001 : 0.003, 0.046, 0.001, graphite)
  notes(p, -0.545, 0.297, 0.09)
  planter(p, 0.967, 0, 0.074, 0.63)
}

function desks(root: Space, poses: Array<(t: number) => void>) {
  for (const name of ['sales', 'manager', 'finance', 'operations'] as const) {
    const [x, , z] = officeViews[name].center
    const sign = Math.sign(x)
    const p = group(root, x, deskTop, z)
    const [title, colour, width] = (
      {
        sales: ['Sales', forest, 0.87],
        manager: ['Sales manager', '#335457', 1.49],
        finance: ['Finance', '#324e63', 1.06],
        operations: ['Operations', '#884e38', 1.33],
      } as const
    )[name]
    departmentSign(root, sign * 1.78, z + 0.28, title, colour, width)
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
    if (name === 'finance') financeDesk(p)
    else if (name === 'operations') operationsDesk(p)
    else if (name === 'sales') {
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
    chair(root, x + sign * 0.125, z + 0.74, 0)
    const id = { sales: 0, manager: 1, finance: 5, operations: 6 }[name]
    poses.push(staff(root, x + sign * 0.125, z + 0.74, 0, id, 'typing'))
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
  for (let j = 0; j < 5; j++) juice(shelf, -2.033 + 0.089 * j, 0, false)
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
    finance: display(root, 'finance'),
    operations: display(root, 'operations'),
    tick(time: number) {
      for (const pose of poses) pose(time)
    },
  }
}
