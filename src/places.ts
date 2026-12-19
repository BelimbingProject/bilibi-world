import { MathUtils, Vector3, type Group } from 'three'
import { form } from './crew.ts'
import { portrait } from './portraits.ts'
import { ball, batch, box, cyl, group, label, logo, rod } from './kit.ts'

// These are built inside each existing facade, in four-metre campus units.
// The street is +Z. A visitor comes in via dock 03 or the east café door.
const iron = '#29373a',
  slate = '#47595c',
  mist = '#bdcac7',
  cream = '#f2ecda'
const oak = '#b68350',
  walnut = '#624635',
  leaf = '#185444',
  gold = '#e9b43d'
const rackBlue = '#36546a',
  rail = '#c85d27'

// One banded pallet of cases. Use a single core with seams on the exposed
// faces to suggest multiple layers, even when all three racks are in view.
function load(p: Group, x: number, y: number, z: number, n: number) {
  const stack = group(p, x, y, z)
  const h = 0.26 + (n % 3) * 0.045
  for (const dz of [-0.136, 0, 0.136]) box(stack, 0, 0.014, dz, 0.303, 0.028, 0.028, walnut)
  box(stack, 0, 0.032, 0, 0.312, 0.012, 0.316, oak)
  box(stack, 0, 0.038 + h / 2, 0, 0.292, h, 0.299, ['#c79562', '#be8959', '#caa370'][n % 3])
  for (const ratio of [1 / 3, 2 / 3]) box(stack, 0, 0.038 + h * ratio, 0, 0.295, 0.003, 0.301, '#885d3e')
  for (const strap of [-0.092, 0.092])
    box(stack, 0, 0.038 + h / 2, strap, 0.297, h + 0.004, 0.009, slate)
  box(stack, 0, 0.038 + h * 0.74, 0, 0.3, 0.051, 0.071, cream)
  box(stack, 0, 0.038 + h * 0.74, 0, 0.302, 0.018, 0.05, iron)
}

function storage(p: Group, x: number, index: number) {
  const rack = group(p, x, 0, -0.58)
  for (let i = 0; i < 4; i++) {
    for (const side of [-1, 1]) {
      box(rack, side * 0.166, 0.776, -0.703 * i, 0.026, 1.552, 0.026, rackBlue)
      box(rack, side * 0.166, 0.063, -0.703 * i, 0.047, 0.126, 0.046, gold)
    }
  }
  for (let level = 0; level < 3; level++) {
    const y = 0.04 + 0.493 * level
    box(rack, 0, y, -1.054, 0.309, 0.024, 2.106, slate)
    for (const side of [-1, 1]) box(rack, side * 0.16, y, -1.054, 0.028, 0.041, 2.126, rail)
    for (let k = 0; k < 6; k++) {
      // The middle bay of A02 is served by the moving putaway truck.
      if (index === 1 && level === 1 && (k === 2 || k === 3)) continue
      const n = index * 13 + level * 6 + k
      if (n % 7 !== 4) load(rack, 0, y + 0.012, -0.1755 - k * 0.351, n)
    }
    for (const end of [0, -2.108]) {
      box(rack, 0, y, end, 0.332, 0.02, 0.026, rackBlue)
      box(rack, 0, y + 0.244, end, 0.57, 0.016, 0.018, rackBlue).rotation.z = level % 2 ? 0.986 : -0.986
    }
  }
  box(rack, 0, 1.529, -1.054, 0.332, 0.025, 2.13, rackBlue)
  box(rack, 0, 1.439, 0.019, 0.32, 0.167, 0.02, iron)
  label(rack, 0, 1.444, 0.032, 0.206, 0.105, ['A01', 'A02', 'A03'][index], cream)
}

