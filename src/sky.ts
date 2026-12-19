import * as T from 'three'

const turn = 2 * Math.PI

// Periodic value noise keeps cloud filaments continuous at the panorama seam.
function clouds() {
  let seed = 739
  const grid = Float32Array.from({ length: 256 * 256 }, () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  })
  return (u: number, v: number, n: number) => {
    const x = u * n,
      y = v * n
    const i = Math.floor(x),
      j = Math.floor(y)
    const a = x - i,
      b = y - j,
      t = a * a * (3 - 2 * a),
      s = b * b * (3 - 2 * b)
    const row = (j & 255) * 256,
      next = ((j + 1) & 255) * 256,
      left = i & (n - 1),
      right = (i + 1) & (n - 1)
    return (
      (1 - s) * ((1 - t) * grid[row + left] + t * grid[row + right]) +
      s * ((1 - t) * grid[next + left] + t * grid[next + right])
    )
  }
}

// Bake once. The fallback and WebGL use the same spherical texture rather
// than relying on two implementations of an atmospheric scattering shader.
function atmosphere() {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = 1536),
    h = (canvas.height = w / 2)
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(w, h)
  const noise = clouds()
  const sun = new T.Vector3(-12, 11.5, 8).normalize()
  const azimuth = Float32Array.from({ length: w }, (_, x) => {
    const a = turn * (x / (w - 1) - 0.5)
    return sun.x * Math.sin(a) - sun.z * Math.cos(a)
  })
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1)
    const altitude = Math.PI * (0.5 - v)
    const level = Math.sin(altitude),
      ring = Math.cos(altitude)
    const blue = Math.sqrt(Math.max(0, level))
    const streaks = Math.max(0, Math.min(1, level * 7, (0.95 - level) * 2.5))
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1)
      let cloud = 0
      if (streaks > 0) {
        const t = v * 1.4 + 0.1 * noise(u, v, 4) + 0.025 * noise(u, v, 32)
        const n =
          0.47 * noise(u, t, 16) +
          0.26 * noise(u, t, 32) +
          0.15 * noise(u, t, 64) +
          0.08 * noise(u, t, 128) +
          0.04 * noise(u, t, 256)
        cloud = streaks * Math.max(0, n - 0.49) * 1.86
      }
      const d = Math.max(0, 1 - (azimuth[x] * ring + sun.y * level))
      const glow = 0.65 / (1 + 50 * d) + 0.48 / (1 + 1200 * d)
      const disk = Math.max(0, 1 - Math.max(0, d - 0.000064) * 31000)
      const i = 4 * (x + y * w)
      image.data[i] = 216 - 153 * blue + 126 * cloud + 175 * glow + 65 * disk
      image.data[i + 1] = 228 - 95 * blue + 87 * cloud + 105 * glow + 50 * disk
      image.data[i + 2] = 230 - 42 * blue + 47 * cloud + 17 * glow + 31 * disk
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.RepeatWrapping
  return map
}

function dome() {
  const r = 122
  // Preserve the circumference for texture mip selection in the rasterizer.
  const g = new T.PlaneGeometry(turn * r, Math.PI * r, 64, 32)
  const { position, normal, uv } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) % 1,
      v = uv.getY(i)
    const heading = turn * (u - 0.5),
      altitude = Math.PI * (v - 0.5)
    const ring = v === 0 || v === 1 ? 0 : Math.cos(altitude)
    const x = ring * Math.sin(heading),
      y = Math.sin(altitude),
      z = -ring * Math.cos(heading)
    position.setXYZ(i, r * x, r * y, r * z)
    normal.setXYZ(i, -x, -y, -z)
  }
  const shell = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ map: atmosphere(), fog: false, toneMapped: false, depthWrite: false }),
  )
  shell.name = 'Morning sky'
  shell.renderOrder = -100
  return shell
}

// Swept primaries and a forked tail. Duplicate winding lets even the
// single-sided CPU rasterizer see the same silhouette from below.
function feather(vertices: number[], index: number[]) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  g.setIndex([...index, ...index.slice().reverse()])
  return g
}

export function sky(root: T.Group) {
  const flock = new T.Group()
  flock.userData.dynamic = true
  root.add(dome(), flock)
  const dark = new T.MeshBasicMaterial({ color: '#29333b' })
  const torso = new T.IcosahedronGeometry(1, 0)
  torso.scale(0.006, 0.006, 0.021)
  const tail = feather(
    [0, 0, -0.007, -0.01, 0.002, -0.034, 0, 0.001, -0.026, 0.01, 0.002, -0.034],
    [0, 1, 2, 0, 2, 3],
  )
  const wing = feather(
    [
      0, 0, 0.012, 0, 0, -0.011, 0.024, 0.004, 0.014, 0.025, 0.003, -0.005, 0.046, 0.002, 0.003, 0.046,
      0.002, -0.01, 0.067, 0, -0.019,
    ],
    [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6],
  )
  const birds = Array.from({ length: 6 }, (_, i) => {
    const bird = new T.Group()
    const left = new T.Mesh(wing, dark),
      right = new T.Mesh(wing, dark)
    left.scale.x = -1
    bird.add(new T.Mesh(torso, dark), new T.Mesh(tail, dark), left, right)
    flock.add(bird)
    const phase = i * 2.4
    const rx = 4.2 + 0.35 * i,
      rz = 3.1 + 0.24 * i
    return (time: number) => {
      const a = phase + time * (0.66 - 0.031 * i)
      const b = a * 2.1 + phase
      const dx = -rx * Math.sin(a),
        dz = rz * Math.cos(a)
      bird.position.set(
        -7 + rx * Math.cos(a),
        4.7 + 0.32 * i + 0.67 * Math.sin(b),
        -5 + rz * Math.sin(a),
      )
      // Head follows the tangent. Bank into the tighter part of the ellipse.
      bird.rotation.set(
        -Math.atan2(1.407 * Math.cos(b), Math.hypot(dx, dz)),
        Math.atan2(dx, dz),
        0.28 + 0.18 * Math.cos(2 * a) + 0.13 * Math.sin(b),
        'YXZ',
      )
      const beat = Math.sin(time * (29.4 + i * 0.69) + phase)
      const burst = T.MathUtils.smoothstep(Math.sin(time * (2.35 + 0.06 * i) + phase), 0.2, 0.84)
      const angle = 0.1 + 0.48 * beat * burst
      right.rotation.z = angle
      left.rotation.z = -angle
    }
  })
  const update = (time: number) => {
    for (const fly of birds) fly(time)
  }
  update(0)
  return update
}
