import { route } from './story.ts'

// Layered renders of the same meshes from the fixed, orthographic home camera.
// The foreground occludes the truck even on browsers without a WebGL context.
export function layers(container: HTMLElement) {
  const frame = document.createElement('div')
  frame.id = 'layers'
  frame.setAttribute('aria-hidden', 'true')
  frame.innerHTML =
    '<img src="./world-base.webp" alt=""><img id="van" src="./van.webp" alt=""><img src="./world-front.webp" alt="">'
  const truck = frame.querySelector<HTMLElement>('#van')!
  const steam = Array.from({ length: 4 }, () => {
    const puff = document.createElement('i')
    frame.append(puff)
    return puff
  })
  container.append(frame)
  let ready = false
  Promise.all(Array.from(frame.querySelectorAll('img'), (img) => img.decode()))
    .then(() => {
      ready = true
    })
    .catch(() => {})
  return (width: number, height: number, time: number, story: number, transform: string) => {
    if (!ready) return false
    const scale = Math.min(width / 1680, height / 1200)
    frame.style.width = 1680 * scale + 'px'
    frame.style.height = 1200 * scale + 'px'
    frame.style.transform = transform
    const { x, z } = route(story)
    truck.style.left = (728 + 73.84615 * x - 30.76923 * z) / 16.8 + '%'
    truck.style.top = (512 + 16.3437 * x + 39.22487 * z) / 12 + '%'
    steam.forEach((puff, i) => {
      const u = (time * 0.26 + i / 4) % 1
      const s = Math.sin(Math.PI * u)
      puff.style.transform =
        'translate(-50%,-50%) translate(' +
        -70 * u * u * scale +
        'px,' +
        -103 * u * scale +
        'px) scale(' +
        s +
        ')'
    })
    frame.style.visibility = 'visible'
    return true
  }
}
