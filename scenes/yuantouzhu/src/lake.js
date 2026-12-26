// Y is up, in metres. Water surface at zero, bows point to +Z.
// Each model is a single, static vertex-coloured mesh, so copies may share geometry.
import * as THREE from 'three'

const { sin, cos, PI, pow, abs, sqrt, max, min } = Math
const sides = [-1, 1]
const mix = (a, b, t) => a + t * (b - a)
const lerp = (a, b, t) => a.map((x, i) => mix(x, b[i], t))

function parts() {
  const vertices = [],
    indices = [],
    colors = []
  const paint = new THREE.Color()

  function face(a, b, c, d, color, gain = 1) {
    const first = vertices.length / 3
    indices.push(first, first + 1, first + 2)
    if (d) indices.push(first, first + 2, first + 3)
    paint.setHex(color)
    for (const p of d ? [a, b, c, d] : [a, b, c]) {
      vertices.push(p[0], p[1], p[2])
      const value = gain * (p[3] ?? 1)
      colors.push(paint.r * value, paint.g * value, paint.b * value)
    }
  }

  // Extrude an XY trapezoid in Z. The narrow faces are shaded like recessed joints.
  function block(a, b, c, d, z0, z1, color, gain = 1) {
    const front = [a, b, c, d].map(([x, y]) => [x, y, z1])
    const back = [a, b, c, d].map(([x, y]) => [x, y, z0])
    face(...front, color, gain)
    face(back[3], back[2], back[1], back[0], color, gain)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face(back[i], back[j], front[j], front[i], color, gain * [0.66, 0.9, 1, 0.9][i])
    }
  }
  function box(x, y, z, w, h, d, color, gain) {
    const l = x - w * 0.5,
      r = x + w * 0.5,
      b = y - h * 0.5,
      t = y + h * 0.5
    block([l, b], [r, b], [r, t], [l, t], z - d * 0.5, z + d * 0.5, color, gain)
  }

  // Tapered rods for spars, ropes and railings. Ends terminate inside adjacent pieces.
  function spar(a, b, r, color, r1 = r, count = 5) {
    const axis = new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a)).normalize()
    const u = new THREE.Vector3(abs(axis.x) > 0.85 ? 0 : 1, abs(axis.x) > 0.85 ? 1 : 0, 0)
    const v = new THREE.Vector3().crossVectors(axis, u).normalize()
    u.crossVectors(v, axis).normalize()
    let p, q
    for (let i = 0; i <= count; ++i) {
      const k = ((i + 0.5) * PI * 2) / count
      const offset = u.clone().multiplyScalar(cos(k)).addScaledVector(v, sin(k)).toArray()
      const s = a.map((value, j) => value + offset[j] * r)
      const t = b.map((value, j) => value + offset[j] * r1)
      if (i) face(p, s, t, r1 === 0 ? null : q, color)
      p = s
      q = t
    }
  }
  function finish(name) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    const model = new THREE.Mesh(geometry, material)
    model.name = name
    model.castShadow = model.receiveShadow = true
    return model
  }
  return { face, block, box, spar, finish }
}

