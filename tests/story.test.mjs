import { test } from 'node:test'
import assert from 'node:assert/strict'
import { snapshot, chapters, route, duration } from '../src/story.ts'
import { buildWorld } from '../src/world.ts'
import { batch } from '../src/kit.ts'
import { board } from '../src/board.ts'
import { traffic, deliveryRun } from '../src/traffic.ts'
import { district } from '../src/district.ts'
import { shot } from '../src/tour.ts'
import { Group, InstancedMesh, Raycaster, Vector3 } from 'three'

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
  // Batching needs geometry and material flags but no rasterized texture data.
  const gradient = () => ({ addColorStop() {} })
  globalThis.document = {
    createElement() {
      return {
        getContext() {
          return {
            fillText() {},
            beginPath() {},
            arc() {},
            fill() {},
            fillRect() {},
            createLinearGradient: gradient,
            createRadialGradient: gradient,
            getImageData() {
              return { data: new Uint8ClampedArray(4) }
            },
            putImageData() {},
          }
        },
      }
    },
  }
  const root = new Group()
  const { display, mount } = board(root)
  const tick = buildWorld(root)
  district(root)
  const cars = traffic(root)
  delete globalThis.document
  const truck = root.children.find((c) => c !== mount && c.userData.dynamic && c.isGroup)
  assert.ok(truck)
  let shell
  root.traverse((o) => {
    if (o.userData.shell) shell = o
  })
  assert.ok(shell)
  batch(shell)
  batch(root)
  root.children.filter((c) => c.userData.dynamic && c.isGroup).forEach((c) => batch(c))
  const bottles = []
  let draws = 0,
    triangles = 0
  root.traverse((o) => {
    if (!o.isMesh) return
    draws++
    if (o instanceof InstancedMesh) bottles.push(o)
    const g = o.geometry
    triangles += (g.index?.count ?? g.attributes.position.count) / 3
    for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite))
  })
  assert.ok(triangles > 30000)
  console.log({ draws, triangles, lines: bottles.map((o) => o.count) })
  assert.ok(draws < 100, draws + ' draw calls')
  assert.equal(bottles.length, 4)
  assert.equal(
    bottles.reduce((n, line) => n + line.count, 0),
    76,
  )
  tick(15, 15)
  const start = bottles[0].instanceMatrix.array.slice()
  tick(15.2, 15.2)
  assert.notDeepEqual(bottles[0].instanceMatrix.array, start)
  for (let i = 0; i <= 900; i++) {
    tick(i / 20, i / 20)
    cars(i / 20)
    assert.equal(shell.visible, i < 300 || i >= 500)
    assert.equal(truck.position.x, route(i / 20).x)
    assert.ok(bottles[0].instanceMatrix.array.every(Number.isFinite))
  }
  tick(15, 15)
  assert.deepEqual(bottles[0].instanceMatrix.array, start)
  // From the beginning and end of the dolly the dashboard should be in
  // front of the equipment, including after the roof closes.
  shell.visible = true
  root.updateMatrixWorld()
  for (const track of [0, 1]) {
    const camera = new Vector3(1.26 - 0.19 * track, 0.504, -2.708 + 0.063 * track)
    const direction = display.getWorldPosition(new Vector3()).sub(camera).normalize()
    const hits = new Raycaster(camera, direction).intersectObject(root)
    assert.equal(hits[0].object.uuid, display.uuid, 'dashboard is obscured')
  }
})

test('both cameras can seek through every shot', () => {
  for (const flat of [true, false]) {
    for (let frame = 0; frame <= duration * 30; frame++) {
      const t = frame / 30
      const target = shot(t, flat, false, false)
      assert.ok(Object.values(target).every(Number.isFinite))
      assert.ok(target.zoom >= 1)
    }
    assert.equal(shot(19, flat, true, false).z, -3.8)
  }
})

test('the line board agrees with the order in both layouts, including on replay', async () => {
  const { paintDashboard } = await import('../src/dashboard.ts')
  for (const [width, height] of [
    [1280, 720],
    [720, 1100],
  ]) {
    const labels = []
    const context = {
      save() {},
      restore() {},
      setTransform() {},
      translate() {},
      scale() {},
      fillText(value) {
        labels.push(value)
      },
      fillRect() {},
      beginPath() {},
      lineTo() {},
      moveTo() {},
      arc() {},
      stroke() {},
      fill() {},
      closePath() {},
      createLinearGradient() {
        return { addColorStop() {} }
      },
    }
    for (const [at, expected] of [
      [20, ['150', '08:02:30', 'Running', '10m 30s']],
      [25, ['300', '08:05:00', 'Complete', '2.67', '13m 00s']],
      [15, ['0', '08:00:00', 'Running', '0.00', '08m 00s']],
    ]) {
      labels.length = 0
      paintDashboard({ width, height, getContext: () => context }, at)
      for (const label of [...expected, 'Cap feeder jam'])
        assert.ok(
          labels.some((value) => value.startsWith(label)),
          label,
        )
    }
  }
})

test('delivery van stops at both addresses and clears the junction between cars', () => {
  const world = new Group()
  const drive = traffic(world)
  assert.deepEqual(deliveryRun(12), route(30))
  assert.deepEqual(deliveryRun(23), route(35))
  assert.deepEqual(deliveryRun(59), deliveryRun(23))
  let previous = deliveryRun(0)
  for (let n = 1; n < 36 * 30; n++) {
    const t = n / 30
    const van = deliveryRun(t)
    assert.ok(van.x <= previous.x && Math.hypot(van.x - previous.x, van.z - previous.z) < 0.16)
    drive(t)
    for (const car of world.children) {
      const dx = Math.abs(car.position.x - van.x)
      const dz = Math.abs(car.position.z - van.z)
      assert.ok(dx > 1.27 || dz > 1.08, 'intersection occupied at ' + t)
    }
    previous = van
  }
})
