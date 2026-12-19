import * as T from 'three'
import { flightFov } from './flight-gestures.ts'
import { batch } from './kit.ts'
import { officeViews } from './office-views.ts'
import { rooms } from './sales.ts'
import type { Room, Review } from './sales.ts'
import type { Pose } from './office-walk.ts'
import type { mount } from './scene.ts'
import { clamp, local, unit, facing } from './office-walk.ts'
type View = ReturnType<typeof mount>

export function placeCamera(camera: T.PerspectiveCamera, pose: Pose, aspect: number) {
  camera.position.set(pose.x, pose.y, pose.z)
  camera.rotation.set(pose.pitch, -pose.yaw, 0, 'YXZ')
  if (
    aspect !== camera.aspect ||
    !camera.userData.walk ||
    camera.userData.fov !== pose.fov ||
    camera.zoom !== (pose.zoom ?? 1)
  ) {
    camera.userData.fov = pose.fov
    camera.userData.walk = true
    camera.aspect = aspect
    camera.zoom = pose.zoom ?? 1
    // Preserve a useful horizontal field of view on portrait screens.
    camera.fov = flightFov(aspect) + (pose.fov ?? 0)
    camera.updateProjectionMatrix()
  }
  camera.updateMatrixWorld()
}

// Centre an aerial selection at the current height, leaving enough space in
// front for a visitor to descend beside the chosen object and see it at eye level.
export function aerialView(camera: T.PerspectiveCamera, hit: T.Vector3) {
  const height = camera.position.y - hit.y
  const offset = clamp(height * 0.13, 2.2, 4.2)
  const forward = camera.getWorldDirection(new T.Vector3())
  const scale = offset / Math.hypot(forward.x, forward.z)
  return {
    x: clamp(hit.x - forward.x * scale, -96, 96),
    z: clamp(hit.z - forward.z * scale, -96, 96),
    pitch: clamp(-Math.atan2(height, offset), -1.47, 1.22),
  }
}

function lightRoom(scene: T.Scene, shiftRoot: T.Group) {
  scene.add(new T.HemisphereLight(0xf1f6ff, 0xf2d6b9, 1.7))
  const sun = new T.DirectionalLight(0xffefd2, 2.15)
  sun.position.set(24, 39, 32)
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 36, bottom: -36, near: 1, far: 120 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00009
  sun.shadow.normalBias = 0.006
  sun.shadow.radius = 2
  sun.castShadow = true
  scene.add(sun)
  for (const x of [-2.1, 2.1]) {
    for (const z of [-3.3, 1.2, 4.6, 7.7]) {
      const light = new T.PointLight(0xfff9ee, 3.8, 5.2)
      light.position.set(x, 2.73, z)
      scene.add(light)
    }
  }
  for (const x of [-2.4, 0, 2.4]) {
    const lamp = new T.PointLight(0xf6fbff, 24, 14)
    const p = local(x, 1.86, -3.24)
    lamp.position.set(p.x, p.y, p.z)
    scene.add(lamp)
  }
  // Soft contact at chair feet and under furniture where daylight is occluded.
  const image = document.createElement('canvas')
  image.width = image.height = 128
  const ctx = image.getContext('2d')!
  const fade = ctx.createRadialGradient(64, 64, 4, 64, 64, 64)
  fade.addColorStop(0, '#26190985')
  fade.addColorStop(0.55, '#26190949')
  fade.addColorStop(1, '#26190900')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 128, 128)
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(image),
    transparent: true,
    depthWrite: false,
  })
  const plane = new T.PlaneGeometry(1, 1)
  function contact(x: number, z: number, w: number, d: number, parent: T.Object3D = scene) {
    const mesh = new T.Mesh(plane, material)
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(x, 0.005, z)
    mesh.scale.set(w, d, 1)
    mesh.userData.contact = true
    parent.add(mesh)
  }
  // Keep these soft shadows under feet and tyres as they move. They are
  // useful under the roof, where the directional sun is completely blocked.
  const actors: T.Object3D[] = []
  shiftRoot.traverse((object) => {
    if (object.userData.footprint) actors.push(object)
  })
  for (const actor of actors) {
    const [width, depth, z] = actor.userData.footprint
    contact(0, z, width, depth, actor)
  }
  contact(0, -2.95, 3.7, 5.1)
  for (const side of [-1, 1]) {
    for (const z of [1.2, 4.6]) {
      contact(side * 2.05, z, 3.6, 1.8)
      contact(side * 2.17, z + 0.74, 1.2, 1.2)
    }
    for (const z of [-2.35, -3.55]) contact(side * 1.05, z, 1.3, 1.25)
  }
}