function dispatch(p: Group) {
  const bench = group(p, 1.865, 0, 0.012)
  for (const side of [-1, 1]) {
    box(bench, side * 0.33, 0.121, 0, 0.03, 0.242, 0.21, slate)
    box(bench, side * 0.33, 0.01, 0, 0.049, 0.019, 0.247, iron)
  }
  box(bench, 0, 0.114, -0.067, 0.65, 0.035, 0.017, iron)
  box(bench, 0, 0.247, 0, 0.756, 0.025, 0.274, '#ad8764')
  box(bench, 0.156, 0.265, -0.029, 0.104, 0.011, 0.072, iron)
  box(bench, 0.156, 0.325, -0.054, 0.015, 0.112, 0.014, slate)
  box(bench, 0.156, 0.369, -0.037, 0.214, 0.126, 0.016, iron)
  box(bench, 0.156, 0.369, -0.028, 0.205, 0.117, 0.003, '#e3edec')
  box(bench, 0.156, 0.412, -0.026, 0.205, 0.03, 0.003, leaf)
  label(bench, 0.156, 0.411, -0.024, 0.158, 0.017, 'bilibi  /  Dispatch', cream)
  label(bench, 0.156, 0.374, -0.024, 0.135, 0.022, 'SO-1042', iron)
  label(bench, 0.156, 0.339, -0.024, 0.143, 0.019, '25 cartons', leaf)
  box(bench, 0.16, 0.265, 0.062, 0.127, 0.01, 0.048, iron)
  box(bench, 0.258, 0.265, 0.062, 0.018, 0.01, 0.025, iron)
  // Scale, label printer and a carton awaiting its label.
  box(bench, -0.22, 0.272, 0.012, 0.184, 0.025, 0.18, slate)
  box(bench, -0.22, 0.287, 0.012, 0.176, 0.01, 0.169, mist)
  box(bench, -0.22, 0.352, 0.012, 0.148, 0.119, 0.131, '#c49969')
  box(bench, -0.22, 0.352, 0.012, 0.021, 0.121, 0.133, '#dfc08b')
  box(bench, -0.043, 0.299, -0.029, 0.086, 0.079, 0.122, iron)
  box(bench, -0.043, 0.314, 0.033, 0.051, 0.005, 0.038, cream)
  box(bench, 0, 0.812, 0, 0.745, 0.151, 0.022, slate)
  label(bench, 0, 0.815, 0.013, 0.552, 0.081, 'Dispatch', cream)
  for (const x of [-0.334, 0.334]) box(bench, x, 1.542, 0, 0.005, 1.36, 0.005, iron)
}

export function walkableWarehouse(p: Group) {
  const wall = '#cecdc4'
  box(p, -0.05, 1.11, -3.302, 4.89, 2.22, 0.056, wall)
  for (const x of [-2.466, 2.366]) box(p, x, 1.11, -1.2, 0.059, 2.22, 4.195, wall)
  for (const [a, b] of [
    [-2.496, 0.44],
    [1.26, 2.396],
  ]) {
    box(p, (a + b) / 2, 1.11, 0.9, b - a, 2.22, 0.06, wall)
    box(p, (a + b) / 2, 0.115, 0.93, b - a, 0.23, 0.03, '#878983')
  }
  box(p, 0.85, 1.512, 0.9, 0.82, 1.416, 0.06, wall)
  // Roof members, task lights and a marked route from the open bay.
  for (const z of [0.71, -0.526, -1.762, -3.046]) {
    box(p, -0.05, 2.126, z, 4.81, 0.168, 0.027, slate)
    box(p, -0.05, 2.043, z, 4.81, 0.024, 0.087, rackBlue)
    for (const x of [-2.349, 2.259]) box(p, x, 1.072, z, 0.084, 2.144, 0.089, slate)
  }
  for (const x of [-1.14, 1.14]) {
    for (const z of [-0.18, -1.45, -2.7]) {
      box(p, x, 2.002, z, 0.168, 0.04, 0.986, iron)
      box(p, x, 1.98, z, 0.135, 0.009, 0.947, '#fffbe8')
    }
  }
  for (const [i, x] of [-2.025, -0.281, 1.725].entries()) storage(p, x, i)
  for (const x of [-1.706, -0.603, 0.408, 1.303]) {
    box(p, x, 0.003, -1.08, 0.015, 0.004, 3.51, gold)
  }
  for (let i = 0; i < 3; i++) load(p, -1.977 + i * 0.362, 0.003, 0.221, i)
  box(p, 0.853, 1.116, -3.261, 1.31, 0.332, 0.023, leaf)
  label(p, 0.853, 1.12, -3.247, 1.167, 0.143, 'Finished goods', cream)
  dispatch(p)
}

