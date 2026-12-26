import * as THREE from 'three'

// All dimensions in local metres. +Z is the principal entrance. Radii of
// regular polygons are measured to the face (apothem), not to the corner.
const TAU = Math.PI * 2
const stone = 0xc8c1b2,
  white = 0xeee6d4,
  basalt = 0x858584,
  gold = 0xeebd69
const wood = 0x692e25,
  red = 0xb9432c,
  jade = 0x25605f,
  dark = 0x32212a
const blueTile = [0x2c4d72, 0x517ba4, 0x294867, 0xa3b8c1]
const inkTile = [0x303644, 0x555f6b, 0x252c3b, 0x9b9b94]
const amberTile = [0xb55425, 0xe19041, 0x993e1e, 0xffc664]
const goldTile = [0xc27c2b, 0xf5b044, 0x9e5524, 0xffce69]
const colorCache = new Map()
function linear(hex) {
  if (!colorCache.has(hex)) colorCache.set(hex, new THREE.Color(hex))
  return colorCache.get(hex)
}

// Build one indexed mesh instead of attaching an Object3D to every beam.
class Timber {
  constructor(name) {
    this.group = new THREE.Group()
    this.group.name = name
    this.positions = []
    this.colors = []
    this.indices = []
    this.s = 0
    this.c = 1
  }
  sides(count, fn) {
    const oldC = this.c,
      oldS = this.s
    for (let i = 0; i < count; i++) {
      this.c = Math.cos((TAU * i) / count)
      this.s = Math.sin((TAU * i) / count)
      fn(i)
    }
    this.s = oldS
    this.c = oldC
  }
  point([x, y, z], color, value = 1) {
    const c = linear(color)
    this.positions.push(this.c * x + this.s * z, y, this.c * z - this.s * x)
    this.colors.push(c.r * value, c.g * value, c.b * value)
    return this.positions.length / 3 - 1
  }
  face(a, b, c, d, color, value = 1) {
    const i = this.point(a, color, value)
    this.point(b, color, value)
    this.point(c, color, value)
    this.indices.push(i, i + 1, i + 2)
    if (d) {
      this.point(d, color, value)
      this.indices.push(i, i + 2, i + 3)
    }
  }
  box(x, y, z, w, h, d, color) {
    const X = x + w / 2,
      Z = z + d / 2,
      Y = y + h
    x -= w / 2
    z -= d / 2
    const a = [x, y, Z],
      b = [X, y, Z],
      c = [X, y, z],
      e = [x, y, z]
    const f = [x, Y, Z],
      g = [X, Y, Z],
      k = [X, Y, z],
      l = [x, Y, z]
    this.face(a, b, g, f, color)
    this.face(b, c, k, g, color, 0.91)
    this.face(c, e, l, k, color)
    this.face(e, a, f, l, color, 0.91)
    this.face(f, g, k, l, color)
    this.face(e, c, b, a, color, 0.7)
  }
  // Short tapered round posts or a polygonal floor slab.
  drum(x, y, z, r, h, color, n = 8, top = r, caps = true) {
    const k = Math.cos(Math.PI / n)
    const p = (i, upper) => {
      const angle = ((i - 0.5) * TAU) / n,
        radius = (upper ? top : r) / k
      return [x + Math.sin(angle) * radius, upper ? y + h : y, z + Math.cos(angle) * radius]
    }
    for (let i = 0; i < n; i++) {
      const a = p(i, false),
        b = p(i + 1, false),
        c = p(i + 1, true),
        d = p(i, true)
      this.face(a, b, c, d, color)
      if (caps) {
        this.face([x, y + h, z], d, c, null, color)
        this.face([x, y, z], b, a, null, color, 0.62)
      }
    }
  }
  // A beam with a vertical section between two points in a roof.
  beam(p, q, r, h, color) {
    const dx = q[0] - p[0],
      dz = q[2] - p[2],
      length = Math.hypot(dx, dz)
    const a = (-dz * r) / length,
      b = (dx * r) / length
    const v = (point, sign, lift) => [point[0] + a * sign, point[1] + lift, point[2] + b * sign]
    const p0 = v(p, -1, 0),
      p1 = v(p, 1, 0),
      p2 = v(p, 1, h),
      p3 = v(p, -1, h)
    const q0 = v(q, -1, 0),
      q1 = v(q, 1, 0),
      q2 = v(q, 1, h),
      q3 = v(q, -1, h)
    this.face(p1, q1, q2, p2, color, 0.78)
    this.face(q0, p0, p3, q3, color)
    this.face(p3, p2, q2, q3, color)
    this.face(p0, q0, q1, p1, color, 0.55)
    this.face(p0, p1, p2, p3, color)
    this.face(q1, q0, q3, q2, color)
  }
  finish() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = this.group.name + ' · 建筑'
    this.group.add(mesh)
    return this.group
  }
}

