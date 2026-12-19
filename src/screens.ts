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
import { sunrise, orderValue, rm } from './sales.ts'
const invoiceTotal = rm(orderValue) + '.00'

export const icon = (shape: typeof Check, size = 20) =>
  createElement(shape, { width: size, height: size, 'stroke-width': 1.85, 'aria-hidden': 'true' })
    .outerHTML
export const glyphs = [MessagesSquare, ClipboardList, Boxes, Factory, PackageCheck, Truck, ReceiptText]
export const places = [Sprout, Factory, Warehouse, Store, Building2]
const rows = (...items: [string, string][]) =>
  items.map(([k, v]) => `<div class="row"><span>${k}</span><b>${v}</b></div>`).join('')
const badge = (s: string) => `<span class="badge">${icon(Check, 14)} ${s}</span>`
const product = `<div class="product"><img src="./juice.svg" alt=""><div><b>Starfruit juice</b><small>250 ml · Cold pressed</small></div></div>`
const order = `<div class="record"><b>${sunrise.id}</b>${badge('Confirmed')}</div>${product}${rows(['Customer', sunrise.customer], ['Quantity', sunrise.bottles + ' bottles'], ['Order total', invoiceTotal])}`
const stock = `${product}<div class="stock"><b>200 <small>in stock</small></b><b>300 <small>to make</small></b></div><div class="inventory"></div>${rows(['Sales order', sunrise.id], ['Required', sunrise.bottles + ' bottles'])}`
const chat = `<div class="ask"><b>@AI Bot</b> Can we deliver 500 bottles of starfruit juice by Friday?<span>${icon(CheckCheck, 16)}</span></div>
<div class="reply"><strong>${icon(Sparkles, 17)} AI Bot</strong><p>Yes. We have 200 in stock and can bottle 300 more on Tuesday.</p><div class="promise">${icon(CalendarDays, 17)} Delivery by Thursday</div></div>`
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
      return `<div class="record"><b>PO-0318</b>${badge(s.made === 300 ? 'Completed' : 'Running')}</div>${product}${meter(s.made, 300, 'bottles')}${rows(['Line', 'Bottling 01'], ['Sales order', sunrise.id])}`
    case 4:
      return `<div class="record"><b>PO-0318</b>${badge('Completed')}</div><h3>Pack the order</h3>${meter(s.cartons, 25, 'cartons')}${rows(['Stock + production', '200 + 300'], ['Per carton', '20 bottles'], ['Total', sunrise.bottles + ' bottles'])}`
    case 5:
      return `<div class="record"><b>DO-0256</b>${badge(s.delivered ? 'Delivered' : 'Shipped')}</div>
    <div class="route ${s.delivered ? 'arrived' : ''}"><span>Grove depot</span><span>${sunrise.customer}</span></div>
    ${rows(['Sales order', sunrise.id], ['Shipment', '25 cartons'], ['Delivery', s.delivered ? 'Thursday, 11:00 am' : 'Due Thursday'])}`
    default:
      return `<div class="record"><b>INV-1042</b>${badge('Paid')}</div><h3>${sunrise.customer}</h3><div class="amount">${invoiceTotal}</div>${rows(['Sales order', sunrise.id], ['Paid', invoiceTotal], ['Balance', 'RM 0.00'])}`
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
      container.innerHTML = `<div class="screen-content"><h2>${icon(glyphs[s.chapter], 21)} ${c.app}</h2>${screenContent(s)}</div>`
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