// The barista and fruit graders work over fixed surfaces. Each task specifies
// palm positions. A two-link elbow solver lets them turn and lean without
// sliding their hands off the cup, fruit or tablet.
const down = new Vector3(0, -1, 0)
function joint(p: Group, x = 0, y = 0, z = 0) {
  const g = group(p, x, y, z)
  g.userData.dynamic = true
  return g
}
function reachArm(p: Group, side: number, skin: number, shirt: number, atBar: boolean) {
  const sleeve = joint(p),
    forearm = joint(p),
    hand = joint(p)
  const upper = 0.078,
    lower = 0.076
  form(
    sleeve,
    shirt,
    [
      [-0.061, 0.014, 0.014],
      [-0.058, 0.016, 0.016],
      [-0.04, 0.015, 0.016],
      [-0.015, 0.017, 0.018],
      [0.004, 0.016, 0.015],
      [0.014, 0.006, 0.008],
    ],
    9,
  )
  cyl(sleeve, 0, -0.055, 0, 0.0165, 0.005, atBar ? 0xdcd2bf : 0x344a48, 9)
  cyl(sleeve, 0, -0.067, 0, 0.013, 0.024, skin, 9, 0.014)
  form(
    forearm,
    skin,
    [
      [-0.079, 0.008, 0.009],
      [-0.069, 0.007, 0.008],
      [-0.036, 0.01, 0.011],
      [-0.015, 0.013, 0.014],
      [0, 0.013, 0.013],
      [0.009, 0.008, 0.008],
    ],
    9,
  )
  if (side < 0) {
    cyl(forearm, 0, -0.059, 0, 0.01, 0.007, iron, 9)
    cyl(forearm, side * 0.009, -0.059, 0, 0.005, 0.003, mist, 10).rotation.z = Math.PI / 2
  }
  ball(hand, 0, 0, 0.004, 0.007, 0.011, 0.015, skin)
  for (let i = 0; i < 4; i++) {
    const y = i * 0.0047 - 0.007
    rod(hand, [0, y, -0.003], [-side * 0.006, y, -0.018 + Math.abs(i - 2) * 0.002], 0.00245, skin, 6)
  }
  rod(hand, [0, 0.006, 0.009], [-side * 0.011, 0.01, 0.003], 0.0037, skin, 7)
  for (const part of [sleeve, forearm, hand]) batch(part)
  const axis = new Vector3(),
    bend = new Vector3(),
    segment = new Vector3()
  function update(torso: Group) {
    const shoulder = sleeve.position
      .set(side * 0.046, 0.104, -0.004)
      .applyQuaternion(torso.quaternion)
      .add(torso.position)
    const wrist = hand.position
    axis.subVectors(wrist, shoulder)
    const distance = axis.length()
    axis.normalize()
    const along = (distance * distance + upper * upper - lower * lower) / (2 * distance)
    const offset = Math.sqrt(Math.max(0, upper * upper - along * along))
    // Bend out to either side when working over the lip of the counter.
    bend.set(side * (atBar ? 1.1 : 0.59), atBar ? -0.36 : -1, 0.58)
    bend.addScaledVector(axis, -bend.dot(axis)).normalize()
    const elbow = forearm.position
      .copy(shoulder)
      .addScaledVector(axis, along)
      .addScaledVector(bend, offset)
    sleeve.quaternion.setFromUnitVectors(down, segment.subVectors(elbow, shoulder).normalize())
    forearm.quaternion.setFromUnitVectors(down, segment.subVectors(wrist, elbow).normalize())
  }
  return { hand, update }
}
export function attendant(p: Group, id: 0 | 1 | 2, shirt: number) {
  const atBar = id === 0
  const skin = [0xc48d69, 0x996146, 0xdaaa7e][id]
  const pants = [0x30383b, 0x41504a, 0x2f4657][id]
  const spine = joint(p, 0, 0.223)
  for (const s of [-1, 1]) {
    const leg = group(p, s * 0.026, 0, s * 0.011)
    form(
      leg,
      pants,
      [
        [0.02, 0.015, 0.016],
        [0.032, 0.017, 0.017],
        [0.044, 0.016, 0.018],
        [0.073, 0.018, 0.021],
        [0.112, 0.017, 0.018, -0.006],
        [0.119, 0.018, 0.02, -0.006],
        [0.145, 0.019, 0.02],
        [0.181, 0.022, 0.024],
        [0.214, 0.023, 0.027, -s * 0.011],
        [0.228, 0.019, 0.023, -s * 0.011],
      ],
      9,
    )
    const shoe = group(leg, 0, 0, -0.009)
    shoe.rotation.y = -s * 0.12
    form(
      shoe,
      0x322b26,
      [
        [0, 0.016, 0.035, -0.002],
        [0.006, 0.017, 0.036, -0.002],
        [0.016, 0.016, 0.034, -0.002],
        [0.019, 0.016, 0.028, 0.004],
        [0.027, 0.015, 0.018, 0.009],
      ],
      10,
    )
    if (!atBar) cyl(leg, 0, 0.043, 0, 0.019, 0.046, 0x383932, 10, 0.021)
  }
  form(
    p,
    pants,
    [
      [0.192, 0.034, 0.026],
      [0.206, 0.045, 0.03],
      [0.236, 0.042, 0.03],
    ],
    12,
  )
  form(
    spine,
    shirt,
    [
      [-0.009, 0.046, 0.033],
      [0.004, 0.045, 0.034],
      [0.017, 0.042, 0.031],
      [0.048, 0.038, 0.03],
      [0.081, 0.047, 0.033, -0.004],
      [0.102, 0.052, 0.03, -0.005],
      [0.114, 0.043, 0.024, -0.005],
      [0.122, 0.018, 0.017, -0.006],
    ],
    12,
  )
  cyl(spine, 0, 0.135, -0.009, 0.014, 0.044, skin, 12, 0.012)
  cyl(spine, 0, 0.121, -0.006, 0.02, 0.009, shirt, 12, 0.019)
  if (atBar) {
    const apron = 0x285645
    form(
      spine,
      apron,
      [
        [-0.055, 0.055, 0.039, -0.003],
        [0, 0.048, 0.035],
        [0.024, 0.045, 0.034],
        [0.064, 0.038, 0.036, -0.004],
        [0.092, 0.036, 0.037, -0.004],
      ],
      14,
    )
    for (const s of [-1, 1])
      rod(spine, [s * 0.022, 0.091, -0.034], [s * 0.018, 0.123, -0.009], 0.004, apron, 6)
    box(spine, 0, 0.041, -0.04, 0.049, 0.027, 0.003, 0x1d493b)
    box(spine, 0.015, 0.077, -0.04, 0.018, 0.008, 0.002, cream)
  } else {
    for (const s of [-1, 1])
      box(spine, s * 0.024, 0.072, -0.031, 0.019, 0.025, 0.004, shirt).rotation.y = -s * 0.34
    for (let i = 0; i < 4; i++)
      box(spine, 0, 0.092 - i * 0.016, -0.038 + i * 0.0023, 0.002, 0.002, 0.002, cream)
    cyl(spine, 0, 0.001, 0, 0.046, 0.01, 0x543d2b, 12).scale.z = 0.76
  }
  const head = joint(spine, 0, 0.167, -0.013)
  const { eyes, lips } = portrait(head, id + 2, skin, 0x35231b, 'office')
  if (!atBar) {
    cyl(head, 0, 0.016, 0, 0.045, 0.0028, 0xbda46d, 18, 0.043).scale.z = 1.1
    cyl(head, 0, 0.027, 0.001, 0.026, 0.022, 0xd9bd86, 14, 0.021).scale.z = 1.19
    cyl(head, 0, 0.021, 0.001, 0.026, 0.005, 0x62432c, 14).scale.z = 1.18
    batch(head)
  }
  const left = reachArm(p, -1, skin, shirt, atBar),
    right = reachArm(p, 1, skin, shirt, atBar)
  batch(spine)
  const update = (t: number, lean: number, turn: number, nod: number, gaze: number) => {
    const time = t + id * 2.436
    const sway = Math.sin(0.75 * time + 0.38 * Math.sin(1.13 * time))
    spine.rotation.set(-lean + 0.012 * Math.sin(time * 1.74), turn, 0.026 * sway, 'YXZ')
    head.rotation.set(
      -nod + 0.014 * Math.sin(1.22 * time),
      gaze + 0.022 * Math.sin(time * 1.011),
      0.028 * Math.sin(1.76 * time),
      'YXZ',
    )
    const cycle = time % 10.76
    const blink = Math.min(Math.abs(cycle - 1.49), Math.abs(cycle - 5.71), Math.abs(cycle - 8.55))
    eyes.scale.y = 0.035 + 0.965 * MathUtils.smoothstep(blink, 0, 0.084)
    left.update(spine)
    right.update(spine)
  }
  return { left: left.hand, right: right.hand, update, lips }
}