// A plaque remains visible as a framed dark panel even with no canvas, e.g.
// when generating the mesh in Node.
function plaque(m, y, z, width, height) {
  m.box(0, y - height * 0.5, z, width, height, 0.12, gold)
  m.box(0, y - height * 0.46, z + 0.068, width - 0.09, height * 0.92, 0.04, 0x222a30)
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 160
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#202930'
  ctx.fillRect(0, 0, 512, 160)
  ctx.fillStyle = '#ffda80'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '700 122px STKaiti, KaiTi, "Noto Serif SC", serif'
  Array.from(m.group.name).forEach((ch, i) => ctx.fillText(ch, 408 - 152 * i, 84))
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.14, height * 0.89),
    new THREE.MeshBasicMaterial({ map })
  )
  label.position.set(0, y, z + 0.1)
  label.name = '匾额'
  m.group.add(label)
}

function rail(m, x, y, z, length, sections, color = red, cap = gold, stonework = false) {
  m.box(x, y + 0.12, z, length, 0.12, 0.11, color)
  m.box(x, y + 0.78, z, length, 0.11, 0.15, color)
  if (!stonework) m.box(x, y + 0.49, z, length, 0.06, 0.09, color)
  for (let i = 0; i <= sections; i++) {
    const pos = x + length * (i / sections - 0.5)
    m.box(pos, y, z, 0.14, 0.99, 0.14, color)
    m.box(pos, y + 0.97, z, 0.19, 0.1, 0.19, cap)
    if (i === sections) break
    const dx = length / sections
    for (let j = 1; j <= 3; j++) m.box(pos + (dx * j) / 4, y + 0.24, z, 0.075, 0.55, 0.075, color)
  }
}

function plinth(m, n, d, steps = 6) {
  const h = 0.16 * steps,
    w = (d - 0.21) * Math.tan(Math.PI / n)
  m.drum(0, 0, 0, d - 0.15, h, stone, n)
  m.drum(0, 0, 0, d, 0.17, basalt, n)
  m.drum(0, h - 0.23, 0, d - 0.04, 0.11, basalt, n)
  m.drum(0, h - 0.14, 0, d, 0.16, white, n)
  m.sides(n, (i) => {
    const opening = n === 8 ? i % 2 === 0 : true
    if (opening) {
      const gap = n === 8 ? 1.8 : 2.25
      for (let j = 0; j < steps; j++)
        m.box(0, 0, d + 0.155 + j * 0.31, gap * 2, 0.16 * (steps - j), 0.31, j % 2 ? stone : 0xd7cfbd)
      for (const sign of [-1, 1]) {
        rail(m, (sign * (w + gap)) / 2, h, d - 0.21, w - gap, Math.ceil((w - gap) / 2), white, white, true)
        m.beam(
          [sign * (gap + 0.12), h - 0.23, d],
          [sign * (gap + 0.12), 0, d + steps * 0.31],
          0.16,
          0.36,
          stone
        )
      }
    } else rail(m, 0, h, d - 0.21, w * 2, 4, white, white, true)
  })
  return h
}