// 长春桥. The circular intrados meets its reflection at water level.
// Stairheads at x = ±9, y = 1. The centre of the walk is 3.6 m above water.
export function buildBridge() {
  const { face, block, box, spar, finish } = parts()
  const stone = 0xc5c1b5,
    mortar = 0x817d73,
    edge = 0xe4dfd2,
    rail = 0xeeeada
  const deck = (x) => 3.6 - 2.6 * pow(abs(x) / 9, 1.55)
  const inner = 2.7,
    outer = 3.13,
    archSteps = 31
  let seed = 1936
  function sample() {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }

  // Bed joints sit behind individually fitted voussoirs and spandrel stones.
  const polar = (a, r) => [r * cos(a), r * sin(a)]
  for (let i = 0; i < archSteps; i++) {
    const a = (PI * i) / archSteps,
      b = (PI * (i + 1)) / archSteps
    const l = inner * cos(a),
      r = inner * cos(b)
    block(polar(a, inner), polar(b, inner), [r, deck(r) - 0.2], [l, deck(l) - 0.2], -1.55, 1.55, mortar)
    const c = a + 0.003,
      d = b - 0.003,
      key = i === 15
    const tone = 0.87 + sample() * 0.14
    for (const s of sides) {
      block(
        polar(c, inner - 0.024),
        polar(c, outer),
        polar(d, outer),
        polar(d, inner - 0.024),
        s * 1.53,
        s * (key ? 1.67 : 1.635),
        key ? edge : 0xdcd5c4,
        tone
      )
      block(
        polar(c, outer - 0.018),
        polar(c, outer + 0.048),
        polar(d, outer + 0.048),
        polar(d, outer - 0.018),
        1.57 * s,
        1.66 * s,
        edge,
        tone
      )
      block(
        polar(c, inner - 0.024),
        polar(c, inner + 0.04),
        polar(d, inner + 0.04),
        polar(d, inner - 0.024),
        1.58 * s,
        1.665 * s,
        edge,
        tone
      )
    }
    for (let k = 0; k < 5; k++) {
      const z = k * 0.612 - 1.53
      const gain = tone * (k === 0 || k === 4 ? 0.82 : 0.57)
      face(
        [...polar(c, inner - 0.021), z + 0.007],
        [...polar(d, inner - 0.021), z + 0.007],
        [...polar(d, inner - 0.021), z + 0.604],
        [...polar(c, inner - 0.021), z + 0.604],
        stone,
        gain
      )
    }
  }
  for (const s of sides) {
    for (let i = 0; i < 18; ++i) {
      const l = s * (inner + ((9 - inner) * i) / 18),
        r = l + (s * (9 - inner)) / 18
      block([l, -0.6], [r, -0.6], [r, deck(r) - 0.19], [l, deck(l) - 0.19], -1.55, 1.55, mortar)
    }
    block([2.676 * s, -0.6], [s * outer, -0.6], [s * outer, 0], [2.676 * s, 0], -1.63, 1.63, stone, 0.62)
    // Clip alternating bond courses against both arc and sloping deck.
    function start(y) {
      return sqrt(max(0, outer * outer - max(y, 0) ** 2))
    }
    function clip(points, dist) {
      const result = []
      for (let i = 0; i < points.length; ++i) {
        const p = points[i],
          q = points[(i + 1) % points.length]
        const u = dist(...p),
          v = dist(...q)
        if (u >= 0) result.push(p)
        if (u * v < 0) result.push(lerp(p, q, u / (u - v)))
      }
      return result
    }
    for (let j = -1; j < 11; ++j) {
      const base = j * 0.307 + 0.007,
        top = base + 0.292
      const gain = base < 0.05 ? 0.76 : base < 0.4 ? 0.89 : 0.94
      for (let x0 = j % 2 ? -0.505 : 0; x0 < 9; x0 += 0.965) {
        const l = max(0, x0),
          r = min(9, x0 + 0.946)
        if (r <= start(top) || base > deck(l) - 0.215) continue
        let points = [
          [l, base],
          [r, base],
          [r, top],
          [l, top]
        ]
        points = clip(points, (x, y) => x - mix(start(base), start(top), (y - base) / 0.292))
        points = clip(points, (x, y) => mix(deck(l), deck(r), (x - l) / (r - l)) - 0.215 - y)
        const v = gain * (0.8 + 0.27 * sample())
        for (const t of sides) {
          const depth = (1.584 + 0.012 * sample()) * t
          const pts = points.map(([x, y]) => {
            const damp = 0.54 + 0.46 * min(1, max(0, y) / 0.32)
            const shade = 0.74 + 0.26 * min(1, max(0, deck(x) - 0.29 - y) / 0.33)
            return [x * s, y, depth, damp * shade]
          })
          for (let k = 2; k < pts.length; ++k) face(pts[0], pts[k - 1], pts[k], null, stone, v)
        }
      }
    }
    for (let i = 0; i < 24; i++) {
      const l = s * i * 0.375,
        r = l + s * 0.375,
        y = deck((l * 24) / 23)
      box(0.5 * (l + r), y - 0.21, 0, 0.375, 0.341, 2.98, stone, 0.81 + 0.1 * sample())
      box(0.5 * (l + r), y - 0.029, 0, 0.367, 0.058, 2.985, edge, 0.85 + 0.12 * sample())
    }
  }

  // Splayed curb, pierced panels and lotus finials.
  for (const side of sides) {
    const z = side * 1.555
    function course(x0, x1, offset, width, height, color, gain) {
      const y = deck(x0) + offset,
        t = deck(x1) + offset
      block([x0, y], [x1, t], [x1, t + height], [x0, y + height], z - width / 2, z + width / 2, color, gain)
    }
    for (let i = -6; i <= 6; i++) {
      const x = i * 1.46,
        y = deck(x)
      box(x, y + 0.118, z, 0.295, 0.28, 0.27, stone)
      box(x, y + 0.507, z, 0.192, 0.67, 0.19, edge)
      box(x, y + 0.809, z, 0.254, 0.1, 0.25, rail)
      box(x, y + 0.873, z, 0.184, 0.044, 0.18, stone)
      spar([x, y + 0.888, z], [x, y + 0.987, z], 0.076, rail, 0.128, 8)
      spar([x, y + 0.987, z], [x, y + 1.134, z], 0.128, rail, 0, 8)
      if (i === 6) continue
      const r = x + 1.46
      const x0 = i === -6 ? -9 : x,
        x1 = i === 5 ? 9 : r
      for (let k = 0; k < 2; ++k) {
        const a = mix(x0, x1, 0.5 * k),
          b = mix(x0, x1, 0.5 * k + 0.5)
        course(a, b, -0.29, 0.29, 0.095, stone, 0.83)
        course(a, b, -0.22, 0.358, 0.119, edge)
        course(a, b, -0.105, 0.314, 0.23, edge, 0.89)
      }
      course(x, r, 0.106, 0.154, 0.136, rail)
      course(x, r, 0.229, 0.177, 0.045, edge, 0.92)
      course(x, r, 0.567, 0.122, 0.138, edge)
      course(x, r, 0.704, 0.166, 0.062, rail)
      for (let j = 1; j < 6; ++j) {
        const f = x + (1.46 * j) / 6
        box(f, deck(f) + 0.42, z, 0.082, 0.403, 0.095, rail)
        course(f - 0.072, f + 0.072, 0.269, 0.118, 0.054, edge)
        course(f - 0.072, f + 0.072, 0.51, 0.118, 0.078, edge)
      }
    }
  }
  return finish('长春桥')
}

