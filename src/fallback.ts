import { route } from './story.ts'

// These Blender renders use the same building coordinates, truck route and
// conveyor timing as the live scene. Keep the crops in sync with tools/render.
export function layers(container: HTMLElement, dashboard: HTMLCanvasElement) {
  const frame = document.createElement('div')
  frame.id = 'layers'
  frame.setAttribute('aria-hidden', 'true')
  frame.innerHTML =
    '<img src="./world-base.webp" alt=""><img id="section" src="./world-cutaway.webp" alt=""><img id="van" src="./van.webp" alt=""><img src="./world-front.webp" alt="">'
  const truck = frame.querySelector<HTMLElement>('#van')!
  const section = frame.querySelector<HTMLElement>('#section')!
  const inside = document.createElement('div')
  inside.id = 'interior'
  inside.hidden = true
  inside.innerHTML =
    '<img src="./interior.webp" alt="Filling and capping equipment inside the Grove bottling hall."><div class="line"></div>'
  const mount = document.createElement('div')
  mount.className = 'suspended'
  mount.append(dashboard)
  inside.append(mount)
  const line = inside.querySelector<HTMLElement>('.line')!
  const photo = inside.querySelector('img')!
  container.append(frame, inside)
  let ready = false
  Promise.all(Array.from(frame.querySelectorAll('img'), (img) => img.decode()))
    .then(() => {
      ready = true
    })
    .catch(() => {})
  const strip = new Image()
  strip.src = './line.webp'
  strip
    .decode()
    .then(() => {
      line.style.backgroundImage = 'url("./line.webp")'
    })
    .catch(() => {})
  return (
    width: number,
    height: number,
    story: number,
    transform: string,
    indoor: boolean,
    cutaway: boolean,
    interiorTransform: string,
  ) => {
    if (!ready) return false
    const scale = Math.max(width / 1680, height / 1200)
    frame.style.width = inside.style.width = 1680 * scale + 'px'
    frame.style.height = inside.style.height = 1200 * scale + 'px'
    frame.style.transform = transform
    const { x, z } = route(story)
    truck.style.left = (728 + 73.84615 * x - 30.76923 * z) / 16.8 + '%'
    truck.style.top = (512 + 16.3437 * x + 39.22487 * z) / 12 + '%'
    section.hidden = !cutaway
    inside.hidden = !indoor || !photo.naturalWidth
    inside.style.transform = interiorTransform
    if (indoor) {
      const cell = Math.floor(Math.max(0, story - 15) * 36) % 12
      line.style.backgroundPosition = (cell % 3) * 50 + '% ' + (Math.floor(cell / 3) * 100) / 3 + '%'
    }
    frame.style.visibility = 'visible'
    return true
  }
}
