// The same office, camera and animated meshes on devices without WebGL 2.
// Bake lighting once, then scan convert visible triangles at visitor resolution.
// When the visitor stops we can reuse the architecture and its depth buffer.
import * as T from 'three'

type OfficeMesh = T.Mesh<T.BufferGeometry, T.MeshBasicMaterial | T.MeshStandardMaterial>
type Level = { width: number; height: number; pixels: Uint32Array }
type Texture = { levels: Level[]; version: number; map: T.Texture }
type Surface = {
  object: OfficeMesh
  points: Float32Array
  index: Uint32Array
  colors: Uint32Array
  smooth?: Uint32Array
  coords: Float32Array
  texture?: Texture
  moving: boolean
  campus: boolean
  bounds: T.Sphere
  shown: boolean
}
const gamma = new Uint8Array(4096)
const swatch = new T.Color()
for (let i = 0; i < gamma.length; i++)
  gamma[i] = Math.round(255 * swatch.setScalar(i / 4095).convertLinearToSRGB().r)
function lit(c: number, light: number) {
  return gamma[Math.min(4095, Math.max(0, Math.round(c * light * 4095)))]
}

// A compact light map for the office’s two dominant receiving planes.
// Soft shadows are anchored to furniture in world space as the viewer moves.
const density = 64,
  stride = density * 10
function lightMap(desk: boolean) {
  const values = new Uint16Array(stride * density * 16)
  const shadow = (a: number, b: number) => Math.max(0, 1 - a * a - b * b)
  for (let i = 0; i < values.length; i++) {
    const x = Math.abs((i % stride) / density - 5),
      z = Math.floor(i / stride) / density - 6
    const row = z > 3.2 ? 4.6 : 1.2
    let shade: number
    if (desk) {
      const dx = x - 2.05,
        dz = z - row
      const mount = shadow(dx / 0.32, (dz + 0.05) / 0.18)
      const keyboard = shadow((dx - 0.12) / 0.43, (dz - 0.34) / 0.28)
      const monitor = shadow(dx / 0.67, dz / 0.31)
      const employee = shadow((dx - 0.125) / 0.57, (dz - 0.64) / 0.56)
      const centre = shadow(x / 0.29, (z + 2.95) / 0.32)
      const attendee = shadow((x - 1.01) / 0.7, (Math.abs(z + 2.95) - 0.59) / 0.51)
      shade =
        0.97 -
        0.21 * mount -
        0.15 * keyboard -
        0.11 * monitor -
        0.31 * employee -
        0.36 * centre -
        0.34 * attendee
    } else {
      const counter = shadow((x - 2.05) / 1.81, (z - row - 0.13) / 0.93)
      const chair = shadow((x - 2.18) / 0.66, (z - row - 0.74) / 0.67)
      const foot = shadow((Math.abs(x - 2.05) - 1.07) / 0.21, (z - row - 0.08) / 0.68)
      const table = shadow(x / 1.51, (z + 2.95) / 2.51)
      const seat = shadow((x - 1.03) / 0.69, (Math.abs(z + 2.95) - 0.6) / 0.73)
      const edge = shadow((4.65 - x) / 0.45, 0)
      shade =
        0.91 +
        (0.1 * x) / 4.6 -
        0.32 * counter -
        0.29 * chair -
        0.25 * foot -
        0.33 * table -
        0.26 * seat -
        0.42 * edge
    }
    values[i] = Math.round(256 * Math.max(0.27, shade))
  }
  return values
}

