import { layers } from './fallback.ts'
import * as T from 'three'
import { buildWorld } from './world.ts'
import { batch } from './kit.ts'
import { district } from './district.ts'
import { traffic } from './traffic.ts'
import { board } from './board.ts'
import { homeAngle, homePitch, home, shot } from './tour.ts'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const clamp = T.MathUtils.clamp
const center = new T.Vector3(0, 0.7, 0)

export function mount(el: HTMLElement, reduced: boolean) {
  const canvas = document.createElement('canvas')
  const poster = el.querySelector('img')!
  let renderer: T.WebGLRenderer | undefined
  let flatLayers: ReturnType<typeof layers> | undefined
  let animate: ReturnType<typeof buildWorld> | undefined
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(32, 1, 0.05, 135)
  const radius = 29
  let cars: ReturnType<typeof traffic> | undefined
  const interiorCamera = new T.PerspectiveCamera(54, 1, 0.007, 18)
  let hall: T.Object3D | undefined
  const panelLights = new T.Group()
  const world = new T.Group()
  const monitor = board(world)
  const sun = new T.DirectionalLight(0xffead1, 2.85)
  const ctx = canvas.getContext('webgl2', { alpha: true, antialias: true })
  function buildCampus() {
    if (animate) return
    animate = buildWorld(world, true)
    district(world)
    cars = traffic(world)
    world.traverse((o) => {
      if (o.userData.shell) hall = o
    })
    if (hall instanceof T.Group) batch(hall)
    batch(world)
    // Each rigid vehicle stays movable as a single batch.
    world.children
      .filter((c) => c.userData.dynamic && c instanceof T.Group)
      .forEach((c) => batch(c as T.Group))
  }
  function campus() {
    buildCampus()
    let lineTime = 15
    return {
      world,
      monitor,
      lineTime: () => lineTime,
      restore() {
        scene.add(world)
        world.position.set(0, 0, 0)
        world.scale.setScalar(1)
        world.rotation.set(0, 0, 0)
        world.updateMatrixWorld()
      },
      tick(time: number) {
        const t = 15 + (time % 10)
        animate!(time, t, true)
        cars!(time)
        if (hall) hall.visible = true
        monitor.mount.visible = true
        lineTime = Math.floor(t * 5) / 5
        monitor.draw(lineTime)
      },
    }
  }
  if (ctx) {
    renderer = new T.WebGLRenderer({ canvas, context: ctx, alpha: true, antialias: true })
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.setPixelRatio(Math.min(1.6, window.devicePixelRatio))
    scene.background = new T.Color(0xd4e1e5)
    scene.fog = new T.Fog(0xd4e1e5, 28, 64)
    const environment = new RoomEnvironment()
    const studio = new T.PMREMGenerator(renderer)
    scene.environment = studio.fromScene(environment, 0.06).texture
    scene.environmentIntensity = 0.22
    environment.dispose()
    studio.dispose()
    sun.position.set(-12, 11.5, 8)
    sun.castShadow = true
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.5, far: 39 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.normalBias = 0.025
    sun.shadow.bias = -0.0002
    sun.shadow.radius = 2
    const rim = new T.DirectionalLight(0xeaf2ff, 0.68)
    rim.position.set(4, 6, -6)
    scene.add(new T.HemisphereLight(0xe1eeff, 0xdccfbb, 1.23), sun, rim, world)
    for (const x of [-2.4, 0, 2.4]) {
      const lamp = new T.PointLight(0xf6fbff, 2.9, 4.5)
      lamp.position.set(x, 1.86, -3.24)
      panelLights.add(lamp)
    }
    scene.add(panelLights)
    buildCampus()
    el.prepend(canvas)
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      dirty = true
      poster.hidden = false
      canvas.hidden = true
      el.classList.add('flat')
    })
    canvas.addEventListener('webglcontextrestored', () => {
      canvas.hidden = false
      shadowAt = -1
      el.classList.remove('flat')
      el.querySelector('#layers')?.remove()
      el.querySelector('#interior')?.remove()
      flatLayers = undefined
      dirty = true
    })
  }
  if (!renderer) el.classList.add('flat')
  let width = 1,
    height = 1,
    scale = 1,
    dirty = true
  let angle = homeAngle,
    pitch = homePitch,
    zoom = 1
  const target = { angle, pitch, zoom, x: 0, z: 0, y: 0.7 }
  const current = center.clone()
  let userView = false
  const isFlat = () => !renderer || canvas.hidden
  function resize() {
    width = el.clientWidth
    height = el.clientHeight
    if (!width || !height) return
    scale = Math.max(width / 21, height / 15)
    interiorCamera.aspect = width / height
    camera.aspect = width / height
    camera.fov = 2 * T.MathUtils.radToDeg(Math.atan(height / scale / (2 * radius)))
    if (canvas.parentElement === el) renderer?.setSize(width, height, false)
    dirty = true
  }
  new ResizeObserver(resize).observe(el)
  resize()

  const indoor = { x: 0, y: 0, zoom: 1 }
  const lens = { ...indoor }
  function reset() {
    override = undefined
    Object.assign(indoor, { x: 0, y: 0, zoom: 1 })
    dirty = true
    userView = false
    Object.assign(target, home)
  }
  function magnify(factor: number) {
    if (inside) {
      indoor.zoom = clamp(indoor.zoom * factor, 1, 3.4)
      dirty = true
      return
    }
    userView = true
    target.zoom = clamp(target.zoom * factor, isFlat() ? 1 : 0.84, isFlat() ? 3.2 : 6)
  }
  function turn(dx: number, dy: number) {
    if (inside) {
      indoor.x = clamp(indoor.x + dx / width, -0.51, 0.51)
      indoor.y = clamp(indoor.y + dy / height, -0.44, 0.44)
      dirty = true
      return
    }
    userView = true
    if (isFlat()) {
      const d = dx / scale / zoom
      target.x = clamp(target.x - d * Math.cos(homeAngle), -12, 12)
      target.z = clamp(target.z + d * Math.sin(homeAngle), -12, 12)
      target.y = clamp(target.y + dy / scale / zoom / Math.cos(homePitch), -8, 9)
    } else {
      target.angle -= dx * 0.008
      target.pitch = clamp(target.pitch + dy * 0.005, 0.22, 1.29)
    }
  }
  const openBoard = () => document.getElementById('show-dashboard')!.click()
  const raycaster = new T.Raycaster()
  const officeBounds = new T.Box3(new T.Vector3(3.13, 0, 3.11), new T.Vector3(7.98, 2.34, 6.34))
  let flatX = 0,
    flatY = 0
  function officeHit(event: MouseEvent) {
    const rect = el.getBoundingClientRect()
    const x = event.clientX - rect.left,
      y = event.clientY - rect.top
    if (isFlat()) {
      const px = (x - width / 2 - flatX) / (scale * zoom)
      const py = (y - height / 2 - flatY) / (scale * zoom)
      // The Blender camera is orthographic. Trace the same ray from the
      // foreground towards the office volume as the perspective view does.
      const origin = new T.Vector3(px, -py, 32)
        .applyEuler(new T.Euler(-homePitch, homeAngle, 0, 'YXZ'))
        .add(center)
      const direction = new T.Vector3(0, 0, -1).applyEuler(new T.Euler(-homePitch, homeAngle, 0, 'YXZ'))
      return new T.Ray(origin, direction).intersectsBox(officeBounds)
    }
    raycaster.setFromCamera(new T.Vector2((2 * x) / width - 1, 1 - (2 * y) / height), camera)
    return raycaster.ray.intersectsBox(officeBounds)
  }
  let downX = 0,
    downY = 0
  el.addEventListener('click', (e) => {
    if ((e.target as Element).closest('button') || Math.hypot(e.clientX - downX, e.clientY - downY) > 6)
      return
    if (!inside) {
      if (officeHit(e)) document.getElementById('enter-office')!.click()
      return
    }
    if (isFlat()) {
      const rect = monitor.canvas.getBoundingClientRect()
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      )
        openBoard()
      return
    }
    const rect = canvas.getBoundingClientRect()
    raycaster.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) * 2) / width - 1,
        1 - ((e.clientY - rect.top) * 2) / height,
      ),
      interiorCamera,
    )
    if (raycaster.intersectObject(monitor.display).length) openBoard()
  })
  const pointers = new Map<number, { x: number; y: number }>()
  const span = () => {
    const [a, b] = [...pointers.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  el.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('button') || e.button !== 0) return
    downX = e.clientX
    downY = e.clientY
    el.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    el.classList.add('drag')
  })
  el.addEventListener('pointermove', (e) => {
    const last = pointers.get(e.pointerId)
    if (!last) return
    const before = pointers.size === 2 ? span() : 0
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (before > 0) magnify(span() / before)
    else turn(e.clientX - last.x, e.clientY - last.y)
  })
  el.addEventListener('lostpointercapture', (e) => {
    pointers.delete(e.pointerId)
    if (!pointers.size) el.classList.remove('drag')
  })
  el.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey || document.body.classList.contains('embed')) return
      e.preventDefault()
      magnify(Math.exp(clamp(-e.deltaY * 0.0015, -0.24, 0.24)))
    },
    { passive: false },
  )
  el.addEventListener('keydown', (e) => {
    switch (e.key) {
      case 'ArrowLeft':
        turn(-20, 0)
        break
      case 'ArrowRight':
        turn(20, 0)
        break
      case 'ArrowUp':
        turn(0, 20)
        break
      case 'ArrowDown':
        turn(0, -20)
        break
      case '+':
      case '=':
        magnify(1.2)
        break
      case '-':
        magnify(1 / 1.2)
        break
      case 'Home':
        reset()
        break
      default:
        return
    }
    e.preventDefault()
  })

  const caption = document.getElementById('view-caption')!
  const toggle = document.getElementById('section-toggle')!
  let inside = false,
    override: boolean | undefined
  let wasCutaway = false
  toggle.onclick = () => {
    override = !inside
    dirty = true
  }
  let lastTime = -1,
    lastStory = -1,
    shadowAt = -1,
    posterVisible = true
  function render(time: number, story: number, dt: number) {
    if (!width || !height) return
    const production = story >= 15 && story < 25
    if (!production) override = undefined
    const indoorView = production && (override ?? true)
    if (indoorView !== inside) {
      inside = indoorView
      dirty = true
      Object.assign(indoor, { x: 0, y: 0, zoom: 1 })
      Object.assign(lens, indoor)
    }
    const cutaway = production && !inside
    if (toggle.hidden === production) toggle.hidden = caption.hidden = !production
    if (production) {
      const captionText = inside ? 'Bottling hall' : 'Factory · Section view'
      if (caption.textContent !== captionText) {
        caption.textContent = captionText
        toggle.textContent = inside ? 'View section' : 'Go inside'
      }
    }
    if (!userView) {
      const shotTarget = shot(story, isFlat(), cutaway, reduced)
      Object.assign(target, shotTarget)
      if (isFlat() || reduced) {
        target.angle = homeAngle
        target.pitch = homePitch
      }
    }
    const ease = reduced ? 1 : 1 - Math.exp(-dt * (pointers.size ? 32 : !userView ? 2.8 : 6))
    const approach = (a: number, b: number) => {
      if (a === b) return a
      dirty = true
      return Math.abs(b - a) < 0.0001 ? b : a + (b - a) * ease
    }
    lens.x = approach(lens.x, indoor.x)
    lens.y = approach(lens.y, indoor.y)
    lens.zoom = approach(lens.zoom, indoor.zoom)
    angle = approach(angle, target.angle)
    pitch = approach(pitch, target.pitch)
    zoom = approach(zoom, target.zoom)
    current.set(
      approach(current.x, target.x),
      approach(current.y, target.y),
      approach(current.z, target.z),
    )
    if (!dirty && lastTime === time && lastStory === story && !posterVisible) return
    if (production) monitor.draw(story)
    monitor.mount.visible = inside
    const track = reduced ? 0 : clamp((story - 15) / 10, 0, 1)
    let dx = 0,
      dy = 0
    if (isFlat()) {
      const mx = Math.max(0, (21 * scale * zoom - width) / 2)
      const my = Math.max(0, (15 * scale * zoom - height) / 2)
      dx = clamp(
        (-current.x * Math.cos(homeAngle) + current.z * Math.sin(homeAngle)) * scale * zoom,
        -mx,
        mx,
      )
      dy = clamp(
        ((current.y - 0.7) * Math.cos(homePitch) -
          (current.x * Math.sin(homeAngle) + current.z * Math.cos(homeAngle)) * Math.sin(homePitch)) *
          scale *
          zoom,
        -my,
        my,
      )
      flatX = dx
      flatY = dy
      const dolly = lens.zoom * (1 + 0.065 * track)
      const panX = Math.max(0, (21 * scale * dolly - width) / 2)
      const panY = Math.max(0, (15 * scale * dolly - height) / 2)
      // Leave a small margin around the suspended board on portrait displays.
      const framing = clamp(panX - 0.09 * 21 * scale * dolly + 0.05 * width, 0, panX)
      const transform =
        'translate(' +
        clamp(lens.x * width + framing, -panX, panX) +
        'px,' +
        clamp(lens.y * height + panY * 0.51, -panY, panY) +
        'px) scale(' +
        dolly +
        ')'
      poster.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + zoom + ')'
      flatLayers ??= layers(el, monitor.canvas)
      posterVisible = !flatLayers(
        width,
        height,
        story,
        poster.style.transform,
        inside,
        cutaway,
        transform,
      )
      poster.hidden = !posterVisible
      angle = homeAngle
      pitch = homePitch
    } else if (renderer) {
      camera.position.setFromSphericalCoords(radius / zoom, Math.PI / 2 - pitch, angle).add(current)
      camera.lookAt(current)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      animate!(time, story)
      cars!(time)
      if (hall) hall.visible = !cutaway
      panelLights.visible = inside || cutaway
      if (cutaway !== wasCutaway) {
        shadowAt = -1
        wasCutaway = cutaway
      }
      if (inside) {
        interiorCamera.position.set(1.26 - 0.19 * track, 0.504, -2.708 + 0.063 * track)
        interiorCamera.lookAt(
          -0.4 - 0.19 * track,
          0.474 + clamp((interiorCamera.aspect - 1.4) * 0.18, 0, 0.15),
          -3.329,
        )
        interiorCamera.rotateY(lens.x + clamp((0.83 - interiorCamera.aspect) * 0.62, 0, 0.26))
        interiorCamera.rotateX(-lens.y * 0.8)
        interiorCamera.fov =
          2 *
          T.MathUtils.radToDeg(Math.atan(Math.tan(Math.PI / 6) / clamp(interiorCamera.aspect, 0.72, 2)))
        interiorCamera.zoom = lens.zoom
        interiorCamera.updateProjectionMatrix()
      }
      // Keep shadows moving at a lower cadence than the camera on phones.
      if (shadowAt < 0 || Math.abs(time - shadowAt) > 0.1 || Math.abs(story - lastStory) > 0.1) {
        sun.position.set(-12 + Math.sin(story * 0.14) * 2, 11.5 + Math.sin(story * 0.14) * 1.4, 8)
        renderer.shadowMap.needsUpdate = true
        shadowAt = time
      }
      renderer.render(scene, inside ? interiorCamera : camera)
      posterVisible = false
      poster.hidden = true
    }
    lastTime = time
    lastStory = story
    dirty = false
  }
  return {
    reset,
    magnify,
    render,
    flat: isFlat(),
    renderer,
    environment: scene.environment,
    campus,
    snapshotCamera() {
      if (!isFlat() && camera.position.length() > 0) {
        const c = inside ? interiorCamera : camera
        return {
          position: c.position.clone(),
          direction: c.getWorldDirection(new T.Vector3()),
          fov: c.getEffectiveFOV(),
        }
      }
      const position = new T.Vector3()
        .setFromSphericalCoords(radius / zoom, Math.PI / 2 - pitch, angle)
        .add(current)
      return { position, direction: current.clone().sub(position).normalize(), fov: camera.fov }
    },
    refresh() {
      dirty = true
      shadowAt = -1
    },
  }
}
