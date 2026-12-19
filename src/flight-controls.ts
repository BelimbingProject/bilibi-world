import { gestures, magnify } from './flight-gestures.ts'
import { Film, Map as MapIcon, Monitor, X } from 'lucide'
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
    input = gestures(p)
  const button = get('office-map'),
    plan = get('floor-plan'),
    inspect = get('inspect')
  get('office-exit').innerHTML = icon(Film, 17) + 'Story'
  get('office-exit').onclick = exit
  const keys = new Set<string>()
  let last: Display | undefined
  function stop() {
    visitor.cancel()
    keys.clear()
    input.clear()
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
  function location(e: PointerEvent | WheelEvent) {
    const r = frame.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top, width: r.width, height: r.height }
  }
  function ray(e: PointerEvent, hover = false) {
    const { x, y, width, height } = location(e)
    return scene.target((2 * x) / width - 1, 1 - (2 * y) / height, hover)
  }
  function open(name: Display) {
    stop()
    peek(name)
  }

  // The entire scene is one touch surface. A pinch can start mid-drag, and
  // either finger can continue steering without a jump or a stray click.
  frame.onpointerdown = (e) => {
    if (e.button !== 0 || closeMap() || !scene.ready()) return
    frame.focus({ preventScroll: true })
    frame.setPointerCapture(e.pointerId)
    visitor.cancel()
    const at = location(e)
    input.down(e.pointerId, at, at, e.pointerType === 'mouse', e.shiftKey)
  }
  frame.onpointermove = (e) => {
    if (!input.has(e.pointerId)) {
      if (!input.active() && e.pointerType === 'mouse')
        frame.classList.toggle('screen-hover', !!ray(e, true)?.room)
      return
    }
    if (input.move(e.pointerId, location(e))) frame.classList.add('dragging')
  }
  frame.onpointerup = (e) => {
    const at = location(e)
    const tap = input.up(e.pointerId, at)
    if (!input.active()) frame.classList.remove('dragging')
    if (!tap) return
    const hit = ray(e)
    if (hit?.room) {
      open(hit.room)
      return
    }
    if (!hit?.point) return
    if (!reduced) {
      const pulse = get('tap-pulse')
      pulse.style.left = at.x + 'px'
      pulse.style.top = at.y + 'px'
      pulse.animate(
        [
          { transform: 'scale(.45)', opacity: 1 },
          { transform: 'scale(1.25)', opacity: 0 },
        ],
        { duration: 410, easing: 'ease-out' },
      )
    }
    visitor.travel(hit.point)
  }
  function release(e: PointerEvent) {
    input.up(e.pointerId)
    if (!input.active()) frame.classList.remove('dragging')
  }
  frame.onpointercancel = frame.onlostpointercapture = release
  frame.oncontextmenu = (e) => e.preventDefault()
  frame.addEventListener(
    'wheel',
    (e) => {
      if (e.metaKey || e.ctrlKey || document.body.classList.contains('embed') || input.active()) return
      e.preventDefault()
      visitor.cancel()
      const at = location(e)
      const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? at.height : 1)
      magnify(p, { ...p }, at, at, at, Math.exp(clamp(-pixels * 0.002, -0.35, 0.35)))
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
    if (['Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract', 'Digit0'].includes(e.code)) {
      e.preventDefault()
      visitor.cancel()
      const frameSize = { width: frame.clientWidth, height: frame.clientHeight }
      const center = { x: frameSize.width / 2, y: frameSize.height / 2 }
      const ratio =
        e.code === 'Digit0'
          ? 1 / (p.zoom ?? 1)
          : e.code === 'Minus' || e.code === 'NumpadSubtract'
            ? 1 / 1.2
            : 1.2
      magnify(p, { ...p }, frameSize, center, center, ratio)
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
      visitor.tick(
        dt,
        held('KeyD') - held('KeyA'),
        held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown'),
        held('ArrowRight') - held('ArrowLeft'),
        0,
        held('KeyE', 'PageUp') - held('KeyQ', 'PageDown'),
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
