import { ArrowDown, ArrowLeft, ArrowUp, Map as MapIcon, Monitor, X } from 'lucide'
import { icon } from './screens.ts'
import { rooms, roomNames } from './sales.ts'
import type { Room } from './sales.ts'
import { walker, atDesk, clamp, entrance, sites } from './office-walk.ts'
import type { Place } from './office-walk.ts'
import type { officeScene } from './office-scene.ts'

type Display = Room | 'board' | 'qa'
const captions: Record<Place, string> = {
  campus: 'Overview',
  orchard: 'Orchard',
  plant: 'Production',
  depot: 'Warehouse',
  docks: 'Loading bays',
  lab: 'QA lab',
  cafe: 'Juice bar',
  office: 'Office',
  upstairs: 'Training room',
}
const get = (id: string) => document.getElementById(id)!
export function flightControls(
  scene: ReturnType<typeof officeScene>,
  reduced: boolean,
  peek: (r: Display) => void,
  exit: () => void,
) {
  const visitor = walker(reduced),
    p = visitor.pose
  const stage = get('office-stage'),
    frame = get('room-frame'),
    stick = get('stick'),
    knob = stick.querySelector('i')!
  const button = get('office-map'),
    plan = get('floor-plan'),
    inspect = get('inspect')
  get('office-exit').innerHTML = icon(ArrowLeft, 17) + 'Story'
  get('office-exit').onclick = exit
  const keys = new Set<string>()
  let right = 0,
    forward = 0,
    vertical = 0,
    stickId = -1,
    dragId = -1
  let x = 0,
    y = 0,
    moved = false
  let lifted = 0
  let last: Display | undefined
  function stop() {
    visitor.cancel()
    keys.clear()
    right = forward = vertical = 0
    dragId = stickId = -1
    knob.style.translate = '0 0'
    frame.classList.remove('dragging')
  }
  function showPlan(open: boolean) {
    plan.hidden = !open
    button.innerHTML = icon(open ? X : MapIcon, 21)
    button.setAttribute('aria-expanded', String(open))
    if (open) stop()
  }
  function closeMap() {
    if (plan.hidden) return false
    showPlan(false)
    frame.focus({ preventScroll: true })
    return true
  }
  showPlan(false)
  button.onclick = () => showPlan(plan.hidden)
  function approach(name: Room) {
    const to = atDesk(name)
    visitor.walkTo(to, to)
  }
  // A folded directory, kept out of sight unless explicitly requested.
  plan.innerHTML =
    '<div class="map-title">Grove Beverages</div><div id="map-campus"></div><div class="map-title floor">Office</div><div id="map-office"></div>'
  for (const [name, label] of Object.entries(captions)) {
    const b = document.createElement('button')
    b.textContent = label
    b.dataset.stop = name
    b.onclick = () => {
      closeMap()
      visitor.flyTo(sites[name as Place], name === 'office')
    }
    get('map-campus').append(b)
  }
  for (const room of rooms) {
    const b = document.createElement('button')
    b.textContent = roomNames[room]
    b.onclick = () => {
      closeMap()
      approach(room)
    }
    get('map-office').append(b)
  }
  function updateStick(e: PointerEvent) {
    const rect = stick.getBoundingClientRect()
    const dx = e.clientX - rect.left - rect.width / 2,
      dy = e.clientY - rect.top - rect.height / 2
    const r = rect.width * 0.31
    const length = Math.max(r, Math.hypot(dx, dy))
    right = dx / length
    forward = -dy / length
    knob.style.translate = right * r + 'px ' + -forward * r + 'px'
  }
  stick.onpointerdown = (e) => {
    e.preventDefault()
    closeMap()
    visitor.cancel()
    stick.setPointerCapture(e.pointerId)
    stickId = e.pointerId
    updateStick(e)
  }
  stick.onpointermove = (e) => {
    if (stickId === e.pointerId) updateStick(e)
  }
  stick.onlostpointercapture = (e) => {
    if (stickId !== e.pointerId) return
    right = forward = 0
    stickId = -1
    knob.style.translate = '0 0'
  }
  for (const sign of [1, -1]) {
    const el = get(sign === 1 ? 'ascend' : 'descend')
    el.innerHTML = icon(sign === 1 ? ArrowUp : ArrowDown)
    el.onpointerdown = (e) => {
      closeMap()
      visitor.cancel()
      el.setPointerCapture(e.pointerId)
      vertical = sign
      lifted = 0
    }
    el.onpointerup = () => {
      if (vertical === sign && lifted < 0.105) visitor.tick(0.105 - lifted, 0, 0, 0, 0, sign)
      vertical = 0
    }
    el.onlostpointercapture = () => {
      vertical = 0
    }
    el.onclick = (e) => {
      if (!e.detail) visitor.tick(0.22, 0, 0, 0, 0, sign)
    }
  }
  function ray(e: PointerEvent, hover = false) {
    const rect = frame.getBoundingClientRect()
    return scene.target(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
      hover,
    )
  }
  function open(name: Display) {
    stop()
    peek(name)
  }
  frame.onpointerdown = (e) => {
    if (e.button !== 0 || dragId !== -1 || closeMap()) return
    frame.focus({ preventScroll: true })
    frame.setPointerCapture(e.pointerId)
    visitor.cancel()
    dragId = e.pointerId
    x = e.clientX
    y = e.clientY
    moved = false
  }
  frame.onpointermove = (e) => {
    if (dragId !== e.pointerId) {
      if (e.pointerType === 'mouse') frame.classList.toggle('screen-hover', !!ray(e, true)?.room)
      return
    }
    const dx = e.clientX - x,
      dy = e.clientY - y
    if (!moved && Math.hypot(dx, dy) < 5) return
    moved = true
    frame.classList.add('dragging')
    const radians = 2.15 / Math.min(frame.clientWidth, Math.max(480, frame.clientHeight))
    p.yaw -= dx * radians
    p.pitch = clamp(p.pitch + dy * radians, -1.47, 1.22)
    x = e.clientX
    y = e.clientY
  }
  frame.onpointerup = (e) => {
    if (e.pointerId !== dragId || moved) return
    const hit = ray(e)
    if (hit?.room) {
      open(hit.room)
      return
    }
    if (!hit?.point) return
    const { x, z } = hit.point
    if (p.y > 5.5) {
      // Descend to the chosen point, preserving the direction of travel.
      visitor.flyTo({ x, z, y: 1.57, yaw: p.yaw, pitch: -0.14 })
    } else visitor.walkTo({ x, z })
  }
  frame.onlostpointercapture = (e) => {
    if (dragId === e.pointerId) {
      dragId = -1
      frame.classList.remove('dragging')
    }
  }
  frame.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey || document.body.classList.contains('embed')) return
      e.preventDefault()
      const step = clamp(-e.deltaY * 0.007, -2.3, 2.3)
      visitor.tick(0.16, 0, step, 0, 0, e.shiftKey ? step : step * Math.sin(p.pitch))
    },
    { passive: false },
  )
  const controls = [
    'KeyW',
    'KeyS',
    'KeyA',
    'KeyD',
    'ArrowUp',
    'ArrowDown',
    'ArrowRight',
    'ArrowLeft',
    'KeyE',
    'KeyQ',
    'PageUp',
    'PageDown',
    'ShiftLeft',
    'ShiftRight',
  ]
  window.addEventListener('keydown', (e) => {
    if (stage.hidden || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]'))
      return
    if (controls.includes(e.code)) {
      e.preventDefault()
      closeMap()
      keys.add(e.code)
    }
    if (e.repeat) return
    if (e.code === 'KeyM') showPlan(plan.hidden)
    if (e.code === 'Home') {
      closeMap()
      visitor.flyTo(sites.campus)
    }
    if (e.code === 'KeyF' && last) open(last)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', stop)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  const held = (...codes: string[]) => (codes.some((c) => keys.has(c)) ? 1 : 0)
  function tick(dt: number) {
    if (scene.ready()) {
      if (vertical) lifted += dt
      visitor.tick(
        dt,
        right + held('KeyD') - held('KeyA'),
        forward + held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown'),
        held('ArrowRight') - held('ArrowLeft'),
        0,
        vertical + held('KeyE', 'PageUp') - held('KeyQ', 'PageDown'),
        !!held('ShiftLeft', 'ShiftRight'),
      )
    }
    scene.render(p, dt)
    const near = scene.nearby()
    if (near !== last) {
      last = near
      inspect.hidden = !near
      if (near) {
        const label =
          near === 'board' ? 'Line dashboard' : near === 'qa' ? 'Quality checks' : roomNames[near]
        inspect.innerHTML = icon(Monitor, 18) + '<span>' + label + '</span>'
        inspect.setAttribute('aria-label', 'Inspect ' + label + ' screen')
        inspect.onclick = () => open(near)
      }
    }
  }
  function enter(office: boolean, place?: string) {
    stop()
    scene.enter()
    if (place && Object.hasOwn(sites, place)) visitor.reset(sites[place as Place])
    else if (place && rooms.includes(place as Room)) visitor.reset(atDesk(place as Room))
    else {
      visitor.reset(scene.start())
      if (office) visitor.flyTo(entrance, true)
      else visitor.flyTo(sites.campus)
    }
    frame.focus({ preventScroll: true })
  }
  return {
    enter,
    tick,
    closeMap,
    approach,
    flyIn() {
      closeMap()
      visitor.flyTo(entrance, true)
    },
    leave() {
      stop()
      showPlan(false)
      scene.leave()
    },
  }
}
