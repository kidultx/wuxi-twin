import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { V, sin, cos, PI, TAU, lerp } from '../../../shared/math.js'

// Local X runs along a facade. Local +Z points out from the building.
export class Frame {
  constructor(b, x = 0, y = 0, z = 0, angle = 0) {
    this.b = b
    this.x = x
    this.y = y
    this.z = z
    this.a = angle
    this.c = cos(angle)
    this.s = sin(angle)
  }
  p(x, y, z) {
    return [this.x + x * this.c + z * this.s, this.y + y, this.z + z * this.c - x * this.s]
  }
  shift(x, y, z, angle = 0) {
    return new Frame(this.b, ...this.p(x, y, z), this.a + angle)
  }
  quad(a, b, c, d, col, f = 1) {
    this.b.face(this.p(...a), this.p(...b), this.p(...c), d && this.p(...d), col, f)
  }
  box(x, y, z, w, h, d, color, yaw = 0) {
    this.b.block(...this.p(x, y, z), w, h, d, this.a + yaw, color)
  }
  rod(a, b, r, color, n = 6, r2 = r, cap = false) {
    this.b.tube(V(...this.p(...a)), V(...this.p(...b)), r, r2, color, n, cap)
  }
  post(x, y, z, r, h, c, n = 10) {
    this.rod([x, y, z], [x, y + h, z], r, c, n, r, true)
  }
  lathe(x, y, z, rings, n = 10) {
    const b = this.b
    let prev
    for (const [height, r, color] of rings) {
      const start = b.p.length / 3
      for (let j = 0; j < n; j++) {
        let ang = (TAU * j) / n
        b.point(this.p(x + r * sin(ang), y + height, z + r * cos(ang)), color)
        if (prev != null) {
          let k = (j + 1) % n
          b.idx.push(prev + j, prev + k, start + k, start + k, start + j, prev + j)
        }
      }
      prev = start
    }
  }
}

const charcoal = 0x353846,
  tile = 0x55616a,
  ceramic = 0x8b8a79,
  cedar = 0x9e4c26,
  brass = 0xf5bf65
const pair = [-1, 1]

