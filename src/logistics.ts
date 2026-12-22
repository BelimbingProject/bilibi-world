// Dock 01 receives fruit from a side-loading lorry. A counterbalanced truck
// exchanges it for finished cases via the powered transfer at dock 02.
// Coordinates are campus units (four metres). All motion is seekable.
import * as T from 'three'
import { box, cyl, group, rod, label, batch } from './kit.ts'
import { crew, workRoute } from './crew.ts'

const graphite = '#263033',
  tyre = '#161d21',
  alloy = '#adb8b7',
  steel = '#647072'
const yellow = '#efa21c',
  white = '#eeefe7',
  red = '#a43725',
  teal = '#206354'
const half = Math.PI / 2
const floor = 0.018,
  deck = 0.289,
  lane = -2.1
const left = 4.535,
  right = 6.28,
  turn = 5.426
const reach = 0.3

function moving(parent: T.Group, x = 0, y = 0, z = 0) {
  const part = group(parent, x, y, z)
  part.userData.dynamic = true
  return part
}

function wheel(p: T.Group, r: number, side: number) {
  const w = r * 0.74
  cyl(p, 0, 0, 0, r, w, tyre, 16).rotation.z = half
  cyl(p, side * w * 0.5, 0, 0, r * 0.61, 0.009, alloy, 16).rotation.z = half
  cyl(p, side * (w * 0.5 + 0.006), 0, 0, r * 0.28, 0.011, graphite, 10).rotation.z = half
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    box(
      p,
      side * (w * 0.5 + 0.005),
      Math.cos(a) * r * 0.43,
      Math.sin(a) * r * 0.43,
      0.004,
      0.009,
      0.009,
      steel,
    ).rotation.x = a
  }
}

function lorry(root: T.Group) {
  const p = group(root, 4.36, floor, lane)
  const paint = '#c85434'
  const bed = deck - floor
  box(p, 0, 0.155, 0.051, 0.442, 0.097, 1.89, graphite)
  box(p, 0, bed - 0.035, -0.202, 0.667, 0.07, 1.504, alloy)
  box(p, 0, bed - 0.008, -0.202, 0.657, 0.016, 1.495, '#7d7870')
  box(p, 0, 0.782, -0.202, 0.684, 0.039, 1.512, white)
  box(p, -0.328, 0.518, -0.202, 0.015, 0.49, 1.496, '#85948f')
  for (const end of [-0.945, 0.544]) {
    box(p, 0, 0.519, end, 0.663, 0.489, 0.022, white)
    for (const side of [-1, 1]) box(p, side * 0.33, 0.511, end, 0.028, 0.51, 0.033, steel)
  }
  for (let j = 0; j < 5; j++) box(p, -0.314, 0.32 + 0.088 * j, -0.2, 0.012, 0.022, 1.461, alloy)
  for (const s of [-1, 1]) {
    for (const z of [-0.608, 0.829]) {
      const w = group(p, s * 0.267, 0.115, z)
      wheel(w, 0.115, s)
      box(p, s * 0.281, 0.23, z, 0.104, 0.027, 0.267, graphite)
      box(p, s * 0.281, 0.135, z - 0.137, 0.11, 0.208, 0.009, tyre)
    }
    box(p, s * 0.216, 0.133, 0.126, 0.142, 0.133, 0.396, steel)
    for (const y of [0.105, 0.166]) box(p, s * 0.318, y, -0.014, 0.023, 0.021, 0.916, alloy)
    for (let i = 0; i < 7; i++)
      box(p, s * 0.337, 0.243, -0.853 + 0.21 * i, 0.009, 0.023, 0.104, i % 2 ? red : white)
  }
  // Cab-over with raked windscreen, mirrors, vents and bumper.
  box(p, 0, 0.364, 0.839, 0.64, 0.259, 0.516, paint, 0.032)
  box(p, 0, 0.573, 0.813, 0.616, 0.252, 0.446, '#344a52', 0.033)
  box(p, 0, 0.709, 0.796, 0.66, 0.065, 0.49, paint, 0.029)
  box(p, 0, 0.421, 1.1, 0.45, 0.112, 0.008, tyre)
  for (let i = 0; i < 4; i++) box(p, 0, 0.38 + i * 0.026, 1.106, 0.436, 0.005, 0.008, steel)
  box(p, 0, 0.213, 1.072, 0.674, 0.092, 0.064, graphite, 0.012)
  box(p, 0, 0.218, 1.106, 0.145, 0.04, 0.006, '#ebe1bf')
  for (const s of [-1, 1]) {
    box(p, s * 0.291, 0.582, 1.033, 0.034, 0.216, 0.02, paint)
    rod(p, [s * 0.29, 0.643, 0.981], [s * 0.376, 0.643, 0.97], 0.008, graphite)
    box(p, s * 0.373, 0.582, 0.972, 0.036, 0.136, 0.045, graphite, 0.007)
    box(p, s * 0.266, 0.315, 1.095, 0.091, 0.048, 0.015, '#f6efcf')
    box(p, s * 0.306, 0.315, 1.102, 0.016, 0.048, 0.013, yellow)
  }
  const curtain = moving(p, 0.329, 0.764, -0.203)
  box(curtain, 0, -0.239, 0, 0.019, 0.478, 1.466, '#bd4c30')
  for (let i = 0; i < 9; i++)
    box(curtain, 0.011, -0.239, -0.662 + i * 0.166, 0.005, 0.478, 0.008, '#ae422a')
  box(curtain, 0, -0.476, 0, 0.027, 0.024, 1.466, alloy)
  batch(curtain)
  box(p, 0.344, 0.78, -0.201, 0.015, 0.058, 1.51, graphite)
  label(p, 0.353, 0.782, -0.2, 0.695, 0.038, 'FRESH   PRODUCE', white).rotation.y = half
  return curtain
}