// A hull is lofted through stations [length, half-beam, sheer, rake].
// Bands give [height, width multiplier, paint below the edge].
function hull(face, stations, bands, deckColor) {
  const sample = (s, k, sign) => {
    const [z, width, rise, rake] = stations[s]
    const [y, w] = bands[k]
    const fraction = (y - bands[0][0]) / (bands.at(-1)[0] - bands[0][0])
    return [width * w * sign, y + rise * fraction, z + rake * (1 - fraction)]
  }
  const last = bands.length - 1
  for (let s = 0; s < stations.length; ++s) {
    for (let k = 1; k <= last; k++) {
      const color = bands[k][2]
      if (s === 0 || s === stations.length - 1)
        face(sample(s, k - 1, -1), sample(s, k - 1, 1), sample(s, k, 1), sample(s, k, -1), color)
      if (s)
        for (const t of sides)
          face(sample(s - 1, k - 1, t), sample(s, k - 1, t), sample(s, k, t), sample(s - 1, k, t), color)
    }
    if (s)
      face(
        sample(s - 1, last, -1),
        sample(s - 1, last, 1),
        sample(s, last, 1),
        sample(s, last, -1),
        deckColor
      )
  }
}

function pennant(face, y, z, size) {
  const a = [0, y, z],
    b = [0.29 * size, y + 0.04 * size, z - 0.62 * size]
  const c = [0.22 * size, y - 0.16 * size, z - size * 1.49]
  const d = [0, y - 0.45 * size, z],
    e = [0.29 * size, y - 0.22 * size, z - 0.62 * size]
  face(a, b, e, d, 0xd73d25)
  face(b, c, e, null, 0xff5a33)
}

