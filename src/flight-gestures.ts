import { clamp } from './office-walk.ts'
import type { Pose } from './office-walk.ts'

type Finger = { x: number; y: number }
type Frame = { width: number; height: number }
type Pair = { centre: Finger; span: number }

export function flightFov(aspect: number) {
  return clamp((360 / Math.PI) * Math.atan(1.015 / aspect), 52, 103)
}

function pair(a: Finger, b: Finger): Pair {
  return {
    centre: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    span: Math.max(12, Math.hypot(a.x - b.x, a.y - b.y)),
  }
}

function lens(pose: Pose, frame: Frame) {
  const degrees = flightFov(frame.width / frame.height) + (pose.fov ?? 0)
  return Math.tan((degrees * Math.PI) / 360) / (pose.zoom ?? 1)
}

// In camera space the ray through a pixel has direction (u,v,-1).
// Preserve its world direction as the lens and the pinch centre move.
// This keeps a particular bottle or face under the user's fingers.
export function magnify(
  pose: Pose,
  start: Pose,
  frame: Frame,
  anchor: Finger,
  focus: Finger,
  ratio: number,
) {
  const { width, height } = frame
  const zoom = clamp((start.zoom ?? 1) * ratio, 0.65, 5)
  const scale = lens(start, frame) / height
  const u = (2 * anchor.x - width) * scale
  const v = (height - 2 * anchor.y) * scale
  const nextScale = (scale * (start.zoom ?? 1)) / zoom
  const x = (2 * focus.x - width) * nextScale
  const y = (height - 2 * focus.y) * nextScale
  const sinElevation = (Math.sin(start.pitch) + v * Math.cos(start.pitch)) / Math.hypot(1, u, v)
  let angle = Math.asin(clamp((sinElevation * Math.hypot(1, x, y)) / Math.hypot(1, y), -1, 1))
  const before = start.pitch + Math.atan(v)
  if (Math.abs(before) > Math.PI / 2) angle = Math.sign(before) * Math.PI - angle
  const pitch = clamp(angle - Math.atan(y), -1.47, 1.22)
  const azimuth = (u: number, v: number, p: number) => Math.atan2(u, Math.cos(p) - v * Math.sin(p))
  const turn = azimuth(u, v, start.pitch) - azimuth(x, y, pitch)
  pose.zoom = zoom
  pose.pitch = pitch
  // Looking almost straight down, a tiny shift across the camera's plumb
  // line can otherwise spin the world by half a turn. Fade that rotation out.
  const weight = clamp((1 - Math.abs(sinElevation)) * 50, 0, 1)
  pose.yaw = start.yaw + weight * Math.atan2(Math.sin(turn), Math.cos(turn))
}

// At a desk a small movement needs centimetre precision. Up over the roofs
// the same movement needs metres. Compute from the start, independent of FPS.
function rise(from: number, travel: number) {
  return clamp((from + 1.25) * Math.exp(travel * 3.05) - 1.25, 0.31, 61)
}
function downward(y: number) {
  const t = clamp((Math.log(y) - Math.log(2.5)) / Math.log(14), 0, 1)
  return 0.59 * t * t * (3 - 2 * t)
}

export function gestures(pose: Pose) {
  const fingers = new Map<number, Finger>()
  let start = { ...pose }
  let base: Pair | undefined
  let origin: Finger = { x: 0, y: 0 }
  let size: Frame = { width: 1, height: 1 }
  let axis: 'height' | 'turn' | 'both' | 'aim' | undefined
  let canTap = false,
    aim = false
  let threshold = 7
  function baseline() {
    const [a, b] = fingers.values()
    origin = a
    base = b ? pair(a, b) : undefined
    axis = undefined
    start = { ...pose }
  }
  function down(id: number, at: Finger, frame: Frame, mouse = false, look = false) {
    if (!fingers.size) {
      size = frame
      threshold = mouse ? 4 : 8
      aim = look
      canTap = !look
    } else canTap = false
    fingers.set(id, at)
    baseline()
  }
  function move(id: number, at: Finger) {
    if (!fingers.has(id)) return false
    fingers.set(id, at)
    if (fingers.size > 2) return false
    if (base) {
      const [a, b] = fingers.values()
      const current = pair(a, b)
      magnify(pose, start, size, base.centre, current.centre, current.span / base.span)
      return true
    }
    const dx = at.x - origin.x,
      dy = at.y - origin.y
    if (!axis) {
      if (Math.hypot(dx, dy) < threshold) return false
      canTap = false
      // Ignore normal finger drift on an intentional one-axis stroke.
      axis = aim
        ? 'aim'
        : Math.abs(dx) > 1.35 * Math.abs(dy)
          ? 'turn'
          : Math.abs(dy) > 1.35 * Math.abs(dx)
            ? 'height'
            : 'both'
    }
    const radians = 2.15 / Math.min(size.width, Math.max(480, size.height)) / (start.zoom ?? 1)
    if (axis !== 'height') pose.yaw = start.yaw - dx * radians
    if (axis === 'aim') pose.pitch = clamp(start.pitch + dy * radians, -1.47, 1.22)
    else if (axis !== 'turn') {
      pose.y = rise(start.y, -dy / clamp(size.height, 350, 680))
      // Let an overhead view level out as the visitor descends. Keep the
      // ordinary tilt adjustment reversible for a short up/down gesture.
      const angle = downward(start.y)
      const change = angle - downward(pose.y)
      const overhead = change > 0 && start.pitch < -angle - 0.25
      const tilt = overhead ? (change * (-start.pitch - 0.12)) / angle : change
      pose.pitch = clamp(start.pitch + tilt, -1.47, 1.22)
    }
    return true
  }
  function up(id: number, at?: Finger) {
    if (!fingers.has(id)) return false
    if (at) move(id, at)
    const tap = !!at && canTap && fingers.size === 1
    fingers.delete(id)
    canTap = false
    if (fingers.size) baseline()
    return tap
  }
  return {
    down,
    move,
    up,
    has: (id: number) => fingers.has(id),
    active: () => fingers.size > 0,
    clear() {
      fingers.clear()
      canTap = false
    },
  }
}
