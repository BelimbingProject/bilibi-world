import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  central,
  company,
  freshReview,
  minimumBottles,
  north,
  officeAt,
  orderValue,
  regions,
  rooms,
  scenario,
  sunrise,
  territories,
  totals,
} from '../src/sales.ts'
import { instrument, projectionText, reviewDetails } from '../src/office-screens.ts'
import { duration, snapshot } from '../src/story.ts'

test('the sales meeting follows payment and scrubbing can return to the plant', () => {
  assert.equal(snapshot(duration).paid, true)
  assert.equal(officeAt(duration - 0.01), null)
  assert.deepEqual([duration, 52, 58].map(officeAt), rooms)
  assert.equal(officeAt(24), null)
})

test('the nine sales reps reconcile to one company total, including Sunrise just once', () => {
  const state = freshReview()
  assert.equal(orderValue, 3000)
  assert.equal(central.booked - orderValue, 57600)
  assert.equal(central.variance, 600)
  assert.equal(north.variance, -5300)
  assert.equal(company.booked, 147800)
  assert.equal(company.target, 150000)
  assert.equal(company.orders, 78)
  assert.ok(reviewDetails('meeting', state).includes(sunrise.id))
  for (const region of regions) {
    const team = territories[region]
    state.region = region
    assert.equal(team.length, 3)
    assert.ok(reviewDetails('manager', state).includes(totals(team).orders + ' orders'))
    for (const { name } of team) {
      assert.ok(instrument('manager', state).includes(name))
      assert.ok(reviewDetails('manager', state).includes(name))
    }
  }
})

test('Bayview can fall either side of quota, even though history varies by only 40 bottles', () => {
  assert.equal(minimumBottles, 884)
  assert.ok(scenario(minimumBottles - 1).variance < 0)
  assert.ok(scenario(minimumBottles).variance >= 0)
  assert.deepEqual(scenario(880), { value: 5280, variance: -20 })
  assert.deepEqual(scenario(900), { value: 5400, variance: 100 })
  assert.deepEqual(scenario(920), { value: 5520, variance: 220 })
  assert.match(projectionText(880), /RM 20 short/)
  assert.match(projectionText(900), /RM 100 over/)
})

test('the proposed quantity and follow-up are shared without booking a sale', () => {
  const state = freshReview()
  assert.match(reviewDetails('sales', state), /Ask AI Bot/)
  state.insight = true
  state.bottles = 880
  assert.match(reviewDetails('sales', state), /RM 20 short/)
  assert.match(instrument('sales', state), /RM 5,280 potential/)
  state.scheduled = true
  assert.match(instrument('meeting', state), /Priya · Bayview call today at 11 am/)
  assert.match(instrument('manager', state), /Call assigned to Priya/)
  assert.match(reviewDetails('sales', state), /880 bottles/)
  assert.match(reviewDetails('meeting', state), /RM 5,280 opportunity/)
  assert.match(instrument('meeting', state), /RM 147,800/)
  assert.match(instrument('manager', state), /RM 44,700/)
  state.scheduled = false
  assert.doesNotMatch(instrument('meeting', state), /call today/)
  assert.doesNotMatch(reviewDetails('meeting', freshReview()), /Assigned to Priya/)
})
