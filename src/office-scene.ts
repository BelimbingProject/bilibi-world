import * as T from 'three'
import { batch } from './kit.ts'
import { officeViews } from './office-views.ts'
import type { Room } from './sales.ts'

// The offline Cycles views and the real-time perspective camera share a gate.
// Project the actual HTML instrument onto the glass, so its text remains
// crisp and its hit area follows the corners of the 3D display.
export const screenWidth = 1152,
  screenHeight = 648
export function pose(room: Room, phase = 0) {
  const view = officeViews[room]
  const vfov = T.MathUtils.radToDeg(
    2 * Math.atan((Math.tan(T.MathUtils.degToRad(view.fov / 2)) * 9) / 16),
  )
  const cam = new T.PerspectiveCamera(vfov, 16 / 9, 0.018, 32)
  cam.position.set(...view.eye)
  cam.position.x += phase * (room === 'meeting' ? 0.14 : 0.032)
  cam.lookAt(...view.target)
  cam.updateMatrixWorld()
  return cam
}
export function projection(room: Room, camera: T.PerspectiveCamera) {
  const { center, width } = officeViews[room]
  const u = width / screenWidth
  const m = new T.Matrix4().makeScale(u, -u, 1)
  m.setPosition(center[0] - width / 2, center[1] + (width * 9) / 32, center[2])
  m.premultiply(camera.matrixWorldInverse).premultiply(camera.projectionMatrix)
  const e = m.elements,
    denom = e[15]
  for (let i = 0; i <= 12; i += 4) {
    e[i] = (screenWidth * (e[i] + e[i + 3])) / (2 * denom)
    e[i + 1] = (screenHeight * (e[i + 3] - e[i + 1])) / (2 * denom)
    e[i + 2] = 0
    e[i + 3] /= denom
  }
  e.splice(8, 4, 0, 0, 1, 0)
  return e
}

async function buildRoom(env: T.Texture | null) {
  const { officeModel } = await import('./office-model.ts')
  const scene = new T.Scene()
  scene.environment = env
  scene.environmentIntensity = 0.3
  scene.background = new T.Color(0xdbe7e7)
  const root = new T.Group()
  scene.add(root)
  const stage = officeModel(root)
  batch(root)
  scene.add(new T.HemisphereLight(0xeaf2ff, 0xf2d6b9, 1.57))
  const sun = new T.DirectionalLight(0xffefd2, 2.35)
  sun.position.set(-8, 3.75, 2.75)
  Object.assign(sun.shadow.camera, { left: -7.5, right: 7.5, top: 7, bottom: -7, near: 0.1, far: 25 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.000085
  sun.shadow.normalBias = 0.007
  sun.shadow.radius = 2
  sun.castShadow = true
  scene.add(sun)
  for (const x of [-2.45, 2.45]) {
    for (const z of [-3.3, 1.82]) {
      const light = new T.PointLight(0xfff9ee, 4.1, 6)
      light.position.set(x, 2.73, z)
      scene.add(light)
    }
  }
  return { scene, tick: stage.tick }
}

export function officeScene(
  renderer: T.WebGLRenderer | undefined,
  environment: T.Texture | null,
  reduced: boolean,
) {
  const frame = document.getElementById('room-frame')!
  const gate = document.getElementById('room-gate')!
  const glass = document.getElementById('room-glass')!
  const photo = document.getElementById('room-photo') as HTMLImageElement
  const viewport = document.getElementById('viewport')!
  let space: Awaited<ReturnType<typeof buildRoom>> | undefined
  let current: Room | null = null
  let previous = -1
  let loaded = false
  let dirty = true
  const canvas = renderer?.domElement
  function layout() {
    const width = frame.clientWidth
    if (!width) return
    gate.style.transform = 'scale(' + width / screenWidth + ')'
    if (renderer && canvas?.parentElement === frame) {
      renderer.setSize(Math.min(1600, width), (Math.min(1600, width) * 9) / 16, false)
    }
    dirty = true
  }
  new ResizeObserver(layout).observe(frame)
  function preload() {
    if (loaded) return
    loaded = true
    if (renderer) {
      buildRoom(environment)
        .then((result) => {
          space = result
          dirty = true
        })
        .catch(() => {
          /* retain the rendered room */
        })
    }
    for (const name of Object.keys(officeViews)) {
      const still = new Image()
      still.src = './' + name + '.webp'
    }
  }
  function leave() {
    current = null
    if (canvas?.parentElement === frame && renderer) {
      viewport.prepend(canvas)
      renderer.setSize(viewport.clientWidth, viewport.clientHeight, false)
      renderer.shadowMap.needsUpdate = true
    }
  }
  function render(room: Room, time: number) {
    preload()
    const change = current !== room
    if (change) {
      photo.src = './' + room + '.webp'
      current = room
      layout()
    }
    const live = !!space && !!renderer && !canvas?.hidden
    if (live && canvas && canvas.parentElement !== frame) {
      frame.insertBefore(canvas, gate)
      layout()
    }
    if (!dirty && !change && (!live || reduced || time === previous)) return
    const phase = live && !reduced ? Math.sin(time * 0.37) : 0
    const camera = pose(room, phase)
    if (live && space && renderer) {
      space.tick(reduced ? 0 : time)
      renderer.shadowMap.needsUpdate =
        dirty || change || Math.floor(time * 8) !== Math.floor(previous * 8)
      renderer.render(space.scene, camera)
    }
    glass.style.transform = 'matrix3d(' + projection(room, camera).join(',') + ')'
    dirty = false
    previous = time
  }
  canvas?.addEventListener('webglcontextlost', () => {
    dirty = true
  })
  canvas?.addEventListener('webglcontextrestored', () => {
    dirty = true
  })
  return { render, leave, preload }
}
