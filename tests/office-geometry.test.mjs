import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three'
import { batch } from '../src/kit.ts'
import { officeModel } from '../src/office-model.ts'
import { placeCamera } from '../src/office-scene.ts'
import {
  atDesk,
  clear,
  entrance,
  local,
  routeTo,
  site,
  sites,
  walkable,
  walker,
} from '../src/office-walk.ts'
import { rooms } from '../src/sales.ts'

test('guided indoor routes connect every pair of stops without crossing furniture', () => {
  const stops = [['entrance', entrance], ...rooms.map((name) => [name, atDesk(name)])]
  for (const [from, start] of stops) {
    assert.ok(walkable(start.x, start.z), from)
    for (const [to, end] of stops) {
      if (from === to) continue
      const label = from + ' to ' + to
      const route = routeTo(start, end)
      assert.deepEqual(route.at(-1), end, label)
      let previous = start
      for (const point of route) {
        assert.ok(walkable(point.x, point.z) && clear(previous, point), label)
        previous = point
      }

      const visitor = walker(false)
      Object.assign(visitor.pose, start)
      visitor.walkTo(end, end)
      for (let frame = 0; frame < 240; frame++) {
        visitor.tick(1 / 30)
        assert.ok(walkable(visitor.pose.x, visitor.pose.z), label)
      }
      assert.deepEqual(visitor.pose, end, label)
    }
  }
})

test('office coordinates round-trip across the campus', () => {
  assert.deepEqual(site({ x: 0, y: 0, z: 0 }), { x: 6.13, y: 0.085, z: 4.37 })
  for (const p of [...Object.values(sites), ...rooms.map(atDesk)]) {
    const { x, y, z } = site(p)
    const q = local(x, y, z)
    assert.ok(Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < 1e-9)
  }
})

test('manual flight can cross the roof, walls and furniture in both directions', () => {
  const visitor = walker(false)
  const step = (right = 0, forward = 0, lift = 0) => visitor.tick(1 / 30, right, forward, 0, 0, lift)
  const until = (condition, action) => {
    for (let i = 0; i < 600 && !condition(); i++) action()
    assert.ok(condition(), JSON.stringify(visitor.pose))
  }
  // Fly over the meeting table, through the window and across the service
  // road into the depot, all under manual control.
  until(
    () => site(visitor.pose).x >= 7.05,
    () => step(0, 1),
  )
  until(
    () => site(visitor.pose).z < -3.88,
    () => step(-1),
  )
  const depot = site(visitor.pose)
  assert.ok(depot.x > 6.9 && depot.x < 7.2 && depot.z > -4 && depot.y < 1)
  until(
    () => visitor.pose.x > 5,
    () => step(1),
  )

  // Leave the aisle to cross both desks and the closed part of the partition.
  visitor.reset({ ...entrance, x: 2 })
  until(
    () => visitor.pose.z < -6,
    () => step(0, 1),
  )
  until(
    () => visitor.pose.z > 9.5,
    () => step(0, -1),
  )

  visitor.reset()
  until(
    () => site(visitor.pose).y > 2.5,
    () => step(0, 0, 1),
  )
  until(
    () => visitor.pose.y < 1.6,
    () => step(0, 0, -1),
  )
})

test('the guided approach glides through the west entrance and yields to manual input', () => {
  const visitor = walker(false)
  visitor.reset(sites.campus)
  visitor.flyTo(entrance, true)
  assert.ok(visitor.moving())
  let doorway = false
  for (let i = 0; i < 300 && visitor.moving(); i++) {
    visitor.tick(1 / 60)
    const { x, y, z } = site(visitor.pose)
    if (Math.abs(x - 3.32) < 0.05 && Math.abs(z - 4.37) < 0.3 && y > 0.09 && y < 0.83) doorway = true
  }
  assert.ok(doorway)
  assert.equal(visitor.moving(), false)
  const { x, y, z, yaw, pitch } = visitor.pose
  assert.deepEqual({ x, y, z, yaw, pitch }, entrance)

  visitor.reset(sites.campus)
  visitor.flyTo(entrance, true)
  for (let i = 0; i < 60; i++) visitor.tick(1 / 60)
  const start = visitor.pose.x
  visitor.tick(1 / 30, 1)
  assert.notEqual(visitor.pose.x, start)
  assert.equal(visitor.moving(), false)
  const interrupted = { ...visitor.pose }
  visitor.tick(1)
  assert.deepEqual(visitor.pose, interrupted)

  const reduced = walker(true)
  reduced.reset(sites.campus)
  reduced.flyTo(entrance, true)
  assert.equal(reduced.moving(), false)
  assert.deepEqual(site(reduced.pose), site(entrance))
})

test('each Bilibi display is visible and selectable from its station on desktop and mobile', (t) => {
  // The labels need a canvas, but their texture pixels do not affect the rays.
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillText() {} }) }) }
  t.after(() => {
    delete globalThis.document
  })
  const root = new Group()
  const office = officeModel(root)
  batch(root)
  const camera = new PerspectiveCamera(58, 1, 0.04, 45)
  const ray = new Raycaster()
  for (const time of [0, 2, 5]) {
    office.tick(time)
    root.updateMatrixWorld()
    for (const name of rooms) {
      const panel = office[name]
      const center = panel.getWorldPosition(new Vector3())
      for (const aspect of [16 / 9, 1, 390 / 844]) {
        const label = name + ' at ' + time + 's, aspect ' + aspect
        placeCamera(camera, atDesk(name), aspect)
        const ndc = center.clone().project(camera)
        assert.ok(Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1 && Math.abs(ndc.z) < 1, label)
        ray.setFromCamera(new Vector2(ndc.x, ndc.y), camera)
        const hit = ray.intersectObject(root)[0]
        assert.equal(hit?.object.userData.display, name, label + ' occluded')
        assert.equal(hit.object.uuid, panel.uuid, label)
      }
    }
  }
})
