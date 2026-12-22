import {
  account,
  central,
  choices,
  minimumBottles,
  scenario,
  company,
  difference,
  north,
  orderValue,
  pct,
  regions,
  rm,
  sunrise,
  territories,
  totals,
} from './sales.ts'
import type { Room, Review } from './sales.ts'

// Leave room beyond the target marker to compare territories over 100%.
const bar = (ratio: number) =>
  `<i class="sales-track"><i style="width:${Math.min(100, ratio / 1.1)}%"></i></i>`
const status = (value: number) => (value < 0 ? 'behind' : 'ahead')
function meeting(state: Review) {
  return `<div class="review-kicker">Friday sales meeting · Month to date</div>
  <h2 id="review-title">Where are we short?</h2>
  <p class="review-total">${rm(company.booked)} <span>booked against ${rm(company.target)}</span></p>
  <div class="review-rows">
    ${regions
      .map((region) => {
        const t = totals(territories[region])
        return `<button class="region-row ${status(t.variance)}" data-region="${region}">
        <span class="region-name">${region}</span>
        <span class="region-amount">${rm(t.booked)} <span>/ ${rm(t.target)}</span>${bar(t.attainment)}</span>
        <b>${pct(t.attainment)}</b>
        <strong>${difference(t.variance)}</strong>
      </button>`
      })
      .join('')}
  </div>
  <p class="review-hint">Select a territory to see its sales team.</p>
  <div class="review-evidence">
    <b>What changed in Central?</b>
    <p>The ${rm(orderValue)} Sunrise order took Central from ${rm(central.booked - orderValue)} to ${rm(central.booked)}, ${rm(central.variance)} above target.</p>
    <button class="review-link" data-action="order">View ${sunrise.id}</button>
  </div>
  ${state.scheduled ? `<div class="review-task"><strong>Assigned to Priya Nair · Today, 11 am</strong><p>Call Bayview Café to check whether they need ${state.bottles} bottles. The ${rm(scenario(state.bottles).value)} opportunity is still open. Booked sales stay at ${rm(company.booked)}.</p></div>` : ''}
  <div class="review-actions"><button data-region="North">Review North</button>${state.scheduled ? trial : ''}</div>`
}
const trial =
  '<a class="trial" href="https://try.bilibi.app/" target="_blank" rel="noopener noreferrer">Try Bilibi</a>'
