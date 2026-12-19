import * as THREE from 'three'
import { deliveryRun } from './traffic.ts'
import { route } from './story.ts'
import { box, cyl, group, rod } from './kit.ts'
import { office, shop, warehouse } from './buildings.ts'
import { orchard, tree, worker, bush } from './flora.ts'
import { barista } from './places.ts'
import { factory } from './factory.ts'
import { car, van } from './vehicles.ts'

// Campus plan in 4 m units. The service road separates the loading docks
// from the visitor parking, shop and office. Local +z points towards the street.
const paving = '#b8b7b2',
  paint = '#e2e0d3',
  asphalt = '#52565a',
  metal = '#515656'
function layout(parent: THREE.Group) {
  box(parent, 0, -0.17, 0, 140, 0.3, 140, '#667149')
  box(parent, 0, -0.055, -5, 19, 0.11, 10, '#a8a7a0')
  box(parent, 0, 0.022, 1, 70, 0.096, 2.15, asphalt)
  box(parent, 10, 0.019, 0, 2.2, 0.1, 60, asphalt)
  for (let j = -24; j <= 24; j++) {
    if (j < 9 || j > 11) box(parent, j, 0.072, 1, 0.48, 0.004, 0.028, paint)
    if ((j < 0 || j > 2) && (j < 9 || j > 10)) box(parent, 10, 0.072, j, 0.031, 0.005, 0.42, paint)
  }
  for (const side of [-1, 1]) {
    const z = 1 + side * 1.055
    // Keep sidewalks and kerbs clear of both through lanes at x = 10.
    box(parent, -5.55, 0.012, z + side * 0.24, 28.9, 0.15, 0.5, paving)
    box(parent, 15.55, 0.012, z + side * 0.24, 8.9, 0.15, 0.5, paving)
    box(parent, -2, 0.074, z - side * 0.08, 21, 0.004, 0.03, paint)
    for (let j = -27; j < 27; j++) {
      const x = j * 0.67
      if (Math.abs(x - 10) < 1.435) continue
      if ((side < 0 && x > 3.3 && x < 8.8) || (side > 0 && Math.abs(x) < 1.23)) continue
      box(parent, x, 0.096, z, 0.664, 0.072, 0.052, '#cccabe')
    }
  }
  // Drop kerbs, pedestrian crossing and approach lines.
  for (let i = 0; i < 10; i++) box(parent, -2.21, 0.075, 0.15 + i * 0.188, 0.7, 0.004, 0.073, paint)
  for (const s of [-1, 1]) {
    box(parent, -2.21 + s * 0.61, 0.074, 1 + s * 0.44, 0.064, 0.005, 0.74, paint)
    box(parent, -2.21 + s * 0.93, 0.074, 1 + s * 0.44, 0.015, 0.005, 0.74, paint)
  }
  for (let i = -10; i <= 8; i++) {
    for (const z of [-0.328, 2.27]) box(parent, i, 0.089, z, 0.009, 0.003, 0.411, '#858682')
  }
  // Concrete expansion joints and the depot's loading exclusion zone.
  for (let k = 0; k < 10; k++) box(parent, -3.7 + k * 1.38, 0.002, -0.62, 0.012, 0.004, 0.77, '#777c7d')
  for (let k = 0; k < 17; k++)
    box(parent, 3.86 + k * 0.282, 0.008, -0.647, 0.036, 0.009, 0.54, '#cca043').rotation.y = 0.72
  for (const z of [-0.87, -0.425]) box(parent, 6.16, 0.009, z, 4.96, 0.013, 0.027, '#dab04d')
  for (const x of [3.82, 8.6]) {
    for (let j = 0; j < 3; j++) {
      const z = -0.43 - j * 0.29
      cyl(parent, x, 0.15, z, 0.027, 0.31, '#d49123')
      cyl(parent, x, 0.213, z, 0.028, 0.064, '#242626')
    }
  }
  box(parent, 0, -0.022, 5.61, 21, 0.043, 6.13, '#aaa9a2')
  box(parent, 0, -0.006, 9.44, 30, 0.081, 1.6, asphalt)
  for (const x of [-10, -8.64, -2.98, 2.58, 8.76]) {
    const z = x < 0 ? 2.36 : -0.29
    const pole = group(parent, x, 0.09, z)
    cyl(pole, 0, 0.12, 0, 0.048, 0.24, metal)
    cyl(pole, 0, 0.87, 0, 0.024, 1.74, metal, 10, 0.015)
    const s = x < 0 ? -1 : 1
    rod(pole, [0, 1.52, 0], [0, 1.75, s * 0.26], 0.013, metal)
    box(pole, 0, 1.753, s * 0.34, 0.089, 0.045, 0.244, metal, 0.01)
    box(pole, 0, 1.726, s * 0.37, 0.077, 0.009, 0.162, '#f9f6dc')
  }
}