// Tiled surfaces use a flared hip profile and alternating raised tile rolls.
// d and inner are the eave and upper apothems. A rectangular roof has an
// additional east-west half-ridge 'extra'. With inner=0 it closes at the top.
function roof(
  m,
  n,
  d,
  inner,
  y,
  h,
  up,
  palette,
  { extra = 0, bump = 0, pitch = 0.44, steps = 5, trim = true } = {}
) {
  const [tile, sky, ridge, edge] = palette
  const slope = Math.tan(Math.PI / n)
  m.sides(n, (side) => {
    const long = side % 2 === 0
    const depth = d + (long ? 0 : extra),
      top = inner + (long ? 0 : extra)
    const width = d * slope + (long ? extra : 0),
      end = inner * slope + (long ? extra : 0)
    const surface = (u, t, offset = 0) => {
      const v = 1 - t,
        corner = Math.abs(u) ** 6
      const lift = up * (0.17 * u * u + 0.83 * corner)
      const front = bump * Math.max(0, 1 - (u / 0.41) ** 2) ** 2
      const flare = 1 + corner * 0.022 * v * v
      return [
        u * (width * v + end * t) * flare,
        y + h * t * (0.35 + 0.65 * t) + (lift + front) * v * v + offset,
        (depth * v + top * t) * flare
      ]
    }
    const nx = 2 * Math.ceil((2 * width) / pitch)
    for (let j = 0; j <= steps; j++) {
      const closed = end === 0 && j === steps
      for (let i = closed ? 1 : 0; i <= nx; i++) {
        const t = j / steps
        const p = surface((2 * i) / nx - 1, t, (i % 2) * 0.047 * (1 - t))
        const variance = 0.07 * Math.sin(20.59 * Math.floor(i / 2) + side * 4)
        const a = m.point(p, i % 2 ? sky : tile, 1 - 0.29 * t ** 4 + variance)
        if (!i || !j) continue
        const b = a - nx - (closed ? 1 : 2)
        m.indices.push(b, b + 1, a)
        if (!closed) m.indices.push(b, a, a - 1)
      }
    }
    // The soffit follows the curved tiles. Straight lines between the
    // eaves and the ridge would intersect a concave roof midway up.
    const divisions = n === 4 ? 24 : 12
    for (let j = 0; j <= 3; j++) {
      const closed = end === 0 && j === 3
      for (let i = closed ? 1 : 0; i <= divisions; i++) {
        const p = surface((2 * i) / divisions - 1, j / 3, -0.27)
        const a = m.point(p, wood, 0.73)
        if (!i || !j) continue
        const b = a - divisions - (closed ? 1 : 2)
        m.indices.push(a, b + 1, b)
        if (!closed) m.indices.push(a - 1, a, b)
      }
    }
    // Painted fascia and glazed drip edge.
    for (let i = 0; i < divisions; i++) {
      const u = (2 * i) / divisions - 1,
        v = (2 * (i + 1)) / divisions - 1
      const p = (u, dy) => surface(u, 0, dy)
      m.face(p(u, -0.27), p(v, -0.27), p(v, -0.13), p(u, -0.13), wood)
      m.face(p(u, -0.13), p(v, -0.13), p(v, -0.06), p(u, -0.06), edge)
      m.face(p(u, -0.06), p(v, -0.06), p(v, 0.036), p(u, 0.036), ridge)
    }
    // The hip rises above the line of tiles and turns up beyond the eaves.
    const run = steps,
      r = trim ? 0.125 : 0.09
    for (let i = 0; i < run; i++) {
      const a = surface(1, i / run, -0.04),
        b = surface(1, (i + 1) / run, -0.04)
      m.beam(a, b, r, 0.22, ridge)
      if (trim) {
        a[1] += 0.21
        b[1] += 0.21
        m.beam(a, b, r * 0.62, 0.056, edge)
      }
    }
    const pt = surface(1, 0, -0.06)
    const tip = [pt[0] + 0.29 * slope, pt[1] + up * 0.41, pt[2] + 0.29]
    m.beam(pt, tip, r, 0.23, ridge)
    m.drum(tip[0], tip[1] + 0.11, tip[2], r, 0.37, edge, 5, 0.01, false)
    if (trim) {
      const crest = [pt[0] - 0.19 * slope, pt[1] + 0.29, pt[2] - 0.19]
      m.beam(crest, [tip[0], tip[1] + 0.2, tip[2]], 0.085, 0.08, edge)
    }
  })
  if (extra) {
    const top = y + h
    m.box(0, top - 0.04, 0, extra * 2, 0.29, 0.32, ridge)
    for (const sign of [-1, 1])
      m.beam([sign * extra, top, 0], [sign * (extra + 0.34), top + 0.48, 0], 0.16, 0.24, ridge)
  }
}

