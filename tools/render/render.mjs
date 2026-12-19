import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createCanvas } from '@napi-rs/canvas'
import * as THREE from 'three'
import { buildWorld } from '../../src/world.ts'

// Procedural materials and signage draw into 2D canvases.
globalThis.document = { createElement: () => createCanvas(16, 16) }

const glazing = new Set([0x668a95, 0x446374, 0x4c6a79, 0x496776, 0x557888, 0x486370, 0x375560])

// Conveyor motion is rigid translation. Sample its poses from the same
// clock as the Three.js scene, including the dwell before capping.
function sampleMotion(root, update) {
  const parts = []
  root.traverse((o) => {
    if (o.parent !== root && o.userData.dynamic && !o.userData.shell) parts.push(o)
  })
  const position = (o) => {
    const m = new THREE.Matrix4()
    if (o.isInstancedMesh) o.getMatrixAt(0, m)
    const p = new THREE.Vector3().setFromMatrixPosition(m.premultiply(o.matrixWorld))
    return new THREE.Vector3(p.x, -p.z, p.y)
  }
  root.updateMatrixWorld(true)
  const initial = parts.map(position)
  const paths = new Map(parts.map((o) => [o, []]))
  for (let i = 0; i < 12; i++) {
    update(1.5, 15 + i / 36)
    root.updateMatrixWorld(true)
    parts.forEach((o, j) => paths.get(o).push(position(o).sub(initial[j]).toArray()))
  }
  update(1.5, 32.8)
  return paths
}

function campus(root) {
  const update = buildWorld(root)
  update(1.5, 32.8)
  const paths = sampleMotion(root, update)
  const vehicles = root.children.filter((o) => o.isGroup && o.userData.dynamic)
  if (vehicles.length !== 1) throw new Error('Expected one moving van')
  const van = vehicles[0]
  const sprite = van.clone()
  sprite.position.set(0, 0.07, 0)
  sprite.rotation.y = 0
  root.add(sprite)
  return { paths, sprite, van }
}

const stations = ['sales', 'manager', 'meeting']

async function exportScene(subject) {
  const desk = subject === 'desk'
  const office = subject === 'office'
  const root = new THREE.Group()
  let paths = new Map(),
    sprite,
    van
  if (office) {
    const { officeModel } = await import('../../src/office-model.ts')
    const { officeViews } = await import('../../src/office-views.ts')
    officeModel(root).tick(0)
    writeFileSync('office.json', JSON.stringify(officeViews))
  } else if (desk) {
    const { workstation } = await import('../../src/workstation.ts')
    await workstation(root)
  } else {
    ;({ paths, sprite, van } = campus(root))
  }
  root.updateMatrixWorld(true)

  // Only the mid-route van belongs to the poster. The sprite has zero yaw.
  const batches = new Map()
  for (const node of root.children) {
    const layer =
      node === sprite ? 'van' : node === van ? 'poster' : node.position.z > 2 ? 'front' : 'base'
    node.traverseVisible((mesh) => {
      if (!mesh.isMesh) return
      let shell = false
      let motion
      for (let obj = mesh; obj; obj = obj.parent) {
        shell ||= !!obj.userData.shell
        motion ??= paths.get(obj)
      }
      const m = mesh.material
      if (Array.isArray(m)) throw new Error('Split multi-material meshes before export')
      // Reserve the weathered surface shader for large architectural parts.
      const extent = new THREE.Box3().setFromObject(mesh).getSize(new THREE.Vector3())
      const paint = m.color.getHex()
      const glass = !m.map && (office ? paint === 0xa0b9bc : glazing.has(paint))
      const sky = (desk || office) && paint === 0xdeebf5
      const material = {
        sky,
        screen: !!mesh.userData.display,
        maple: (desk || office) && paint === 0xb89470,
        weather:
          subject === 'campus' &&
          !m.map &&
          !glass &&
          !mesh.isInstancedMesh &&
          Math.max(extent.x, extent.y, extent.z) > 1.4 &&
          m.roughness >= 0.6,
        layer,
        motion,
        shell,
        emission: sky
          ? [1.1, 1.5, 1.95]
          : m.emissive?.getHex()
            ? m.emissive.clone().multiplyScalar(m.emissiveIntensity).toArray()
            : undefined,
        roughness: glass ? 0.19 : (m.roughness ?? 0.6),
        metalness: glass ? 0.23 : (m.metalness ?? 0),
        opacity: m.opacity,
        map: m.map?.uuid,
      }
      const key = JSON.stringify(material)
      if (!batches.has(key)) {
        batches.set(key, { ...material, vertices: [] })
        if (m.map) writeFileSync(material.map + '.png', m.map.image.toBuffer('image/png'))
      }
      const { vertices } = batches.get(key)
      if (mesh.isInstancedMesh) {
        const matrix = new THREE.Matrix4()
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix)
          append(vertices, mesh, matrix.premultiply(mesh.matrixWorld), i)
        }
      } else append(vertices, mesh, mesh.matrixWorld)
    })
  }
  const data = [...batches.values()].map(({ vertices, ...material }, i) => {
    const file = i + '.raw'
    writeFileSync(file, new Float32Array(vertices))
    return { ...material, file }
  })
  writeFileSync('scene.json', JSON.stringify(data))
}

