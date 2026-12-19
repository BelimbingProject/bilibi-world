import { officeViews } from './office-views.ts'
import type { Room } from './sales.ts'

export type Point = { x: number; z: number }
export type Pose = Point & { y: number; yaw: number; pitch: number; fov?: number; zoom?: number }
export const entrance: Pose = { x: 0, y: 1.57, z: 8.22, yaw: 0, pitch: -0.138 }
export function atDesk(name: Room): Pose {
  const {
    eye: [x, y, z],
    center: [cx, cy, cz],
  } = officeViews[name]
  return {
    x,
    y,
    z,
    yaw: Math.atan2(cx - x, z - cz),
    pitch: Math.atan2(cy - y, Math.hypot(x - cx, z - cz)) - 0.035,
  }
}

// Furniture footprints in metres, expanded by the visitor's radius. The
// route planner prefers the aisles. Manual flying ignores these bounds.
const radius = 0.19
type Box = [number, number, number, number]
const boxes: Box[] = []
function solid(left: number, right: number, near: number, far: number) {
  boxes.push([left - radius, right + radius, near - radius, far + radius])
}
solid(-0.76, 0.76, -4.66, -1.24)
solid(-2.88, 2.88, -5.7, -5.09)
for (const side of [-1, 1]) {
  function pair(x1: number, x2: number, z1: number, z2: number) {
    solid(side < 0 ? -x2 : x1, side < 0 ? -x1 : x2, z1, z2)
  }
  pair(1.09, 4.7, -0.65, -0.4)
  pair(0.71, 1.43, -3.94, -1.93)
  pair(3.45, 4.07, -5.22, -4.6)
  for (const z of [1.2, 4.6]) {
    pair(0.875, 3.225, z - 0.37, z + 0.5)
    pair(1.84, 2.51, z + 0.4, z + 1.1)
  }
}
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export function walkable(x: number, z: number) {
  return (
    Math.abs(x) <= 4.19 &&
    z >= -5.45 &&
    z <= 8.72 &&
    !boxes.some(([l, r, a, b]) => x >= l && x <= r && z >= a && z <= b)
  )
}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export function clear(a: Point, b: Point) {
  // Clip the segment against the X/Z slabs of each obstacle.
  const dx = b.x - a.x,
    dz = b.z - a.z
  for (const [l, r, n, f] of boxes) {
    if ((a.x < l && b.x < l) || (a.x > r && b.x > r) || (a.z < n && b.z < n) || (a.z > f && b.z > f))
      continue
    if (!dx || !dz) return false
    const x1 = (l - a.x) / dx,
      x2 = (r - a.x) / dx,
      z1 = (n - a.z) / dz,
      z2 = (f - a.z) / dz
    if (
      Math.max(0, Math.min(x1, x2), Math.min(z1, z2)) <= Math.min(1, Math.max(x1, x2), Math.max(z1, z2))
    )
      return false
  }
  return true
}
const corners = boxes
  .flatMap(([l, r, a, b]) =>
    [l - 0.055, r + 0.055].flatMap((x) => [a - 0.055, b + 0.055].map((z) => ({ x, z }))),
  )
  .filter((p) => walkable(p.x, p.z))
// Find a short route through the furniture corners. No hidden teleport for a
// floor-plan selection, and any manual input cancels the rest of the walk.
export function routeTo(start: Point, end: Point): Point[] {
  if (!walkable(end.x, end.z)) return []
  if (clear(start, end)) return [end]
  const points = [start, end, ...corners]
  const cost = points.map(() => Infinity),
    parent = points.map(() => -1)
  const done = new Set<number>()
  cost[0] = 0
  while (true) {
    let i = -1
    for (let j = 0; j < points.length; j++) if (!done.has(j) && cost[j] < (cost[i] ?? Infinity)) i = j
    if (i < 0) return []
    if (i === 1) break
    done.add(i)
    for (let j = 1; j < points.length; j++) {
      if (done.has(j)) continue
      const next = cost[i] + distance(points[i], points[j])
      if (next < cost[j] && clear(points[i], points[j])) {
        cost[j] = next
        parent[j] = i
      }
    }
  }
  const path = []
  for (let i = 1; i > 0; i = parent[i]) path.unshift(points[i])
  return path
}

