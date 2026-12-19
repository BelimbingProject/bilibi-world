import {
  createElement,
  MessagesSquare,
  ClipboardList,
  Boxes,
  Factory,
  PackageCheck,
  Truck,
  ReceiptText,
  Sparkles,
  CheckCheck,
  Check,
  CalendarDays,
  Sprout,
  Store,
  Building2,
  Warehouse,
} from 'lucide'
import { chapters, snapshot } from './story.ts'

export const icon = (shape: typeof Check, size = 20) =>
  createElement(shape, { width: size, height: size, 'stroke-width': 1.85, 'aria-hidden': 'true' })
    .outerHTML
export const glyphs = [MessagesSquare, ClipboardList, Boxes, Factory, PackageCheck, Truck, ReceiptText]
export const places = [Sprout, Factory, Warehouse, Store, Building2]
const rows = (...items: [string, string][]) =>
  items.map(([k, v]) => `<div class="row"><span>${k}</span><b>${v}</b></div>`).join('')
const badge = (s: string) => `<span class="badge">${icon(Check, 14)} ${s}</span>`
const product = `<div class="product"><img src="./juice.svg" alt=""><div><b>Starfruit juice</b><small>250 ml · Cold pressed</small></div></div>`
const order = `<div class="record"><b>SO-1042</b>${badge('Confirmed')}</div>${product}${rows(['Customer', 'Sunrise Juice Bar'], ['Quantity', '500 bottles'], ['Order total', 'RM 3,000.00'])}`
const stock = `${product}<div class="stock"><b>200 <small>in stock</small></b><b>300 <small>to make</small></b></div><div class="inventory"></div>${rows(['Sales order', 'SO-1042'], ['Required', '500 bottles'])}`
const chat = `<div class="ask"><b>@ahra</b> Can we deliver 500 bottles of starfruit juice by Friday?<span>${icon(CheckCheck, 16)}</span></div>
<div class="reply"><strong>${icon(Sparkles, 17)} Ahra</strong><p>Yes. We have 200 in stock and can bottle 300 more on Tuesday.</p><div class="promise">${icon(CalendarDays, 17)} Delivery by Thursday</div></div>`
const meter = (n: number, total: number, unit: string) =>
  `<div class="counter"><b data-count>${n}</b> / ${total} ${unit}</div><progress max="${total}" value="${n}"></progress>`
function screenContent(s: ReturnType<typeof snapshot>) {
  switch (s.chapter) {
    case 0:
      return chat
    case 1:
      return order
    case 2:
      return stock
    case 3:
      return `<div class="record"><b>PO-0318</b>${badge('Started')}</div>${product}${meter(s.made, 300, 'bottles')}${rows(['Line', 'Bottling 01'], ['Sales order', 'SO-1042'])}`
    case 4:
      return `<div class="record"><b>PO-0318</b>${badge('Ended')}</div><h3>Pack the order</h3>${meter(s.cartons, 25, 'cartons')}${rows(['Stock + production', '200 + 300'], ['Per carton', '20 bottles'], ['Total', '500 bottles'])}`
    case 5:
      return `<div class="record"><b>DO-0256</b>${badge(s.delivered ? 'Delivered' : 'Shipped')}</div>
    <div class="route ${s.delivered ? 'arrived' : ''}"><span>Bilibi depot</span><span>Sunrise Juice Bar</span></div>
    ${rows(['Sales order', 'SO-1042'], ['Shipment', '25 cartons'], ['Delivery', s.delivered ? 'Thursday, 11:00 am' : 'Due Thursday'])}`
    default:
      return `<div class="record"><b>INV-1042</b>${badge('Paid')}</div><h3>Sunrise Juice Bar</h3><div class="amount">RM 3,000.00</div>${rows(['Sales order', 'SO-1042'], ['Paid', 'RM 3,000.00'], ['Balance', 'RM 0.00'])}`
  }
}

export function makeScreen(container: HTMLElement) {
  let key = ''
  return (time: number) => {
    const s = snapshot(time)
    const next = s.chapter + '-' + s.delivered
    if (next !== key) {
      key = next
      const c = chapters[s.chapter]
      container.innerHTML = `<div class="scene-heading"><div class="date">${s.delivered && !s.paid ? 'Thursday, 11:00 am' : c.date}</div><h1>${s.delivered && !s.paid ? 'Delivered early' : c.title}</h1></div>
        <section class="app-window" aria-label="Simulated Bilibi screen">
        <div class="window-bar"><img src="./favicon.svg" alt=""><strong>bilibi</strong> <span></span> Starfruit Juice Co.</div>
        <div class="screen-content"><h2>${icon(glyphs[s.chapter], 20)} ${c.app}</h2>${screenContent(s)}</div>
        </section>`
    }
    const progress = container.querySelector('progress')
    if (progress) {
      const number = s.chapter === 3 ? s.made : s.cartons
      if (progress.value !== number) {
        progress.value = number
        container.querySelector('[data-count]')!.textContent = String(number)
      }
    }
  }
}
