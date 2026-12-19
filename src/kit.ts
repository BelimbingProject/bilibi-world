import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export type Parent = THREE.Object3D
export type Color = string | number | THREE.Material
type Point = [number, number, number]
const palette = new Map<Color, THREE.Material>()

export function group(parent: Parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}

function mesh(
  parent: Parent,
  x: number,
  y: number,
  z: number,
  geometry: THREE.BufferGeometry,
  color: Color,
) {
  let mat = typeof color === 'object' ? color : palette.get(color)
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color: color as string | number, roughness: 0.78 })
    palette.set(color, mat)
  }
  const obj = new THREE.Mesh(geometry, mat)
  obj.position.set(x, y, z)
  obj.castShadow = obj.receiveShadow = !mat.transparent
  parent.add(obj)
  return obj
}

export function box(
  parent: Parent,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: Color,
  round = 0,
) {
  return mesh(
    parent,
    x,
    y,
    z,
    round ? new RoundedBoxGeometry(w, h, d, 1, round) : new THREE.BoxGeometry(w, h, d),
    color,
  )
}
export function cyl(
  parent: Parent,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  color: Color,
  sides = 16,
  rTop = r,
) {
  return mesh(parent, x, y, z, new THREE.CylinderGeometry(rTop, r, h, sides), color)
}
const orb = new THREE.IcosahedronGeometry(1, 1)
export function ball(
  parent: Parent,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  color: Color,
) {
  const m = mesh(parent, x, y, z, orb, color)
  m.scale.set(rx, ry, rz)
  return m
}
export function rod(parent: Parent, a: Point, b: Point, r: number, color: Color, sides = 8) {
  const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a))
  const obj = cyl(
    parent,
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
    r,
    v.length(),
    color,
    sides,
  )
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())
  return obj
}
export function label(
  parent: Parent,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  text: string,
  color: string,
) {
  const canvas = document.createElement('canvas')
  canvas.height = 128
  canvas.width = Math.round((128 * w) / h)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '900 131px Arial, sans-serif'
  ctx.fillText(text, canvas.width / 2, 69, canvas.width * 0.98)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return mesh(
    parent,
    x,
    y,
    z,
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
}
export function star(
  parent: Parent,
  x: number,
  y: number,
  z: number,
  r: number,
  color: Color = 0xffc423,
) {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    const d = i % 2 ? r * 0.5 : r
    const px = Math.sin(a) * d,
      py = Math.cos(a) * d
    if (i) s.lineTo(px, py)
    else s.moveTo(px, py)
  }
  s.closePath()
  return mesh(
    parent,
    x,
    y,
    z,
    new THREE.ExtrudeGeometry(s, {
      depth: r * 0.12,
      bevelSize: r * 0.055,
      bevelThickness: r * 0.06,
      bevelSegments: 2,
    }),
    color,
  )
}

// Bake opaque parts into a shared vertex-coloured mesh in the group's local frame.
// Keep moving subassemblies, signage and surfaces with special materials intact.
export function batch(root: THREE.Group) {
  const parts: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = []
  let count = 0
  const collect = (o: Parent) => {
    if (o.userData.dynamic) return
    if (
      o instanceof THREE.Mesh &&
      !(o instanceof THREE.InstancedMesh) &&
      o.material instanceof THREE.MeshStandardMaterial &&
      !o.material.transparent &&
      !o.material.map &&
      !o.material.vertexColors &&
      o.material.metalness === 0 &&
      o.material.emissive.getHex() === 0 &&
      o.material.side === THREE.FrontSide
    ) {
      parts.push(o as (typeof parts)[number])
      count += o.geometry.index?.count ?? o.geometry.attributes.position.count
    }
    o.children.forEach(collect)
  }
  root.updateWorldMatrix(true, true)
  root.children.forEach(collect)
  const local = root.matrixWorld.clone().invert()
  const geom = new THREE.BufferGeometry()
  const pos = new THREE.BufferAttribute(new Float32Array(count * 3), 3)
  const norm = new THREE.BufferAttribute(new Float32Array(count * 3), 3)
  const rgb = new THREE.BufferAttribute(new Float32Array(count * 3), 3)
  let i = 0
  const v = new THREE.Vector3()
  for (const m of parts) {
    const tr = new THREE.Matrix4().multiplyMatrices(local, m.matrixWorld)
    const nm = new THREE.Matrix3().getNormalMatrix(tr)
    const g = m.geometry,
      c = m.material.color
    const n = g.index?.count ?? g.attributes.position.count
    for (let j = 0; j < n; j++, i++) {
      const k = g.index ? g.index.getX(j) : j
      v.fromBufferAttribute(g.attributes.position, k).applyMatrix4(tr)
      pos.setXYZ(i, v.x, v.y, v.z)
      v.fromBufferAttribute(g.attributes.normal, k).applyNormalMatrix(nm)
      norm.setXYZ(i, v.x, v.y, v.z)
      rgb.setXYZ(i, c.r, c.g, c.b)
    }
    m.removeFromParent()
    g.dispose()
  }
  geom.setAttribute('position', pos)
  geom.setAttribute('normal', norm)
  geom.setAttribute('color', rgb)
  const solid = new THREE.Mesh(
    geom,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
  )
  solid.castShadow = solid.receiveShadow = true
  root.add(solid)
}
