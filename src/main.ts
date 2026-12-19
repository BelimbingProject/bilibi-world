import './style.css'
import {
  Compass,
  Building2,
  Monitor,
  Activity,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Play,
  Pause,
  RotateCcw,
  LocateFixed,
  Minus,
  Plus,
  X,
  Mouse,
  Hand,
} from 'lucide'
import { chapters, locations, snapshot, duration as orderDuration } from './story.ts'
import { glyphs, icon, places } from './screens.ts'
import { computer } from './computer.ts'
import { mount } from './scene.ts'

import { createOffice } from './office.ts'
import { officeAt } from './sales.ts'
import type { Room } from './sales.ts'

const duration = orderDuration + 20
const tourChapters = [...chapters, { at: orderDuration, tab: 'Office' }]
const get = (id: string) => document.getElementById(id)!
const button = (id: string, shape: typeof Play, label: string) => {
  const el = get(id)
  el.innerHTML = icon(shape)
  el.title = label
  el.setAttribute('aria-label', label)
  return el
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const params = new URLSearchParams(location.search)
const embed = params.has('embed')
const start = chapters.find((c) => c.tab.toLowerCase() === params.get('chapter')?.toLowerCase())?.at ?? 0
document.body.classList.toggle('embed', embed)
let playing = !reduced,
  exploring = false,
  selected = -1
let time = 0,
  story = 0,
  lastChapter = -1,
  sound = false
let audio: AudioContext | undefined
const scrub = get('scrub') as HTMLInputElement
const desk = computer(reduced)
const open = get('open-bilibi')
open.innerHTML = icon(Monitor, 19) + 'Open Bilibi'
open.onclick = () => desk.open(story)
// The homepage embed has no header. Keep the office one tap away.
const entry = get('enter-office')
if (embed) open.parentElement!.prepend(entry)
const dashboard = get('show-dashboard')
dashboard.innerHTML = icon(Activity, 19) + 'Line dashboard'
dashboard.onclick = () => desk.open(story, true)
const pins = locations.map((l, i) => {
  const el = document.createElement('button')
  el.innerHTML = icon(places[i], 17) + l.name
  el.onclick = () => (i === 4 ? office.visit('meeting') : select(i))
  get('pins').append(el)
  return el
})
const view = mount(get('viewport'), pins, reduced)
if (view.flat)
  get('viewport').setAttribute('aria-label', 'Grove Beverages. Drag to pan, plus or minus to zoom.')
let manual: Room | null = null
const enter = (name: Room) => {
  manual = name
  document.body.classList.add('visiting')
}
function leave() {
  manual = null
  document.body.classList.remove('visiting')
  if (officeAt(story) && !exploring) story = 0
  view.refresh()
}
const office = createOffice(view.renderer, view.environment, reduced, enter, leave, () => {
  desk.open(chapters[1].at)
  get('close-computer').innerHTML = icon(X, 18) + 'Back to review'
})
desk.dialog.addEventListener('close', () => {
  get('close-computer').innerHTML = icon(X, 18) + 'Back to world'
})
if (params.get('chapter')?.toLowerCase() === 'office') office.visit('meeting')
const zoom = get('zoom')
zoom.innerHTML = '<button id="in"></button><button id="out"></button><button id="reset"></button>'
button('in', Plus, 'Zoom in').onclick = () => view.magnify(1.22)
button('out', Minus, 'Zoom out').onclick = () => view.magnify(1 / 1.22)
button('reset', LocateFixed, 'Reset view').onclick = view.reset

function chime(i: number) {
  if (!audio || !sound) return
  const start = audio.currentTime
  const note = [392, 440, 494, 523, 587, 659, 784][i] || 392
  for (const [delta, freq] of [
    [0, note],
    [0.115, note * 1.5],
  ]) {
    const o = audio.createOscillator(),
      g = audio.createGain()
    o.type = 'sine'
    o.frequency.value = freq
    g.gain.setValueAtTime(0, start + delta)
    g.gain.linearRampToValueAtTime(0.047, start + delta + 0.016)
    g.gain.exponentialRampToValueAtTime(0.0001, start + delta + 0.63)
    o.connect(g).connect(audio.destination)
    o.start(start + delta)
    o.stop(start + delta + 0.65)
  }
}
button('audio', VolumeX, 'Turn on chapter sounds').onclick = () => {
  audio ??= new AudioContext()
  void audio.resume()
  sound = !sound
  button('audio', sound ? Volume2 : VolumeX, sound ? 'Mute chapter sounds' : 'Turn on chapter sounds')
  chime(lastChapter)
}
const full = button('full', Maximize, 'Full screen')
if (!document.fullscreenEnabled) full.hidden = true
full.onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
document.onfullscreenchange = () =>
  button(
    'full',
    document.fullscreenElement ? Minimize : Maximize,
    document.fullscreenElement ? 'Exit full screen' : 'Full screen',
  )

function play(on: boolean) {
  playing = on
  if (on && story >= duration) story = 0
  button('play', on ? Pause : Play, on ? 'Pause story' : 'Play story')
}
function select(i: number) {
  selected = i
  get('pins').hidden = i !== -1 || !exploring
  document.body.classList.toggle('selected', i !== -1)
  if (i === -1) {
    view.reset()
    get('legend').innerHTML =
      icon(Hand, 17) +
      (view.flat ? 'Drag to pan' : 'Drag to rotate') +
      '<span></span>' +
      icon(Mouse, 17) +
      ' Scroll or pinch to zoom'
    return
  }
  story = locations[i].at
  view.focus(i)
  get('legend').innerHTML = '<button id="back">' + icon(X, 16) + ' Back to map</button>'
  get('back').onclick = () => select(-1)
}
let resume = false,
  savedTime: number = start
function explore(on: boolean) {
  exploring = on
  if (on) {
    savedTime = story
    resume = playing
    play(false)
  } else {
    story = savedTime
    play(resume)
  }
  document.body.classList.toggle('exploring', on)
  const ex = get('explore')
  ex.innerHTML = icon(on ? Play : Compass, 18) + (on ? 'Story' : 'Explore')
  ex.setAttribute('aria-pressed', String(on))
  select(-1)
}
get('explore').onclick = () => explore(!exploring)
const tabs = tourChapters.map((c, i) => {
  const tab = document.createElement('button')
  tab.innerHTML = icon(glyphs[i] ?? Building2, 18) + '<span>' + c.tab + '</span>'
  tab.setAttribute('aria-label', c.tab)
  tab.onclick = () => {
    if (i === chapters.length) {
      office.visit('meeting')
      return
    }
    story = c.at
    view.reset()
  }
  get('chapters').append(tab)
  return tab
})
let scrubbing = false
scrub.onpointerdown = () => {
  scrubbing = true
}
scrub.onlostpointercapture = () => {
  scrubbing = false
}
scrub.onpointerup = () => {
  scrubbing = false
}
scrub.onpointercancel = () => {
  scrubbing = false
}
scrub.oninput = () => {
  story = Number(scrub.value)
}
button('replay', RotateCcw, 'Restart story').onclick = () => {
  story = 0
  view.reset()
  play(true)
}
get('play').onclick = () => play(!playing)
window.addEventListener('keydown', (e) => {
  if (desk.dialog.open || office.dialog.open) return
  if (manual) {
    if (e.key === 'Escape') leave()
    return
  }
  if (e.code === 'Space' && !exploring && !(e.target as Element).closest('input,button')) {
    e.preventDefault()
    play(!playing)
  }
  if (e.key === 'Escape' && exploring) {
    if (selected !== -1) select(-1)
    else explore(false)
  }
})
resume = playing
explore(false)
let previous = 0,
  visible = true
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
}).observe(get('scene'))
function loop(now: number) {
  requestAnimationFrame(loop)
  if (!visible || document.hidden) {
    previous = now
    return
  }
  if (now - previous < 1000 / 60 - 1) return
  const dt = previous ? Math.min(0.25, (now - previous) / 1000) : 0
  previous = now
  if (desk.dialog.open) {
    desk.tick(dt)
    return
  }
  if (office.dialog.open) return
  if (manual) {
    if (!reduced) time += dt
    office.render(manual, time, true)
    return
  }
  if (playing || (exploring && !reduced)) time += dt
  if (playing && !scrubbing) story = (story + dt) % duration
  if (exploring && selected !== -1 && !reduced) {
    if (selected === 1) story = Math.min(24.999, story + dt)
    if (selected === 2) story = Math.min(29.99, story + dt)
  }
  const currentRoom = exploring ? null : officeAt(story)
  if (!exploring && story >= 39) office.preload()
  office.render(currentRoom, time, false)
  const { chapter, made, cartons } = snapshot(story)
  const active = currentRoom ? chapters.length : chapter
  if (active !== lastChapter) {
    lastChapter = active
    tabs.forEach((tab, i) => tab.setAttribute('aria-current', String(i === active)))
    chime(active)
  }
  const delivered = story >= 35 && story < 40
  const c = chapters[chapter]
  const title = delivered
    ? 'Delivered a day early'
    : chapter === 3
      ? 'Bottling · ' + made + ' of 300'
      : chapter === 4
        ? 'Packed ' + cartons + ' of 25 cartons'
        : c.title
  if (get('headline').textContent !== title) {
    get('headline').textContent = title
    get('when').textContent = delivered
      ? 'Thursday, 11:00 am'
      : chapter === 3
        ? 'Tuesday, 8:0' + Math.floor(made / 60) + ' am'
        : c.date
  }
  dashboard.hidden = chapter !== 3 || (exploring && selected !== 1)
  if (embed) entry.hidden = !dashboard.hidden
  if (!scrubbing) scrub.value = String(story)
  scrub.style.setProperty('--pct', (story / duration) * 100 + '%')
  const stamp = Math.floor(story / 60) + ':' + String(Math.floor(story) % 60).padStart(2, '0')
  if (get('clock').textContent !== stamp) get('clock').textContent = stamp
  if (!currentRoom) view.render(time, story, dt, !exploring, selected)
}
requestAnimationFrame(loop)