// Roofs are constructed in bands. Each upper strip narrows toward the ridge.
// The crossfall is concave while the tile rows rise at the corners.
export function roof(f, l, y, w, d, rise, ridge, detail = 0, roofColor = tile) {
  const fine = detail === 2
  const up = Math.min(0.78, d * 0.122)
  const thickness = detail === 2 ? 0.22 : detail ? 0.17 : 0.14
  for (let side = 0; side < 4; side++) {
    const g = f.shift(0, y, 0, (side * PI) / 2),
      gl = l?.shift(0, y, 0, (side * PI) / 2)
    const W = side % 2 ? d : w,
      D = side % 2 ? w : d
    const point = (k, t) => {
      const half = lerp(W, side % 2 ? 0 : ridge, t)
      const z = lerp(D, side % 2 ? ridge : 0, t)
      const curl = Math.abs(k) ** 3.3 * up * (1 - t) ** 1.35
      return [k * half, rise * (0.42 * t + 0.58 * t * t) + curl, z]
    }
    const segs = fine ? 16 : detail ? 6 : 4,
      rows = fine ? 7 : detail ? 3 : 2
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * 2 - 1,
        b = ((i + 1) / segs) * 2 - 1,
        u = point(a, 0),
        v = point(b, 0)
      const low = (p) => [p[0], p[1] - thickness, p[2]]
      g.quad(low(u), low(v), v, u, detail ? charcoal : 0x4d3c32)
      for (let j = 0; j < rows; j++) {
        let p = point(a, j / rows),
          q = point(b, j / rows),
          r = point(b, (j + 1) / rows),
          s = point(a, (j + 1) / rows)
        g.quad(p, q, r, r[0] === s[0] && r[2] === s[2] ? null : s, roofColor, 0.99 - j * 0.025)
        if (detail) g.quad(low(q), low(p), low(s), r[0] === s[0] && r[2] === s[2] ? null : low(r), 0x744225)
      }

      if (gl) {
        gl.rod(
          [u[0], u[1] - thickness * 0.54, u[2] + 0.015],
          [v[0], v[1] - thickness * 0.54, v[2] + 0.015],
          fine ? 0.034 : 0.024,
          0xffaf43,
          4
        )
      }
    }
    const corner = (t) => {
      const p = point(1, t)
      p[1] += 0.06
      return p
    }
    for (let k = 0; k < rows; k++)
      g.rod(corner(k / rows), corner((k + 1) / rows), fine ? 0.142 : 0.11, 0x40454c, 6)
    const edge = point(1, 0)
    g.rod(
      [W - 0.2, edge[1] + 0.06, D - 0.2],
      [W + 0.13, edge[1] + 0.21, D + 0.13],
      0.14,
      charcoal,
      6,
      0.093,
      true
    )
    if (!detail) continue
    const tiles = Math.round(W * (fine ? 8.9 : 2.8))
    for (let i = 0; i < tiles; i++) {
      const k = ((i + 0.5) / tiles) * 2 - 1,
        p = point(k, 0),
        r = point(k, 0.45)
      if (fine) {
        for (let j = 0; j < 4; j++) {
          const s = point(k, j / 4),
            t = point(k, (j + 1) / 4)
          g.rod(s, t, 0.052, 0x6b7578, 5, 0.048)
        }
        g.rod(
          [p[0], p[1] - 0.022, p[2] - 0.06],
          [p[0], p[1] - 0.022, p[2] + 0.07],
          0.067,
          0x797e79,
          8,
          0.064,
          true
        )
      }
      if (!fine || i % 2 === 0)
        g.rod(
          [p[0], p[1] - thickness - 0.045, D - 0.095],
          [r[0], r[1] - thickness - 0.1, r[2]],
          fine ? 0.064 : 0.059,
          0xbe8051,
          4,
          undefined,
          true
        )
    }
    if (fine) {
      g.post(W, edge[1] + 0.18, D, 0.066, 0.18, brass, 8)
      const bx = W - 0.16,
        bz = D - 0.16,
        h = edge[1] - 0.18
      g.post(bx, h - 0.31, bz, 0.018, 0.36, brass, 5)
      g.lathe(
        bx,
        h - 0.52,
        bz,
        [
          [0, 0.11, brass],
          [0.035, 0.115, brass],
          [0.12, 0.079, 0xd88c3c],
          [0.18, 0.073, brass],
          [0.24, 0.01, brass]
        ],
        9
      )
      g.post(bx, h - 0.67, bz, 0.012, 0.2, brass, 4)
      g.quad([bx - 0.049, h - 0.67, bz], [bx, h - 0.83, bz], [bx + 0.049, h - 0.67, bz], null, brass)
    }
  }
  if (ridge > 0.001) {
    f.rod(
      [-ridge - 0.14, y + rise + 0.07, 0],
      [ridge + 0.14, y + rise + 0.07, 0],
      0.15,
      charcoal,
      8,
      0.15,
      true
    )
    for (let s of pair)
      f.rod(
        [s * (ridge - 0.27), y + rise + 0.09, 0],
        [s * (ridge + 0.13), y + rise + 0.36, 0],
        0.16,
        0x43444a,
        6,
        0.094,
        true
      )
  }
}

export function railing(f, x, y, z, width, n = 8, stone = false, h = 0.76) {
  const c = stone ? 0xcdbda3 : 0x9f4e29,
    bar = stone ? 0xb1a48f : 0xb55225
  for (const yy of [0.15, 0.52, 0.94]) f.box(x, y + yy * h, z, width + 0.15, 0.074, 0.09, bar)
  for (let i = 0; i <= n; i++) {
    const xx = x + width * (i / n - 0.5)
    f.box(xx, y, z, 0.104, h * 1.08, 0.104, c)
    if (i % 2 === 0) {
      f.box(xx, y + h * 1.08, z, 0.132, 0.055, 0.132, stone ? 0xbba883 : brass)
      if (!stone) f.rod([xx, y + h * 1.08, z], [xx, y + h * 1.08 + 0.135, z], 0.077, brass, 8, 0.01, true)
    }
  }
}

