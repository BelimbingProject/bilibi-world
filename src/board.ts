import * as T from 'three'
import { paintDashboard } from './dashboard.ts'
import { group, box, cyl } from './kit.ts'

// A ceiling-mounted 16:9 board above the operator aisle. Its canvas also
// supplies the matching view over the fallback render.
export function board(world: T.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = 1280
  canvas.height = 720
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const mount = group(world, -1.48, 0.921, -2.91)
  mount.rotation.y = 1.42
  mount.userData.dynamic = true
  const screen = group(mount)
  screen.rotation.x = 0.115
  box(screen, 0, 0, -0.018, 0.875, 0.504, 0.033, 0x192022, 0.008)
  const display = new T.Mesh(
    new T.PlaneGeometry(0.85, 0.478125),
    new T.MeshBasicMaterial({ map: texture, toneMapped: false }),
  )
  screen.add(display)
  for (const x of [-0.225, 0.225]) {
    cyl(mount, x, 0.64, -0.041, 0.009, 0.86, 0x3c4143)
    box(mount, x, 1.037, -0.041, 0.073, 0.026, 0.066, 0x333d40)
  }
  let last = -1
  return {
    display,
    canvas,
    mount,
    draw(story: number) {
      const moment = Math.floor(story * 30)
      if (moment === last) return
      last = moment
      paintDashboard(canvas, story)
      texture.needsUpdate = true
    },
  }
}