function manager(state: Review) {
  const team = territories[state.region]
  const score = totals(team)
  const northTeam = state.region === 'North'
  return `<div class="review-kicker">Sales manager · Month to date</div>
  <h2 id="review-title">${state.region} sales team</h2>
  <div class="review-regions">${regions.map((r) => `<button data-select="${r}" aria-pressed="${state.region === r}">${r}</button>`).join('')}</div>
  <p class="review-total">${rm(score.booked)} <span>of ${rm(score.target)} · ${score.orders} orders</span></p>
  <table class="team-table">
  <thead><tr><th>Sales rep</th><th>Orders</th><th>Booked</th><th>Target</th><th>Attained</th></tr></thead>
  <tbody>${team.map((r) => `<tr class="${status(r.booked - r.target)}"><th scope="row">${r.name}</th><td>${r.orders}</td><td>${rm(r.booked)}</td><td>${rm(r.target)}</td><td><strong>${pct((100 * r.booked) / r.target)}</strong></td></tr>`).join('')}</tbody></table>
  <div class="review-evidence">
  ${
    northTeam
      ? `<b>Priya is ${rm(team[0].target - team[0].booked)} short of her target.</b>
    <p>Bayview Café usually orders every four weeks. Its last order was four weeks ago.</p>
    ${state.scheduled ? '<strong>Priya will call Bayview today at 11 am.</strong>' : ''}`
      : state.region === 'Central'
        ? `<b>Aina crossed her target with the Sunrise order.</b><p>${sunrise.id} added ${rm(orderValue)} to her sales. Sunrise received all 500 bottles on Thursday.</p>`
        : `<b>All three reps passed their targets.</b><p>Nur led the territory with 11 orders worth ${rm(team[0].booked)}. South is ${rm(score.variance)} ahead.</p>`
  }
  </div>
  <div class="review-actions">${northTeam ? '<button data-action="account">Visit Priya’s desk</button>' : state.region === 'Central' ? '<button data-action="order">View Sunrise order</button>' : '<button data-select="North">Compare with North</button>'}
  <button class="review-link" data-action="meeting">Back to meeting</button></div>`
}
export function projectionText(bottles: number) {
  const { value, variance } = scenario(bottles)
  const result =
    variance === 0
      ? 'on target'
      : rm(Math.abs(variance)) + (variance < 0 ? ' short of target' : ' over target')
  return `<b>${rm(value)}</b> in new sales would put North <strong>${result}</strong>.`
}
function sales(state: Review) {
  return `<div class="review-kicker">${account.owner} · North · Penang</div>
  <h2 id="review-title">${account.customer}</h2>
  <p class="review-intro">Starfruit juice · 250 ml · ${rm(sunrise.unitPrice)} per bottle</p>
  <table class="team-table"><thead><tr><th>Last three orders</th><th>Bottles</th><th>Order value</th></tr></thead>
    <tbody>${account.purchases.map((p) => `<tr><th scope="row">${p.age / 7} weeks ago</th><td>${p.bottles}</td><td>${rm(p.bottles * sunrise.unitPrice)}</td></tr>`).join('')}</tbody></table>
  ${
    state.scheduled
      ? ''
      : state.insight
        ? `<div class="review-evidence">
      <b>AI Bot · Based on three orders</b>
      <p>Yes, if they repeat their last order. North needs at least ${minimumBottles} bottles. Bayview’s last three orders were four weeks apart, so it’s a good time to call.</p>
      <div class="quantities" role="group" aria-label="Compare recent order quantities">
        <span>What if they order</span>
        ${choices.map((n) => `<button data-quantity="${n}" aria-pressed="${state.bottles === n}">${n}</button>`).join('')} bottles?
      </div>
      <div class="scenario-result" aria-live="polite">${projectionText(state.bottles)}</div>
    </div>`
        : '<button class="ask-review" data-action="insight"><b>Ask AI Bot</b> Would a repeat order close the gap?</button>'
  }
  ${
    state.scheduled
      ? `<div class="review-task" role="status"><strong>Call assigned to Priya · Today, 11 am</strong>
      <p>Check whether Bayview needs ${state.bottles} bottles and confirm the delivery date. North stays at ${rm(north.booked)} until Bayview confirms an order.</p>
      <button data-action="undo" class="review-link">Undo assignment</button></div>
      <div class="review-actions"><button data-action="meeting">See updated board</button>${trial}</div>`
      : `<div class="review-actions"><button data-action="assign">Assign call to Priya · 11 am</button><span>Demo only. No call is placed.</span></div>`
  }
  `
}
function finance() {
  return `<div class="review-kicker">Finance · Accounts receivable</div>
 <h2 id="review-title">INV-1042 · ${sunrise.customer}</h2>
 <p class="review-total">${rm(orderValue)} <span>paid in full · Thursday, 3 pm</span></p>
 <table class="team-table"><thead><tr><th>Item</th><th>Bottles</th><th>Unit price</th><th>Total</th></tr></thead>
 <tbody><tr><th scope="row">Starfruit juice · 250 ml</th><td>${sunrise.bottles}</td><td>${rm(sunrise.unitPrice)}</td><td>${rm(orderValue)}</td></tr></tbody></table>
 <div class="review-task"><strong>Balance · RM 0</strong><p>Receipt matched to this invoice. The customer received all 25 cartons at 11 am.</p></div>
 <div class="review-actions"><button data-action="order">View ${sunrise.id}</button></div>`
}
function operations() {
  return `<div class="review-kicker">Operations · Dispatch</div>
 <h2 id="review-title">DO-0256 · ${sunrise.customer}</h2>
 <p class="review-total">25 cartons <span>of 20 bottles each · Delivered Thursday, 11 am</span></p>
 <table class="team-table"><thead><tr><th>Source</th><th>Reference</th><th>Bottles</th></tr></thead>
 <tbody><tr><th>Reserved stock</th><td>Depot</td><td>200</td></tr>
 <tr><th>Line 01</th><td>PO-0318</td><td>300</td></tr>
 <tr><th>Dispatched</th><td>${sunrise.id}</td><td>${sunrise.bottles}</td></tr></tbody></table>
 <div class="review-actions"><button data-action="order">View ${sunrise.id}</button></div>`
}
function qa() {
  return `<div class="review-kicker">Quality assurance · PO-0318</div>
 <h2 id="review-title">Lot SF-0318</h2>
 <p class="review-total">300 bottles <span>· Starfruit juice · Line 01</span></p>
 <table class="team-table"><thead><tr><th>Inspection</th><th>Sample</th><th>Result</th></tr></thead>
 <tbody><tr><th>Fill volume</th><td>250 ml</td><td>Passed</td></tr>
 <tr><th>Cap seal</th><td>Intact</td><td>Passed</td></tr></tbody></table>
 <div class="review-task"><strong>Released for packing</strong><p>Allocated to ${sunrise.id} for ${sunrise.customer}.</p></div>
 <div class="review-actions"><button data-action="order">View ${sunrise.id}</button></div>`
}
export function reviewDetails(room: Room | 'qa', state: Review) {
  return { sales, manager, meeting, operations, finance, qa }[room](state)
}
