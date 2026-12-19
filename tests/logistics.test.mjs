import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Vector3 } from 'three'
import { batch } from '../src/kit.ts'
import { logistics, putaway } from '../src/logistics.ts'
import { walkableWarehouse } from '../src/places.ts'

function stubCanvas(t) {
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillText() {} }) }) }
  t.after(() => delete globalThis.document)
}

test('forklift carries both loads continuously between lorry and conveyor', (t) => {
  stubCanvas(t)
  const scene = new Group()
  const update = logistics(scene)
  batch(scene)

  // Identify the two alternating loads and the turning vehicle by motion,
  // independent of the order in which scenery and crew were added.
  const actors = scene.children[0].children.filter((o) => o.userData.dynamic)
  const initial = actors.map((o) => ({ visible: o.visible, yaw: o.rotation.y }))
  update(18)
  const loads = actors.filter((o, i) => o.visible !== initial[i].visible)
  const lift = actors.find(
    (o, i) => o.visible && initial[i].visible && Math.abs(o.rotation.y - initial[i].yaw) > 3,
  )
  assert.equal(loads.length, 2)
  assert.ok(lift)

  const paths = new Map(loads.map((load) => [load, new Box3()]))
  const lastLift = new Vector3(),
    lastLoad = new Vector3()
  let lastYaw
  for (let frame = 0; frame <= 36 * 60; frame++) {
    const time = frame / 60
    update(time)
    const active = loads.filter((o) => o.visible)
    assert.equal(active.length, 1)
    const point = active[0].position
    paths.get(active[0]).expandByPoint(point)
    if (frame) {
      assert.ok(lastLift.distanceTo(lift.position) < 0.015, 'forklift jumped at ' + time)
      assert.ok(Math.abs(lastYaw - lift.rotation.y) < 0.05, 'forklift spun at ' + time)
      assert.ok(lastLoad.distanceTo(point) < 0.015, 'pallet jumped at ' + time)
    }
    lastLift.copy(lift.position)
    lastLoad.copy(point)
    lastYaw = lift.rotation.y
    // While turning, the load stays centred and low on the forks.
    if (Math.abs(lastYaw) < 1.5) {
      const local = lift.worldToLocal(point.clone())
      assert.ok(Math.abs(local.x) < 0.001 && Math.abs(local.z + 0.3) < 0.001)
      assert.ok(local.y > 0 && local.y < 0.1)
    }
  }
  for (const path of paths.values()) {
    const span = path.getSize(new Vector3())
    assert.ok(span.x > 1.6 && span.y > 0.2 && span.z > 1)
  }
})

test('A02 truck puts a pallet on the shelf and retrieves it without clipping other stock', (t) => {
  stubCanvas(t)
  const warehouse = new Group()
  warehouse.position.set(6.2, 0.018, -4.4)
  walkableWarehouse(warehouse)
  warehouse.updateMatrixWorld()
  const obstacles = []
  warehouse.traverse((o) => {
    if (o.isMesh) obstacles.push(new Box3().setFromObject(o))
  })
  const scene = new Group()
  const update = putaway(scene)
  batch(scene)
  const pallet = scene.getObjectByName('A02 pallet')
  const lift = scene.getObjectByName('A02 forklift')
  const start = pallet.position.clone()
  const previous = start.clone()
  const bounds = new Box3()
  for (let frame = 0; frame <= 34 * 60; frame++) {
    const time = frame / 60
    update(time)
    assert.ok(previous.distanceTo(pallet.position) < 0.015, 'pallet jumped at ' + time)
    previous.copy(pallet.position)
    // Allow contact between the pallet runners and the shelf.
    bounds.setFromObject(pallet).expandByScalar(-0.0001)
    assert.ok(!obstacles.some((box) => bounds.intersectsBox(box)), 'collision at ' + time)
    if (time === 17) {
      assert.ok(pallet.position.distanceTo(new Vector3(5.919, 0.563, -6.2085)) < 0.001)
      assert.ok(lift.position.x < 5.3, 'forks should be clear of the rack')
    }
  }
  assert.ok(pallet.position.distanceTo(start) < 0.001)
})
