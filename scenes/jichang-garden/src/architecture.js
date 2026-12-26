// A timber framing system in metres. +Z faces out from the principal bay.
// Every member of one building is batched before sending it to the GPU.
import { Batch } from '../../../shared/batch.js'
import { V, PI, cos, sin, abs, hypot, lerp, atan2 } from '../../../shared/math.js'

export const wood = 0x492720,
  lacquer = 0x703b27,
  dark = 0x2b2424,
  tile = 0x33373c
export const plaster = 0xe9e4d5,
  sill = 0xc4bbae,
  stone = 0x94928a,
  brass = 0xc9975c
const squint = 0x332921,
  lichen = 0x748173
export function frame(b, x = 0, y = 0, z = 0, yaw = 0) {
  const s = sin(yaw),
    c = cos(yaw)
  const p = (u, v, w) => [x + c * u + s * w, y + v, z + c * w - s * u]
  const cub = (u, v, w, l, h, d, col) => b.block(...p(u, v, w), l, h, d, yaw, col)
  const rod = (a, q, r, color, r1 = r, n = 7, cap = true) =>
    b.tube(V(...p(...a)), V(...p(...q)), r, r1, color, n, cap)
  const face = (a, q, r, s, col, f = 1) => b.face(p(...a), p(...q), p(...r), s ? p(...s) : null, col, f)
  const panel = (u, v, w, l, h, col) =>
    face([u - l / 2, v, w], [u + l / 2, v, w], [u + l / 2, v + h, w], [u - l / 2, v + h, w], col)
  const turn = (a, dx = 0, dy = 0, dz = 0) => frame(b, ...p(dx, dy, dz), yaw + a)
  return { b, p, cub, rod, face, panel, turn, yaw }
}

export function span(b, a, q, y = 0) {
  const dx = q[0] - a[0],
    dz = q[1] - a[1],
    l = hypot(dx, dz)
  return [frame(b, (a[0] + q[0]) / 2, y, (a[1] + q[1]) / 2, -atan2(dz, dx)), l]
}

// A roof slope is a strip between two horizontal lines; the two may have
// different lengths. Tile rolls converge to the hip, with a subtle blue glint.
function slope(f, w, d, W, D, y, h, lift, detail = true) {
  const nx = 2 * Math.ceil((2 * w) / (detail ? 0.165 : 0.245))
  const rows = detail ? 7 : 4
  const p = (u, t, dy = 0) => {
    const g = abs(u) ** 6
    const corner = lift * (0.14 * u * u + 0.86 * g) * (1 - t) ** 2
    const rise = h * (t * 0.38 + t * t * 0.62)
    return [lerp(w, W, t) * u, y + rise + corner + dy, lerp(d, D, t)]
  }
  const b = f.b
  for (let j = 0; j <= rows; j++) {
    const last = !W && j === rows
    for (let i = last ? 1 : 0; i <= nx; i++) {
      const t = j / rows
      const v = b.point(
        f.p(...p((i * 2) / nx - 1, t, i % 2 ? 0.038 * (1 - t) : 0)),
        i % 2 ? 0x596064 : 0x2d343b,
        0.93 + 0.095 * sin(51.21 * Math.floor(i * 0.5)) - 0.24 * t ** 5
      )
      if (!i || !j) continue
      const k = v - nx - (last ? 1 : 2)
      b.idx.push(k, k + 1, v)
      if (!last) b.idx.push(k, v, v - 1)
    }
  }
  const n = detail ? 16 : 10
  for (let j = 0; j < n; j++) {
    const a = (j * 2) / n - 1,
      c = ((j + 1) * 2) / n - 1
    const edge = (t) => p(t, 0, -0.23)
    f.face(edge(a), edge(c), p(c, 0, -0.085), p(a, 0, -0.085), wood)
    f.face(p(a, 0, -0.085), p(c, 0, -0.085), p(c, 0, 0.02), p(a, 0, 0.02), tile)
    for (let i = 0; i < 3; i++) {
      const t = i / 3,
        u = (i + 1) / 3
      if (!W && i === 2) f.face(p(a, t, -0.23), p(a, u, -0.23), p(c, t, -0.23), null, dark)
      else f.face(p(a, t, -0.23), p(a, u, -0.23), p(c, u, -0.23), p(c, t, -0.23), dark)
    }
  }
  if (detail)
    for (let i = 0; i < nx; i += 2) {
      const u = ((i + 1) * 2) / nx - 1
      const [x, v, z] = p(u, 0)
      f.rod([x, v - 0.046, z - 0.02], [x, v - 0.046, z + 0.041], 0.056, 0x555651, 0.047, 6)
    }
  return p
}