function transfer(root: T.Group) {
  const dock = 5.74
  for (const x of [dock, right]) {
    const front = x === right ? -1.855 : -2.738
    const back = x === right ? -3.063 : -3.36
    for (const s of [-1, 1]) {
      box(root, x + 0.166 * s, deck - 0.042, (front + back) / 2, 0.022, 0.055, front - back, steel)
      for (const z of [front - 0.066, back + 0.054]) {
        box(root, x + s * 0.151, 0.14, z, 0.027, 0.235, 0.034, graphite)
        box(root, x + s * 0.151, 0.033, z, 0.049, 0.034, 0.05, yellow)
      }
    }
    for (let z = front - 0.03; z > back; z -= 0.052)
      cyl(root, x, deck - 0.021, z, 0.021, 0.317, alloy, 8).rotation.z = half
  }
  for (let i = 0; i < 4; i++)
    cyl(root, 5.93 + i * 0.053, deck - 0.021, -2.901, 0.021, 0.319, alloy, 8).rotation.x = half
  for (const s of [-1, 1]) box(root, 6.01, deck - 0.042, -2.9 + s * 0.163, 0.214, 0.059, 0.027, steel)
  // A covered tunnel conceals the handoff to the interior conveyor.
  box(root, dock, 0.604, -3.166, 0.396, 0.049, 0.388, graphite)
  for (const s of [-1, 1]) {
    box(root, dock + s * 0.188, 0.432, -3.166, 0.028, 0.319, 0.388, steel)
    box(root, dock + s * 0.188, 0.432, -2.969, 0.026, 0.319, 0.008, yellow)
  }
  for (const [x, name] of [
    [4.43, 'RECEIVING'],
    [5.74, 'DISPATCH'],
  ] as const) {
    box(root, x, 1.178, -3.207, 0.783, 0.091, 0.025, teal)
    label(root, x, 1.178, -3.193, 0.581, 0.062, name, white)
  }
  const shutter = moving(root, dock, 0.584, -2.981)
  box(shutter, 0, -0.147, 0, 0.349, 0.294, 0.013, graphite)
  for (let i = 0; i < 7; i++) {
    box(shutter, 0, -0.021 - i * 0.042, 0.009, 0.348, 0.038, 0.01, alloy)
  }
  batch(shutter)
  return shutter
}