function prepare(
  object: OfficeMesh,
  offset: number,
  count: number,
  campus: boolean,
  lookup: Int32Array,
): Surface {
  const g = object.geometry,
    material = object.material
  const { position, normal, color, uv } = g.attributes
  const index = new Uint32Array(count),
    colors = new Uint32Array(count / 3)
  // kit.batch expands all triangles. Weld coincident corners back together for
  // projection only, leaving separate colours across hard edges.
  const points = new Float32Array(count * 3)
  const coords = new Float32Array(uv ? count * 2 : 0)
  const smooth: Uint32Array | undefined = object.userData.smooth ? new Uint32Array(count) : undefined
  lookup.fill(0)
  let n = 0
  const matrix = new T.Matrix3().getNormalMatrix(object.matrixWorld)
  const p = new T.Vector3(),
    normalSum = new T.Vector3(),
    vector = new T.Vector3()
  const matColor = material.color
  const flat =
    material instanceof T.MeshBasicMaterial ||
    ('emissive' in material && material.emissive.getHex() !== 0)
  for (let a = 0; a < count; a += 3) {
    p.set(0, 0, 0)
    normalSum.set(0, 0, 0)
    let k = 0
    for (let b = 0; b < 3; b++) {
      k = g.index ? g.index.getX(offset + a + b) : offset + a + b
      const x = position.getX(k),
        y = position.getY(k),
        z = position.getZ(k)
      p.x += x
      p.y += y
      p.z += z
      normalSum.add(vector.fromBufferAttribute(normal, k))
      const key = smooth
        ? k & (lookup.length - 1)
        : (((x * 1e5) | 0) ^ Math.imul(y * 1e5, 31) ^ Math.imul(z * 1e5, 719)) & (lookup.length - 1)
      let i = lookup[key] - 1
      if (uv || i < 0 || x !== points[3 * i] || y !== points[3 * i + 1] || z !== points[3 * i + 2]) {
        i = n++
        lookup[key] = i + 1
        points[3 * i] = x
        points[3 * i + 1] = y
        points[3 * i + 2] = z
        if (smooth) {
          // Bake vertex colours only for close-up portraits. Hard edges and
          // distant scenery retain the cheaper per-triangle lighting path.
          vector.applyNormalMatrix(matrix)
          const daylight = Math.max(0, vector.x * 0.43 + vector.y * 0.7 + vector.z * 0.57)
          const w = campus
            ? 0.65 + 0.2 * vector.y + 0.95 * daylight
            : 0.64 +
              0.17 * vector.y +
              0.59 * daylight +
              0.071 * Math.abs(object.matrixWorld.elements[12])
          smooth[i] =
            lit(color.getX(k), w) | (lit(color.getY(k), w) << 8) | (lit(color.getZ(k), w) << 16)
        }
        if (uv) {
          coords[i * 2] = uv.getX(k)
          coords[i * 2 + 1] = 1 - uv.getY(k)
        }
      }
      index[a + b] = i
    }
    if (smooth) {
      colors[a / 3] = smooth[index[a]]
      continue
    }
    p.multiplyScalar(1 / 3).applyMatrix4(object.matrixWorld)
    normalSum.applyNormalMatrix(matrix)
    const { x, y, z } = normalSum
    const daylight = Math.max(0, x * 0.43 + y * 0.7 + z * 0.57)
    const w = flat
      ? 1
      : campus
        ? 0.65 + 0.2 * y + 0.95 * daylight
        : 0.64 + y * 0.17 + daylight * 0.59 + 0.071 * Math.abs(p.x) - 0.13 * Math.max(0, 1 - p.y)
    const r = lit(color ? color.getX(k) : matColor.r, w)
    const green = lit(color ? color.getY(k) : matColor.g, w)
    const blue = lit(color ? color.getZ(k) : matColor.b, w)
    colors[a / 3] = r | (green << 8) | (blue << 16) | 0xff000000
  }
  let moving = object instanceof T.InstancedMesh || !!object.userData.dynamic
  object.traverseAncestors((parent) => {
    if (parent.userData.dynamic && !parent.userData.shell) moving = true
  })
  const xyz = points.slice(0, n * 3)
  const bounds = new T.Box3().setFromArray(xyz).getBoundingSphere(new T.Sphere())
  return { object, points: xyz, index, colors, smooth, coords, moving, bounds, campus, shown: false }
}

function readTexture(map: T.Texture): Texture {
  // Cache smaller copies to prevent thin lines of text shimmering as the
  // viewer walks away from a screen. Canvas downsampling handles transparent signs.
  let source = map.image as HTMLCanvasElement
  const levels: Level[] = []
  for (;;) {
    const { width, height } = source
    const pixels = source.getContext('2d')!.getImageData(0, 0, width, height).data
    levels.push({ width, height, pixels: new Uint32Array(pixels.buffer) })
    if (width < 128 || height < 20 || !source.ownerDocument) break
    const smaller: HTMLCanvasElement = source.ownerDocument.createElement('canvas')
    smaller.width = width >> 1
    smaller.height = height >> 1
    smaller
      .getContext('2d', { willReadFrequently: true })!
      .drawImage(source, 0, 0, smaller.width, smaller.height)
    source = smaller
  }
  return { levels, version: map.version, map }
}

