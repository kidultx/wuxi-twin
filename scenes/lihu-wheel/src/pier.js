import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { V, random, PI, TAU, cos, sin, lerp } from '../../../shared/math.js'
import { worldPos as w, AZIMUTH } from './wheel.js'

const ivory = 0xfff4d9,
  bronze = 0x8b6631,
  orange = 0xffb94c,
  mint = 0x50aeaa,
  teal = 0x176f74
const both = [-1, 1],
  rng = random(1022)
const rod = (b, p, q, r, col, n = 5) => b.tube(p, q, r, r, col, n)
function rail(b, p, q, h, tone = ivory, r = 0.038) {
  const n = Math.max(1, Math.round(p.distanceTo(q) / 1.74)),
    up = V(0, h, 0)
  for (const k of [0.48, 1])
    rod(b, p.clone().addScaledVector(up, k), q.clone().addScaledVector(up, k), r * k, tone)
  for (let j = 0; j <= n; j++) {
    const v = p.clone().lerp(q, j / n)
    rod(b, v, v.clone().add(up), r * 1.25, tone)
  }
}
function sign(world, text, color, bg, wid, height, pos, yaw) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 204
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1024, 204)
  ctx.strokeStyle = color
  ctx.lineWidth = 5
  ctx.strokeRect(8, 8, 1008, 188)
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 135px "PingFang SC","Microsoft Yahei",sans-serif'
  const chars = [...text]
  chars.forEach((v, i) => ctx.fillText(v, 512 + ((i - (chars.length - 1) * 0.5) * 858) / chars.length, 108))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const g = new T.PlaneGeometry(wid, height)
  g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(12).fill(1), 3))
  const obj = world.mesh(g, 'SOLID', false)
  obj.material = world.material('SIGN', map)
  obj.position.copy(pos)
  obj.rotation.y = yaw
}