// Crossed gables of the cherry viewing tower. Each gable descends to the
// adjacent diagonal hips, with a decorated triangle facing the corresponding
// entrance. The central ridges meet at the finial.
function crossGables(m, d, y, h) {
  const depth = d * 0.57,
    width = depth * 0.74,
    peak = y + h
  const t = 1 - depth / d
  const low = y + h * t * (0.35 + 0.65 * t) + 0.52
  m.sides(4, () => {
    for (const sign of [-1, 1]) {
      const p = (u, v) => [
        sign * u * width * v,
        peak - (peak - low) * v * (1 - (1 - u) ** 1.7) + 0.27 * v ** 3,
        depth * v
      ]
      for (let i = 0; i < 16; i++) {
        const u = i / 16,
          v = (i + 1) / 16
        const a = p(u, 1),
          b = p(v, 1),
          c = p(v, 0)
        m.face(sign > 0 ? a : b, sign > 0 ? b : a, c, null, i % 2 ? blueTile[1] : blueTile[0])
        const l = [a[0], low - 0.82, depth],
          r = [b[0], low - 0.82, depth]
        m.face(
          sign > 0 ? l : r,
          sign > 0 ? r : l,
          sign > 0 ? b : a,
          sign > 0 ? a : b,
          i % 2 ? 0x672e2a : 0x742e1d
        )
        const [x0, x1] = sign > 0 ? [a, b] : [b, a]
        m.face(
          [x0[0], x0[1] - 0.2, depth + 0.11],
          [x1[0], x1[1] - 0.2, depth + 0.11],
          [x1[0], x1[1], depth + 0.11],
          [x0[0], x0[1], depth + 0.11],
          white
        )
        m.beam(a, b, 0.12, 0.24, blueTile[2])
        m.beam([a[0], a[1] + 0.2, a[2]], [b[0], b[1] + 0.2, b[2]], 0.1, 0.09, blueTile[3])
      }
    }
    m.box(0, low - 0.16, depth + 0.04, width * 2, 0.29, 0.19, wood)
    m.box(0, low + 0.08, depth + 0.04, width * 2, 0.095, 0.23, gold)
    for (const sign of [-1, 1]) {
      m.box(sign * 0.98, low + 0.18, depth + 0.04, 0.095, 0.68, 0.12, gold)
      m.beam(
        [sign * 1.7, low + 0.16, depth + 0.12],
        [sign * 0.31, low + 1.48, depth + 0.12],
        0.042,
        0.09,
        gold
      )
    }
    m.box(0, low + 0.53, depth + 0.13, 1.8, 0.09, 0.14, gold)
    for (let i = 0; i < 12; i++) {
      const arc = (a, r) => [Math.cos(a) * r, low + 1.07 + Math.sin(a) * r, depth + 0.2]
      const a = (i * TAU) / 12,
        b = ((i + 1) * TAU) / 12
      m.face(arc(a, 0.3), arc(b, 0.3), arc(b, 0.22), arc(a, 0.22), gold)
    }
    m.box(0, low + 0.18, depth + 0.06, 0.21, peak - low, 0.2, red)
    m.beam([0, peak - 0.02, 0], [0, peak + 0.23, depth], 0.17, 0.42, blueTile[2])
    m.beam([0, peak + 0.23, depth], [0, peak + 0.84, depth + 0.35], 0.16, 0.38, blueTile[2])
    m.drum(0, peak + 0.92, depth + 0.35, 0.14, 0.48, gold, 6, 0.02, false)
    m.beam([0, peak + 0.94, depth + 0.21], [0, peak + 1.22, depth - 0.09], 0.11, 0.16, gold)
  })
}

function spire(m, y, h) {
  let last = 0,
    radius = 0.5
  for (const [level, next, color] of [
    [0.12, 0.34, wood],
    [0.22, 0.44, gold],
    [0.34, 0.19, gold],
    [0.49, 0.29, gold],
    [0.61, 0.13, gold],
    [0.67, 0.22, gold],
    [1, 0.01, gold]
  ]) {
    m.drum(0, y + last * h, 0, radius, (level - last) * h, color, 10, next, false)
    radius = next
    last = level
  }
}
function pillar(m, x, y, z, height, r, paint = red, detail = true) {
  m.drum(x, y, z, r, height, paint, 8, r * 0.89, false)
  m.drum(x, y, z, r * 1.26, 0.23, stone, 8)
  m.box(x, y + height - 0.33, z, r * 3, 0.21, r * 3, wood)
  if (detail) {
    m.drum(x, y + height - 0.65, z, r * 1.08, 0.08, gold, 8, r * 1.08, false)
    m.box(x, y + height - 0.19, z, r * 5.1, 0.19, r * 3.8, paint)
    m.box(x, y + height - 0.38, z, r * 2, 0.16, r * 3.8, jade)
  }
}