function parking(p: THREE.Group) {
  box(p, 0, 0.044, 5.85, 5, 0.085, 6.52, '#686c6f')
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 8; j++) box(p, sign * 1.68, 0.09, 3.33 + 0.66 * j, 1.41, 0.006, 0.021, paint)
    for (let j = 0; j < 7; j++)
      box(p, sign * 2.16, 0.12, 3.66 + 0.66 * j, 0.109, 0.061, 0.433, '#b5b7b3')
    box(p, sign * 2.64, 0.065, 5.6, 0.28, 0.14, 6.12, '#697248')
    box(p, sign * 2.48, 0.113, 5.6, 0.048, 0.084, 6.12, paint)
    for (let j = 0; j < 18; j++)
      if (sign < 0 || j < 4 || j > 6) bush(p, sign * 2.66, 2.78 + j * 0.33, 0.72 + (j % 3) * 0.08)
    for (const z of [3.18, 5.3, 7.74]) tree(p, sign * 2.67, z, z > 6 ? 1.22 : 0.9)
  }
  const paintwork = ['#e6e5df', '#29363d', '#777d7e', '#e9eaed', '#73382c', '#1a252f', '#bbb8b1']
  ;[
    [1, 0],
    [-1, 1],
    [-1, 4],
    [1, 3],
    [1, 4],
    [-1, 5],
    [1, 6],
  ].forEach(([s, i], j) => {
    car(p, s * 1.675, 0.09, 3.66 + i * 0.66, (j % 3 === 0 ? 0 : Math.PI) + j * 0.004, paintwork[j])
  })
  for (const side of [-1, 1]) {
    box(p, side * 5.98, 0.035, 7.92, 6.03, 0.06, 1.34, '#75804f')
    for (let j = 0; j < 4; j++)
      tree(p, side * (3.53 + 1.55 * j), 7.93 + 0.18 * Math.sin(j), 1.02 + 0.45 * Math.cos(j * 4))
    for (let j = 0; j < 13; j++) bush(p, side * (3.35 + j * 0.431), 7.52, 0.89)
  }
}

function outskirts(p: THREE.Group) {
  // The perimeter continues beyond the opening frame so orbiting has no tabletop edge.
  for (let j = -10; j < 11; j++) {
    const x = j * 1.57
    if (x > 8.7 && x < 11.5) continue
    for (const z of [-10.76, 11.52])
      tree(p, x + 0.47 * Math.cos(j * z), z + 0.47 * Math.sin(j * 1.55), 1.34 + 0.45 * Math.sin(j + z))
  }
  for (const x of [-13.1, 11.84]) {
    for (let j = -7; j <= 7; j++) {
      if (j === 0 || j === 1) continue
      tree(p, x + 0.23 * Math.sin(j), j * 1.43, 1.17 + 0.57 * Math.cos(j * x))
    }
  }
  for (const x of [-9.67, 8.81]) for (const z of [3.5, 5.68, 7.4]) tree(p, x, z, 1.38)
  // PV installation beyond the utility alley and concrete drainage path.
  for (let i = 0; i < 14; i++) {
    for (let j = 0; j < 3; j++) {
      const panel = group(p, -3.56 + i * 0.756, 0.254, -8.3 - j * 0.68)
      panel.rotation.x = 0.26
      box(panel, 0, 0, 0, 0.74, 0.032, 0.58, '#a5abae')
      box(panel, 0, 0.023, 0, 0.716, 0.017, 0.56, '#263e4b')
      for (let k = 1; k < 4; k++) box(panel, -0.36 + 0.18 * k, 0.035, 0, 0.006, 0.003, 0.56, '#818e95')
    }
  }
  for (let i = 0; i < 19; i++) {
    if (i === 14 || i === 15) continue
    const x = -13 + i * 0.522
    cyl(p, x, 0.229, -0.41, 0.017, 0.5, metal, 6)
    rod(p, [x, 0.39, -0.41], [x + 0.52, 0.39, -0.41], 0.012, metal)
    rod(p, [x, 0.21, -0.41], [x + 0.52, 0.21, -0.41], 0.012, metal)
  }
  for (let i = 0; i < 11; i++)
    if (i !== 1 && i !== 2) bush(p, -4.21 - 0.739 * i, -0.72, 0.83 + (i % 3) * 0.18)
}

export function buildWorld(root: THREE.Group, flight = false) {
  layout(root)
  outskirts(root)
  const foreground = group(root, 0, 0, 3)
  const lot = group(foreground, 0, 0, -3)
  parking(lot)
  const grade = orchard(group(root, -8.24, 0, -5.75), flight)
  const animate = factory(group(root, 0, 0, -4.4))
  warehouse(group(root, 6.2, 0, -4.4), flight)
  const cafe = group(root, -5.55, 0, 4.67)
  shop(cafe, flight)
  const serve = flight ? barista(cafe) : undefined
  office(group(root, 5.6, 0, 4.67), flight)
  if (!flight) {
    worker(root, 8.14, -2.38, -1.65, '#d98523').position.y = 0.018
    worker(root, 5.32, -1.7, 0.86, '#b1bc46').position.y = 0.018
    worker(root, -5.55, 5.72, 2.41, '#5b707a').position.y = 0.06
    worker(root, 5.6, 5.83, -1.74, '#2b3843').position.y = 0.06
    worker(root, -2.13, 2.31, Math.PI, '#d1cec4').position.y = 0.099
  }
  const truck = van(root)
  return (time: number, story: number, free = false) => {
    animate(time, story)
    grade?.(time)
    serve?.(time)
    const { x, z, yaw } = free ? deliveryRun(time) : route(story)
    truck.position.x = x
    truck.position.z = z
    truck.rotation.y = yaw
  }
}