function pier(world, lights) {
  const base = new Batch(),
    b = new Batch(),
    neon = lights.bulbs
  const panel = (x, y, z, width, height, depth, color, batch = b) => {
    const p = w(x, y, z)
    batch.block(p.x, p.y, p.z, width, height, depth, AZIMUTH, color)
  }
  const edge = (a, y) =>
    w(
      3.4 + 25.5 * Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.75,
      y,
      15.27 * Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.75
    )
  for (let i = 0; i < 72; i++) {
    const a = (TAU * i) / 72,
      u = (TAU * (i + 1)) / 72
    for (const [bottom, h, color] of [
      [-0.24, 0.39, 0x596d65],
      [0.39, 1.42, 0xa5987e],
      [1.42, 1.68, 0xe2d4bb]
    ])
      base.face(edge(a, bottom), edge(u, bottom), edge(u, h), edge(a, h), color)
    base.face(edge(u, 1.68), edge(a, 1.68), w(0, 1.68, 0), null, 0xacb3aa)
    if (i < 51 || i > 55) rail(b, edge(a, 1.68), edge(u, 1.68), 0.95, 0x8ea2a2)
    if (i % 4 === 0) lights.lamp(edge(a, 2.68), 0.22, 0xffc982, 1.55)
  }
  panel(0, 1.67, 0, 20, 3.12, 9, teal)
  panel(0, 4.7, 0, 21, 0.31, 9.42, ivory)
  panel(0, 4.99, 0, 21, 0.062, 9.67, 0x859c9e)
  for (const f of both) {
    panel(0, 5.051, f * 1.48, 20.88, 0.017, 0.166, orange)
    for (let i = -9; i <= 9; i += 2) {
      panel(i, 1.68, 4.53, 0.26, 3.04, 0.19, mint)
      panel(i + 0.09, 2.59, 4.52, 1.61, 1.55, 0.06, 0x396576)
      panel(i + 0.09, 3.26, 4.57, 1.61, 0.071, 0.11, 0x7bcac0)
    }
  }
  panel(0, 4.69, 4.716, 21, 0.08, 0.11, 0x76ffe4, neon)
  for (const s of both) {
    for (let i = 0; i <= 4; i++) {
      panel(s * (1.4 + i * 1.9), 5.04, 4.1, 0.142, 3.33, 0.154, teal)
      panel(s * (1.4 + i * 1.9), 5.95, 4.1, 0.16, 0.095, 0.175, orange)
      lights.lamp(w(s * (1.4 + i * 1.9), 8.08, 4.01), 0.15, 0xffebb6, 1.82)
    }
    panel(s * 9.62, 1.66, -3.68, 2.1, 7.34, 2.66, teal)
    for (let j = 0; j < 8; j++) panel(s * 9.62, 1.85 + j * 0.88, -2.33, 2, 0.65, 0.08, mint)
    rail(b, w(1.41 * s, 5.05, 4.16), w(10 * s, 5.05, 4.16), 1.06)
    rail(b, w(10 * s, 5.05, 1.73), w(10 * s, 5.05, 4.16), 1.06)
    // Stairways descending to the outer platform.
    for (let j = 0; j < 19; j++) {
      const y = 4.87 - 0.176 * j
      panel(s * (1.72 + j * 0.37), y, 5.96, 0.39, 0.176, 2.4, 0xd6d6c1)
    }
    for (const z of [4.82, 7.11]) rail(b, w(1.72 * s, 5.04, z), w(8.42 * s, 1.87, z), 1, teal, 0.054)
  }
  panel(0, 4.85, 5.91, 3.72, 0.192, 2.6, ivory)
  rail(b, w(-1.72, 5.04, 7.12), w(1.72, 5.04, 7.12), 1.06)
  for (const x of [-8, 8]) panel(x, 5.07, -4.08, 0.22, 3.45, 0.22, teal)
  for (const z of [3.01, -3.01]) {
    panel(0, 8.21, z, 19, 0.23, 3.42, mint)
    panel(0, 8.38, z, 19.45, 0.13, 3.58, teal)
    panel(0, 8.23, z + Math.sign(z) * 1.762, 19.38, 0.058, 0.09, 0x6dffd5, neon)
  }
  // Shallow standing-seam roof with alternating skylights.
  for (let j = -9; j <= 9; j++) for (const s of both) panel(j, 8.47, s * 2.9, 0.061, 0.121, 3.76, 0x8be0c9)
  sign(world, '太湖之星', '#ffeea2', '#146c76', 6.05, 1.21, w(0, 8.65, 4.91), AZIMUTH)
  const A = V(4, 1.68, -12),
    B = V(4, 1.68, -36)
  b.block(4, 1.54, -24, 10, 0.151, 24, 0, 0xc7c0a2)
  for (const s of both)
    rail(b, A.clone().add(V(s * 4.89, 0, 0)), B.clone().add(V(s * 4.89, 0, 0)), 1.08, teal)
  for (let i = 0; i < 9; i++) {
    const z = -34.8 + 2.58 * i
    for (const s of both) {
      const x = 4 + s * 3.54
      rod(b, V(x, 1.59, z), V(x, 5.27, z), 0.096, teal, 7)
      lights.lamp(V(x, 4.87, z), 0.31, 0xffde92, 1.61)
    }
    b.block(4, 5.23, z, 7.96, 0.171, 2.63, 0, i % 2 ? 0x73c4b7 : 0x9ad7c8)
    b.block(4, 5.39, z, 0.25, 0.042, 2.63, 0, 0x47928a)
  }
  base.add(world)
  b.add(world)
}