function wall(m, d, width, y, h, bays, paint, light = false) {
  const step = (2 * width) / bays
  m.box(0, y, d - 0.11, width * 2, h, 0.22, light ? 0xe6dcc5 : wood)
  m.box(0, y + 0.13, d + 0.035, width * 2, 0.17, 0.13, paint)
  m.box(0, y + h - 0.49, d + 0.05, width * 2, 0.32, 0.19, paint)
  m.box(0, y + h - 0.18, d + 0.07, width * 2, 0.1, 0.21, gold)
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5 - bays / 2) * step
    const door = i === (bays - 1) / 2
    const sill = door ? 0.11 : 0.78
    const color = door ? 0x301e23 : 0x2b3a3e
    m.face(
      [x - step * 0.42, y + sill, d + 0.025],
      [x + step * 0.42, y + sill, d + 0.025],
      [x + step * 0.42, y + h - 0.52, d + 0.025],
      [x - step * 0.42, y + h - 0.52, d + 0.025],
      color
    )
    m.box(x - step * 0.5, y, d + 0.06, 0.18, h, 0.16, paint)
    for (let k = -1; k <= 1; k++) {
      const u = x + step * 0.21 * k
      m.face(
        [u - 0.037, y + sill, d + 0.047],
        [u + 0.037, y + sill, d + 0.047],
        [u + 0.037, y + h - 0.49, d + 0.047],
        [u - 0.037, y + h - 0.49, d + 0.047],
        paint
      )
    }
    m.box(x, y + h - 0.98, d + 0.045, step * 0.85, 0.09, 0.08, paint)
    m.box(x, y + sill, d + 0.06, step * 0.87, 0.14, 0.08, paint)
  }
}

function floor(
  m,
  n,
  base,
  top,
  d,
  { bays = 3, walk = 1.5, balcony = false, paint = red, light = false, detail = true } = {}
) {
  const t = Math.tan(Math.PI / n),
    core = d - walk
  m.drum(0, base, 0, d + 0.24, 0.22, wood, n)
  m.drum(0, base + 0.14, 0, d + 0.29, 0.13, stone, n)
  if (balcony) m.drum(0, base - 0.12, 0, d + 0.25, 0.13, paint, n)
  m.sides(n, () => {
    const w = d * t
    wall(m, core, core * t, base + 0.23, top - base - 0.21, bays, paint, light)
    m.box(0, top - 0.48, d, 2 * w + 0.14, 0.32, 0.29, paint)
    m.box(0, top - 0.25, d, 2 * w + 0.19, 0.12, 0.34, jade)
    for (let i = 0; i < bays; i++) {
      const pos = (2 * w * i) / bays - w
      pillar(m, pos, base + 0.24, d, top - base - 0.4, 0.17, paint, detail)
      if (detail) {
        const center = pos + w / bays
        m.box(center, top - 0.42, d + 0.15, w / bays, 0.16, 0.05, gold)
        m.box(pos, top - 0.34, d + 0.19, 0.53, 0.11, 0.22, gold)
        for (const sign of [-1, 1]) {
          m.beam([pos + sign * 0.06, top - 0.96, d], [pos + sign * 0.71, top - 0.38, d], 0.09, 0.14, paint)
        }
      }
    }
    if (balcony) rail(m, 0, base + 0.23, d + 0.17, 2 * w + 0.19, bays * 2, paint, gold)
  })
}