export function softwareOffice(canvas: HTMLCanvasElement, root: T.Group) {
  root.updateWorldMatrix(true, true)
  const context = canvas.getContext('2d', { alpha: false })!
  const floorShade = lightMap(false),
    deskShade = lightMap(true)
  const surfaces: Surface[] = []
  let vertices = 0
  // Batch order preserves spatial locality (one machine, tree or workstation
  // at a time). Cull small runs rather than transforming the entire district.
  const lookup = new Int32Array(2048)
  let outdoors: T.Object3D | undefined
  root.traverse((mesh) => {
    if (mesh.userData.campus) outdoors = mesh
    if (!(mesh instanceof T.Mesh) || mesh.material.opacity < 0.1) return
    let campus = !!mesh.userData.campus
    mesh.traverseAncestors((o) => {
      if (o.userData.campus) campus = true
    })
    const g = mesh.geometry
    const total = g.index?.count ?? g.attributes.position.count
    for (let offset = 0; offset < total; offset += 1536) {
      const s = prepare(mesh, offset, Math.min(total - offset, 1536), campus, lookup)
      vertices = Math.max(vertices, s.points.length / 3)
      surfaces.push(s)
    }
  })
  const maps = new WeakMap<T.Texture, Texture>()
  const sphere = new T.Sphere(),
    instance = new T.Matrix4(),
    world = new T.Matrix4()
  function refresh(s: Surface) {
    const map = s.object.material.map
    if (!map) return false
    if (map === s.texture?.map && map.version === s.texture.version) return false
    let texture = maps.get(map)
    if (!texture || texture.version !== map.version) {
      texture = readTexture(map)
      maps.set(map, texture)
    }
    s.texture = texture
    return true
  }
  function visible(object: T.Object3D | null) {
    while (object) {
      if (!object.visible) return false
      object = object.parent
    }
    return true
  }
  // Two extra slots are used when clipping an edge at the near plane.
  const x = new Float32Array(vertices + 2),
    y = new Float32Array(vertices + 2),
    d = new Float32Array(vertices + 2)
  const u = new Float32Array(vertices + 2),
    v = new Float32Array(vertices + 2)
  const code = new Uint8Array(vertices)
  const eye = new T.Matrix4(),
    last = new T.Matrix4(),
    frustum = new T.Frustum(),
    transform = new T.Matrix4()
  let width = 0,
    height = 0,
    near = 0.01,
    image: ImageData
  let pixels: Uint32Array, depth: Float32Array, background: Uint32Array, staticDepth: Float32Array
  // Keep both output sizes warm when switching between motion and inspection.
  let spare:
    | {
        width: number
        height: number
        image: ImageData
        pixels: Uint32Array
        background: Uint32Array
        depth: Float32Array
        staticDepth: Float32Array
      }
    | undefined
  let texture: Level | undefined
  let shades: Uint32Array | undefined
  let contact = false
  let baking = false,
    alpha = 0xff000000

  // Scanline spans. Interpolate 1/z instead of z, including for occlusion
  // against an angled display or desk edge. Sample at pixel centres.
  function triangle(a: number, b: number, c: number, color: number) {
    let ax = x[a],
      ay = y[a],
      bx = x[b],
      by = y[b],
      cx = x[c],
      cy = y[c]
    const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
    if (det >= 0) return
    // Small parts on distant buildings frequently fall between sample rows.
    if (Math.ceil(ay) === Math.ceil(by) && Math.ceil(ay) === Math.ceil(cy)) return
    if (by < ay) {
      const t = a
      a = b
      b = t
      ax = x[a]
      ay = y[a]
      bx = x[b]
      by = y[b]
    }
    if (cy < by) {
      const t = b
      b = c
      c = t
      bx = x[b]
      by = y[b]
      cx = x[c]
      cy = y[c]
    }
    if (by < ay) {
      const t = a
      a = b
      b = t
      ax = x[a]
      ay = y[a]
      bx = x[b]
      by = y[b]
    }
    const top = Math.max(0, Math.ceil(ay)) | 0,
      bottom = Math.min(height, Math.ceil(cy)) | 0
    if (top >= bottom) return
    const dx1 = bx - ax,
      dy1 = by - ay,
      dx2 = cx - ax,
      dy2 = cy - ay
    const inv = 1 / (dx1 * dy2 - dx2 * dy1)
    const da = d[a],
      db = d[b] - da,
      dc = d[c] - da
    const dzdx = (db * dy2 - dc * dy1) * inv,
      dzdy = (dx1 * dc - dx2 * db) * inv
    const ac = dx2 / dy2,
      ab = dx1 / dy1,
      bc = (cx - bx) / (cy - by)
    let dudx = 0,
      dudy = 0,
      dvdx = 0,
      dvdy = 0
    // For subpixel or near-clipped triangles the flat colour is sufficient.
    const smooth = shades && det < -2 && Math.max(a, b, c) < vertices ? shades : undefined
    let r0 = 0,
      g0 = 0,
      b0 = 0,
      rx = 0,
      gx = 0,
      bxStep = 0,
      ry = 0,
      gy = 0,
      byStep = 0
    if (smooth) {
      const ca = smooth[a],
        cb = smooth[b],
        cc = smooth[c]
      r0 = ca & 255
      g0 = (ca >>> 8) & 255
      b0 = ca >>> 16
      const rb = (cb & 255) - r0,
        rc = (cc & 255) - r0,
        gb = ((cb >>> 8) & 255) - g0,
        gc = ((cc >>> 8) & 255) - g0,
        bb = (cb >>> 16) - b0,
        bc0 = (cc >>> 16) - b0
      rx = (rb * dy2 - rc * dy1) * inv
      ry = (dx1 * rc - dx2 * rb) * inv
      gx = (gb * dy2 - gc * dy1) * inv
      gy = (dx1 * gc - dx2 * gb) * inv
      bxStep = (bb * dy2 - bc0 * dy1) * inv
      byStep = (dx1 * bc0 - dx2 * bb) * inv
    }
    const tex = texture
    if (tex) {
      const ub = u[b] - u[a],
        uc = u[c] - u[a],
        vb = v[b] - v[a],
        vc = v[c] - v[a]
      dudx = (ub * dy2 - uc * dy1) * inv
      dudy = (dx1 * uc - dx2 * ub) * inv
      dvdx = (vb * dy2 - vc * dy1) * inv
      dvdy = (dx1 * vc - dx2 * vb) * inv
    }
    // After sorting by height, the sign of inv tells us whether edge AC
    // is the left edge for every scanline in the triangle.
    for (let j = top; j < bottom; j++) {
      const start = ax + ac * (j - ay)
      const end = j < by ? ax + ab * (j - ay) : bx + bc * (j - by)
      const left = Math.max(0, Math.ceil(inv > 0 ? start : end)) | 0,
        right = Math.min(width, Math.ceil(inv > 0 ? end : start)) | 0
      if (left >= right) continue
      let z = da + dzdx * (left - ax) + dzdy * (j - ay)
      const stop = (j * width + right) | 0
      if (smooth) {
        let r = r0 + rx * (left - ax) + ry * (j - ay),
          g = g0 + gx * (left - ax) + gy * (j - ay),
          blue = b0 + bxStep * (left - ax) + byStep * (j - ay)
        for (
          let p = (j * width + left) | 0;
          p < stop;
          p++, z += dzdx, r += rx, g += gx, blue += bxStep
        ) {
          if (z > depth[p]) {
            depth[p] = z
            pixels[p] = (r + 0.5) | ((g + 0.5) << 8) | ((blue + 0.5) << 16) | alpha
          }
        }
      } else if (!tex) {
        for (let p = (j * width + left) | 0; p < stop; p++, z += dzdx) {
          if (z > depth[p]) {
            depth[p] = z
            pixels[p] = color
          }
        }
      } else {
        let tx = u[a] + dudx * (left - ax) + dudy * (j - ay),
          ty = v[a] + dvdx * (left - ax) + dvdy * (j - ay)
        for (let p = (j * width + left) | 0; p < stop; p++, z += dzdx, tx += dudx, ty += dvdx) {
          if (z <= depth[p]) continue
          const px = Math.min(tex.width - 1, Math.max(0, Math.floor(tx / z)))
          const py = Math.min(tex.height - 1, Math.max(0, Math.floor(ty / z)))
          const sample = tex.pixels[py * tex.width + px]
          if (contact) {
            // Multiply the existing ground colour by the soft shadow mask
            // without writing depth. A fork or boot can still occlude it.
            const light = 256 - (sample >>> 24)
            const base = pixels[p]
            pixels[p] =
              ((((base & 0xff00ff) * light) >>> 8) & 0xff00ff) |
              ((((base & 0xff00) * light) >>> 8) & 0xff00) |
              0xff000000
          } else if (sample >>> 24 > 90) {
            depth[p] = z
            pixels[p] = (sample & 0xffffff) | alpha
          }
        }
      }
    }
  }

  // Vertices behind the camera still hold their original eye coordinates.
  // The front vertex has already been divided by depth. Recover it to find
  // the actual near plane intersection, then apply the same projection.
  function cut(i: number, front: number, back: number) {
    const positive = 1 / d[front],
      negative = d[back]
    const t = (near - negative) / (positive - negative)
    x[i] = ((x[front] - width / 2 + 0.5) * positive * t + x[back] * (1 - t)) / near + width / 2 - 0.5
    y[i] = ((y[front] - height / 2 + 0.5) * positive * t + y[back] * (1 - t)) / near + height / 2 - 0.5
    d[i] = 1 / near
    if (texture) {
      u[i] = (u[front] * positive * t + u[back] * (1 - t)) / near
      v[i] = (v[front] * positive * t + v[back] * (1 - t)) / near
    }
  }
  function clip(a: number, b: number, c: number, color: number) {
    const singleBehind = (code[a] & 1) + (code[b] & 1) + (code[c] & 1) === 1
    if ((code[a] & 1) !== Number(singleBehind)) {
      if ((code[b] & 1) === Number(singleBehind)) {
        const t = a
        a = b
        b = c
        c = t
      } else {
        const t = a
        a = c
        c = b
        b = t
      }
    }
    const i = vertices,
      j = vertices + 1
    if (singleBehind) {
      cut(i, b, a)
      cut(j, c, a)
      triangle(i, b, c, color)
      triangle(i, c, j, color)
    } else {
      cut(i, a, b)
      cut(j, a, c)
      triangle(a, i, j, color)
    }
  }

  function draw(surface: Surface) {
    if (!surface.shown) return
    const object = surface.object
    if (object instanceof T.InstancedMesh) {
      for (let i = 0; i < object.count; i++) {
        object.getMatrixAt(i, instance)
        rasterize(surface, world.multiplyMatrices(object.matrixWorld, instance))
      }
    } else rasterize(surface, object.matrixWorld)
  }
  function rasterize(surface: Surface, matrix: T.Matrix4) {
    const { object, points, index, coords, colors } = surface
    if (!frustum.intersectsSphere(sphere.copy(surface.bounds).applyMatrix4(matrix))) return
    if (surface.moving) refresh(surface)
    // The high byte distinguishes static campus fragments for the shade pass.
    alpha =
      surface.campus && !surface.moving && surface.object.material.fog !== false
        ? 0xfe000000
        : 0xff000000
    const m = transform.multiplyMatrices(eye, matrix).elements
    const hw = width * 0.5,
      hh = height * 0.5
    shades = baking ? undefined : surface.smooth
    contact = !!object.userData.contact
    texture = baking ? undefined : surface.texture?.levels[0]
    if (texture && surface.texture) {
      // For all office planes, the object origin is the panel centre.
      const centreDepth = Math.max(near, m[15])
      const plane = object.geometry as T.PlaneGeometry
      const pixelWidth =
        (Math.hypot(m[0] * hw, m[1] * hh) * (plane.parameters?.width ?? 1)) / centreDepth
      for (const level of surface.texture.levels) {
        if (level.width < pixelWidth * 0.85) break
        texture = level
      }
    }
    for (let k = 0, i = 0; k < points.length; k += 3, i++) {
      const px = points[k],
        py = points[k + 1],
        pz = points[k + 2]
      const w = m[3] * px + m[7] * py + m[11] * pz + m[15]
      const sx = m[0] * px + m[4] * py + m[8] * pz + m[12]
      const sy = m[1] * px + m[5] * py + m[9] * pz + m[13]
      code[i] =
        Number(w < near) |
        (Number(sx < -w) << 1) |
        (Number(sx > w) << 2) |
        (Number(sy < -w) << 3) |
        (Number(sy > w) << 4)
      if (w < near) {
        d[i] = w
        x[i] = sx * hw
        y[i] = -sy * hh
      } else {
        const inv = 1 / w
        d[i] = inv
        x[i] = hw + sx * inv * hw - 0.5
        y[i] = hh - sy * inv * hh - 0.5
      }
      if (texture) {
        const factor = w < near ? 1 : 1 / w
        u[i] = coords[i * 2] * texture.width * factor
        v[i] = coords[i * 2 + 1] * texture.height * factor
      }
    }
    for (let k = 0; k < index.length; k += 3) {
      const a = index[k],
        b = index[k + 1],
        c = index[k + 2]
      if (code[a] & code[b] & code[c]) continue
      const tint = (colors[k / 3] & 0xffffff) | alpha
      if ((code[a] | code[b] | code[c]) & 1) clip(a, b, c, tint)
      else triangle(a, b, c, tint)
    }
  }

  // Only shade the visible pixels and only when rebuilding the background.
  // Reconstruct world coordinates from reciprocal depth and the camera basis.
  function shadePlanes(camera: T.PerspectiveCamera) {
    const m = camera.matrixWorld.elements,
      p = camera.projectionMatrix.elements
    const step = 2 / (width * p[0])
    for (let y = 0, i = 0; y < height; y++) {
      const sy = (1 - (2 * y + 1) / height + p[9]) / p[5]
      const sx0 = (1 / width - 1 + p[8]) / p[0]
      const ax = sy * m[4] - m[8],
        ay = sy * m[5] - m[9],
        az = sy * m[6] - m[10]
      for (let x = 0; x < width; x++, i++) {
        if (!depth[i]) continue
        const sx = sx0 + x * step
        const h = m[13] + (ay + sx * m[1]) / depth[i]
        if (Math.abs(h) > 0.003 && Math.abs(h - 0.74) > 0.001) continue
        const wx = m[12] + (ax + sx * m[0]) / depth[i],
          wz = m[14] + (az + sx * m[2]) / depth[i]
        if (Math.abs(wx) > 4.7 || wz < -5.8 || wz > 9.2) continue
        const j = Math.floor((wx + 5) * density) + stride * Math.floor((wz + 6) * density)
        const factor = (h < 0.1 ? floorShade : deskShade)[j]
        if (!factor) continue
        const c = pixels[i]
        pixels[i] =
          ((((c & 0xff00ff) * factor) >>> 8) & 0xff00ff) |
          ((((c & 0xff00) * factor) >>> 8) & 0xff00) |
          0xff000000
      }
    }
  }

  // Reuse the depth pass to bake a daylight shadow map. This is
  // fixed to the campus, so neither flying nor a new meter reading rebuilds it.
  const side = 1024,
    sun = new T.Matrix4(),
    lightEye = new T.Matrix4()
  let shadow: Float32Array | undefined,
    unit = 1
  function bakeCampus(campus: T.Object3D) {
    unit = campus.getWorldScale(new T.Vector3()).x
    const centre = campus.getWorldPosition(new T.Vector3())
    const light = new T.PerspectiveCamera(19, 1, unit, unit * 160)
    light.position
      .set(24, 39, 32)
      .normalize()
      .multiplyScalar(96 * unit)
      .add(centre)
    light.lookAt(centre)
    light.updateMatrixWorld()
    sun.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    eye.copy(sun)
    frustum.setFromProjectionMatrix(eye)
    const saved = { width, height, pixels, depth, near }
    near = light.near
    width = height = side
    shadow = depth = new Float32Array(side * side)
    pixels = new Uint32Array(depth.length)
    baking = true
    for (const s of surfaces) if (s.campus && !s.moving && s.object.castShadow) draw(s)
    baking = false
    ;({ width, height, pixels, depth, near } = saved)
  }
  function shadeCampus(camera: T.PerspectiveCamera, shadow: Float32Array) {
    const m = lightEye.multiplyMatrices(sun, camera.matrixWorld).elements
    const fogStart = 1 / (unit * 13)
    const p = camera.projectionMatrix.elements,
      step = 2 / (width * p[0])
    for (let y = 0, i = 0; y < height; y++) {
      const sy = (1 - (2 * y + 1) / height + p[9]) / p[5]
      const sx0 = (1 / width - 1 + p[8]) / p[0]
      const ax = sy * m[4] - m[8],
        ay = sy * m[5] - m[9],
        aw = sy * m[7] - m[11]
      for (let x = 0; x < width; x++, i++) {
        const c = pixels[i]
        if (c >>> 24 !== 254) continue
        const sx = sx0 + x * step,
          invZ = depth[i]
        const w = aw + sx * m[3] + invZ * m[15]
        const den = (side * 0.5) / w
        const px = (side * 0.5 + (ax + sx * m[0] + invZ * m[12]) * den) | 0
        const py = (side * 0.5 - (ay + sx * m[1] + invZ * m[13]) * den) | 0
        // Power-of-two shadow map: reject out-of-bounds pixels before
        // accessing the map or calculating edge falloff and atmospheric haze.
        const unlit = (px | py) >>> 0 < side && shadow[px + side * py] * (w - 0.065 * unit * invZ) > invZ
        if (!unlit && invZ >= fogStart) {
          pixels[i] = c | 0xff000000
          continue
        }
        const shade = unlit ? Math.min(70, px, py, side - 1 - px, side - 1 - py) / 70 : 0
        const fog = Math.min(0.86, Math.max(0, (1 / (unit * invZ) - 13) * 0.017))
        const factor = (1 - 0.28 * shade) * (1 - fog)
        pixels[i] =
          ((c & 255) * factor + 213 * fog) |
          ((((c >>> 8) & 255) * factor + 228 * fog) << 8) |
          ((((c >>> 16) & 255) * factor + 237 * fog) << 16) |
          0xff000000
      }
    }
  }
  function render(camera: T.PerspectiveCamera) {
    if (!canvas.width || !canvas.height) return
    eye.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    let dirty = !last.equals(eye)
    near = camera.near
    if (width !== canvas.width || height !== canvas.height) {
      const previous = width
        ? { width, height, image, pixels, background, depth, staticDepth }
        : undefined
      width = canvas.width
      height = canvas.height
      if (spare?.width === width && spare.height === height) {
        ;({ image, pixels, background, depth, staticDepth } = spare)
      } else {
        image = context.createImageData(width, height)
        pixels = new Uint32Array(image.data.buffer)
        background = new Uint32Array(width * height)
        depth = new Float32Array(width * height)
        staticDepth = new Float32Array(width * height)
      }
      spare = previous
      dirty = true
    }
    for (const s of surfaces) {
      const wasShown = s.shown
      s.shown = visible(s.object)
      if (!s.moving && ((s.shown && refresh(s)) || wasShown !== s.shown)) dirty = true
      if (!s.moving && s.campus && s.object.castShadow && wasShown !== s.shown) shadow = undefined
    }
    if (outdoors?.visible && !shadow) {
      bakeCampus(outdoors)
      eye.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      dirty = true
    }
    frustum.setFromProjectionMatrix(eye)
    if (dirty) {
      last.copy(eye)
      pixels.fill(0xfff6ece1)
      depth.fill(0)
      for (const s of surfaces) if (!s.moving && !s.campus) draw(s)
      shadePlanes(camera)
      if (outdoors?.visible && shadow) {
        for (const s of surfaces) if (s.campus && !s.moving && s.object.material.fog !== false) draw(s)
        shadeCampus(camera, shadow)
        // The sky has no depth-writing dependants. Sample its large panorama last.
        for (const s of surfaces) if (s.campus && !s.moving && s.object.material.fog === false) draw(s)
      }
      background.set(pixels)
      staticDepth.set(depth)
    } else {
      pixels.set(background)
      depth.set(staticDepth)
    }
    for (const s of surfaces) if (s.moving) draw(s)
    context.putImageData(image, 0, 0)
  }
  return { render }
}