function pallet(root: T.Group, fruit: boolean) {
  const load = moving(root)
  for (const z of [-0.128, 0, 0.128]) box(load, 0, 0.015, z, 0.262, 0.03, 0.025, '#a58056')
  for (let i = 0; i < 6; i++) box(load, -0.115 + 0.046 * i, 0.035, 0, 0.042, 0.01, 0.295, '#d4b07d')
  if (fruit) {
    for (let j = 0; j < 3; j++) {
      const y = 0.076 + j * 0.071
      for (const z of [-0.072, 0.072]) {
        box(load, 0, y, z, 0.253, 0.069, 0.139, '#2b7465')
        box(load, 0, y + 0.03, z, 0.265, 0.01, 0.145, '#65aa88')
        for (const s of [-1, 1]) {
          for (let k = -2; k <= 2; k++)
            box(load, 0.127 * s, y - 0.005, z + k * 0.023, 0.003, 0.031, 0.009, '#155040')
          for (let k = -4; k <= 4; k++)
            box(load, 0.027 * k, y - 0.005, z + 0.07 * s, 0.011, 0.031, 0.002, '#155040')
        }
      }
    }
    // Five ridges give the exposed starfruit its longitudinal profile.
    const shape = new T.Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.0072 : 0.0125,
        a = (i * Math.PI) / 5
      const x = r * Math.cos(a),
        y = r * Math.sin(a)
      if (i) shape.lineTo(x, y)
      else shape.moveTo(x, y)
    }
    const geo = new T.ExtrudeGeometry(shape, { depth: 0.029, bevelEnabled: false })
    const shades = ['#d8aa22', '#f3c932', '#c2ba29'].map(
      (color) => new T.MeshStandardMaterial({ color }),
    )
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 6; j++) {
        const piece = new T.Mesh(geo, shades[(i * 7 + j * 5) % 3])
        piece.position.set((i - 3.5) * 0.029, 0.254 + Math.sin(i + j) * 0.003, j * 0.044 - 0.128)
        piece.rotation.set(0.11 * Math.sin(i - j), 0.26 * Math.sin(i + j), i)
        load.add(piece)
      }
  } else {
    for (let i = 0; i < 3; i++)
      for (const x of [-0.064, 0.064])
        for (const z of [-0.072, 0.072]) {
          box(load, x, 0.075 + i * 0.072, z, 0.126, 0.07, 0.141, i === 2 ? '#d9b47e' : '#c3925a')
          box(load, x, 0.11 + i * 0.072, z, 0.126, 0.002, 0.015, '#e4c492')
          box(load, x, 0.077 + i * 0.072, z + Math.sign(z) * 0.071, 0.067, 0.032, 0.002, white)
          box(load, x, 0.077 + i * 0.072, z + Math.sign(z) * 0.073, 0.045, 0.008, 0.001, teal)
        }
    for (const s of [-1, 1]) {
      box(load, 0.039 * s, 0.15, 0, 0.007, 0.219, 0.293, teal)
      box(load, 0, 0.15, 0.065 * s, 0.263, 0.219, 0.007, teal)
    }
  }
  batch(load)
  return load
}

