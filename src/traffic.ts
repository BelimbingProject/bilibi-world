import type * as THREE from 'three'
import { route } from './story.ts'
import { car } from './vehicles.ts'

// Malaysian left-hand traffic. The cross street continues past both ends of
// the campus. Derive positions from the clock so frame drops never drift.
const shiftSeconds = 36
const crossStreetSpeed = 58 / shiftSeconds

// The through road runs past dispatch and Sunrise. Let the van approach
// from the edge of the district, brake at the depot, complete the order
// route, dwell for unloading, then accelerate away. Distance is independent
// of frame rate and the cross street remains clear when the van enters.
export function deliveryRun(time: number) {
  const clock = time % shiftSeconds
  if (clock >= 11 && clock <= 25) return route(30 + Math.min(5, Math.max(0, clock - 14)))
  const intoDepot = clock < 11
  const stop = route(intoDepot ? 30 : 35)
  const t = (intoDepot ? 11 - clock : clock - 25) / 11
  // Distance along a constant-speed run with a 2.2 s acceleration ramp.
  const progress = (t < 0.2 ? (t * t) / 0.4 : t - 0.1) / 0.9
  const x = stop.x + ((intoDepot ? 36 : -36) - stop.x) * progress
  const k = intoDepot ? Math.min(1, (x - stop.x) / 3.6) : 0
  return {
    x,
    z: stop.z + 1.01 * k * k * (3 - 2 * k),
    yaw: stop.yaw - Math.atan((1.01 * 6 * k * (1 - k)) / 3.6),
  }
}

export function traffic(world: THREE.Group) {
  function lane(direction: 1 | -1, startZ: number, speed: number, colour: string) {
    const vehicle = car(world, 10 + direction * 0.54, 0.069, startZ, (direction * Math.PI) / 2, colour)
    vehicle.userData.dynamic = true
    return (time: number) => {
      const distance = (time * speed + 29 + startZ * direction) % 58
      vehicle.position.z = direction * (distance - 29)
    }
  }

  const northbound = lane(-1, 7.6, crossStreetSpeed, '#829caf')
  const southbound = lane(1, -20, crossStreetSpeed, '#d5d4cd')
  return (time: number) => {
    northbound(time)
    southbound(time)
  }
}