// Swept corner ridges and arched roll-roof returns on the gable walls.
export function roof(f, w, d, y, h, lift = 0.63, detail = true) {
  const ridge = Math.max(0.1, w - d * 0.68)
  for (let i = 0; i < 4; i++) {
    const g = f.turn((i * PI) / 2),
      side = i % 2
    const p = side
      ? slope(g, d, w, 0, ridge, y, h, lift, detail)
      : slope(g, w, d, ridge, 0, y, h, lift, detail)
    const n = detail ? 8 : 5
    for (let k = 0; k < n; k++) {
      g.rod(p(1, k / n, 0.063), p(1, (k + 1) / n, 0.063), 0.097, tile, 0.098, 6, false)
      if (detail) g.rod(p(1, k / n, 0.133), p(1, (k + 1) / n, 0.133), 0.04, lichen, 0.041, 5, false)
    }
    const [x, v, z] = p(1, 0)
    g.rod([x - 0.05, v + 0.02, z - 0.05], [x + 0.24, v + 0.34, z + 0.23], 0.117, tile, 0.067, 6)
    g.rod([x + 0.24, v + 0.34, z + 0.23], [x + 0.23, v + 0.5, z + 0.25], 0.068, tile, 0.025, 6)
    if (side && detail) {
      const l = 0.65 * d
      for (const s of [-1, 1]) {
        for (let a = 0; a < 7; a++) {
          const q = (t) => [s * t * l, y + h + 0.08 - h * 0.55 * (1 - cos((t * PI) / 2)), ridge + d * 0.21]
          const A = q(a / 7),
            B = q((a + 1) / 7)
          g.face(A, B, [B[0], y + h * 0.27, B[2]], [A[0], y + h * 0.27, A[2]], tile)
          g.rod(A, B, 0.069, 0x696a64)
        }
      }
    }
  }
  f.cub(0, y + h - 0.024, 0, ridge * 2 + 0.16, 0.191, 0.269, tile)
  f.cub(0, y + h + 0.158, 0, ridge * 2 + 0.14, 0.044, 0.181, 0x777a74)
}

function bracket(f, x, y, z) {
  f.cub(x, y - 0.18, z, 0.53, 0.177, 0.394, wood)
  f.cub(x, y - 0.29, z, 0.349, 0.148, 0.324, lacquer)
  for (const s of [-1, 1]) {
    f.rod([x + s * 0.071, y - 0.53, z], [x + s * 0.63, y - 0.133, z], 0.059, wood, 0.079, 5)
    f.cub(x + s * 0.37, y - 0.286, z, 0.53, 0.067, 0.131, wood)
  }
}
function columns(f, w, d, y, h, n = 3) {
  for (let i = 0; i <= n; i++) {
    const x = w * ((2 * i) / n - 1)
    f.rod([x, y, d], [x, y + h, d], 0.126, wood, 0.113, 10)
    f.rod([x, y, d], [x, y + 0.171, d], 0.166, stone, 0.144, 8)
    bracket(f, x, y + h, d)
  }
  f.cub(0, y + h - 0.122, d, w * 2 + 0.36, 0.201, 0.244, wood)
  f.cub(0, y + h + 0.06, d, w * 2 + 0.4, 0.105, 0.294, lacquer)
}