async function buildRoom(view: View, state: Review) {
  const [{ officeModel }, { paintMonitor }, { shift }] = await Promise.all([
    import('./office-model.ts'),
    import('./office-monitors.ts'),
    import('./shift.ts'),
  ])
  const scene = new T.Scene()
  scene.environment = view.environment
  scene.environmentIntensity = 0.28
  scene.background = new T.Color(0xe3edf0)
  scene.fog = new T.Fog(0xe6efef, 57, 180)
  const root = new T.Group()
  scene.add(root)
  const model = officeModel(root)
  const labels = rooms.map((name) => {
    const surface = document.createElement('canvas')
    surface.width = 960
    surface.height = 540
    const map = new T.CanvasTexture(surface)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const material = model[name].material
    material.color.set(0xffffff)
    material.map = map
    return () => {
      paintMonitor(surface, name, state)
      map.needsUpdate = true
    }
  })
  const refresh = () => labels.forEach((draw) => draw())
  refresh()
  batch(root)
  root.updateMatrixWorld()
  const campus = view.campus()
  const outside = new T.Group()
  outside.userData.campus = true
  outside.scale.setScalar(1 / unit)
  outside.rotation.y = Math.PI / 2
  const origin = local(0, 0, 0)
  outside.position.set(origin.x, origin.y, origin.z)
  root.add(outside)
  const activity = shift(outside)
  lightRoom(scene, outside)
  const attach = () => {
    outside.add(campus.world)
    campus.tick(0)
    root.updateMatrixWorld()
  }
  return { scene, root, model, refresh, campus, attach, activity }
}