// Pivot about the front axle. The forks point along local -Z, so the same
// transform locates the cargo while turning and the tips inside its runners.
function forklift(parent: T.Group, paint = yellow, operator = 1) {
  const p = moving(parent)
  p.userData.footprint = [0.64, 0.98, 0.16]
  const wheels: { rim: T.Group; hub: T.Group; s: number; z: number }[] = []
  const driver = crew(p, 'driver', operator)
  driver.root.position.set(0, 0.106, 0.178)
  box(p, 0, 0.108, 0.159, 0.247, 0.081, 0.511, graphite)
  box(p, 0, 0.176, 0.345, 0.276, 0.185, 0.193, paint, 0.026)
  box(p, 0, 0.178, 0.443, 0.197, 0.085, 0.006, graphite)
  for (let i = 0; i < 6; i++) box(p, 0, 0.151 + i * 0.011, 0.447, 0.166, 0.003, 0.006, steel)
  box(p, 0, 0.168, 0.183, 0.219, 0.073, 0.165, paint)
  box(p, 0, 0.215, 0.18, 0.136, 0.021, 0.121, tyre, 0.008)
  box(p, 0, 0.267, 0.235, 0.133, 0.12, 0.022, tyre, 0.008).rotation.x = 0.14
  rod(p, [0, 0.164, 0.014], [0, 0.321, 0.051], 0.009, graphite)
  cyl(p, 0, 0.324, 0.058, 0.043, 0.008, tyre, 16).rotation.x = 0.51
  for (const s of [-1, 1]) {
    box(p, s * 0.117, 0.166, 0.005, 0.072, 0.046, 0.204, paint, 0.011)
    box(p, s * 0.119, 0.164, 0.32, 0.058, 0.044, 0.216, paint)
    box(p, s * 0.11, 0.13, 0.164, 0.054, 0.014, 0.128, steel)
    for (const z of [0, 0.32]) {
      const hub = moving(p, s * 0.119, z ? 0.061 : 0.075, z)
      const rim = moving(hub)
      wheel(rim, z ? 0.061 : 0.075, s)
      batch(rim)
      wheels.push({ rim, hub, s, z })
      rod(p, [s * 0.122, 0.177, z], [s * 0.105, 0.504, z * 0.85 + 0.024], 0.01, graphite)
    }
    // Mast, rails, hydraulic rams and lift chain.
    box(p, s * 0.098, 0.334, -0.096, 0.026, 0.592, 0.042, graphite)
    box(p, s * 0.092, 0.339, -0.119, 0.016, 0.574, 0.013, alloy)
    cyl(p, s * 0.062, 0.251, -0.086, 0.013, 0.381, steel, 9)
    cyl(p, s * 0.062, 0.503, -0.086, 0.006, 0.167, alloy, 8)
    box(p, s * 0.063, 0.333, -0.116, 0.008, 0.537, 0.008, tyre)
    box(p, s * 0.113, 0.503, 0.156, 0.022, 0.022, 0.333, graphite)
    box(p, s * 0.109, 0.487, 0.017, 0.041, 0.023, 0.033, white)
    box(p, s * 0.098, 0.21, 0.441, 0.048, 0.023, 0.012, red)
  }
  for (let j = 0; j < 6; j++) box(p, 0, 0.504, 0.011 + j * 0.058, 0.21, 0.014, 0.034, graphite)
  box(p, 0, 0.61, -0.097, 0.219, 0.038, 0.04, graphite)
  cyl(p, 0.062, 0.527, 0.251, 0.019, 0.024, steel)
  const lamp = moving(p, 0.062, 0.55, 0.251)
  cyl(lamp, 0, 0, 0, 0.02, 0.028, '#ff8b11', 10, 0.016)
  box(lamp, 0, 0.001, 0.015, 0.019, 0.018, 0.008, '#fff588')
  batch(lamp)
  const carriage = moving(p)
  for (const y of [0.055, 0.188]) box(carriage, 0, y, -0.135, 0.27, 0.024, 0.025, steel)
  for (const s of [-1, 1]) {
    box(carriage, s * 0.119, 0.125, -0.135, 0.015, 0.215, 0.021, graphite)
    box(carriage, s * 0.072, 0.102, -0.151, 0.031, 0.167, 0.015, graphite)
    box(carriage, s * 0.072, 0.023, -reach, 0.031, 0.013, 0.285, steel)
  }
  batch(carriage)
  const mast = moving(p)
  for (const s of [-1, 1]) {
    box(mast, s * 0.078, 0.349, -0.108, 0.012, 0.518, 0.029, steel)
  }
  box(mast, 0, 0.598, -0.108, 0.166, 0.021, 0.029, steel)
  batch(mast)
  batch(p)
  function drive(
    time: number,
    height: number,
    travel: number,
    angle: number,
    steering: number,
    reverse: number,
  ) {
    carriage.position.y = height - floor
    mast.position.y = Math.max(0, carriage.position.y - 0.36)
    lamp.rotation.y = time * 11
    driver.tick(time, undefined, steering, reverse)
    for (const { rim, hub, s, z } of wheels) {
      hub.rotation.y = z ? steering * 1.25 : 0
      rim.rotation.x = ((z || -s * 0.119) * angle - travel) / (z ? 0.061 : 0.075)
    }
  }
  return { p, drive }
}

const step = (v: number, a: number, b: number) => T.MathUtils.smoothstep(v, a, b)