export function seat(f, width, y, z) {
  // Curved backrests, a projecting sill and a pierced balustrade.
  const n = Math.ceil(width / 0.233)
  f.cub(0, y + 0.34, z - 0.18, width, 0.109, 0.437, lacquer)
  f.cub(0, y + 0.108, z, width, 0.074, 0.081, wood)
  f.cub(0, y + 0.216, z, width, 0.052, 0.079, wood)
  for (let i = 0; i <= n; i++) {
    const x = width * (i / n - 0.5)
    f.cub(x, y, z, 0.073, 0.39, 0.074, wood)
    f.rod([x, y + 0.43, z], [x, y + 0.695, z + 0.095], 0.03, wood, 0.033, 5, false)
    f.rod([x, y + 0.695, z + 0.095], [x, y + 0.917, z + 0.106], 0.033, wood, 0.031, 5, false)
  }
  f.cub(0, y + 0.544, z + 0.064, width, 0.058, 0.073, wood)
  f.cub(0, y + 0.89, z + 0.1, width, 0.079, 0.114, lacquer)
  f.rod([-width / 2, y + 0.98, z + 0.099], [width / 2, y + 0.98, z + 0.099], 0.053, wood, 0.053, 8)
}

export function screen(f, x, y, z, w, h, door = false) {
  const bottom = y + (door ? 0.09 : 0.43),
    hh = h - (bottom - y)
  const n = Math.max(2, Math.round(w / 0.51))
  f.cub(x, bottom, z, w, hh, 0.077, wood)
  for (let i = 0; i < n; i++) {
    const a = x - w / 2 + (w * (i + 0.5)) / n,
      d = w / n - 0.061
    f.panel(a, bottom + 0.08, z + 0.052, d, 0.483, lacquer)
    f.panel(a, bottom + 0.114, z + 0.058, d - 0.074, 0.415, squint)
    f.panel(a, bottom + 0.65, z + 0.051, d, hh - 0.742, door ? 0x2f3537 : 0x675040)
    f.panel(a, bottom + 0.67, z + 0.063, 0.031, hh - 0.742, wood)
    for (const s of [-1, 1]) {
      f.panel(a + s * d * 0.307, bottom + 0.704, z + 0.065, 0.024, hh - 0.864, wood)
    }
    for (const v of [0.788, 0.913, hh - 0.43, hh - 0.296]) f.panel(a, bottom + v, z + 0.076, d, 0.037, wood)
  }
  f.cub(x, bottom - 0.08, z, w + 0.16, 0.127, 0.162, wood)
  f.cub(x, bottom + hh - 0.018, z, w + 0.18, 0.118, 0.162, wood)
}

export function pavilion(small = false) {
  const b = new Batch(),
    f = frame(b)
  const w = small ? 1.901 : 2.225,
    d = small ? 1.625 : 1.915
  const y = 0.913,
    h = small ? 2.86 : 3.14
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const x = i * (w + 0.106),
        z = j * (d + 0.088)
      f.cub(x, -0.32, z, 0.242, 1.09, 0.294, stone)
      f.cub(x, 0.535, z, 0.392, 0.165, 0.384, sill)
    }
  for (const s of [-1, 1]) f.cub(0, 0.481, s * d, w * 2 + 0.62, 0.229, 0.287, stone)
  f.cub(0, 0.68, 0, w * 2 + 0.82, 0.241, d * 2 + 0.854, sill)
  f.cub(0, 0.623, 0, w * 2 + 0.716, 0.081, d * 2 + 0.724, stone)
  for (let i = 0; i < 10; i++)
    f.cub(
      (i - 4.5) * w * 0.2,
      y + 0.008,
      0,
      w * 0.199,
      0.023,
      d * 2 + 0.27,
      i % 3 === 0 ? 0x94867b : 0x9e9385
    )
  for (let i = 0; i < 4; i++) {
    const g = f.turn((i * PI) / 2),
      a = i % 2 ? d : w,
      depth = i % 2 ? w : d
    columns(g, a, depth, y, h, 1)
    g.cub(0, y + h - 0.27, depth, 2 * a, 0.112, 0.143, wood)
    const n = Math.ceil(a * 7)
    for (let j = 0; j < n; j++)
      g.cub(a * (((j + 0.5) * 2) / n - 1), y + h - 0.265, depth, 0.031, 0.167, 0.062, wood)
    if (i !== 2) seat(g, 2 * a - 0.124, y + 0.03, depth)
  }
  for (const s of [-1, 1]) {
    const center = (w + 0.87) * 0.5 * s
    f.cub(center, y, -d, w - 0.88, h - 0.12, 0.19, plaster)
    screen(f, center, y + 0.08, -d + 0.09, w - 1.13, h - 0.57)
    f.cub(0.89 * s, y, -d, 0.131, h, 0.179, wood)
    f.cub(0, y + h + 0.12, s * 0.746, 2 * w + 0.36, 0.174, 0.213, wood)
  }
  f.cub(0, y + h - 0.5, -d, 1.84, 0.462, 0.224, wood)
  f.cub(0, y + h - 0.517, d + 0.095, 1.67, 0.442, 0.149, dark)
  f.panel(0, y + h - 0.465, d + 0.173, 1.566, 0.344, small ? 0xd8bc85 : 0x92613a)
  for (let i = -6; i <= 6; i++) f.cub(0.363 * i, y + h + 0.184, 0, 0.069, 0.119, d * 2 + 0.99, wood)
  roof(f, w + 1.021, d + 1.031, y + h + 0.311, small ? 1.34 : 1.61, 0.83)
  return b
}

