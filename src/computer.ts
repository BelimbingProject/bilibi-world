import { Activity, Monitor, Play, Pause, RotateCcw, X } from 'lucide'
import { icon, glyphs, makeScreen } from './screens.ts'
import { chapters, snapshot } from './story.ts'
import { paintDashboard } from './dashboard.ts'

// The computer has its own clock. Reading a record or replaying the line
// monitor never advances the order behind the dialog.
export function computer(reduced: boolean) {
  const get = (id: string) => document.getElementById(id)!
  const dialog = get('computer') as HTMLDialogElement
  const display = get('readings') as HTMLCanvasElement
  const mobile = matchMedia('(max-width:720px) and (orientation:portrait)')
  const screen = makeScreen(get('screen'))
  const toggle = get('switch-display')
  const play = get('board-play')
  const close = get('close-computer')
  const menu = get('menu')
  let point = 0,
    monitor = false,
    running = false,
    chapter = 0,
    sample = 15,
    painted = -1
  const tabs = chapters.map((c, i) => {
    const tab = document.createElement('button')
    tab.innerHTML = icon(glyphs[i], 18) + '<span>' + c.app + '</span>'
    tab.setAttribute('aria-label', c.app)
    tab.onclick = () => select(i)
    menu.append(tab)
    return tab
  })
  function select(i: number) {
    chapter = i
    tabs.forEach((tab, n) => tab.setAttribute('aria-current', String(i === n)))
    const at = snapshot(point).chapter === i ? point : (chapters[i + 1]?.at ?? 45) - 0.01
    screen(at)
  }
  function setPlay(on: boolean) {
    running = on
    if (on && sample >= 25) sample = 15
    const replay = sample >= 25
    const label = replay ? 'Replay line' : running ? 'Pause line' : 'Play line'
    play.innerHTML = icon(replay ? RotateCcw : running ? Pause : Play, 17) + label
  }
  function showBoard(on: boolean) {
    monitor = on
    dialog.classList.toggle('monitor', monitor)
    display.hidden = play.hidden = !on
    get('apps').hidden = on
    toggle.innerHTML = on ? icon(Monitor, 17) + 'Bilibi apps' : icon(Activity, 17) + 'Line dashboard'
    if (monitor) {
      painted = -1
      setPlay(!reduced && sample < 25)
      tick(0)
    } else select(chapter)
  }
  function tick(dt: number) {
    if (!monitor) return
    if (running) {
      sample = Math.min(sample + dt, 25)
      if (sample >= 25) setPlay(false)
    }
    const width = mobile.matches ? 720 : 1280
    if (display.width !== width) {
      display.width = width
      display.height = mobile.matches ? 1100 : 720
      painted = -1
    }
    const n = snapshot(sample).made
    if (painted !== n) {
      paintDashboard(display, sample)
      painted = n
    }
  }
  close.innerHTML = icon(X, 18) + 'Back to world'
  close.onclick = () => dialog.close()
  play.onclick = () => setPlay(!running)
  toggle.onclick = () => showBoard(!monitor)
  return {
    dialog,
    tick,
    open(story: number, board = false) {
      point = story
      chapter = snapshot(story).chapter
      sample = chapter === 3 ? story : 15
      showBoard(board)
      dialog.showModal()
    },
  }
}
