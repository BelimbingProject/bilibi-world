import { Building2, X } from 'lucide'
import { icon } from './screens.ts'
import { freshReview, regions, choices } from './sales.ts'
import type { Room, Region } from './sales.ts'
import type { mount } from './scene.ts'
import { officeScene } from './office-scene.ts'
import { flightControls } from './flight-controls.ts'
import { projectionText, reviewDetails } from './office-screens.ts'
import './office.css'
const get = (id: string) => document.getElementById(id)!
export function createOffice(
  view: ReturnType<typeof mount>,
  reduced: boolean,
  start: () => void,
  exit: () => void,
  showOrder: (board?: boolean) => void,
) {
  const data = freshReview()
  const scene = officeScene(view, reduced, data)
  const stage = get('office-stage'),
    dialog = get('review') as HTMLDialogElement,
    detail = get('review-detail')
  let room: Room | 'qa' = 'meeting'
  const controls = flightControls(
    scene,
    reduced,
    (name) => {
      if (name === 'board') {
        showOrder(true)
        return
      }
      room = name
      details()
      dialog.showModal()
    },
    exit,
  )
  const draw = scene.refresh
  function visit(name: Room) {
    dialog.close()
    draw()
    controls.approach(name)
  }
  function details() {
    detail.innerHTML = reviewDetails(room, data)
    detail.scrollTop = 0
  }
  const close = get('review-close')
  close.innerHTML = icon(X, 20)
  close.onclick = () => dialog.close()
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close()
  })
  detail.onclick = (e) => {
    const button = (e.target as HTMLElement).closest('button')
    if (!button) return
    const { region, select, action, quantity } = button.dataset
    if (quantity && choices.includes(Number(quantity))) {
      data.bottles = Number(quantity)
      for (const b of detail.querySelectorAll('[data-quantity]'))
        b.setAttribute('aria-pressed', String(b === button))
      detail.querySelector('.scenario-result')!.innerHTML = projectionText(data.bottles)
      draw()
      return
    }
    if (region && regions.includes(region as Region)) {
      data.region = region as Region
      visit('manager')
      return
    }
    if (select && regions.includes(select as Region)) {
      data.region = select as Region
      draw()
      details()
      detail.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
      return
    }
    if (action === 'order') {
      showOrder()
      return
    }
    if (action === 'meeting' || action === 'account') {
      visit(action === 'meeting' ? 'meeting' : 'sales')
      return
    }
    if (action === 'insight') data.insight = true
    else if (action === 'assign' || action === 'undo') data.scheduled = action === 'assign'
    else return
    draw()
    details()
    const next = detail.querySelector<HTMLButtonElement>(
      action === 'insight' ? '[data-quantity][aria-pressed=true]' : '.review-actions button',
    )
    next?.focus({ preventScroll: true })
    next?.scrollIntoView({ block: 'nearest' })
    detail.querySelector('.review-actions')?.scrollIntoView({ block: 'nearest' })
  }
  const entry = get('enter-office')
  entry.innerHTML = icon(Building2, 17) + 'Office'
  entry.onclick = () => (stage.hidden ? enter() : controls.flyIn())
  function enter(office = true, place?: string) {
    start()
    stage.hidden = false
    document.body.classList.add('visiting')
    controls.enter(office, place)
  }
  return {
    dialog,
    lineTime: scene.lineTime,
    visit: enter,
    closeMap: controls.closeMap,
    render: controls.tick,
    leave() {
      controls.leave()
      stage.hidden = true
      document.body.classList.remove('visiting')
    },
  }
}