export function sevenStarBridge() {
  const b = new Batch(),
    f = frame(b),
    l = 22.87,
    n = 7,
    step = l / n,
    y = 0.77
  for (let i = 0; i <= n; i++) {
    const x = -l / 2 + i * step
    f.cub(x, -0.24, 0, 0.461, 0.633, 2.27, 0x7e8076)
    f.cub(x, 0.29, 0, 0.544, 0.26, 2.036, 0x9e9383)
    if (i < n) {
      f.cub(x + step / 2, 0.467, 0, step - 0.028, 0.303, 1.513, i % 2 ? 0xbfb199 : 0xcdbda5)
      for (let k = 0; k < 3; k++)
        f.cub(x + step / 2, 0.765, (k - 1) * 0.481, step - 0.031, 0.013, 0.477, k === 1 ? 0xcdbfa8 : 0xbbb09b)
    }
    for (const s of [-1, 1]) {
      f.cub(x, 0.342, 0.801 * s, 0.167, 1.308, 0.174, 0x765137)
      f.cub(x, 1.649, 0.801 * s, 0.189, 0.053, 0.188, 0x826148)
      f.cub(x, 0.374, 0.801 * s, 0.213, 0.28, 0.204, stone)
      if (i < n)
        for (const h of [0.21, 0.64])
          f.rod([x, y + h, 0.804 * s], [x + step, y + h, 0.804 * s], 0.035, 0x613922, 0.035, 8)
    }
  }
  return b
}

export function hall(f, w, d, y, h, two = false) {
  f.cub(0, 0.26, 0, w + 0.96, y - 0.24, d + 1.2, stone)
  f.cub(0, y - 0.18, 0, w + 1.12, 0.184, d + 1.36, sill)
  for (let i = 0; i < (two ? 2 : 1); i++) {
    const base = y + i * (h + 0.74),
      depth = d / 2 - i * 0.68,
      width = w / 2 - i * 0.72
    f.cub(0, base - 0.011, -0.555, width * 2 - 0.435, h + 0.155, depth * 2 - 0.889, plaster)
    for (const s of [0, 1]) {
      const g = f.turn(s * PI)
      columns(g, width, depth, base, h, 3)
      for (let j = -1; j <= 1; j++) {
        const x = width * 0.655 * j
        screen(g, x, base + 0.06, depth - (s === 0 ? 0.907 : -0.147), width * 0.591, h - 0.292, j === 0)
      }
      if (i === 1) seat(g, width * 2 - 0.22, base, depth)
    }
    f.cub(0, base - 0.05, 0, width * 2 + 0.68, 0.109, depth * 2 + 0.33, sill)
    roof(f, width + 0.994, depth + 0.927, base + h + 0.204, two && i === 0 ? 1.12 : 2.24, 0.77, false)
  }
}

