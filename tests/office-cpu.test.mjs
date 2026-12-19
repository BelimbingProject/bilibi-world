import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { softwareOffice } from '../src/office-cpu.ts'

function display(size = 96) {
  const canvas = {
    width: size,
    height: size,
    allocations: 0,
    getContext() {
      return {
        createImageData(width, height) {
          canvas.allocations++
          return { data: new Uint8ClampedArray(width * height * 4) }
        },
        putImageData({ data }) {
          canvas.image = data
        },
      }
    },
    rgb(x, y) {
      const offset = 4 * (y * canvas.width + x)
      return Array.from(canvas.image.slice(offset, offset + 3))
    },
  }
  return canvas
}
function eye() {
  const camera = new T.PerspectiveCamera(90, 1, 0.1, 10)
  camera.position.y = 1.5
  camera.updateMatrixWorld()
  return camera
}

test('software walkthrough keeps displays live and animated staff in front of them', () => {
  const room = new T.Group(),
    canvas = display(),
    camera = eye()
  // A four-colour texture on an indexed quad exercises both halves of the panel.
  const data = new Uint8ClampedArray([
    255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255,
  ])
  const map = new T.CanvasTexture({
    width: 2,
    height: 2,
    getContext: () => ({ getImageData: () => ({ data: data.slice() }) }),
  })
  const panel = new T.Mesh(new T.PlaneGeometry(3, 3), new T.MeshBasicMaterial({ map }))
  panel.position.set(0, 1.5, -2)
  const head = new T.Group()
  head.userData.dynamic = true
  head.position.set(0, 1.5, -1)
  head.add(new T.Mesh(new T.BoxGeometry(0.2, 0.2, 0.2), new T.MeshBasicMaterial({ color: 0x303030 })))
  room.add(panel, head)
  const view = softwareOffice(canvas, room)
  view.render(camera)
  assert.deepEqual(canvas.rgb(20, 20), [255, 0, 0])
  assert.deepEqual(canvas.rgb(75, 20), [0, 255, 0])
  assert.deepEqual(canvas.rgb(20, 75), [0, 0, 255])
  assert.deepEqual(canvas.rgb(75, 75), [255, 255, 255])
  assert.deepEqual(canvas.rgb(50, 50), [48, 48, 48])
  head.position.x = 0.4
  room.updateMatrixWorld()
  view.render(camera)
  assert.deepEqual(canvas.rgb(50, 50), [255, 255, 255])
  assert.deepEqual(canvas.rgb(67, 50), [48, 48, 48])
  data[0] = 80
  map.needsUpdate = true
  view.render(camera)
  assert.deepEqual(canvas.rgb(20, 20), [80, 0, 0])
  camera.position.x = -1
  camera.updateMatrixWorld()
  view.render(camera)
  assert.deepEqual(canvas.rgb(60, 75), [0, 0, 255])
  canvas.width = canvas.height = 48
  view.render(camera)
  assert.deepEqual(canvas.rgb(30, 37), [0, 0, 255])
  canvas.width = canvas.height = 96
  view.render(camera)
  assert.equal(canvas.allocations, 2)
  assert.deepEqual(canvas.rgb(60, 75), [0, 0, 255])
})

test('a wall straddling the near plane stays visible while walking past it', () => {
  const room = new T.Group(),
    canvas = display(),
    camera = eye()
  const wall = new T.Mesh(new T.PlaneGeometry(6, 6), new T.MeshBasicMaterial({ color: 0xff0000 }))
  wall.position.set(-0.75, 1.5, -1)
  wall.rotation.y = Math.PI / 2
  room.add(wall)
  const view = softwareOffice(canvas, room)
  view.render(camera)
  assert.deepEqual(canvas.rgb(8, 25), [255, 0, 0])
  assert.deepEqual(canvas.rgb(22, 82), [255, 0, 0])
  assert.notDeepEqual(canvas.rgb(68, 25), [255, 0, 0])
})

test('campus instances move independently and preserve visibility through a transformed root', () => {
  const root = new T.Group(),
    campus = new T.Group(),
    canvas = display(),
    camera = eye()
  campus.userData.campus = true
  campus.position.set(0, 1.5, 0)
  campus.scale.setScalar(2)
  campus.rotation.y = Math.PI / 2
  root.add(campus)
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(10, 10),
    new T.MeshBasicMaterial({ color: 0x1188dd, fog: false }),
  )
  backdrop.position.x = 3
  backdrop.rotation.y = -Math.PI / 2
  campus.add(backdrop)
  const bottles = new T.InstancedMesh(
    new T.BoxGeometry(0.25, 0.25, 0.25),
    new T.MeshBasicMaterial({ color: 0xff6600 }),
    2,
  )
  bottles.setMatrixAt(0, new T.Matrix4().makeTranslation(1, 0, -0.5))
  bottles.setMatrixAt(1, new T.Matrix4().makeTranslation(1, 0, 0.5))
  campus.add(bottles)
  const view = softwareOffice(canvas, root)
  view.render(camera)
  assert.deepEqual(canvas.rgb(24, 48), [255, 102, 0])
  assert.deepEqual(canvas.rgb(72, 48), [255, 102, 0])
  assert.deepEqual(canvas.rgb(48, 48), [17, 136, 221])
  bottles.setMatrixAt(1, new T.Matrix4().makeTranslation(1, 0, 0))
  view.render(camera)
  assert.deepEqual(canvas.rgb(72, 48), [17, 136, 221])
  assert.deepEqual(canvas.rgb(48, 48), [255, 102, 0])
  campus.visible = false
  view.render(camera)
  assert.notDeepEqual(canvas.rgb(48, 48), [255, 102, 0])
  assert.notDeepEqual(canvas.rgb(72, 48), [17, 136, 221])
})
