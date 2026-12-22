import { snapshot } from './story.ts'

// The demo advances one production second per bottle. A fixed meter trace
// makes both the graph and the energy total repeatable when seeking.
const power = Array.from({ length: 301 }, (_, t) => {
  if (t === 300) return 6.4
  const compressor = t % 54 < 18 ? 7.1 : 0
  return 29.5 + compressor + 2.7 * Math.sin(t * 0.17) + 1.2 * Math.cos(t * 0.67)
})
const energy = [0]
for (let t = 1; t < power.length; t++) {
  energy[t] = energy[t - 1] + (power[t - 1] + power[t]) / 7200
}

const white = '#f5f8f9'
const silver = '#b5c3c8'
const green = '#73e7a7'
const amber = '#ffad66'
const two = (n: number) => String(n).padStart(2, '0')

/** Render one self-contained frame for the plant monitor or its enlarged view. */
export function paintDashboard(canvas: HTMLCanvasElement, story: number): void {
  const ctx = canvas.getContext('2d')!
  const { made } = snapshot(story)
  const done = made === 300
  const seconds = made % 60
  const minutes = Math.floor(made / 60)
  ctx.save()
  const tall = canvas.height > canvas.width
  ctx.setTransform(canvas.width / (tall ? 720 : 1280), 0, 0, canvas.height / (tall ? 1100 : 720), 0, 0)
  ctx.textBaseline = 'middle'
  function text(
    s: string,
    x: number,
    y: number,
    size: number,
    color = white,
    weight = 650,
    align: CanvasTextAlign = 'left',
    max = 1280,
  ) {
    ctx.font = weight + ' ' + size + 'px DM, Arial, sans-serif'
    ctx.textAlign = align
    ctx.fillStyle = color
    ctx.fillText(s, x, y, max)
  }
  function rect(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function dot(x: number, y: number, r: number, color: string) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  const clock = '08:' + two(minutes) + ':' + two(seconds)
  const downtime = two(8 + minutes) + 'm ' + two(seconds) + 's'
  if (tall) {
    rect(0, 0, 720, 1100, '#151c20')
    rect(0, 0, 720, 92, '#0e1418')
    text('bilibi', 35, 47, 48, green, 820)
    text('DEMO', 185, 48, 26, silver)
    text(clock, 681, 48, 40, white, 700, 'right')
    text('Line 01   ·   Bottling', 37, 154, 42, white, 720)
    text(done ? 'Complete' : 'Running', 681, 154, 35, green, 670, 'right')
    text('Starfruit juice   /   PO-0318', 38, 213, 33, silver)
    text(String(made), 30, 330, 135, white, 770)
    text('/ 300 bottles', 678, 348, 56, silver, 600, 'right')
    rect(39, 419, 640, 18, '#39464d')
    rect(39, 419, (640 * made) / 300, 18, green)
    text('Line speed', 39, 501, 37, silver)
    text((done ? '0' : '60') + ' bottles/min', 680, 501, 41, white, 680, 'right')
    rect(40, 554, 640, 2, '#374349')
    text('Power', 39, 610, 34, silver)
    text('Energy used', 368, 610, 34, silver)
    text(power[made].toFixed(1) + ' kW', 39, 677, 55, white, 700)
    text(energy[made].toFixed(2) + ' kWh', 368, 677, 55, white, 700)
  } else {
    // Fixed-width fields keep the board stable as digits change.
    rect(0, 0, 1280, 720, '#151c20')
    rect(0, 0, 1280, 93, '#0e1418')
    text('bilibi', 43, 47, 51, green, 850, 'left', 129)
    rect(192, 24, 2, 45, '#364249')
    text('Grove Beverages', 222, 48, 36, white, 650, 'left', 328)
    text('DEMO', 583, 49, 23, silver, 750)
    text('Tuesday', 985, 48, 31, silver, 550, 'right')
    text(clock, 1238, 47, 43, white, 700, 'right', 223)

    text('Line 01', 43, 149, 49, white, 750, 'left', 181)
    text('Bottling', 250, 150, 38, white, 550, 'left', 168)
    rect(450, 131, 2, 37, '#49565a')
    text('Starfruit juice', 481, 151, 34, silver, 550, 'left', 263)
    text('PO-0318', 789, 151, 34, silver, 650, 'left', 190)
    dot(1033, 149, 10, green)
    text(done ? 'Complete' : 'Running', 1060, 149, 35, green, 700, 'left', 182)

    rect(44, 203, 1192, 2, '#374349')
    rect(658, 235, 2, 314, '#374349')
    text('Bottles filled', 43, 255, 35, silver)
    text(Math.floor(made / 3) + '%', 610, 255, 42, green, 750, 'right')
    text(String(made), 37, 362, 147, white, 760, 'left', 306)
    text('/ 300', 609, 378, 83, silver, 570, 'right', 245)
    rect(45, 449, 564, 21, '#39464d')
    rect(45, 449, (564 * made) / 300, 21, green)
    text('Line speed', 44, 530, 33, silver)
    text(done ? '0' : '60', 393, 528, 52, white, 720, 'right')
    text('bottles/min', 611, 531, 35, silver, 550, 'right', 209)

    text('Power', 704, 254, 34, silver)
    text('Energy used', 980, 254, 34, silver)
    text(power[made].toFixed(1), 701, 317, 57, white, 730, 'left', 139)
    text('kW', 848, 324, 32, silver, 550)
    text(energy[made].toFixed(2), 978, 317, 57, white, 730, 'left', 140)
    text('kWh', 1127, 324, 32, silver, 550)
  }
  ctx.save()
  if (tall) {
    ctx.translate(-805, 296)
    ctx.scale(1.2, 1.14)
  }
  const px = (t: number) => 792 + t * 1.44
  const py = (kW: number) => 502 - kW * 2.9
  for (const kw of [0, 20, 40]) {
    const y = py(kw)
    rect(px(0), y, px(300) - px(0), 2, '#39464d')
    text(kw + ' kW', 771, y, 23, silver, 550, 'right', 82)
  }
  for (const t of [0, 60, 120, 180, 240, 300]) {
    text('08:' + two(t / 60), px(t), 538, 24, silver, 550, 'center', 79)
  }
  const y = py(power[made])
  const area = ctx.createLinearGradient(0, 370, 0, 502)
  area.addColorStop(0, 'rgba(115,231,167,.28)')
  area.addColorStop(1, 'rgba(115,231,167,.015)')
  ctx.beginPath()
  ctx.moveTo(px(0), py(power[0]))
  for (let t = 1; t <= made; t++) ctx.lineTo(px(t), py(power[t]))
  ctx.lineWidth = 4
  ctx.strokeStyle = green
  ctx.lineJoin = 'round'
  ctx.stroke()
  ctx.lineTo(px(made), 502)
  ctx.lineTo(px(0), 502)
  ctx.closePath()
  ctx.fillStyle = area
  ctx.fill()
  dot(px(made), y, 8, green)

  ctx.restore()
  if (tall) {
    rect(0, 944, 720, 156, '#32241e')
    rect(0, 944, 11, 156, amber)
    text('Line 02 down', 38, 993, 40, amber, 700)
    text(downtime, 678, 993, 39, amber, 700, 'right')
    text('Cap feeder jam   /   PO-0316', 38, 1056, 34)
    ctx.restore()
    return
  }
  // Separate work order and downtime clock. Line 02 stopped at 07:52.
  rect(0, 584, 1280, 136, '#32241e')
  rect(0, 584, 11, 136, amber)
  ctx.strokeStyle = amber
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(75, 625)
  ctx.lineTo(106, 678)
  ctx.lineTo(44, 678)
  ctx.closePath()
  ctx.stroke()
  rect(72, 643, 6, 16, amber)
  dot(75, 668, 3.5, amber)
  text('Line 02', 137, 635, 39, white, 750)
  text('PO-0316', 138, 681, 28, '#d5b9a7', 580)
  rect(348, 614, 2, 77, '#775343')
  text('Cap feeder jam', 390, 652, 44, white, 650, 'left', 419)
  text('Downtime', 1000, 654, 30, amber, 600, 'right', 165)
  text(downtime, 1238, 651, 40, amber, 750, 'right', 210)
  ctx.restore()
}