// The same camera travels from the street through the facade into the
// building. The local coordinate frame uses metres, with +Z facing west.
export const unit = 0.305
export function local(x: number, y: number, z: number) {
  return { x: (z - 4.37) / unit, y: (y - 0.085) / unit, z: (6.13 - x) / unit }
}
export function site(p: Pose) {
  return { x: 6.13 - unit * p.z, y: 0.085 + unit * p.y, z: 4.37 + unit * p.x }
}
export function facing(x: number, y: number, z: number, tx: number, ty: number, tz: number): Pose {
  return {
    ...local(x, y, z),
    yaw: Math.atan2(tz - z, tx - x),
    pitch: Math.atan2(ty - y, Math.hypot(tx - x, tz - z)),
  }
}
export const sites = {
  campus: facing(4.85, 8.7, 10.5, 0, 0.7, 0),
  orchard: facing(-7.6, 1.72, -0.87, -8, 0.48, -5.2),
  plant: facing(1.26, 0.504, -2.708, -0.4, 0.495, -3.329),
  lab: facing(-5.44, 0.494, -1.3, -5.42, 0.45, -2.75),
  docks: facing(5.72, 0.762, -0.64, 5.33, 0.363, -2.08),
  depot: facing(5.62, 0.58, -3.8, 5.25, 0.37, -5.7),
  cafe: facing(-4.21, 0.48, 4.51, -5.69, 0.36, 4.06),
  office: entrance,
  upstairs: facing(3.94, 1.53, 4.38, 7, 1.38, 4.36),
}
export type Place = keyof typeof sites
export function walker(reduced: boolean) {
  const pose = { ...entrance }
  let path: Point[] = []
  let direction: Pose | undefined
  let flight: ((dt: number) => boolean) | undefined
  const cancel = () => {
    path = []
    direction = undefined
    flight = undefined
  }
  function reset(start: Pose = entrance) {
    cancel()
    delete pose.fov
    delete pose.zoom
    Object.assign(pose, start)
  }
  function flyTo(target: Pose, approach = false) {
    cancel()
    if (reduced) {
      reset(target)
      return
    }
    const start = { ...pose }
    const length = Math.hypot(pose.y - target.y, distance(pose, target))
    const outside = approach && (length > 14 || pose.y > 6)
    const seconds = outside ? 3.65 : clamp(0.38 + Math.sqrt(length) * 0.35, 0.45, 3.1)
    const gates = outside
      ? [
          start,
          { x: -4.6, y: 6.3, z: 23, yaw: 0.32, pitch: -0.29 },
          { x: 0, y: 1.69, z: 13.2, yaw: 0, pitch: -0.07 },
          target,
        ]
      : [start, target]
    const times = outside ? [0, 0.47, 0.74, 1] : [0, 1]
    // Piecewise cubic interpolation with shared velocity at each waypoint.
    let elapsed = 0
    flight = (dt) => {
      elapsed += dt
      const t = Math.min(1, elapsed / seconds)
      if (t >= 1) {
        reset(target)
        return true
      }
      let i = 0
      while (t > times[i + 1]) i++
      const a = gates[i],
        b = gates[i + 1],
        h = times[i + 1] - times[i]
      const k = (t - times[i]) / h,
        k2 = k * k,
        k3 = k2 * k
      for (const field of ['x', 'y', 'z', 'pitch'] as const) {
        const velocity = (j: number) => {
          if (j === 0 || j === gates.length - 1) return 0
          const before = (gates[j][field] - gates[j - 1][field]) / (times[j] - times[j - 1])
          const after = (gates[j + 1][field] - gates[j][field]) / (times[j + 1] - times[j])
          return before * after > 0 ? (2 * before * after) / (before + after) : 0
        }
        pose[field] =
          a[field] +
          (b[field] - a[field]) * (3 * k2 - 2 * k3) +
          h * ((k3 - 2 * k2 + k) * velocity(i) + (k3 - k2) * velocity(i + 1))
      }
      const turn = b.yaw - a.yaw
      pose.yaw = a.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * (3 * k2 - 2 * k3)
      if (start.fov !== undefined) pose.fov = start.fov * (1 - t) ** 3
      if (start.zoom !== undefined) pose.zoom = 1 + (start.zoom - 1) * (1 - t) ** 3
      return false
    }
  }
  // A direct tap is independent of the directory's walk through the aisles.
  // Keep the lens, height and heading, even when crossing the building shell.
  function travel(target: Point & { pitch?: number }) {
    cancel()
    const from = { x: pose.x, z: pose.z, pitch: pose.pitch }
    const seconds = clamp(0.18 + Math.sqrt(distance(from, target)) * 0.19, 0.22, 1.24)
    if (reduced) {
      pose.x = target.x
      pose.z = target.z
      pose.pitch = target.pitch ?? from.pitch
      return
    }
    let elapsed = 0
    flight = (dt) => {
      elapsed += dt
      const t = Math.min(elapsed / seconds, 1)
      // Start promptly and ease into the destination without a hard stop.
      const f = t * (1 + t * (1 - t))
      pose.x = from.x + (target.x - from.x) * f
      pose.z = from.z + (target.z - from.z) * f
      pose.pitch = from.pitch + ((target.pitch ?? from.pitch) - from.pitch) * f
      return t >= 1
    }
  }
  function walkTo(target: Point, face?: Pose) {
    cancel()
    // Directory routes use the aisles. Steering always has full freedom, even
    // through a wall, a window or the roof.
    if (pose.y < 2.85 && walkable(pose.x, pose.z) && walkable(target.x, target.z)) {
      path = routeTo(pose, target)
      direction = face
      if (reduced) reset(face ?? { ...pose, ...target })
    } else flyTo(face ?? { ...pose, ...target })
  }
  function tick(dt: number, right = 0, forward = 0, turn = 0, tilt = 0, lift = 0, boost = false) {
    if (right || forward || turn || tilt || lift) {
      cancel()
      pose.yaw += turn * dt * 1.82
      pose.pitch = clamp(pose.pitch + tilt * dt, -1.47, 1.22)
      const speed = Math.min(23, 3.45 + Math.max(0, pose.y - 2.2) * 0.56) * (boost ? 2.6 : 1)
      const step = (dt * speed) / Math.max(1, Math.hypot(right, forward))
      const s = Math.sin(pose.yaw),
        c = Math.cos(pose.yaw)
      pose.x = clamp(pose.x + (right * c + forward * s) * step, -96, 96)
      pose.z = clamp(pose.z + (right * s - forward * c) * step, -96, 96)
      pose.y = clamp(pose.y + lift * speed * dt, 0.31, 61)
      return
    }
    if (flight) {
      if (flight(dt)) flight = undefined
      return
    }
    if (path.length) {
      let step = dt * 3.3
      while (path.length && step > 0) {
        const next = path[0],
          d = distance(pose, next),
          fraction = d > step ? step / d : 1
        pose.x += (next.x - pose.x) * fraction
        pose.z += (next.z - pose.z) * fraction
        if (fraction === 1) path.shift()
        step -= d
      }
    }
    if (direction) {
      const delta = direction.yaw - pose.yaw
      const angle = Math.atan2(Math.sin(delta), Math.cos(delta))
      const ease = 1 - Math.exp(-dt * 5.4)
      pose.yaw += clamp(angle * ease, -dt * 2.45, dt * 2.45)
      pose.pitch += (direction.pitch - pose.pitch) * ease
      pose.y += (direction.y - pose.y) * ease
      if (pose.zoom !== undefined) pose.zoom += ((direction.zoom ?? 1) - pose.zoom) * ease
      if (pose.fov !== undefined) pose.fov += ((direction.fov ?? 0) - pose.fov) * ease
      if (
        !path.length &&
        Math.abs(angle) +
          Math.abs(pose.pitch - direction.pitch) +
          Math.abs((pose.zoom ?? 1) - (direction.zoom ?? 1)) +
          Math.abs((pose.fov ?? 0) - (direction.fov ?? 0)) <
          0.002
      ) {
        reset(direction)
      }
    }
  }
  return {
    pose,
    travel,
    walkTo,
    flyTo,
    tick,
    cancel,
    reset,
    moving: () => !!(flight || path.length || direction),
  }
}