// Lift the drink from the worktop, turn to the customer, and set it down
// beside the till. The free hand can brace against the stone counter.
export function barista(p: Group) {
  const person = group(p, 0.217, 0.06, 0.003)
  person.rotation.y = Math.PI
  const server = attendant(person, 0, 0xf3eddf)
  const drink = joint(person)
  cyl(drink, 0, 0, 0, 0.014, 0.05, '#ec9c24', 14, 0.018)
  cyl(drink, 0, -0.003, 0, 0.0168, 0.017, cream, 14, 0.0175)
  cyl(drink, 0, 0.026, 0, 0.019, 0.004, leaf, 14)
  rod(drink, [0, 0.027, 0], [-0.009, 0.051, 0], 0.0017, cream, 6)
  batch(drink)
  const grip = new Vector3()
  return (time: number) => {
    const t = (time + 0.65) % 9.67
    const ease = (a: number, b: number) => MathUtils.smoothstep(t, a, b)
    const pass = ease(0.73, 1.66) - ease(6.68, 7.89)
    const lift = ease(0.45, 0.91) - ease(1.54, 1.92) + ease(6.45, 6.96) - ease(7.63, 8.1)
    const release = ease(2.04, 2.73) - ease(5.68, 6.32)
    const talk = ease(1.07, 1.46) - ease(2.66, 2.97)
    const look = ease(0.58, 1.32) - ease(4.48, 5.21)
    drink.position.set(0.063 - 0.046 * pass, 0.302 + 0.028 * lift, -0.089 - 0.074 * pass)
    server.right.rotation.z = -release * (1.17 + 0.14 * Math.sin(time * 3))
    server.right.position
      .copy(drink.position)
      .add(grip.set(0.022 + 0.045 * release, 0.004 + 0.011 * release, 0.007 + 0.066 * release))
    server.left.position.set(
      -0.062 + 0.008 * lift,
      0.294 + 0.001 * Math.sin(2.31 * time),
      -0.086 + 0.009 * look,
    )
    server.lips.scale.y = 1 + talk * (0.3 + 0.18 * Math.sin(20 * time) + 0.12 * Math.sin(32.6 * time))
    server.update(
      time,
      0.085 + 0.16 * (pass - release),
      -0.085 + 0.15 * pass,
      0.51 - 0.64 * look + 0.043 * Math.sin(8 * time) * talk,
      (-0.53 + 0.32 * pass) * (1 - look) + 0.036 * look,
    )
  }
}

