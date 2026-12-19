import type * as THREE from 'three'
import { car } from './vehicles.ts'

// Malaysian left-hand traffic. The cross street continues past both ends of
// the campus. Derive positions from the clock so frame drops never drift.
export function traffic(world: THREE.Group) {
  function lane(direction: 1 | -1, startZ: number, speed: number, colour: string) {
    const vehicle = car(world, 10 + direction * 0.54, 0.069, startZ, (direction * Math.PI) / 2, colour)
    vehicle.userData.dynamic = true
    return (time: number) => {
      const distance = (time * speed + 29 + startZ * direction) % 58
      vehicle.position.z = direction * (distance - 29)
    }
  }

  const northbound = lane(-1, 7.6, 1.69, '#829caf')
  const southbound = lane(1, -20, 1.87, '#d5d4cd')
  return (time: number) => {
    northbound(time)
    southbound(time)
  }
}
