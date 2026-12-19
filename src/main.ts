import './style.css'
import {
  Compass,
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
} from 'lucide'
import { chapters, snapshot, duration } from './story.ts'
import { glyphs, icon } from './screens.ts'
import { computer } from './computer.ts'
import { mount } from './scene.ts'

import { createOffice } from './office.ts'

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
let playing = !reduced
let time = 0,
  story: number = start,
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
const view = mount(get('viewport'), reduced)
if (view.flat)
  get('viewport').setAttribute('aria-label', 'Grove Beverages. Drag to pan, plus or minus to zoom.')
let visiting = false
function leave() {
  visiting = false
  office.leave()
  view.refresh()
  if (!embed) entry.focus({ preventScroll: true })
}
const office = createOffice(
  view,
  reduced,
  () => {
    visiting = true
  },
  leave,
  (board = false) => {
    desk.open(board ? office.lineTime() : chapters[1].at, board)
    get('close-computer').innerHTML = icon(X, 18) + (board ? 'Back to floor' : 'Back to review')
  },
)
desk.dialog.addEventListener('close', () => {
  get('close-computer').innerHTML = icon(X, 18) + 'Back to world'
})
const place = params.get('place')?.toLowerCase()
if (place) office.visit(false, place)
else if (params.get('chapter')?.toLowerCase() === 'office') office.visit()
else if (!params.has('chapter') && !embed) office.visit(false, 'campus')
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
get('explore').innerHTML = icon(Compass, 18) + 'Explore'
get('explore').onclick = () => office.visit(false)
const tabs = chapters.map((c, i) => {
  const tab = document.createElement('button')
  tab.innerHTML = icon(glyphs[i], 18) + '<span>' + c.tab + '</span>'
  tab.setAttribute('aria-label', c.tab)
  tab.onclick = () => {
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
  if (visiting) {
    if (e.key === 'Escape' && !office.closeMap()) leave()
    return
  }
  if (e.code === 'Space' && !(e.target as Element).closest('input,button')) {
    e.preventDefault()
    play(!playing)
  }
})
play(playing)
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
  if (visiting) {
    office.render(dt)
    return
  }
  if (playing) time += dt
  if (playing && !scrubbing) story = (story + dt) % duration
  const { chapter, made, cartons } = snapshot(story)
  const active = chapter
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
  dashboard.hidden = chapter !== 3
  if (embed) entry.hidden = !dashboard.hidden
  if (!scrubbing) scrub.value = String(story)
  scrub.style.setProperty('--pct', (story / duration) * 100 + '%')
  const stamp = Math.floor(story / 60) + ':' + String(Math.floor(story) % 60).padStart(2, '0')
  if (get('clock').textContent !== stamp) get('clock').textContent = stamp
  view.render(time, story, dt)
}
requestAnimationFrame(loop)