function cafeBar(p: Group) {
  const rear = group(p, 0, 0, -1.397)
  box(rear, 0, 0.122, 0, 3.395, 0.244, 0.249, walnut)
  box(rear, 0, 0.247, 0, 3.435, 0.02, 0.268, cream)
  for (let i = -4; i <= 4; i++) {
    box(rear, i * 0.375, 0.119, 0.125, 0.37, 0.223, 0.006, oak)
    box(rear, i * 0.375, 0.21, 0.131, 0.104, 0.006, 0.007, iron)
  }
  // Espresso machine, hoppers, spill tray and tiled splashback.
  box(rear, 0, 0.399, -0.14, 3.4, 0.374, 0.012, '#91a596')
  for (let i = -16; i <= 16; i++) box(rear, i * 0.1, 0.399, -0.131, 0.003, 0.374, 0.003, cream)
  for (let j = 0; j < 4; j++) box(rear, 0, 0.286 + j * 0.094, -0.13, 3.4, 0.003, 0.003, cream)
  box(rear, -0.377, 0.324, 0, 0.324, 0.134, 0.143, slate)
  box(rear, -0.377, 0.363, 0.049, 0.333, 0.067, 0.118, mist)
  box(rear, -0.377, 0.269, 0.08, 0.323, 0.023, 0.087, iron)
  for (const x of [-0.45, -0.305]) {
    cyl(rear, x, 0.317, 0.094, 0.012, 0.029, iron, 8)
    cyl(rear, x, 0.294, 0.094, 0.013, 0.028, cream, 10, 0.019)
    cyl(rear, x, 0.358, 0.11, 0.015, 0.009, iron, 10).rotation.x = Math.PI / 2
  }
  for (const x of [-0.742, -0.608]) {
    box(rear, x, 0.32, 0.012, 0.093, 0.124, 0.117, iron)
    cyl(rear, x, 0.403, 0.012, 0.026, 0.056, '#633f2b', 12, 0.049)
    cyl(rear, x, 0.435, 0.012, 0.052, 0.01, slate, 12)
  }
  for (let i = 0; i < 3; i++) {
    const x = 0.175 + i * 0.185
    box(rear, x, 0.284, 0.018, 0.111, 0.054, 0.118, slate)
    cyl(rear, x, 0.367, 0.018, 0.037, 0.124, ['#db863b', '#c4ba53', '#b25336'][i], 10, 0.06)
    cyl(rear, x, 0.435, 0.018, 0.064, 0.012, iron, 12)
  }
  const menu = group(p, 0, 0.626, -1.465)
  box(menu, 0, 0, 0, 2.368, 0.435, 0.045, walnut)
  box(menu, 0, 0, 0.025, 2.327, 0.389, 0.013, '#223d33')
  for (const x of [-0.406, 0.406]) box(menu, x, 0, 0.034, 0.005, 0.305, 0.005, '#af9670')
  for (const [i, lines] of [
    ['Cold pressed', 'Starfruit   RM 9', 'Orange   RM 8'],
    ['Coffee', 'Long black   RM 8', 'Latte   RM 11'],
    ['Smoothies', 'Mango   RM 12', 'Berry   RM 12'],
  ].entries()) {
    const x = (i - 1) * 0.778
    for (const [row, line] of lines.entries())
      label(
        menu,
        x,
        0.105 - row * 0.103,
        0.035,
        0.633,
        row === 0 ? 0.083 : 0.052,
        line,
        row === 0 ? '#edbf7b' : cream,
      )
  }
  // Opening for staff behind the bar, with storage for juice deliveries.
  for (const s of [-1, 1]) box(p, s * 0.911, 0.127, -0.512, 0.058, 0.254, 1.208, walnut)
  box(p, 0, 0.13, 0.112, 1.81, 0.26, 0.092, oak)
  box(p, 0, 0.267, 0.116, 1.84, 0.018, 0.115, '#e2ddd1')
  for (let i = 0; i < 4; i++) {
    const y = 0.065 + i * 0.118
    box(p, -1.503, y, -1.243, 0.512, 0.114, 0.254, '#c4945e')
    box(p, -1.503, y, -1.112, 0.298, 0.081, 0.009, cream)
    logo(p, -1.503, y, -1.105, 0.052)
  }
}