export function buildTower() {
  const m = new Timber('赏樱楼')
  const y = plinth(m, 4, 11.5, 6)
  floor(m, 4, y, 5.83, 8.62, { bays: 5, walk: 1.95 })
  roof(m, 4, 10.52, 5.8, 5.83, 1.72, 1.34, blueTile, { bump: 0.72 })
  floor(m, 4, 7.36, 11.37, 6.86, { balcony: true })
  roof(m, 4, 8.68, 4.8, 11.37, 1.59, 1.2, blueTile, { bump: 0.68 })
  floor(m, 4, 12.82, 16.47, 5.66, { balcony: true, walk: 1.22 })
  roof(m, 4, 7.45, 3.89, 16.47, 1.33, 1.16, blueTile)
  m.drum(0, 17.63, 0, 4.44, 1.61, wood, 4)
  m.sides(4, () => {
    for (let i = -3; i <= 3; i++) m.box(i * 1.36, 17.62, 4.52, 0.23, 1.53, 0.2, red)
    m.box(0, 18.57, 4.51, 9, 0.16, 0.14, gold)
    m.box(0, 17.96, 4.44, 8.72, 0.48, 0.11, 0x453636)
    for (let j = -5; j <= 5; j++) m.box(j * 0.73, 17.91, 4.51, 0.09, 0.54, 0.12, red)
  })
  roof(m, 4, 6.82, 0, 19, 3.93, 1.3, blueTile, { steps: 7 })
  crossGables(m, 6.82, 19, 3.93)
  spire(m, 22.9, 1.65)
  plaque(m, 15.72, 5.97, 3.48, 1.11)
  return m.finish()
}

export function buildIslandPalace() {
  const m = new Timber('灵霄宫')
  const y = plinth(m, 4, 12, 7)
  const base = [y, 7.55, 12.11, 16.5, 20.89, 25.21, 29.5, 33.4, 35.6]
  const d = [9.52, 8.36, 7.83, 7.5, 7.21, 6.96, 6.68, 5.37, 4.73]
  for (let i = 0; i < 9; i++) {
    const end = i < 8 ? base[i + 1] : 40.1
    const top = end - (i === 8 ? 3.55 : i === 0 ? 1.58 : i < 7 ? 1.13 : 0.94)
    if (i < 7)
      floor(m, 4, base[i], top, d[i], {
        bays: i < 2 ? 5 : 3,
        walk: i === 0 ? 2 : 1.27,
        balcony: i > 0,
        light: true,
        detail: i === 0 || i === 6
      })
    else {
      m.drum(0, base[i] - 0.16, 0, d[i], top - base[i] + 0.21, red, 4)
      m.drum(0, top - 0.34, 0, d[i] + 0.15, 0.12, gold, 4)
    }
    roof(
      m,
      4,
      d[i] + (i < 7 ? 1.81 : 1.69),
      i < 8 ? d[i + 1] - 0.67 : 0,
      top,
      end - top,
      i === 0 ? 1.27 : 0.92,
      amberTile,
      { pitch: 0.62, steps: i === 8 ? 6 : 4, trim: !i || i >= 6 }
    )
  }
  spire(m, 40, 2)
  plaque(m, 5.14, 9.87, 4.4, 1.42)
  return m.finish()
}

export function buildLudingTower() {
  const m = new Timber('舒天阁')
  const y = plinth(m, 8, 10, 6)
  const base = [y, 6.71, 12.09],
    d = [7.38, 6.04, 5.06],
    eaves = [5.38, 10.69, 15.8]
  for (let i = 0; i < 3; i++) {
    floor(m, 8, base[i], eaves[i], d[i], { bays: 1, walk: 1.47, balcony: i > 0, light: true, detail: true })
    roof(m, 8, d[i] + 1.94, d[i] - 1.74, eaves[i], 1.43, 0.94, goldTile, { pitch: 0.47 })
  }
  m.drum(0, 17, 0, 4.04, 1.49, red, 8)
  m.drum(0, 17.94, 0, 4.22, 0.16, gold, 8)
  roof(m, 8, 5.84, 0, 18.38, 3.82, 1.09, goldTile, { steps: 7 })
  spire(m, 22.09, 1.91)
  plaque(m, 14.99, 5.42, 3.18, 1.01)
  return m.finish()
}

