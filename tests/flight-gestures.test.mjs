import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three'
import { gestures, magnify } from '../src/flight-gestures.ts'
import { entrance, sites, walker } from '../src/office-walk.ts'
import { aerialView, placeCamera } from '../src/office-scene.ts'

const phone = { width: 390, height: 740 }
const at = { x: 165, y: 420 }
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' versus ' + b)

test('small touch drift is a tap, a cancelled or dragged gesture never is', () => {
  const p = { ...entrance }
  const g = gestures(p)
  g.down(1, at, phone)
  assert.equal(g.up(1, { x: 167, y: 424 }), true)
  g.down(2, at, phone)
  assert.equal(g.up(2), false)
  g.down(3, at, phone)
  g.move(3, { x: 180, y: 420 })
  assert.equal(g.up(3, at), false)
  g.down(4, at, phone)
  g.clear()
  assert.equal(g.up(4, at), false)
  assert.deepEqual(p, entrance)
})

test('a vertical stroke changes height independently of finger drift and frame count', () => {
  const p = { ...entrance }
  const g = gestures(p)
  const end = { x: 171, y: 151 }
  g.down(1, at, phone)
  assert.equal(g.up(1, end), false)
  assert.ok(p.y > 6 && p.pitch < entrance.pitch)
  assert.equal(p.yaw, entrance.yaw)
  g.down(2, end, phone)
  for (let y = end.y + 1; y < at.y; y++) g.move(2, { x: end.x, y })
  g.up(2, at)
  close(p.y, entrance.y)
  close(p.pitch, entrance.pitch)
  g.down(3, at, phone)
  g.up(3, { x: 263, y: 433 })
  assert.ok(p.yaw < entrance.yaw)
  close(p.y, entrance.y)
})

function direction(p, frame, focus) {
  const c = new PerspectiveCamera()
  placeCamera(c, p, frame.width / frame.height)
  const r = new Raycaster()
  r.setFromCamera(new Vector2((2 * focus.x) / frame.width - 1, 1 - (2 * focus.y) / frame.height), c)
  return r.ray.direction
}
test('a moving pinch keeps the same 3D detail under its midpoint in both orientations', () => {
  for (const frame of [phone, { width: 1360, height: 750 }]) {
    const p = { ...sites.docks }
    const g = gestures(p)
    const before = direction(p, frame, { x: 155, y: 300 })
    g.down(1, { x: 125, y: 260 }, frame)
    g.down(2, { x: 185, y: 340 }, frame)
    g.move(1, { x: 134, y: 185 })
    g.move(2, { x: 254, y: 345 })
    close(p.zoom, 2)
    close(direction(p, frame, { x: 194, y: 265 }).distanceTo(before), 0)
    g.move(1, { x: 140, y: 280 })
    g.move(2, { x: 170, y: 320 })
    close(p.zoom, 0.65)
    close(direction(p, frame, { x: 155, y: 300 }).distanceTo(before), 0)
    assert.equal(p.y, sites.docks.y)
    assert.equal(g.up(1, { x: 140, y: 280 }), false)
    assert.equal(g.up(2, { x: 170, y: 320 }), false)
    assert.equal(g.active(), false)
  }
})

test('extra fingers and a cancelled pinch do not jump, move or open a display', () => {
  const p = { ...entrance }
  const g = gestures(p)
  g.down(1, at, phone)
  g.down(2, at, phone)
  g.move(2, { x: 250, y: at.y })
  close(p.zoom, 5)
  const after = { ...p }
  g.down(3, at, phone)
  g.move(1, { x: 20, y: at.y })
  g.up(3)
  g.up(2)
  assert.equal(g.up(1, { x: 20, y: at.y }), false)
  assert.deepEqual(p, after)
  magnify(p, after, phone, at, at, 1 / p.zoom)
  close(p.zoom, 1)
  g.down(4, at, phone)
  assert.equal(g.up(4, at), true)
})

test('tap travel crosses the facade, accepts a new destination and preserves the lens and altitude', () => {
  for (const reduced of [false, true]) {
    const v = walker(reduced)
    const p = { ...entrance, z: 13, y: 1.9, zoom: 2 }
    v.reset(p)
    v.travel({ x: 0, z: 2 })
    assert.equal(v.moving(), !reduced)
    v.tick(0.25)
    assert.ok(v.pose.z < 13)
    const end = { x: -1, z: -1 }
    v.travel(end)
    v.tick(1.5)
    assert.deepEqual(v.pose, { ...p, ...end })
    assert.equal(v.moving(), false)
    v.flyTo(sites.campus)
    v.tick(4)
    assert.deepEqual(v.pose, sites.campus)
  }
})

test('an overhead tap keeps a loading bay in frame, then a downward swipe levels the view', () => {
  const v = walker(false)
  v.reset(sites.campus)
  const c = new PerspectiveCamera()
  placeCamera(c, v.pose, phone.width / phone.height)
  const spot = new Vector3(sites.docks.x, 0.4, sites.docks.z)
  v.travel(aerialView(c, spot))
  v.tick(1.5)
  close(v.pose.y, sites.campus.y)
  placeCamera(c, v.pose, phone.width / phone.height)
  const screen = spot.clone().project(c)
  close(screen.x, 0)
  close(screen.y, 0)
  assert.ok(screen.z < 1)
  const g = gestures(v.pose)
  g.down(1, { x: 135, y: 75 }, phone)
  g.up(1, { x: 136, y: 595 })
  assert.ok(v.pose.y < 2 && v.pose.y > 1)
  close(v.pose.pitch, -0.12)
})