function carousel(world, lights) {
  const b = new Batch(),
    lamps = lights.bulbs
  const center = V(-22.4, 0, -51.5),
    p = (r, y, t) => center.clone().add(V(r * sin(t), y, r * cos(t)))
  const strip = (r0, r1, y0, y1, color, segments = 32) => {
    for (let i = 0; i < segments; i++) {
      const t = (i * TAU) / segments,
        u = ((i + 1) * TAU) / segments
      b.face(
        p(r0, y0, t),
        p(r0, y0, u),
        p(r1, y1, u),
        p(r1, y1, t),
        Array.isArray(color) ? color[i % color.length] : color
      )
    }
  }
  b.tube(p(0, 1.49, 0), p(0, 2.26, 0), 10.24, 9.62, 0xe5c988, 40, true)
  b.tube(p(0, 2.25, 0), p(0, 11.82, 0), 3.05, 2.18, 0xc94935, 24, true)
  for (const y of [2.3, 6.65]) {
    b.tube(p(0, y - 0.147, 0), p(0, y + 0.03, 0), 9.22, 9.48, 0xe1b25b, 40, true)
    strip(9.37, 9.37, y + 3.97, y + 4.34, bronze)
    strip(9.37, 9.48, y + 4.21, y + 4.35, orange)
    for (let i = 0; i < 20; i++) {
      const t = (TAU * i) / 20,
        u = (TAU * (i + 1)) / 20
      const post = p(8.93, y, t)
      rod(b, post, p(8.93, y + 4.29, t), 0.093, 0xd2aa4e, 7)
      for (const h of [0.2, 3.91]) rod(b, p(8.93, y + h, t), p(8.93, y + h + 0.19, t), 0.165, ivory, 7)
      for (const h of [0.29, 0.67, 1.03]) rod(b, p(9.21, y + h, t), p(9.21, y + h, u), 0.036, 0xe0ba60)
      rod(b, p(9.21, y, t), p(9.21, y + 1, t), 0.062, ivory)
      for (let k = 0; k < 3; k++) lights.lamp(p(9.48, y + 4.12, lerp(t, u, k / 3)), 0.145, 0xffc768, 1.45)
      // Poles, saddles and horses at two heights.
      const angle = t + 0.12,
        r = i % 2 ? 6.47 : 7.97
      const q = p(r, y + 1.51 + 0.32 * sin(3 * t), angle)
      rod(b, p(r, y, angle), p(r, y + 4.21, angle), 0.042, orange)
      b.block(q.x, q.y, q.z, 1.57, 0.45, 0.47, angle, ivory)
      b.block(q.x, q.y + 0.4, q.z, 0.61, 0.11, 0.52, angle, i % 2 ? 0xa63328 : 0x3d9387)
      const n = p(r, q.y + 0.82, angle + 0.116)
      rod(b, p(r, q.y + 0.22, angle + 0.067), n, 0.18, ivory)
      b.block(n.x, n.y, n.z, 0.62, 0.185, 0.294, angle, ivory)
      for (const s of both)
        rod(b, p(r, q.y, angle + s * 0.069), p(r, q.y - 0.73, angle + s * 0.115), 0.087, ivory)
      rod(lamps, p(3.1, y + 0.17, t), p(3.1, y + 3.64, t), 0.111, 0xffba5e)
    }
  }
  strip(9.48, 9.97, 10.97, 11.69, [0xc5442d, 0xdca649])
  strip(9.97, 1.18, 11.69, 14.89, [0xe44a37, ivory, 0x42a3c5, 0xffd468])
  strip(1.17, 0.24, 14.89, 16.52, [ivory, 0xd69430])
  for (let i = 0; i < 32; i++) {
    const t = (TAU * i) / 32,
      n = t + TAU / 64
    const peak = p(9.98, 12.47, t)
    b.face(peak, p(9.98, 11.47, n), p(9.98, 11.47, t - TAU / 64), null, 0xffb844)
    lights.lamp(peak, 0.258, 0xffd57c, 1.67)
    rod(lamps, p(9.9, 11.75, t), p(1.09, 14.98, t), 0.051, 0xffd78c)
  }
  rod(b, p(0, 16, 0), p(0, 17.53, 0), 0.097, bronze)
  lights.lamp(p(0, 17.54, 0), 0.56, 0xffd176, 2.99)
  b.add(world)
}

function boardwalk(world, lights) {
  const b = new Batch(),
    curve = new T.CatmullRomCurve3(
      [
        [-77, -48],
        [-84, -17],
        [-118, 24],
        [-134, 51],
        [-151, 77],
        [-188, 81]
      ].map(([x, z]) => V(x, 1.42, z))
    )
  const p = (t, s) =>
    curve.getPoint(t).add(
      curve
        .getTangent(t)
        .applyAxisAngle(V(0, 1, 0), PI / 2)
        .multiplyScalar(s)
    )
  for (let i = 0; i < 80; i++) {
    const t = i / 80,
      u = (i + 1) / 80
    for (const s of both) {
      const a = p(t, s * 2.72),
        c = p(u, s * 2.72)
      b.face(a, c, c.clone().add(V(0, -0.29, 0)), a.clone().add(V(0, -0.29, 0)), 0x53686f)
      rail(b, a, c, 1.04, 0x789ba9)
      if (i % 4 === 0) {
        rod(b, p(t, s * 2.14).add(V(0, -1.96, 0)), p(t, s * 2.14), 0.19, 0x756454, 7)
        lights.lamp(a.clone().add(V(0, 1.14, 0)), 0.184, 0xffc987, 1.84)
      }
    }
    for (let j = 0; j < 9; j++) {
      const v = lerp(t, u, j / 9),
        k = lerp(t, u, (j + 0.966) / 9)
      b.face(p(v, -2.73), p(v, 2.73), p(k, 2.73), p(k, -2.73), 0x677b87, 0.82 + 0.31 * rng())
    }
  }
  b.add(world)
}