export function buildPavilion() {
  const m = new Timber('水榭')
  m.drum(0, 0, 0, 3.63, 0.33, basalt, 4)
  m.drum(0, 0.32, 0, 3.73, 0.18, stone, 4)
  m.sides(4, (i) => {
    pillar(m, -2.78, 0.48, 2.78, 3.56, 0.16)
    m.box(0, 3.75, 2.78, 5.74, 0.31, 0.31, wood)
    m.box(0, 3.9, 2.78, 5.8, 0.08, 0.35, gold)
    for (const sign of [-1, 1]) {
      m.beam([sign * 2.71, 3.1, 2.78], [sign * 2.0, 3.74, 2.78], 0.08, 0.13, wood)
      m.box(sign * 2.21, 3.52, 2.78, 0.92, 0.15, 0.18, red)
    }
    // Cast bronze corner bell with a hanging clapper.
    m.drum(3.91, 4.15, 3.91, 0.018, 0.58, wood, 4, 0.018, false)
    m.drum(3.91, 3.94, 3.91, 0.116, 0.24, gold, 8, 0.05, false)
    m.drum(3.91, 3.72, 3.91, 0.027, 0.27, wood, 4, 0.027, false)
    m.drum(3.91, 3.64, 3.91, 0.044, 0.1, gold, 4, 0.044, false)
    if (i !== 0) {
      rail(m, 0, 0.5, 2.76, 5.46, 3, wood, red)
      m.box(0, 0.97, 2.48, 5.43, 0.11, 0.52, wood)
    }
  })
  roof(m, 4, 4.23, 1.42, 4.07, 1.14, 0.96, inkTile, { pitch: 0.4, trim: false })
  m.drum(0, 5.08, 0, 1.76, 1.16, wood, 4)
  m.sides(4, () => {
    m.box(0, 5.31, 1.78, 3.3, 0.51, 0.09, dark)
    for (let i = -4; i <= 4; i++) m.box(0.41 * i, 5.26, 1.85, 0.07, 0.66, 0.08, red)
    m.box(0, 5.88, 1.83, 3.74, 0.16, 0.12, red)
  })
  roof(m, 4, 3.1, 0, 6.13, 1.93, 0.86, inkTile, { steps: 6, trim: false })
  spire(m, 8, 0.98)
  return m.finish()
}

export function buildHall() {
  const m = new Timber('江南厅堂')
  m.box(0, 0, 0, 13.62, 0.44, 7.85, basalt)
  m.box(0, 0.39, 0, 13.73, 0.16, 7.96, stone)
  m.box(0, 0, 4.31, 3.7, 0.2, 0.74, stone)
  m.box(0, 0, 4.15, 3.7, 0.36, 0.4, white)
  m.box(0, 0.52, 0, 12.22, 3.77, 5.7, white)
  m.sides(2, () => {
    wall(m, 2.86, 5.14, 0.52, 3.58, 5, wood, true)
    for (let i = -5; i <= 5; i += 2) {
      m.box(i * 1.22, 0.55, 3.51, 0.2, 3.53, 0.2, wood)
      m.box(i * 1.22, 3.73, 3.51, 0.48, 0.27, 0.46, wood)
    }
    m.box(0, 3.78, 3.51, 12.66, 0.31, 0.32, wood)
  })
  m.sides(4, (i) => {
    if (i % 2 === 0) return
    // Round lattice window in each whitewashed end wall.
    const rim = (j, r, z) => [r * Math.cos((j * TAU) / 24), 2.43 + r * Math.sin((j * TAU) / 24), z]
    for (let j = 0; j < 24; j++) {
      m.face([0, 2.43, 6.13], rim(j, 0.85, 6.13), rim(j + 1, 0.85, 6.13), null, 0x263238)
      m.face(rim(j, 0.95, 6.19), rim(j + 1, 0.95, 6.19), rim(j + 1, 0.82, 6.19), rim(j, 0.82, 6.19), wood)
    }
    for (let j = -2; j <= 2; j++) {
      const offset = 0.31 * j,
        r = Math.sqrt(0.86 ** 2 - offset ** 2)
      m.box(offset, 2.43 - r, 6.16, 0.042, 2 * r, 0.04, wood)
      m.box(0, 2.43 + offset, 6.16, r * 2, 0.043, 0.04, wood)
    }
  })
  roof(m, 4, 4.69, 0, 4.24, 2.13, 0.72, inkTile, { extra: 3, pitch: 0.54, steps: 4, trim: false })
  return m.finish()
}
