export const duration = 45
export const chapters = [
  { at: 0, tab: 'AI Chat', title: 'Can we deliver?', app: 'AI Chat', date: 'Monday, 9:00 am' },
  { at: 6, tab: 'Sales', title: 'An order comes in', app: 'Sales orders', date: 'Monday, 9:15 am' },
  { at: 10, tab: 'Stock', title: 'What’s in stock?', app: 'Stock', date: 'Monday, 10:00 am' },
  {
    at: 15,
    tab: 'Production',
    title: 'On the line',
    app: 'Production orders',
    date: 'Tuesday, 8:00 am',
  },
  { at: 25, tab: 'Packing', title: 'Ready to ship', app: 'Shop floor', date: 'Tuesday, 3:30 pm' },
  { at: 30, tab: 'Delivery', title: 'On the road', app: 'Delivery orders', date: 'Thursday, 9:00 am' },
  { at: 40, tab: 'Finance', title: 'Payment received', app: 'Invoices', date: 'Thursday, 3:00 pm' },
] as const

export function snapshot(time: number) {
  const t = Math.max(0, Math.min(duration, time))
  const chapter = chapters.reduce((n, c, i) => (t >= c.at ? i : n), 0)
  const made = Math.min(300, Math.max(0, Math.round((t - 15) * 30)))
  const cartons = Math.min(25, Math.max(0, Math.floor((t - 25) * 6)))
  const delivered = t >= 35
  const paid = t >= 40
  return { chapter, made, cartons, delivered, paid }
}
export const locations = [
  { name: 'Orchard', at: 10, x: -5.6, y: 2.1, z: -3.6 },
  { name: 'Factory', at: 15, x: 0, y: 3, z: -3.4 },
  { name: 'Depot', at: 25, x: 5.52, y: 2.95, z: -3.17 },
  { name: 'Juice bar', at: 6, x: -5, y: 2.54, z: 4.34 },
  { name: 'Office', at: 40, x: 5, y: 3.2, z: 4.34 },
]

// Empty van backs up to the loading bay. It pulls out again after packing.
export function route(story: number) {
  function ease(a: number, b: number, v: number) {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  const t = 0.51 * (1 - ease(6, 11, story)) + ease(30, 35, story)
  return {
    x: 5.37 - 10.14 * t,
    z: 0.5 + 1.01 * ease(0.3, 0.7, t),
    yaw: 0.34 * Math.exp(-(((t - 0.5) * 7) ** 2)),
  }
}