function towerFloor(frame, lum, index, y, h, half, eave, next) {
  const base = frame.shift(0, y, 0),
    glow = lum.shift(0, y, 0)
  const ground = index === 0
  const col = 0xa24b20
  for (let side = 0; side < 4; side++) {
    const g = base.shift(0, 0, 0, (side * PI) / 2)
    const b = g.shift(0, 0, half)

    const light = glow.shift(0, 0, 0, (side * PI) / 2).shift(0, 0, half)
    const bay = (2 * half) / 3
    b.box(0, 0, -0.07, 2 * half, h - 0.6, 0.13, 0x713b24)
    for (let i = -1; i <= 1; i++) {
      const x = i * bay,
        low = ground ? 0.32 : 0.29
      b.box(x, low, 0.014, bay - 0.12, h - low - 0.86, 0.1, 0xa76539)
      light.box(
        x,
        low + 0.12,
        0.116,
        bay - 0.28,
        h - low - 1.12,
        0.055,
        ground && i === 0 ? 0x753c1c : 0xffc965
      )
      for (let j = 0; j <= 10; j++) {
        let t = j / 10 - 0.5
        b.box(
          x + t * (bay - 0.28),
          low + 0.1,
          0.169,
          j === 5 || !j || j === 10 ? 0.076 : 0.032,
          h - low - 1.09,
          0.046,
          0x6c3019
        )
      }
      for (let yy of [low + 0.13, h - 1.32, h - 1]) b.box(x, yy, 0.168, bay - 0.22, 0.059, 0.055, 0x5c2b17)
      if (ground && i === 0) for (let s of pair) b.post(x + s * 0.115, 0.92, 0.233, 0.031, 0.32, brass, 6)
    }
    for (let i = 0; i <= 3; i++) {
      let x = (i - 1.5) * bay
      b.post(x, 0, 0.11, 0.166, h - 0.62, col, 12)
      b.post(x, 0, 0.11, 0.226, 0.13, ceramic)
      b.post(x, 0.13, 0.11, 0.187, 0.085, brass)
      for (let j = 0; j < 3; j++) {
        let p = h - 1.02 + j * 0.204
        b.box(x, p, 0.21 + j * 0.14, 0.23, 0.123, 0.53 + j * 0.44, 0x7f3215)
        b.box(x, p + 0.098, 0.41 + j * 0.34, 0.31 + j * 0.42, 0.118, 0.147, j % 2 ? 0xf2a34a : 0xb55d26)
        for (let s of pair)
          b.box(x + s * (0.098 + j * 0.186), p + 0.15, 0.4 + j * 0.34, 0.154, 0.107, 0.154, 0xaf6a34)
      }
      if (!i) {
        for (let j = 0; j < 3; j++)
          b.box(
            x - 0.28 - j * 0.17,
            h - 1 + j * 0.2,
            0.48 + j * 0.22,
            0.17,
            0.16,
            1 + j * 0.45,
            0xa65c2d,
            -PI / 4
          )
      }
    }
    for (let j = 0; j < 3; j++)
      b.box(
        0,
        h - 0.87 + 0.203 * j,
        0.37 + 0.29 * j,
        half * 2 + 0.78 + j * 0.53,
        0.12,
        0.147,
        [0xbe6427, 0xe29b52, 0x88441b][j]
      )
    for (let j = 0; j < 15; j++)
      b.box(((j - 7) * (2 * half + 0.34)) / 14, h - 0.69, 0.65, 0.108, 0.18, 0.33, cedar)
    light.box(0, h - 0.72, 0.46, half * 2 + 0.62, 0.036, 0.086, 0xffbd61)
    light.box(0, 0.014, 0.164, half * 2, 0.056, 0.091, 0xffb250)
    if (!ground) {
      b.box(0, -0.59, 0.176, 2 * half + 0.21, 0.58, 0.23, 0x542513)
      railing(b, 0, -0.06, 0.82, 2 * half + 1.64, 10, false, 0.65)
      b.box(0, -0.219, 0.34, 2 * half + 1.94, 0.14, 1.34, 0x5c301c)
      b.box(0, -0.08, 0.34, 2 * half + 1.99, 0.098, 1.36, 0xbb6c31)
      light.box(0, -0.129, 1.015, 2 * half + 1.97, 0.046, 0.05, 0xffbd58)
    }
  }
  const rise = next - h
  roof(base, glow, h, eave, eave, rise, 0, 2)
}