export function yupan(f) {
  const r = 2.117,
    w = r * Math.tan(PI / 6)
  for (let i = 0; i < 6; i++) {
    const g = f.turn((i * PI) / 3)
    g.face([-w, 0.93, r], [w, 0.93, r], [0, 0.93, 0], null, sill)
    g.panel(0, -0.13, r, 2 * w, 1.055, stone)
    g.rod([w, 0.92, r], [w, 4.06, r], 0.102, wood, 0.098, 8)
    g.cub(0, 3.793, r, w * 2 + 0.069, 0.287, 0.19, wood)
    if (i === 5) g.cub(0, 3.57, r, 1.218, 0.421, 0.247, dark)
    g.cub(0, 3.726, r, 2 * w + 0.01, 0.051, 0.215, lacquer)
    bracket(g, w, 4.022, r)
    if (i !== 0 && i !== 3) seat(g, w * 2 - 0.16, 0.945, r)
    const p = slope(g, 3.095 * Math.tan(PI / 6), 3.095, 0, 0, 4.093, 2.321, 0.67)
    for (let j = 0; j < 7; j++) g.rod(p(1, j / 7, 0.03), p(1, (j + 1) / 7, 0.03), 0.079, tile)
  }
  f.rod([0, 6.29, 0], [0, 6.817, 0], 0.305, tile, 0.081, 9)
  f.rod([0, 6.71, 0], [0, 7.06, 0], 0.153, tile, 0.01, 9)
  f.rod([0, 0.929, 0], [0, 1.68, 0], 0.242, stone, 0.189, 10)
  f.rod([0, 1.621, 0], [0, 1.757, 0], 0.691, sill, 0.69, 16)
  for (let i = 0; i < 4; i++) {
    const g = f.turn((i * PI) / 2)
    g.rod([0, 0.92, 1.2], [0, 1.353, 1.2], 0.17, stone, 0.21, 9)
    g.rod([0, 1.348, 1.2], [0, 1.413, 1.2], 0.26, sill, 0.266, 10)
  }
}

export function pagoda() {
  const b = new Batch(),
    f = frame(b)
  for (let i = 0; i < 7; i++) {
    const r = 4.56 - i * 0.305,
      h = i * 4.44,
      w = r * Math.tan(PI / 8)
    for (let j = 0; j < 8; j++) {
      const g = f.turn((j * PI) / 4),
        red = 0xb84229
      g.panel(0, h, r, w * 2, 4.58, 0xe3b483)
      const door = w * 0.421
      g.panel(0, h + 0.3, r + 0.048, door * 2, 2.164, 0x3d2823)
      for (let t = 0; t < 7; t++) {
        const p = (k) => [door * cos((k * PI) / 7), h + 2.464 + door * sin((k * PI) / 7), r + 0.048]
        g.face([0, h + 2.464, r + 0.048], p(t), p(t + 1), null, 0x3d2823)
      }
      g.cub(w, h, r, 0.305, 3.4, 0.246, red)
      g.cub(0, h + 3.13, r, w * 2 + 0.28, 0.399, 0.329, red)
      g.cub(0, h, r, w * 2 + 0.288, 0.198, 1.62, red)
      g.cub(0, h + 0.81, r + 0.63, (r + 0.63) * 0.84, 0.157, 0.173, red)
      for (let k = -2; k <= 2; k++) g.cub(k * w * 0.43, h, r + 0.628, 0.135, 0.897, 0.124, red)
      slope(
        g,
        (r + 1.465) * Math.tan(PI / 8),
        r + 1.465,
        i === 6 ? 0 : w * 0.83,
        i === 6 ? 0 : r * 0.83,
        h + 3.61,
        i === 6 ? 2.87 : 1.045,
        0.78,
        false
      )
    }
  }
  f.rod([0, 32.78, 0], [0, 38.2, 0], 0.665, brass, 0.033, 10)
  for (const y of [33.462, 34.299, 35.811, 36.872]) {
    const r = (38.22 - y) * 0.175
    f.rod([0, y, 0], [0, y + 0.214, 0], r, r > 0.44 ? brass : 0x94734a, r * 1.381, 10)
    f.rod([0, y + 0.214, 0], [0, y + 0.642, 0], r * 1.381, brass, 0.34 * r, 10)
  }
  // Publicly reported total height, including the finial.
  for (let i = 0; i < b.p.length; i++) b.p[i] *= 31.29 / 38.2
  return b
}
