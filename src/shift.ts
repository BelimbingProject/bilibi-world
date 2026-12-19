// Work routes are specified in the campus coordinate frame. A person walks
// a leg, stops to check the manifest, and turns before starting the next leg.
import * as T from 'three'
import { crew, workRoute } from './crew.ts'
import { lab } from './lab.ts'
import { logistics, putaway } from './logistics.ts'
import { sky } from './sky.ts'

function rounds(
  stage: T.Group,
  role: 'warehouse' | 'office' | 'qa',
  variant: number,
  feet: number,
  a: [number, number],
  b: [number, number],
  offset: number,
  faceLine = false,
) {
  const person = crew(stage, role, variant)
  const speed = 0.258 + 0.027 * Math.sin(offset * 1.31 + variant)
  const duration = Math.hypot(b[0] - a[0], b[1] - a[1]) / speed + 0.49
  const path = workRoute(
    a,
    b,
    duration,
    3.7 + 0.64 * Math.cos(offset),
    4.12 + 0.8 * Math.sin(variant + offset),
    faceLine ? 0 : undefined,
  )
  person.root.position.y = feet
  return (time: number) => person.tick(time + offset, path)
}

export function shift(stage: T.Group) {
  const qa = lab(stage)
  const updates = [
    sky(stage),
    logistics(stage),
    putaway(stage),
    qa.tick,
    rounds(stage, 'qa', 3, 0.057, [-2.94, -2.43], [-0.47, -2.43], 2.4, true),
    rounds(stage, 'qa', 0, 0.057, [1.62, -2.48], [2.96, -2.48], 6.3, true),
    rounds(stage, 'warehouse', 3, 0.024, [7.05, -3.96], [7.05, -6.5], 4),
    rounds(stage, 'qa', 1, 0.085, [-5.43, -0.21], [-2.33, -0.21], 1.7),
    rounds(stage, 'office', 2, 0.087, [-4.65, 2.29], [-0.67, 2.29], 5.6),
    rounds(stage, 'office', 1, 0.087, [2.97, 2.31], [7.43, 2.31], 14.6),
    rounds(stage, 'office', 0, 0.089, [7.27, 3.28], [3.96, 3.28], 6.7),
    rounds(stage, 'warehouse', 4, 0.038, [-9.88, -1.27], [-7.55, -1.27], 2.4),
  ]
  return {
    display: qa.display,
    tick(time: number) {
      for (const update of updates) update(time)
    },
  }
}