export function logistics(parent: T.Group) {
  const root = group(parent)
  const curtain = lorry(root)
  const shutter = transfer(root)
  const produce = pallet(root, true),
    cases = pallet(root, false)
  const { p, drive: operate } = forklift(root)
  const receiver = crew(root, 'warehouse', 0)
  receiver.root.position.y = floor
  const patrol = workRoute([5.77, -1.303], [6.356, -1.303], 2.76, 3.63, 3.12, 0)
  // The divider protects a short pedestrian route on the street side.
  for (const x of [5.69, 6.48]) cyl(root, x, 0.126, -1.575, 0.013, 0.242, yellow, 8)
  for (const h of [0.116, 0.224]) box(root, 6.085, h, -1.575, 0.821, 0.018, 0.018, yellow)
  batch(root)
  function update(time: number) {
    // One 36 s cycle. The second half reverses the material flow, not
    // the operator's clock. The side curtain closes over the next lot.
    const clock = (time + 3.45) % 36
    const incoming = clock < 18
    const t = incoming ? clock : 36 - clock
    const insert = step(t, 0.8, 2.1),
      back = step(t, 2.9, 4.93),
      pivot = step(t, 5.1, 7.62)
    const drive = step(t, 7.78, 9.74),
      retreat = step(t, 10.49, 11.86)
    const yaw = half - pivot * Math.PI
    const x =
      left +
      reach +
      0.373 * (1 - insert) +
      (turn - left - reach) * back +
      (right - reach - turn) * drive -
      0.374 * retreat
    const lift = step(t, 2.13, 2.82) - step(t, 9.86, 10.43)
    const carryLow = step(t, 4.07, 5.06) - step(t, 7.66, 8.48)
    const height = deck + 0.039 * lift - 0.245 * carryLow
    p.position.set(x, floor, lane)
    p.rotation.y = yaw
    const steering = step(t, 4.85, 5.18) - step(t, 7.53, 7.83)
    const reversing = incoming
      ? step(t, 2.26, 2.84) - step(t, 4.74, 5.36) + step(t, 9.96, 10.49) - step(t, 11.68, 12.29)
      : step(t, 0.48, 1.1) - step(t, 2.23, 2.81) + step(t, 7.55, 8.06) - step(t, 9.89, 10.48)
    operate(time, height, (x - turn) * (pivot < 0.5 ? -1 : 1), yaw - half, steering, reversing)
    curtain.scale.y = 1 - 0.968 * step(t, 0.12, 0.93)
    shutter.scale.y = 0.019 + 0.981 * step(t, 17.32, 17.97)
    produce.visible = incoming
    cases.visible = !incoming
    const cargo = incoming ? produce : cases
    if (t < 2.1) {
      cargo.position.set(left, deck, lane)
      cargo.rotation.y = 0
    } else if (t <= 10.43) {
      cargo.position.set(x - Math.sin(yaw) * reach, height, lane - Math.cos(yaw) * reach)
      cargo.rotation.y = yaw - half
    } else {
      // Chain transfer changes direction twice without rotating the load.
      cargo.position.set(
        right - (right - 5.74) * step(t, 14.1, 15.73),
        deck,
        lane - 0.8 * step(t, 11.91, 14.1) - 0.302 * step(t, 15.73, 17.91),
      )
      cargo.rotation.y = -Math.PI
    }
    receiver.tick(time + 0.64, patrol)
  }
  update(0)
  return update
}

// A02's middle shelf, between the two blue uprights in the second bay.
// Follow the same route in reverse to retrieve the cases for dispatch.
export function putaway(parent: T.Group) {
  const aisle = 5.05,
    staging = -4.8
  const shelf = new T.Vector3(5.919, floor + 0.533 + 0.012, -6.2085)
  const root = group(parent)
  const cargo = pallet(root, false)
  const { p, drive } = forklift(root, '#c55232', 2)
  p.name = 'A02 forklift'
  cargo.name = 'A02 pallet'
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      box(root, aisle + x * 0.19, floor + 0.002, staging + z * 0.127, 0.014, 0.003, 0.111, yellow)
      box(root, aisle + x * 0.139, floor + 0.002, staging + z * 0.176, 0.091, 0.003, 0.013, yellow)
    }
  }
  batch(root)

  function update(time: number) {
    const clock = time % 34
    const t = Math.min(clock, 34 - clock)
    const approach = 0.34 * (1 - step(t, 0.45, 1.65))
    const reverse = (staging - reach - shelf.z) * step(t, 2.6, 6)
    const pivot = half * step(t, 6.15, 7.77)
    const steering = step(t, 5.94, 6.2) - step(t, 7.72, 8.03)
    const insertion = (shelf.x - reach - aisle) * step(t, 9.87, 11.68)
    const retreat = 0.39 * step(t, 12.75, 14.12)
    const low = floor + 0.065
    const height =
      floor +
      0.065 * step(t, 1.77, 2.48) +
      (shelf.y + 0.055 - low) * step(t, 7.93, 9.72) -
      0.055 * step(t, 11.84, 12.54) -
      (shelf.y - low) * step(t, 14.25, 16.04)
    p.position.set(aisle + insertion - retreat, floor, staging - reach - approach - reverse)
    p.rotation.y = -Math.PI + pivot
    const reversing =
      clock < 17
        ? step(t, 1.92, 2.58) - step(t, 5.79, 6.24) + step(t, 12.13, 12.71) - step(t, 14, 14.65)
        : step(t, 0.16, 0.61) - step(t, 1.68, 2.1) + step(t, 9.64, 10.31) - step(t, 11.77, 12.34)
    drive(time, height, insertion - retreat - approach - reverse, pivot, steering, reversing)

    // Only lower a free carriage after the tines have cleared the rack.
    if (t < 1.65) cargo.position.set(aisle, floor, staging)
    else if (t >= 12.54) cargo.position.copy(shelf)
    else
      cargo.position.set(
        p.position.x + reach * Math.sin(pivot),
        height,
        p.position.z + reach * Math.cos(pivot),
      )
    cargo.rotation.y = pivot - half
  }
  update(0)
  return update
}