export function officeScene(view: View, reduced: boolean, state: Review) {
  const renderer = view.renderer
  const frame = document.getElementById('room-frame')!
  const loading = document.getElementById('office-loading')!
  const viewport = document.getElementById('viewport')!
  const camera = new T.PerspectiveCamera(58, 1, 0.043, 600)
  const cpuCanvas = document.createElement('canvas')
  const gl = renderer?.domElement
  let cpu: ReturnType<typeof import('./office-cpu.ts').softwareOffice> | undefined
  let space: Awaited<ReturnType<typeof buildRoom>> | undefined
  let loadingRoom = false,
    loadingCpu = false,
    active = false,
    dirty = true,
    elapsed = 0,
    last = -1
  let width = 0,
    height = 0
  const ray = new T.Raycaster()
  const floor = new T.Plane(new T.Vector3(0, 1, 0), 0)
  function fail() {
    loading.hidden = false
    loading.textContent = 'The campus could not load. Reload to try again.'
    loadingRoom = false
    loadingCpu = false
  }
  function software() {
    if (cpu || !space || loadingCpu) return
    loadingCpu = true
    const { root } = space
    import('./office-cpu.ts')
      .then(({ softwareOffice }) => {
        if (!active) {
          loadingCpu = false
          return
        }
        root.updateMatrixWorld()
        cpu = softwareOffice(cpuCanvas, root)
        dirty = true
      })
      .catch(fail)
  }
  let inMotion = false,
    stillFor = 0
  // The CPU viewer draws fewer pixels during motion and resolves detail once
  // the visitor stops, so the workstation text stays readable at rest.
  function resizeCPU() {
    const budget = inMotion ? 220000 : 1050000
    const scale = Math.min(1.6, Math.sqrt(budget / (width * height)), 1500 / Math.max(width, height))
    cpuCanvas.width = Math.round(width * scale)
    cpuCanvas.height = Math.round(height * scale)
    dirty = true
  }
  function resize() {
    width = frame.clientWidth
    height = frame.clientHeight
    if (!active || !width || !height) return
    if (renderer && gl?.parentElement === frame) {
      const factor = Math.min(1, 1560 / Math.max(width, height))
      renderer.setSize(width * factor, height * factor, false)
    }
    resizeCPU()
  }
  new ResizeObserver(resize).observe(frame)
  function enter() {
    active = true
    space?.attach()
    if (space && (!renderer || gl?.hidden)) software()
    dirty = true
    resize()
    if (!loadingRoom && !space) {
      loadingRoom = true
      loading.textContent = 'Loading the campus…'
      buildRoom(view, state)
        .then((value) => {
          space = value
          if (!active) return
          space.attach()
          if (!renderer || gl?.hidden) software()
          dirty = true
        })
        .catch(fail)
    }
  }
  function leave() {
    active = false
    space?.campus.restore()
    if (gl?.parentElement === frame && renderer) {
      viewport.prepend(gl)
      renderer.setSize(viewport.clientWidth, viewport.clientHeight, false)
      renderer.shadowMap.needsUpdate = true
    }
  }
  const previous = new T.Matrix4()
  function render(p: Pose, dt: number) {
    if (!space || !active || !width || !height) return
    if (!reduced) elapsed += dt
    const useGL = renderer && gl && !gl.hidden
    if (!useGL && !cpu) {
      software()
      return
    }
    const canvas = useGL ? gl : cpuCanvas
    if (canvas.parentElement !== frame || canvas.hidden) {
      canvas.hidden = false
      if (useGL) cpuCanvas.remove()
      frame.append(canvas)
      resize()
    }
    placeCamera(camera, p, width / height)
    const changed =
      !previous.equals(camera.matrixWorld) ||
      camera.userData.lastZoom !== camera.zoom ||
      camera.userData.lastFov !== camera.fov
    camera.userData.lastZoom = camera.zoom
    camera.userData.lastFov = camera.fov
    if (!useGL) {
      stillFor = changed ? 0 : stillFor + dt
      if (inMotion !== stillFor < 0.16) {
        inMotion = !inMotion
        resizeCPU()
      }
    }
    if (!changed && !dirty && (reduced || elapsed - last < 1 / (useGL ? 30 : 18))) return
    previous.copy(camera.matrixWorld)
    space.model.tick(elapsed)
    space.campus.tick(elapsed)
    space.activity.tick(elapsed)
    space.root.updateMatrixWorld()
    if (useGL) {
      renderer.shadowMap.needsUpdate = dirty || Math.floor(elapsed * 8) !== Math.floor(last * 8)
      renderer.render(space.scene, camera)
    } else cpu!.render(camera)
    last = elapsed
    dirty = false
    loading.hidden = true
  }
  function target(x: number, y: number, hover = false) {
    if (!space) return
    ray.setFromCamera(new T.Vector2(x, y), camera)
    // Only a visible panel can open a record, never the back of a monitor
    // or a display concealed by another person.
    ray.far = 18
    const panel = ray.intersectObjects(
      [...rooms.map((r) => space!.model[r]), space.campus.monitor.display, space.activity.display],
      false,
    )[0]
    if (panel) {
      const room: Room | 'board' | 'qa' =
        panel.object === space.campus.monitor.display ? 'board' : panel.object.userData.display
      if (hover) return { room }
      ray.far = panel.distance + 0.003
      const hit = ray.intersectObject(space.root)[0]
      if (hit?.object === panel.object) return { room }
    }
    if (hover) return
    // A tap uses the floor beneath the visitor, including the floor of the
    // training room. Taps on a wall or the skyline still point somewhere.
    const p = camera.position
    const upstairs = Math.abs(p.x) < 4.65 && p.z > -6 && p.z < 9.2 && p.y > 3.1 && p.y < 6.4
    floor.constant = upstairs ? -3.1 : 0
    if (p.y > 6.4 && ray.ray.direction.y < -0.16) {
      // Use the visible surface. Projecting a roof onto the ground would
      // send the camera several metres past the building.
      ray.far = 88
      const surface = ray.intersectObject(space.root).find((hit) => hit.object.visible)
      if (surface && p.y - surface.point.y > 1.4) return { point: aerialView(camera, surface.point) }
    }
    const aim = ray.ray.intersectPlane(floor, new T.Vector3())
    const reach = clamp((p.y + floor.constant) * 4, 3, 88)
    const point = aim && p.distanceTo(aim) < reach ? aim : ray.ray.at(reach, new T.Vector3())
    return { point: { x: clamp(point.x, -96, 96), z: clamp(point.z, -96, 96) } }
  }
  function nearby(): Room | 'board' | 'qa' | undefined {
    if (!space) return
    const v = new T.Vector3()
    let best = 1,
      room: Room | undefined
    for (const name of rooms) {
      v.set(...officeViews[name].center)
      if (
        camera.position.y > 2.98 ||
        camera.position.z <= v.z ||
        camera.position.distanceTo(v) > (name === 'meeting' ? 5.8 : 2.48)
      )
        continue
      v.project(camera)
      const d = Math.hypot(v.x, v.y)
      if (v.z < 1 && d < best) {
        best = d
        room = name
      }
    }
    for (const [display, name] of [
      [space.activity.display, 'qa'],
      [space.campus.monitor.display, 'board'],
    ] as const) {
      display.getWorldPosition(v)
      if (camera.position.distanceTo(v) > (name === 'board' ? 10 : 8.7)) continue
      v.project(camera)
      if (v.z < 1 && Math.hypot(v.x, v.y) < 0.98) return name
    }
    return room
  }
  function refresh() {
    space?.refresh()
    dirty = true
  }
  gl?.addEventListener('webglcontextlost', () => {
    if (active) software()
    dirty = true
  })
  gl?.addEventListener('webglcontextrestored', () => {
    dirty = true
  })
  function start() {
    const { position: p, direction: d, fov } = view.snapshotCamera()
    return {
      ...facing(p.x, p.y, p.z, p.x + d.x, p.y + d.y, p.z + d.z),
      fov: fov - flightFov(frame.clientWidth / frame.clientHeight),
    }
  }
  const ready = () => !!space && !!((gl && !gl.hidden) || cpu)
  return {
    enter,
    leave,
    render,
    target,
    nearby,
    refresh,
    start,
    ready,
    lineTime: () => space?.campus.lineTime() ?? 15,
  }
}
