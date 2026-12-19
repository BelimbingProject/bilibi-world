// A fictional Friday review at Grove. All amounts are in ringgit. One signed
// order contributes to one rep, one territory and the company total.
export const sunrise = {
  id: 'SO-1042',
  customer: 'Sunrise Juice Bar',
  bottles: 500,
  unitPrice: 6,
}
export const orderValue = sunrise.bottles * sunrise.unitPrice
export type Rep = { name: string; booked: number; target: number; orders: number }
export const territories = {
  North: [
    { name: 'Priya Nair', booked: 14700, target: 20000, orders: 7 },
    { name: 'Adam Lee', booked: 16200, target: 16000, orders: 9 },
    { name: 'Sarah Ong', booked: 13800, target: 14000, orders: 8 },
  ],
  Central: [
    { name: 'Aina Rahim', booked: 21600 + orderValue, target: 24000, orders: 12 },
    { name: 'Jason Teoh', booked: 20400, target: 20000, orders: 10 },
    { name: 'Kavitha Raj', booked: 15600, target: 16000, orders: 8 },
  ],
  South: [
    { name: 'Nur Amira', booked: 17300, target: 16000, orders: 11 },
    { name: 'Ravi Kumar', booked: 14100, target: 13000, orders: 7 },
    { name: 'Alicia Goh', booked: 11100, target: 11000, orders: 6 },
  ],
} as const satisfies Record<string, readonly Rep[]>
export type Region = keyof typeof territories
export const regions = Object.keys(territories) as Region[]
export function totals(reps: readonly Rep[]) {
  let booked = 0,
    target = 0,
    orders = 0
  for (const rep of reps) {
    booked += rep.booked
    target += rep.target
    orders += rep.orders
  }
  return { booked, target, orders, variance: booked - target, attainment: (100 * booked) / target }
}
export const company = totals(regions.flatMap((r) => [...territories[r]] as Rep[]))
export const north = totals(territories.North)
export const central = totals(territories.Central)
export const account = {
  customer: 'Bayview Café',
  owner: territories.North[0].name,
  purchases: [
    { age: 84, bottles: 880 },
    { age: 56, bottles: 920 },
    { age: 28, bottles: 900 },
  ],
}
export const latest = account.purchases.at(-1)!
export const choices = Array.from(new Set(account.purchases.map((p) => p.bottles))).sort((a, b) => a - b)
export const minimumBottles = Math.ceil(-north.variance / sunrise.unitPrice)
export function scenario(bottles: number) {
  const value = bottles * sunrise.unitPrice
  return { value, variance: north.variance + value }
}
export const potential = scenario(latest.bottles).value
export const rm = (n: number) => 'RM ' + n.toLocaleString('en-US')
export const pct = (n: number) => Number(n.toFixed(1)) + '%'
export const difference = (n: number) => (n < 0 ? '−' : '+') + rm(Math.abs(n))
export const rooms = ['meeting', 'manager', 'sales'] as const
export type Room = (typeof rooms)[number]
export const roomNames = { meeting: 'Meeting room', manager: 'Sales manager', sales: 'Sales desk' }
export type Review = { region: Region; bottles: number; scheduled: boolean; insight: boolean }
export const freshReview = (): Review => ({
  region: 'North',
  bottles: latest.bottles,
  scheduled: false,
  insight: false,
})
export function officeAt(t: number): Room | null {
  if (t < 45) return null
  return t < 52 ? 'meeting' : t < 58 ? 'manager' : 'sales'
}
