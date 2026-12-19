import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createCanvas } from '@napi-rs/canvas'
import * as THREE from 'three'
import { buildWorld } from '../../src/world.ts'

// Only kit.label() needs the DOM when building the scene.
globalThis.document = { createElement: () => createCanvas(16, 16) }

function exportScene() {
  const root = new THREE.Group()
  buildWorld(root)(1.5, 32.8)
  const vehicles = root.children.filter((o) => o.isGroup && o.userData.dynamic)
  if (vehicles.length !== 1) throw new Error('Expected one moving van')
  const van = vehicles[0]
  const sprite = van.clone()
  sprite.position.set(0, 0.07, 0)
  sprite.rotation.y = 0
  root.add(sprite)
  root.updateMatrixWorld(true)

  // The road separates the foreground from the background. Steam and the
  // mid-route vehicle belong to the poster only. The sprite has zero yaw.
  const batches = new Map()
  for (const node of root.children) {
    const layer = node === sprite ? 'van' : node === van ? 'poster' : node.position.z > 2 ? 'front' : 'base'
    node.traverseVisible((mesh) => {
      if (!mesh.isMesh) return
      const steam = mesh.userData.dynamic && mesh.position.y > 4
      const m = mesh.material
      if (Array.isArray(m)) throw new Error('Split multi-material meshes before export')
      const material = {
        layer: steam ? 'poster' : layer,
        roughness: m.roughness ?? 0.6,
        metalness: m.metalness ?? 0,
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

function encode() {
  const webp = (name, quality, ...args) =>
    execFileSync('magick', [...args, '-quality', String(quality), '-define', 'webp:method=6', name + '.webp'])
  webp('world', 93, 'poster.png')
  webp('van', 94, 'van.png', '-crop', '224x176+728+512', '+repage')
  webp('world-base', 92, 'base.png')
  // Reuse the decoded base colours with just the foreground's visibility
  // mask. This keeps the composited road edges and lighting in sync.
  execFileSync('magick', ['front.png', '-alpha', 'extract', '-blur', '0x0.25', 'mask.png'])
  webp(
    'world-front',
    92,
    'world-base.webp',
    'mask.png',
    '-alpha',
    'off',
    '-compose',
    'CopyOpacity',
    '-composite',
  )
}

const [outDir, option, ...extra] = process.argv.slice(2)
if (!outDir || outDir.startsWith('-') || (option && option !== '--draft') || extra.length)
  throw new Error('Usage: node --experimental-strip-types tools/render/render.mjs OUTPUT_DIR [--draft]')
const output = resolve(outDir)
const original = process.cwd()
const temp = mkdtempSync(join(tmpdir(), 'bilibi-'))
try {
  process.chdir(temp)
  exportScene()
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
      ...(option ? [option] : []),
    ],
    { stdio: 'inherit' },
  )
  encode()
  mkdirSync(output, { recursive: true })
  for (const name of ['world', 'world-base', 'world-front', 'van']) {
    const file = name + '.webp'
    copyFileSync(file, join(output, file))
  }
} finally {
  process.chdir(original)
  rmSync(temp, { recursive: true, force: true })
}
