import {
  account,
  company,
  difference,
  north,
  orderValue,
  pct,
  regions,
  rm,
  scenario,
  sunrise,
  territories,
  totals,
} from './sales.ts'
import type { Room, Review } from './sales.ts'

const ink = '#142d2a'
const muted = '#4a6561'
const green = '#086446'
const mint = '#7ce1b9'
const paper = '#fafbf8'
const line = '#d7e4de'
const gold = '#ffb75d'

// Keep type and shapes large enough to distinguish the desks from the aisle.
// Coordinates are in a 960 × 540 design space, independent of texture resolution.
export function paintMonitor(canvas: HTMLCanvasElement, room: Room, state: Review): void {
  const ctx = canvas.getContext('2d')!
  ctx.save()
  ctx.setTransform(canvas.width / 960, 0, 0, canvas.height / 540, 0, 0)
  ctx.textBaseline = 'middle'
  function text(
    value: string | number,
    x: number,
    y: number,
    size: number,
    color: string = ink,
    weight = 650,
    align: CanvasTextAlign = 'left',
    maxWidth = 960,
  ) {
    ctx.fillStyle = color
    ctx.font = `${weight} ${size}px DM, Arial, sans-serif`
    ctx.textAlign = align
    ctx.fillText(String(value), x, y, maxWidth)
  }
  function box(x: number, y: number, w: number, h: number, color: string, radius = 0) {
    ctx.fillStyle = color
    if (!radius) return ctx.fillRect(x, y, w, h)
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, radius)
    ctx.fill()
  }
  function check(x: number, y: number) {
    ctx.beginPath()
    ctx.arc(x, y, 22, 0, Math.PI * 2)
    ctx.fillStyle = green
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(x - 10, y - 1)
    ctx.lineTo(x - 3, y + 6)
    ctx.lineTo(x + 10, y - 8)
    ctx.lineWidth = 4
    ctx.strokeStyle = paper
    ctx.stroke()
  }
  function strip(message: string, dark = false) {
    box(36, 440, 888, 72, dark ? '#22483f' : '#dff1e8', 9)
    text(message, 60, 477, 33, dark ? paper : green, 720, 'left', 840)
  }
  function salesTotal(booked: number, target: number, dark = false) {
    text(rm(booked), 36, 140, 68, dark ? paper : ink, 800, 'left', 440)
    text('of ' + rm(target), 924, 149, 41, dark ? '#d2e7e2' : muted, 550, 'right', 410)
  }

  const headings = {
    meeting: 'Monthly sales',
    manager: state.region + ' team',
    sales: 'Customer accounts',
    finance: 'Accounts receivable',
    operations: 'Dispatch',
  }
  box(0, 0, 960, 540, room === 'meeting' ? '#102725' : paper)
  box(0, 0, 960, 78, '#193d35')
  text('bilibi', 36, 40, 44, mint, 850)
  box(163, 20, 2, 38, '#598077')
  text(headings[room], 195, 41, 33, paper, 700, 'left', 450)
  text('Grove Beverages', 924, 41, 28, '#d2e7e2', 550, 'right', 240)

  if (room === 'meeting') {
    salesTotal(company.booked, company.target, true)
    regions.forEach((region, i) => {
      const score = totals(territories[region])
      const color = score.variance < 0 ? gold : mint
      const y = 235 + i * 75
      text(region, 36, y, 39, paper)
      // Scale the bar to 110% so the white mark is always the target.
      box(228, y - 15, 495, 30, '#34544f', 5)
      box(228, y - 15, Math.min(score.attainment, 110) * 4.5, 30, color, 5)
      box(676, y - 21, 4, 42, paper)
      text(pct(score.attainment), 924, y, 42, color, 750, 'right')
    })
    strip(
      state.scheduled
        ? 'Priya · Bayview call today at 11 am'
        : 'North · ' + rm(-north.variance) + ' to target',
      true,
    )
  } else if (room === 'manager') {
    const team = territories[state.region]
    const score = totals(team)
    salesTotal(score.booked, score.target)
    text('Sales rep', 36, 212, 25, muted)
    text('Orders', 420, 212, 25, muted, 650, 'right')
    text('Booked', 681, 212, 25, muted, 650, 'right')
    text('Target %', 924, 212, 25, muted, 650, 'right')
    team.forEach((rep, i) => {
      const y = 268 + i * 62
      const onTarget = rep.booked >= rep.target
      box(36, y - 32, 888, 2, line)
      text(rep.name, 36, y, 34, ink, 700, 'left', 288)
      text(rep.orders, 420, y, 34, ink, 570, 'right')
      text(rm(rep.booked), 681, y, 34, ink, 670, 'right')
      box(760, y - 24, 164, 48, onTarget ? '#dff1e8' : '#f9e9d5', 8)
      text(pct((100 * rep.booked) / rep.target), 842, y, 32, onTarget ? green : '#974604', 750, 'center')
    })
    strip(
      state.scheduled && state.region === 'North'
        ? 'Bayview · Call assigned to Priya'
        : score.orders + ' orders · ' + difference(score.variance) + ' vs target',
    )
  } else if (room === 'sales') {
    text(account.customer, 36, 146, 62, ink, 800)
    text(account.owner, 924, 154, 31, muted, 600, 'right')
    text('Bottles ordered', 36, 225, 29, muted)
    account.purchases.forEach((p, i) => {
      const x = 36 + i * 300
      box(x, 260, 288, 144, i === 2 ? '#245e51' : '#e7eeeb', 9)
      text(p.bottles, x + 22, 310, 58, i === 2 ? paper : ink, 800)
      text(p.age / 7 + ' weeks ago', x + 22, 370, 29, i === 2 ? '#d7f1e7' : muted, 550)
    })
    strip(
      state.scheduled
        ? 'Follow-up scheduled · Today at 11 am'
        : 'Potential reorder · ' +
            rm(scenario(state.bottles).value) +
            ' · ' +
            state.bottles +
            ' bottles',
    )
  } else if (room === 'finance') {
    text('INV-1042', 36, 147, 57, ink, 800)
    check(763, 145)
    text('Paid', 804, 147, 43, green, 750)
    text(sunrise.customer, 36, 218, 35, muted)
    box(36, 261, 888, 2, line)
    text('Invoice total', 36, 305, 28, muted)
    text('Balance', 542, 305, 28, muted)
    box(489, 292, 2, 98, line)
    text(rm(orderValue), 36, 372, 62, ink, 800)
    text(rm(0), 542, 372, 62, green, 800)
    strip(sunrise.id + ' · ' + rm(orderValue) + ' received Thursday')
  } else {
    text(sunrise.id, 36, 147, 57, ink, 800)
    text(sunrise.customer, 924, 154, 35, muted, 650, 'right')
    text(sunrise.bottles + ' bottles', 36, 219, 39)
    text('DO-0256', 924, 219, 31, muted, 650, 'right')
    box(174, 306, 612, 6, '#80c0a6')
    const steps = ['200 in stock', '300 bottled', '25 cartons']
    steps.forEach((step, i) => {
      const x = 174 + 306 * i
      check(x, 309)
      text(step, x, 380, 35, ink, 700, 'center')
    })
    strip('Delivered · Thursday, 11 am')
  }
  ctx.restore()
}
