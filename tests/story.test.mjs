import { test } from 'node:test'
import assert from 'node:assert/strict'
import { snapshot, chapters, route, duration } from '../src/story.ts'
import { buildWorld } from '../src/world.ts'
import { batch } from '../src/kit.ts'
import { Group, InstancedMesh } from 'three'

test('each timeline selection lands on the intended screen', () => {
  chapters.forEach(({ at }, index) => assert.equal(snapshot(at).chapter, index))
  assert.equal(snapshot(duration).paid, true)
  assert.equal(snapshot(0).paid, false)
})

test('stock, line, dispatch and payment reconcile even after scrubbing', () => {
  assert.equal(snapshot(15).made, 0)
  assert.equal(snapshot(20).made, 150)
  assert.equal(snapshot(30).made + 200, 500)
  assert.equal(snapshot(30).cartons * 20, 500)
  assert.equal(snapshot(34.9).delivered, false)
  assert.equal(snapshot(35).delivered, true)
  assert.equal(snapshot(39).paid, false)
  assert.equal(snapshot(40).paid, true)
  assert.equal(snapshot(5).made, 0)
  assert.equal(snapshot(5).cartons, 0)
  assert.equal(snapshot(5).delivered, false)
})

test('van waits at the depot until packing is done, then reaches the shop', () => {
  assert.deepEqual(route(12), route(30))
  assert.ok(route(30).x > 5)
  assert.ok(route(35).x < -4.5)
  assert.deepEqual(route(35), route(45))
  for (let n = 301; n <= 350; n++) assert.ok(route(n / 10).x < route((n - 1) / 10).x)
})

test('the real 3D scene survives batching and seeking', () => {
  // Canvas text is the only DOM dependency in the geometry builders.
  globalThis.document = {
    createElement() {
      return {
        getContext() {
          return { fillText() {} }
        },
      }
    },
  }
  const root = new Group()
  const tick = buildWorld(root)
  delete globalThis.document
  const truck = root.children.find((c) => c.userData.dynamic && c.isGroup)
  assert.ok(truck)
  batch(root)
  batch(truck)
  let bottles,
    draws = 0,
    triangles = 0
  root.traverse((o) => {
    if (!o.isMesh) return
    draws++
    if (o instanceof InstancedMesh) bottles = o
    const g = o.geometry
    triangles += (g.index?.count ?? g.attributes.position.count) / 3
    for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite))
  })
  assert.ok(triangles > 30000)
  assert.ok(draws < 100, draws + ' draw calls')
  assert.ok(bottles)
  tick(15, 15)
  const start = bottles.instanceMatrix.array.slice()
  tick(15.2, 15.2)
  assert.notDeepEqual(bottles.instanceMatrix.array, start)
  for (let i = 0; i <= 900; i++) {
    tick(i / 20, i / 20)
    assert.equal(truck.position.x, route(i / 20).x)
    assert.ok(bottles.instanceMatrix.array.every(Number.isFinite))
  }
  tick(15, 15)
  assert.deepEqual(bottles.instanceMatrix.array, start)
})
