import { locations, route } from './story.ts'

export const homeAngle = Math.atan2(10, 24)
export const homePitch = Math.atan2(16.3, 26)
export const home = { angle: homeAngle, pitch: homePitch, x: 0, y: 0.7, z: 0, zoom: 1 }

// The story cuts to a different camera in the hall. While there, move the
// outside camera over the loading bays so we can cut straight to dispatch.
export function shot(story: number, flat: boolean, section: boolean, reduced: boolean) {
  const t = reduced ? 0 : story
  if (section) return { x: 0, y: 0.62, z: -3.8, zoom: flat ? 2.08 : 2.55, angle: 0.24, pitch: 0.78 }
  if (story < 6 || story >= 44)
    return {
      ...home,
      angle: homeAngle - (story < 6 ? t * 0.029 : 0),
      zoom: story < 6 ? 1 + 0.013 * t : 1,
    }
  if (story >= 13.45 && story < 15 && !reduced)
    return { x: 0, y: 1.1, z: -2.8, zoom: flat ? 1.8 : 2.38, angle: 0.23, pitch: 0.47 }
  const moving = story >= 30 && story < 35
  const stock = story >= 10 && story < 15
  const office = story >= 40
  const packing = story >= 15 && story < 30
  const place = moving ? route(story) : locations[office ? 4 : stock ? 0 : packing ? 2 : 3]
  const pitch = moving ? 0.37 : stock ? 0.56 : packing ? 0.49 : 0.43
  const angle = moving ? 0.14 : office ? -0.37 : stock ? 0.52 : packing ? 0.39 : 0.32
  const zoom = moving ? 2.72 : office ? 2.05 : stock ? 1.97 : packing ? 2.54 : 2.46
  return {
    angle: angle + (reduced ? 0 : 0.11 * Math.sin(t * 0.65)),
    pitch,
    zoom: flat ? Math.min(zoom, packing ? 1.98 : 1.78) : zoom,
    x: place.x * (flat ? 0.86 : 0.98),
    y: moving ? 0.4 : stock ? 0.63 : office ? 1 : 0.75,
    z: place.z + (packing ? 1.84 : stock || moving ? 0 : 0.4),
  }
}
