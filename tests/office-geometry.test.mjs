import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Matrix4, Raycaster, Vector3 } from 'three'
import { batch } from '../src/kit.ts'
import { officeModel } from '../src/office-model.ts'
import { pose, projection, screenHeight, screenWidth } from '../src/office-scene.ts'

test('Bilibi screens stay aligned and visible through each office camera move', (t) => {
  // The labels need a canvas, but their texture pixels do not affect the rays.
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillText() {} }) }) }
  t.after(() => {
    delete globalThis.document
  })
  const root = new Group()
  const office = officeModel(root)
  batch(root)

  // Sample just inside the bezel to avoid floating-point ambiguity at the mesh boundary.
  const samples = [
    [0.01, 0.01],
    [0.99, 0.01],
    [0.01, 0.99],
    [0.99, 0.99],
    [0.5, 0.5],
  ]
  for (const phase of [-1, 0, 1]) {
    office.tick((phase + 1) * 2)
    root.updateMatrixWorld()
    for (const room of ['sales', 'manager', 'meeting']) {
      const camera = pose(room, phase)
      const css = new Matrix4().fromArray(projection(room, camera))
      const panel = office[room]
      const { width, height } = panel.geometry.parameters
      for (const [u, v] of samples) {
        const label = `${room} at phase ${phase} near (${u}, ${v})`
        const pixel = new Vector3(u * screenWidth, v * screenHeight, 0).applyMatrix4(css)
        const glass = new Vector3((u - 0.5) * width, (0.5 - v) * height, 0).applyMatrix4(
          panel.matrixWorld,
        )
        const ndc = glass.clone().project(camera)
        assert.ok(Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1, label + ' outside view')
        assert.ok(
          Math.abs(pixel.x - ((1 + ndc.x) * screenWidth) / 2) < 0.01,
          label + ' horizontal drift',
        )
        assert.ok(Math.abs(pixel.y - ((1 - ndc.y) * screenHeight) / 2) < 0.01, label + ' vertical drift')
        const ray = new Raycaster(camera.position, glass.sub(camera.position).normalize())
        assert.equal(ray.intersectObject(root)[0]?.object.uuid, panel.uuid, label + ' occluded')
      }
    }
  }
})
