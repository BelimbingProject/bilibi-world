import { Building2, Check, ChartColumn, Monitor, Presentation, X, Users, Phone } from 'lucide'
import type { Texture, WebGLRenderer } from 'three'
import { icon } from './screens.ts'
import {
  freshReview,
  regions,
  roomNames,
  rooms,
  north,
  rm,
  totals,
  territories,
  central,
  company,
  latest,
  potential,
  choices,
  scenario,
} from './sales.ts'
import type { Room, Region } from './sales.ts'
import { officeScene } from './office-scene.ts'
import { instrument, projectionText, reviewDetails } from './office-screens.ts'
import './office.css'

const get = (id: string) => document.getElementById(id)!
export function createOffice(
  renderer: WebGLRenderer | undefined,
  environment: Texture | null,
  reduced: boolean,
  pause: (room: Room) => void,
  exit: () => void,
  showOrder: () => void,
) {
  const scene = officeScene(renderer, environment, reduced)
  const stage = get('office-stage'),
    glass = get('room-glass'),
    inspect = get('inspect'),
    tabs = get('office-tabs')
  const dialog = get('review') as HTMLDialogElement
  const detail = get('review-detail')
  const data = freshReview()
  let room: Room = 'meeting',
    previous: Room | null = null
  const buttons = rooms.map((name, i) => {
    const button = document.createElement('button')
    button.innerHTML = icon([Users, ChartColumn, Monitor][i], 18) + roomNames[name]
    button.onclick = () => visit(name)
    tabs.append(button)
    return button
  })
  function details() {
    detail.innerHTML = reviewDetails(room, data)
    detail.scrollTop = 0
  }
  function draw() {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(room === rooms[i])))
    glass.innerHTML = instrument(room, data)
    glass.dataset.room = room
    const { region, scheduled } = data
    const sales = totals(territories[region])
    const action = { meeting: 'Review territories', manager: 'View sales team', sales: 'Open account' }[
      room
    ]
    const gap = rm(-north.variance)
    const balance = scenario(data.bottles).variance
    const text = {
      meeting: scheduled ? 'Priya has the next call.' : 'Central beat target. What about North?',
      manager:
        region === 'North'
          ? 'North needs ' + gap + ' more.'
          : region + ' is ' + rm(sales.variance) + ' ahead.',
      sales: scheduled ? 'Bayview call assigned for 11 am.' : 'Is Bayview due to reorder?',
    }[room]
    const description = {
      meeting: scheduled
        ? 'The team can see her follow-up. Only confirmed orders count towards target.'
        : 'The Sunrise order took Central ' +
          rm(central.variance) +
          ' over target. North is still ' +
          gap +
          ' short.',
      manager:
        region === 'North'
          ? 'Priya has seven orders this month. One regular customer hasn’t reordered yet.'
          : region === 'Central'
            ? 'Aina’s latest order was 500 bottles for Sunrise Juice Bar.'
            : 'All three sales reps beat their targets this month.',
      sales: scheduled
        ? 'Priya will check the quantity and delivery date before booking a sale.'
        : data.bottles +
          ' bottles would put North ' +
          rm(Math.abs(balance)) +
          (balance < 0 ? ' short of target.' : ' over target.'),
    }[room]
    get('office-when').textContent =
      'Friday, 9 am · ' +
      { meeting: 'Sales meeting', manager: 'Sales manager', sales: 'Priya’s desk' }[room]
    get('office-heading').textContent = text
    get('office-detail').textContent = description
    const figures = {
      meeting: [
        ['Booked sales', rm(company.booked)],
        ['Monthly target', rm(company.target)],
      ],
      manager: [
        [region + ' sales', rm(sales.booked)],
        ['Orders', sales.orders],
      ],
      sales: [
        ['Last order', rm(potential)],
        ['Time since order', latest.age / 7 + ' weeks'],
      ],
    }[room]
    get('office-figures').innerHTML = figures
      .map(([label, value]) => `<span>${label}<b>${value}</b></span>`)
      .join('')
    inspect.innerHTML =
      icon({ meeting: Presentation, manager: ChartColumn, sales: scheduled ? Check : Phone }[room], 19) +
      action
    glass.setAttribute('aria-label', action + ' on the ' + roomNames[room].toLowerCase() + ' display')
    previous = room
  }
  function visit(name: Room) {
    if (dialog.open) dialog.close()
    pause(name)
    room = name
    draw()
  }
  function enlarge() {
    pause(room)
    details()
    dialog.showModal()
  }
  glass.onclick = inspect.onclick = enlarge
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
  get('office-exit').onclick = exit
  get('office-exit').innerHTML = icon(X, 17) + 'Back'
  const entry = get('enter-office')
  entry.innerHTML = icon(Building2, 17) + 'Office'
  entry.onclick = () => visit('meeting')
  return {
    dialog,
    visit,
    preload: scene.preload,
    render(name: Room | null, t: number, manual: boolean) {
      if (name === null) {
        if (previous) {
          previous = null
          stage.hidden = true
          scene.leave()
          document.body.classList.remove('in-office')
        }
        return
      }
      stage.hidden = false
      document.body.classList.add('in-office')
      get('office-exit').hidden = !manual
      if (previous !== name) {
        room = name
        if (!manual) data.region = 'North'
        draw()
      }
      scene.render(name, t)
    },
  }
}