function pagodaBase(f, gl) {
  for (const [y, height, half, color] of [
    [0, 0.165, 7, 0xb99c78],
    [0.165, 0.123, 6.86, 0xe0c9a4],
    [0.288, 0.193, 6.7, 0xbba87f],
    [0.481, 0.55, 6.57, 0xcfb586],
    [1.031, 0.105, 6.69, 0xe0c19c],
    [1.136, 0.235, 6.61, 0xd4b88b],
    [1.371, 0.129, 6.78, 0xeed6b1]
  ])
    f.box(0, y, 0, half * 2, height, half * 2, color)
  for (let j = 0; j < 4; j++) {
    const b = f.shift(0, 0, 0, (j * PI) / 2),
      l = gl.shift(0, 0, 0, (j * PI) / 2)
    for (let i = 0; i < 10; i++) {
      b.box(0, 0.15 * i, 8.92 - i * 0.274, 3.64, 0.15, 0.28, 0xd5bfa0)
      l.box(0, 0.15 * i + 0.125, 9.064 - i * 0.274, 3.52, 0.015, 0.026, 0xedb061)
    }
    for (let s of pair) {
      for (let i = 0; i < 10; i++) b.box(1.91 * s, 0, 8.92 - i * 0.274, 0.25, 0.27 + 0.15 * i, 0.28, 0xc3aa8e)
      b.rod([s * 1.95, 0.254, 9.03], [s * 1.95, 1.67, 6.43], 0.13, 0xe0caa5, 6)
      for (let i = 0; i < 4; i++) {
        b.box(s * (2.55 + i * 1.13), 0.47, 6.58, 0.13, 0.56, 0.111, 0xbd9e72)
        b.box(s * (2.99 + i * 1.13), 0.58, 6.569, 0.77, 0.36, 0.023, 0xb39b78)
      }
      railing(b, s * 4.2, 1.49, 6.48, 4.62, 6, true)
      l.box(s * 4.51, 1.38, 6.79, 4.48, 0.032, 0.022, 0xffbd56)
    }
  }
}

export function pagoda() {
  const f = new Frame(new Batch()),
    gl = new Frame(new Batch())
  pagodaBase(f, gl)
  const floors = [
    [1.5, 4.05, 4.08, 6.6, 4.7],
    [6.2, 2.89, 3.58, 6.05, 3.61],
    [9.81, 2.72, 3.13, 5.62, 3.49],
    [13.3, 2.66, 2.72, 5.21, 3.38],
    [16.68, 2.67, 2.32, 4.68, 4.6]
  ]
  for (let j = 0; j < floors.length; j++) towerFloor(f, gl, j, ...floors[j])
  // Gilded finial. Heights measured from the top plane of the roof.
  const s = f.shift(0, 21.28, 0),
    l = gl.shift(0, 21.28, 0)
  s.lathe(
    0,
    0,
    0,
    [
      [-0.25, 0.56, brass],
      [0.25, 0.56, brass],
      [0.31, 0.61, 0xc89b46],
      [0.38, 0.51, brass],
      [0.65, 0.3, brass],
      [0.7, 0.62, brass],
      [0.87, 0.69, 0xe0a33e],
      [0.96, 0.32, brass],
      [4.65, 0.11, brass]
    ],
    22
  )
  for (let j = 0; j < 9; j++) {
    let y = 1.25 + j * 0.39,
      r = 0.598 - 0.032 * j
    s.lathe(
      0,
      y,
      0,
      [
        [0, 0.095, brass],
        [0.013, r, 0xc58b38],
        [0.075, r + 0.01, brass],
        [0.135, 0.13, brass]
      ],
      24
    )
    l.lathe(
      0,
      y,
      0,
      [
        [0.058, r + 0.02, 0xf9b948],
        [0.08, r + 0.02, 0xffdf75]
      ],
      24
    )
  }
  s.lathe(
    0,
    4.64,
    0,
    [
      [0, 0.11, brass],
      [0.02, 0.43, brass],
      [0.12, 0.42, brass],
      [0.28, 0.12, brass],
      [1.28, 0.12, brass],
      [1.33, 0.25, brass],
      [1.43, 0.073, brass],
      [1.61, 0.18, brass],
      [1.76, 0.184, brass],
      [2.06, 0.001, brass]
    ],
    20
  )
  for (let j = 0; j < 4; j++) {
    const u = s.shift(0, 0, 0, (j * PI) / 2)
    for (let k = 0; k < 10; k++) {
      const cable = (t) => [0.14 + t * 4.53, 3.97 - 5.12 * t - 1.3 * t * (1 - t), 0.14 + t * 4.53]
      u.rod(cable(k / 10), cable((k + 1) / 10), 0.018, brass, 5)
    }
    for (let i = 0; i < 3; i++) {
      let y = 4.9 + 0.3 * i
      u.quad([0, y, 0.125], [0.128, y + 0.137, 0.185], [0, y + 0.37, 0.27], [-0.128, y + 0.137, 0.185], brass)
    }
  }
  const group = new T.Group()
  group.name = '拈花塔'
  for (const [frame, name, glow] of [
    [f, '木构、瓦顶、金刹', false],
    [gl, '窗棂灯火', true]
  ]) {
    const geometry = frame.b.build()
    geometry.deleteAttribute('uv')
    const col = geometry.attributes.color.array
    for (let i = 0; i < col.length; i++) col[i] = col[i] ** 2.2
    const mesh = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.82 })
    )
    mesh.name = name
    mesh.userData.glow = glow
    group.add(mesh)
  }
  return group
}
