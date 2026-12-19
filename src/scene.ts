import { layers } from './fallback.ts'
import * as T from 'three'
import { buildWorld } from './world.ts'
import { batch } from './kit.ts'
import { locations } from './story.ts'

const homeAngle = Math.atan2(10, 24)
const homePitch = Math.atan2(17, 26)
const clamp = T.MathUtils.clamp
const center = new T.Vector3(0, 0.7, 0)

export function mount(el: HTMLElement, pins: HTMLElement[], reduced: boolean) {
  const canvas = document.createElement('canvas')
  const poster = el.querySelector('img')!
  let renderer: T.WebGLRenderer | undefined
  let flatLayers: ReturnType<typeof layers> | undefined
  let animate: ReturnType<typeof buildWorld> | undefined
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-10.5, 10.5, 7.5, -7.5, 0.1, 100)
  const world = new T.Group()
  const ctx = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (ctx) {
    renderer = new T.WebGLRenderer({ canvas, context: ctx, alpha: true, antialias: true })
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    const sun = new T.DirectionalLight(0xfff1cd, 2.55)
    sun.position.set(-7, 14, 8)
    sun.castShadow = true
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.5, far: 39 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.normalBias = 0.025
    sun.shadow.bias = -0.0002
    sun.shadow.radius = 3
    const rim = new T.DirectionalLight(0xffffdf, 1.12)
    rim.position.set(4, 6, -6)
    scene.add(new T.HemisphereLight(0xfff9f5, 0xffe1c0, 1.81), sun, rim, world)
    animate = buildWorld(world)
    batch(world)
    // Each rigid vehicle stays movable as a single batch.
    world.children
      .filter((c) => c.userData.dynamic && c instanceof T.Group)
      .forEach((c) => batch(c as T.Group))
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
    scale = Math.min(width / 21, height / 15)
    camera.left = -width / scale / 2
    camera.right = -camera.left
    camera.top = height / scale / 2
    camera.bottom = -camera.top
    renderer?.setSize(width, height, false)
    dirty = true
  }
  new ResizeObserver(resize).observe(el)
  resize()

  function reset() {
    userView = false
    Object.assign(target, { angle: homeAngle, pitch: homePitch, zoom: 1, x: 0, z: 0, y: 0.7 })
  }
  function focus(index: number) {
    const l = locations[index]
    reset()
    Object.assign(target, { zoom: 1.67, x: l.x * 0.78, z: l.z * 0.78, y: 1.1 })
    userView = true
  }
  function magnify(factor: number) {
    userView = true
    target.zoom = clamp(target.zoom * factor, 0.72, 2.65)
  }
  function turn(dx: number, dy: number) {
    userView = true
    if (isFlat()) {
      target.x = clamp(target.x - dx / scale / zoom, -6, 6)
      target.y = clamp(target.y + dy / scale / zoom, -3, 4)
    } else {
      target.angle -= dx * 0.008
      target.pitch = clamp(target.pitch + dy * 0.005, 0.22, 1.29)
    }
  }
  const pointers = new Map<number, { x: number; y: number }>()
  const span = () => {
    const [a, b] = [...pointers.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  el.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('button') || e.button !== 0) return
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

  let lastTime = -1,
    lastStory = -1,
    shadowAt = -1,
    posterVisible = true
  const point = new T.Vector3()
  function render(time: number, story: number, dt: number, tour: boolean) {
    if (!width || !height) return
    // A gentle orbit follows the story until the visitor takes the camera.
    if (!userView && !reduced) {
      const amount = tour ? Math.sin((Math.PI * story) / 45) ** 2 : 0
      target.angle = isFlat() ? homeAngle : homeAngle - 0.35 * amount
      target.zoom = 1 + (isFlat() ? 0.018 : 0.082) * amount
      target.z = (isFlat() ? -0.26 : -1.05) * amount
    }
    const ease = reduced ? 1 : 1 - Math.exp(-dt * (pointers.size ? 32 : 6))
    const approach = (a: number, b: number) => {
      if (a === b) return a
      dirty = true
      return Math.abs(b - a) < 0.0001 ? b : a + (b - a) * ease
    }
    angle = approach(angle, target.angle)
    pitch = approach(pitch, target.pitch)
    zoom = approach(zoom, target.zoom)
    current.set(
      approach(current.x, target.x),
      approach(current.y, target.y),
      approach(current.z, target.z),
    )
    if (!dirty && lastTime === time && lastStory === story && !posterVisible) return
    if (isFlat()) {
      const dx = (-current.x * Math.cos(homeAngle) + current.z * Math.sin(homeAngle)) * scale * zoom
      const dy =
        ((current.y - 0.7) * Math.cos(homePitch) -
          (current.x * Math.sin(homeAngle) + current.z * Math.cos(homeAngle)) * Math.sin(homePitch)) *
        scale *
        zoom
      poster.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + zoom + ')'
      flatLayers ??= layers(el)
      posterVisible = !flatLayers(width, height, time, story, poster.style.transform)
      poster.hidden = !posterVisible
      angle = homeAngle
      pitch = homePitch
    }
    camera.zoom = zoom
    camera.position.setFromSphericalCoords(32, Math.PI / 2 - pitch, angle).add(current)
    camera.lookAt(current)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if (renderer && !isFlat()) {
      animate!(time, story)
      if (
        shadowAt < 0 ||
        (Math.abs(story - shadowAt) > 0.12 &&
          ((story >= 6 && story <= 35) || Math.abs(shadowAt - story) > 1))
      ) {
        renderer.shadowMap.needsUpdate = true
        shadowAt = story
      }
      renderer.render(scene, camera)
      posterVisible = false
      poster.hidden = true
    }
    pins.forEach((pin, i) => {
      const { x, y, z } = locations[i]
      point.set(x, y, z).project(camera)
      pin.style.left = (1 + point.x) * 50 + '%'
      pin.style.top = (1 - point.y) * 50 + '%'
    })
    lastTime = time
    lastStory = story
    dirty = false
  }
  return { reset, focus, magnify, render, flat: isFlat() }
}