export function buildSailboat() {
  const { face, box, spar, finish } = parts()
  const wood = 0x75402b,
    dark = 0x4b2c29,
    trim = 0xd59246,
    rope = 0x593d2d
  const lines = [
    [-6.5, 0.84, 1.08, 1.9],
    [-5.54, 1.27, 0.51, 0.89],
    [-4.03, 1.5, 0.18, 0.35],
    [-2.34, 1.58, 0.07, 0.03],
    [0.9, 1.62, 0.006, -0.04],
    [2.84, 1.48, 0.025, -0.21],
    [4.24, 1.27, 0.16, -0.44],
    [5.54, 0.85, 0.56, -0.9],
    [6.5, 0.23, 1.1, -1.54]
  ]
  hull(
    face,
    lines,
    [
      [-0.72, 0.53],
      [0.18, 0.86, 0x462b27],
      [0.3, 0.9, 0xb74424],
      [0.65, 0.99, 0x804526],
      [0.712, 1, 0xe09749],
      [0.941, 1, 0x642f20],
      [1.045, 1.045, 0x3c211c],
      [1.118, 1.06, trim]
    ],
    0xa56e46
  )
  for (const sign of sides) {
    let point
    for (const [z, w, y] of lines) {
      const next = [sign * w, y + 1.45, z]
      spar([next[0], y + 1.105, z], next, 0.057, dark)
      if (point) spar(point, next, 0.045, wood)
      point = next
    }
  }
  box(0, 1.59, -2.42, 2.24, 0.93, 3.82, dark)
  for (const sign of sides) {
    for (let i = 0; i <= 4; i++) box(sign * 1.14, 1.605, -0.55 - i * 0.934, 0.092, 0.96, 0.12, wood)
    box(sign * 1.14, 1.365, -2.42, 0.065, 0.32, 3.82, 0xa46236)
    box(sign * 1.17, 1.532, -2.42, 0.065, 0.048, 3.82, trim)
  }
  // Woven bamboo cabin shelter with arched ribs.
  for (let k = 0; k < 12; ++k) {
    const canopy = (i, z) => [1.28 * cos((PI * i) / 12), 1.96 + 0.64 * sin((PI * i) / 12), z]
    face(
      canopy(k, -0.31),
      canopy(k + 1, -0.31),
      canopy(k + 1, -4.5),
      canopy(k, -4.5),
      k % 2 ? 0xd1a168 : 0xc6945d
    )
    for (let j = 0; j < 4; ++j) {
      const z = -0.32 - j * 1.39
      spar(canopy(k, z), canopy(k + 1, z), 0.04, wood, 0.04, 4)
    }
  }
  spar([0, 0.2, -5.52], [0, 2.86, -6.47], 0.102, wood)
  box(0, 0.36, -6.15, 0.12, 1.47, 0.58, dark)

  // The leech flares aft and the canvas bows between individual bamboo battens.
  function sail(z, y, height, width, angle, courses) {
    const peak = y + height + 0.91
    const mast = [0, peak, z]
    spar([0, 1, z], mast, 0.121, wood, 0.054, 7)
    spar([0, peak - 0.35, z], [0, peak + 0.45, z], 0.06, trim, 0.042)
    pennant(face, peak + 0.36, z, width * 0.32)
    spar([0, peak - 0.51, z], [-1.23, 1.36, z - 0.69], 0.014, rope, 0.014, 3)
    const point = (u, v, bulge = 0) => {
      const span = width * ((u - 0.11) * (0.84 + 0.18 * sin(v * PI)) + 0.076 * v)
      const bend = width * (0.026 + 0.074 * sin(PI * u) + bulge)
      return [
        span * sin(angle) + bend * cos(angle),
        y + v * height + (0.48 + v * 0.74) * u - width * 0.1 * v,
        z - span * cos(angle) + bend * sin(angle)
      ]
    }
    const strips = 5
    for (let j = 0; j <= courses; ++j) {
      const v = j / courses
      const batten = j === 0 || j === courses ? 0.043 : 0.021
      for (let k = 0; k < strips; ++k) {
        const a = k / strips,
          b = (k + 1) / strips
        const p = point(a, v),
          q = point(b, v)
        spar(p, q, batten, 0x945025, batten, 4)
        if (j === courses) continue
        const w = v + 0.5 / courses,
          t = v + 1 / courses
        const r = point(a, w, 0.023),
          s = point(b, w, 0.023)
        const color = (j + k) % 5 === 0 ? 0xffe8b4 : 0xffefc8
        face(p, q, s, r, color)
        face(r, s, point(b, t), point(a, t), color, 0.95)
      }
      if (j) {
        for (const u of [0, 1]) spar(point(u, v), point(u, v - 1 / courses), 0.028, trim, 0.028, 4)
      }
      if (j % 3 === 0) spar(point(1, v), [-0.69, 1.53, z - 3.71], 0.012, rope, 0.012, 3)
    }
    spar([0, peak + 0.11, z], point(1, 1), 0.017, rope, 0.017, 3)
    spar([0, peak + 0.11, z], point(0, 1), 0.017, rope, 0.017, 3)
  }
  sail(0.53, 2.63, 10.42, 5.08, 0.54, 12)
  sail(4.47, 2.04, 7.02, 3.22, 0.74, 9)
  spar([0, 13.9, 0.53], [-0.23, 2.26, 6.47], 0.018, rope, 0.018, 4)
  spar([0, 13.9, 0.53], [0, 2.23, -6.38], 0.018, rope, 0.018, 4)
  return finish('太湖帆影')
}