function amusementPark(world, lights) {
  const b = new Batch(),
    shade = lights.bulbs
  b.block(41, 1.52, -95, 138, 0.08, 107, 0, 0xd3b695)
  b.block(41, 1.605, -94, 10, 0.028, 105, 0, 0xc58868)
  for (const [x, z, w, d, color] of [
    [-15, -105, 15, 56, 0x438b94],
    [20, -117, 16, 42, 0x32aaaf],
    [89, -85, 24, 33, 0xcd4e37],
    [14, -65, 17, 21, 0xff9460]
  ]) {
    b.block(x, 1.6, z, w, 4.81, d, 0, 0xeee7c9)
    for (const s of both) {
      const v = (a, h, k) => V(x + a, 6.32 + h, z + k)
      const roof = (a, h, k) => v(a * (w / 2 + 0.53) * s, h, k * (d / 2 + 0.58))
      b.face(roof(1, 0, -1), roof(1, 0, 1), roof(0, 2.41, 1), roof(0, 2.41, -1), color)
      b.face(roof(1, 0, s), roof(0, 2.41, s), roof(-1, 0, s), null, ivory)
      for (let j = 0; j < d; j += 3.4) {
        b.block(
          x + s * w * 0.5,
          2.18,
          z + j - d * 0.5 + 1.44,
          0.13,
          3.29,
          2.86,
          0,
          j % 2 ? 0x466779 : 0x446679
        )
        lights.lamp(V(x + s * (w * 0.5 + 0.31), 5.81, z + j - d * 0.5 + 1.56), 0.33, 0xffd180, 2.13)
      }
      for (let j = 0; j < w; j += 3.2)
        b.block(x + j - w * 0.5 + 1.69, 2.18, z + s * d * 0.5, 2.41, 3.31, 0.16, 0, 0x446579)
      b.block(x, 5.72, z + s * d * 0.5, w, 0.52, 0.29, 0, color)
      shade.block(x, 6.24, z + s * d * 0.52, w, 0.066, 0.12, 0, 0xffd180)
    }
  }
  // Shaded ticket booths and a swinging ship attraction.
  for (const x of [19, 29, 39, 49, 59]) {
    b.block(x, 1.57, -47, 6, 3.17, 4, 0, 0xf6e9b3)
    b.block(x, 2.67, -44.99, 5, 1.78, 0.21, 0, 0x28848a)
    const col = x % 3 === 0 ? 0x339db4 : 0xdf5742
    for (let j = 0; j < 10; j++) {
      const a = x - 3.78 + 0.756 * j,
        u = a + 0.756
      const edge = (v, h, z) => V(v, h, -47 + z)
      b.face(edge(a, 4.47, 3), edge(u, 4.47, 3), edge(u, 5.83, 0), edge(a, 5.83, 0), j % 2 ? ivory : col)
      b.face(edge(a, 4.47, -3), edge(u, 4.47, -3), edge(u, 5.83, 0), edge(a, 5.83, 0), j % 2 ? ivory : col)
      lights.lamp(edge(a, 4.47, 3), 0.21, 0xffc652, 1.77)
    }
  }
  for (const s of both) {
    const hub = V(86, 17, -49 + s * 3.71)
    for (const f of both) {
      rod(b, hub, V(86 + f * 6, 1.5, -49 + s * 4.81), 0.311, 0x4fb5c8, 8)
      rod(b, hub, V(86 + f * 6, 4, -49 + s * 2.12), 0.191, 0xc24629, 7)
    }
    lights.lamp(hub, 0.95, 0xffd66d, 3.67)
    const hull = (x, y, z) => V(86 + x, 2.19 + y + 0.025 * x * x, -49 + s * z)
    for (let j = -9; j < 9; j++) {
      b.face(hull(j, 0, 0.6), hull(j + 1, 0, 0.6), hull(j + 1, 2, 2.36), hull(j, 2, 2.36), 0x9a4923)
      rod(shade, hull(j, 2.16, 2.38), hull(j + 1, 2.16, 2.38), 0.071, 0xffac3d)
    }
  }
  b.add(world)
}