export function walkableShop(p: Group) {
  const stone = '#d4c8b6'
  box(p, 0, 0.451, -1.555, 4.187, 0.902, 0.065, stone)
  for (const s of [-1, 1]) {
    for (const [z, d] of [
      [-1.449, 0.253],
      [0.108, 0.115],
    ]) {
      box(p, 2.061 * s, 0.45, z, 0.065, 0.9, d, stone)
    }
    box(p, 2.061 * s, 0.027, -0.636, 0.065, 0.054, 1.381, stone)
    box(p, 2.061 * s, 0.874, -0.636, 0.065, 0.052, 1.381, stone)
    box(p, s * 1.981, 0.451, 0.123, 0.208, 0.902, 0.083, stone)
    box(p, s * 0.934, 0.451, 0.123, 0.15, 0.902, 0.083, stone)
    box(p, s * 1.446, 0.855, 0.142, 0.883, 0.09, 0.07, oak)
    // Window seating with splayed steel stools.
    box(p, s * 1.959, 0.218, -0.645, 0.233, 0.019, 1.205, oak)
    for (let j = 0; j < 3; j++) {
      const z = -0.191 - 0.398 * j
      const stool = group(p, s * 1.734, 0, z)
      for (const dx of [-0.041, 0.041])
        for (const dz of [-0.041, 0.041])
          rod(stool, [dx * 1.34, 0, dz * 1.34], [dx, 0.14, dz], 0.005, iron, 5)
      cyl(stool, 0, 0.143, 0, 0.073, 0.013, walnut, 12)
      cyl(stool, 0, 0.151, 0, 0.068, 0.009, leaf, 12)
      box(p, s * 1.987, 0.107, z, 0.064, 0.207, 0.021, iron)
      const shade = group(p, s * 1.86, 0.556, z)
      cyl(shade, 0, 0.181, 0, 0.004, 0.32, iron, 6)
      cyl(shade, 0, 0, 0, 0.072, 0.072, oak, 12, 0.034)
      cyl(shade, 0, -0.036, 0, 0.066, 0.006, '#ffe9b7', 12)
    }
  }
  box(p, -1.446, 0.014, 0.146, 0.883, 0.028, 0.062, iron)
  box(p, 0, 0.836, 0.135, 1.781, 0.127, 0.06, oak)
  for (const x of [1.015, 1.876]) box(p, x, 0.397, 0.179, 0.028, 0.795, 0.043, iron)
  box(p, 1.446, 0.789, 0.179, 0.89, 0.024, 0.043, iron)
  label(p, 1.446, 0.852, 0.18, 0.401, 0.054, 'Welcome', cream)
  cafeBar(p)
}