export function buildFerry() {
  const { face, box, spar, finish } = parts()
  const white = 0xfffef2,
    steel = 0xdae7ea,
    navy = 0x12466b,
    blue = 0x127fa3
  const glass = 0x204054,
    glint = 0x4b7c8a,
    teak = 0xbb865b,
    orange = 0xf24a1f
  const lines = [
    [-13.5, 2.48, 0.03, 0.58],
    [-13.18, 2.92, 0.02, 0.35],
    [-12.26, 3.31, 0.01, 0.26],
    [-10.31, 3.46, 0, 0.16],
    [6.38, 3.46, 0, -0.16],
    [8.81, 3.35, 0.03, -0.45],
    [10.66, 2.92, 0.135, -0.85],
    [12.17, 2.06, 0.25, -1.2],
    [13.11, 0.97, 0.41, -1.53],
    [13.5, 0.11, 0.47, -1.7]
  ]
  hull(
    face,
    lines,
    [
      [-1.2, 0.74],
      [0.18, 0.93, navy],
      [0.31, 0.945, blue],
      [0.69, 1, white],
      [0.86, 1.02, navy],
      [0.96, 1, blue],
      [1.29, 1, white],
      [1.34, 1.012, steel]
    ],
    teak
  )

  // Loft cabin sections with canted wraparound glazing and narrow mullions.
  function cabin(y, z0, z1, w, lean, count) {
    const station = (h) => {
      const tip = z1 + (lean * h) / 2.28
      return [
        [-w + 0.42, y + h, z0],
        [-w, y + h, z0 + 0.42],
        [-w, y + h, z1 - 1.24],
        [-w + 0.84, y + h, tip],
        [w - 0.84, y + h, tip],
        [w, y + h, z1 - 1.24],
        [w, y + h, z0 + 0.42],
        [w - 0.42, y + h, z0]
      ]
    }
    const bands = [
      [0, white],
      [0.48, steel],
      [0.65, blue],
      [0.81, white],
      [1.78, glass],
      [2.04, glint],
      [2.16, navy],
      [2.28, white]
    ]
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      const n = i === 1 || i === 5 ? count : i === 3 || i === 7 ? 4 : 1
      for (let k = 1; k < bands.length; k++) {
        const low = station(bands[k - 1][0]),
          high = station(bands[k][0])
        face(low[i], low[j], high[j], high[i], bands[k][1])
      }
      const s = station(0.79),
        t = station(2.07)
      for (let k = 0; k < n; k++)
        spar(lerp(s[i], s[j], k / n), lerp(t[i], t[j], k / n), 0.078, white, 0.078, 4)
    }
  }
  cabin(1.335, -10.24, 9.12, 2.65, -0.36, 13)
  box(0, 3.678, -1.44, 6.64, 0.16, 20.84, navy)
  box(0, 3.84, -1.44, 6.73, 0.229, 20.91, white)
  box(0, 3.963, -1.44, 6.49, 0.061, 20.69, teak)
  cabin(3.99, 4.28, 8.16, 2.35, 0.37, 3)
  box(0, 6.294, 6.49, 5.46, 0.197, 4.86, white)
  box(0, 6.387, 6.49, 5.52, 0.087, 4.92, blue)

  // Open observation deck, bench seats and awning with narrow fascia.
  for (const t of sides) {
    for (let k = 0; k < 8; k++) {
      const z = -7.46 + 1.41 * k
      box(t * 1.58, 4.17, z, 1.37, 0.37, 0.36, steel)
      box(t * 1.58, 4.41, z, 1.71, 0.13, 0.59, blue)
      box(t * 1.58, 4.64, z - 0.24, 1.68, 0.45, 0.13, blue)
      box(t * 1.58, 4.85, z - 0.24, 1.72, 0.066, 0.16, white)
    }
    for (let k = 0; k <= 4; k++) box(t * 2.61, 5.075, -7.72 + 2.87 * k, 0.11, 2.21, 0.135, white)
  }
  box(0, 6.16, -2.09, 5.89, 0.104, 12.96, blue)
  box(0, 6.245, -2.09, 5.93, 0.094, 13, steel)
  box(0, 6.322, -2.09, 5.71, 0.08, 12.86, white)
  for (const z of [-6.28, -4.94, -3.6]) {
    box(0, 6.41, z, 1.4, 0.13, 0.79, steel)
    box(0, 6.48, z, 1.03, 0.04, 0.58, glint)
  }
  // Railing sections share the end post of the preceding section.
  function guard(a, b, n, post = true) {
    for (let j = post ? 0 : 1; j <= n; j++) {
      const [x, y, z] = lerp(a, b, j / n)
      spar([x, y, z], [x, y + 1.01, z], 0.036, steel, 0.036, 4)
    }
    for (const [height, radius, color] of [
      [0.48, 0.022, steel],
      [1, 0.056, white]
    ])
      spar([a[0], a[1] + height, a[2]], [b[0], b[1] + height, b[2]], radius, color, radius, 4)
  }
  for (const t of sides) {
    for (let i = 1; i < lines.length; i++) {
      const point = (k) => [t * lines[k][1] * 0.977, 1.33 + lines[k][2], lines[k][0]]
      guard(point(i - 1), point(i), Math.ceil((lines[i][0] - lines[i - 1][0]) / 1.51), i === 1)
    }
    guard([t * 3.2, 3.99, -11.64], [t * 3.2, 3.99, 8.73], 15)
    for (const z of [-10.68, -2.76, 6.48]) {
      const p = (a) => [t * 3.295, 4.48 + 0.374 * cos(a), z + 0.374 * sin(a)]
      for (let k = 0; k < 16; k++)
        spar(p((k * PI) / 8), p(((k + 1) * PI) / 8), 0.095, k % 4 === 0 ? white : orange, 0.095, 5)
    }
    box(t * 2.48, 6.54, 7.54, 0.24, 0.211, 0.32, t === 1 ? orange : 0x26a078)
  }
  for (const z of [-11.64, 8.73]) guard([-3.2, 3.99, z], [3.2, 3.99, z], 6, false)
  guard([-2.4, 1.35, -13.5], [2.4, 1.35, -13.5], 5, false)
  spar([0, 6.39, 5.34], [0, 8.32, 5.04], 0.19, white, 0.086, 7)
  spar([-1.14, 7.83, 5.119], [1.14, 7.83, 5.119], 0.074, steel)
  box(0, 8.36, 5.04, 1.07, 0.21, 0.34, white)
  spar([0, 3.99, -11.5], [0, 6.89, -12.06], 0.056, white)
  pennant(face, 6.88, -12.06, 1.23)
  return finish('太湖游船')
}
