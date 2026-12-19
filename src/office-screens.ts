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

// The wide layouts below are projected onto the actual glass. A visitor
// opening one sees the same figures in a keyboard-accessible, reflowing view.
// Leave room beyond the target marker to compare territories over 100%.
const bar = (ratio: number) =>
  `<i class="sales-track"><i style="width:${Math.min(100, ratio / 1.1)}%"></i></i>`
const status = (value: number) => (value < 0 ? 'behind' : 'ahead')
export function instrument(room: Room, state: Review) {
  const { region, scheduled } = state
  const title = { meeting: 'Monthly sales', manager: region + ' team', sales: 'My accounts' }[room]
  const top = `<div class="instrument-top"><b>bilibi</b> ${title}<span>Grove Beverages</span></div>`
  if (room === 'meeting') {
    return (
      top +
      `<div class="instrument-body">
      <p class="screen-figure">${rm(company.booked)} <span>of ${rm(company.target)}</span></p>
      ${regions
        .map((r) => {
          const t = totals(territories[r])
          return `<div class="instrument-bar ${status(t.variance)}"><b>${r}</b>${bar(t.attainment)}<strong>${pct(t.attainment)}</strong></div>`
        })
        .join('')}
      <div class="instrument-note">${scheduled ? 'Priya · Bayview call today at 11 am' : 'North · ' + rm(-north.variance) + ' to target'}</div></div>`
    )
  }
  if (room === 'manager') {
    const team = territories[region]
    const score = totals(team)
    return (
      top +
      `<div class="instrument-body"><p class="screen-figure">${rm(score.booked)} <span>of ${rm(score.target)}</span></p>
    <div class="instrument-rep instrument-labels"><b>Sales rep</b><span>Orders</span><span>Booked</span><span>Target %</span></div>
    ${team.map((r) => `<div class="instrument-rep ${status(r.booked - r.target)}"><b>${r.name}</b><span>${r.orders}</span><span>${rm(r.booked)}</span><strong>${pct((100 * r.booked) / r.target)}</strong></div>`).join('')}
    <div class="instrument-note">${scheduled && region === 'North' ? 'Bayview · Call assigned to Priya' : score.orders + ' orders · ' + difference(score.variance) + ' vs target'}</div></div>`
    )
  }
  return (
    top +
    `<div class="instrument-body"><p class="screen-figure">${account.customer}</p>
  <div class="instrument-orders">${account.purchases.map((p) => `<span><b>${p.bottles}</b>${p.age / 7} weeks ago</span>`).join('')}</div>
  <strong class="instrument-opportunity">${scheduled ? 'Follow-up scheduled' : 'Reorder due for review'}</strong>
  <div class="instrument-note">${scheduled ? 'Today, 11 am · ' + account.owner : rm(scenario(state.bottles).value) + ' potential · ' + state.bottles + ' bottles'}</div></div>`
  )
}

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
export function reviewDetails(room: Room, state: Review) {
  return { sales, manager, meeting }[room](state)
}