// Unpack triangles in Blender's Z-up coordinates. Each corner is 11 native
// floats: world position, world normal, linear RGB, then the label UV.
function append(vertices, mesh, matrix, instance) {
  const { geometry, material } = mesh
  if (!geometry.attributes.normal) geometry.computeVertexNormals()
  const { position, normal, uv, color } = geometry.attributes
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix)
  const base = material.color.clone()
  const p = new THREE.Vector3(),
    n = new THREE.Vector3(),
    c = new THREE.Color()
  if (mesh.instanceColor) {
    mesh.getColorAt(instance, c)
    base.multiply(c)
  }
  const order = matrix.determinant() < 0 ? [0, 2, 1] : [0, 1, 2]
  const count = geometry.index?.count ?? position.count
  for (let k = 0; k < count; k += 3) {
    for (const j of order) {
      const i = geometry.index?.getX(k + j) ?? k + j
      p.fromBufferAttribute(position, i).applyMatrix4(matrix)
      n.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix)
      if (color && material.vertexColors) c.fromBufferAttribute(color, i).multiply(base)
      else c.copy(base)
      vertices.push(p.x, -p.z, p.y, n.x, -n.z, n.y, c.r, c.g, c.b, uv?.getX(i) ?? 0, uv?.getY(i) ?? 0)
    }
  }
}

// The projected conveyor occupies a wedge. Feather a single mask into the
// higher-sample still so that stationary parts of the hall never flicker.
function encodeLine() {
  const mask = '28,50 328,24 358,69 361,140 850,202 850,435 460,318 143,206 30,152'
  execFileSync('magick', [
    '-size',
    '840x440',
    'xc:black',
    '-fill',
    'white',
    '-draw',
    'polygon ' + mask,
    '-blur',
    '0x5',
    'line-mask.png',
  ])
  const rows = []
  for (let row = 0; row < 4; row++) {
    rows.push('(')
    for (let col = 0; col < 3; col++) {
      const frame = String(row * 3 + col).padStart(2, '0')
      const tile = 'tile' + frame + '.png'
      execFileSync('magick', [
        'line' + frame + '.png',
        '-crop',
        '1260x660+420+420',
        '+repage',
        '-resize',
        '840x440',
        '-selective-blur',
        '2x0.95+14%',
        'line-mask.png',
        '-alpha',
        'off',
        '-compose',
        'CopyOpacity',
        '-composite',
        tile,
      ])
      rows.push(tile)
    }
    rows.push('+append', ')')
  }
  execFileSync('magick', [...rows, '-append', '-quality', '82', '-define', 'webp:method=6', 'line.webp'])
}

function encode(subject) {
  const webp = (name, quality, ...args) =>
    execFileSync('magick', [
      ...args,
      '-quality',
      String(quality),
      '-define',
      'webp:method=6',
      name + '.webp',
    ])
  // Edge-aware denoising works with Blender builds that lack OpenImageDenoise.
  const smooth = ['-selective-blur', '2x0.95+12%']
  if (subject === 'office') {
    for (const name of stations)
      webp(name, 86, name + '.png', '-bilateral-blur', '7x7+22+1.75', '-selective-blur', '2x0.97+14%')
    return
  }
  if (subject === 'desk') return webp('desk', 88, 'desk.png', ...smooth)
  if (only !== 'exterior') webp('interior', 89, 'interior.png', ...smooth)
  if (only !== 'exterior') encodeLine()
  if (only === 'interior') return
  webp('world', 86, 'poster.png', ...smooth)
  webp('world-cutaway', 86, 'cutaway.png', ...smooth)
  webp('van', 94, 'van.png', '-crop', '224x176+728+512', '+repage')
  webp('world-base', 86, 'base.png', ...smooth)
  // Reuse the decoded base colours with just the foreground's visibility
  // mask. This keeps the composited road edges and lighting in sync.
  execFileSync('magick', ['front.png', '-alpha', 'extract', '-blur', '0x0.25', 'mask.png'])
  webp(
    'world-front',
    85,
    'world-base.webp',
    'mask.png',
    '-alpha',
    'off',
    '-compose',
    'CopyOpacity',
    '-composite',
  )
}

const [outDir, ...options] = process.argv.slice(2)
const targets = options.filter((o) => o !== '--draft')
if (
  !outDir ||
  outDir.startsWith('-') ||
  targets.length > 1 ||
  targets.some((o) => !['--interior', '--exterior', '--desk', '--office'].includes(o))
) {
  throw new Error(
    'Usage: node --experimental-strip-types tools/render/render.mjs OUTPUT_DIR [--draft] [--interior|--exterior|--desk|--office]',
  )
}
const only = targets[0]?.slice(2)
const output = resolve(outDir)
const original = process.cwd()
const temp = mkdtempSync(join(tmpdir(), 'bilibi-'))

async function render(subject) {
  await exportScene(subject)
  const args = subject !== 'campus' && !only ? [...options, '--' + subject] : options
  execFileSync(
    'blender',
    [
      '--factory-startup',
      '-b',
      '--python-exit-code',
      '1',
      '-P',
      join(import.meta.dirname, 'scene.py'),
      '--',
      ...args,
    ],
    { stdio: 'inherit' },
  )
  encode(subject)
}

try {
  process.chdir(temp)
  const names = []
  if (only !== 'desk' && only !== 'office') {
    await render('campus')
    if (only !== 'interior') names.push('world', 'world-base', 'world-cutaway', 'world-front', 'van')
    if (only !== 'exterior') names.push('interior', 'line')
  }
  if (!only || only === 'desk') {
    await render('desk')
    names.push('desk')
  }
  if (!only || only === 'office') {
    await render('office')
    names.push(...stations)
  }
  mkdirSync(output, { recursive: true })
  for (const name of names) {
    const file = name + '.webp'
    copyFileSync(file, join(output, file))
  }
} finally {
  process.chdir(original)
  rmSync(temp, { recursive: true, force: true })
}