export function makePier(world, lights) {
  pier(world, lights)
  amusementPark(world, lights)
  carousel(world, lights)
  westBank(world, lights)
  boardwalk(world, lights)
}

// Low roofs and connected waterfront galleries on the Liyuan side of the lake.
function westBank(world, lights) {
  const b = new Batch()
  function gallery(x, z, w, d, yaw, h) {
    const p = (a, y, c) => V(x + cos(yaw) * a + sin(yaw) * c, 1.53 + y, z - sin(yaw) * a + cos(yaw) * c)
    b.block(x, 1.52, z, w, h, d, yaw, 0xe0d7b3)
    for (const s of both) {
      const w2 = 0.5 * w + 1.32,
        d2 = 0.5 * d + 1.41
      const top = (a, c) => p(a * (w2 - 3.23), h + 2.9, c * 1.03)
      const eave = (a, c) => p(a * w2, h, c * d2)
      b.face(eave(-1, s), eave(1, s), top(1, s), top(-1, s), 0x426c72)
      b.face(eave(s, -1), eave(s, 1), top(s, 1), top(s, -1), 0x436669)
      rod(b, eave(-1, s), eave(1, s), 0.167, ivory)
      for (let i = 0; i < Math.floor(w / 3); i++) {
        for (let j = 0; j < Math.floor(h / 3.6); j++) {
          const pos = p(-w * 0.5 + 1.87 + i * 3, j * 3.51 + 0.85, s * 0.5 * d)
          b.block(pos.x, pos.y, pos.z, 2.54, 2.18, 0.13, yaw, 0x366578)
          if (rng() < 0.28) lights.bulbs.block(pos.x, pos.y + 0.25, pos.z, 2.33, 1.71, 0.16, yaw, 0xffb85b)
        }
      }
    }
    b.block(x, 1.53 + h + 2.9, z, w - 3.84, 0.38, 2.16, yaw, 0x61828a)
  }
  gallery(-185, -39, 61, 28, 0.89, 9.97)
  gallery(-308, -149, 188, 33, 0.01, 9.62)
  for (const s of both) gallery(-308 + 81 * s, -117, 63, 19, PI / 2, 7.12)
  for (const [x, z, r] of [
    [-242, 65, 5.54],
    [-320, 37, 5.74],
    [-474, 253, 6.18],
    [-663, 304, 6.1],
    [-383, 133, 5.29]
  ]) {
    b.tube(V(x, -0.24, z), V(x, 2.36, z), r, r, 0xae9581, 8, true)
    const pt = (radius, a, y) => V(x + radius * sin(a), y, z + radius * cos(a))
    for (let j = 0; j < 8; j++) {
      const a = (TAU * j) / 8,
        c = (TAU * (j + 1)) / 8
      rod(b, pt(r * 0.74, a, 2.36), pt(r * 0.74, a, 7.18), 0.22, 0x832c20, 7)
      b.face(
        pt(r * 1.12, a, 7.38),
        pt(r * 1.12, c, 7.38),
        pt(r * 0.61, c, 8.17),
        pt(r * 0.61, a, 8.17),
        0x334c50
      )
      b.face(pt(r * 0.61, a, 8.17), pt(r * 0.61, c, 8.17), pt(0, a, 11.33), null, 0x40535a)
      rod(lights.bulbs, pt(r * 1.12, a, 7.22), pt(r * 1.12, c, 7.22), 0.117, 0xffcb80)
      lights.lamp(pt(r * 0.83, a, 6.37), 0.72, 0xff7530, 3.41)
    }
    rod(b, pt(0, 0, 10.99), pt(0, 0, 12.31), 0.208, bronze)
  }
  b.add(world)
}
