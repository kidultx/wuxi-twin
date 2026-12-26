import * as T from 'three'
import { V, TAU, PI, sin, cos, random, lerp, atan2, hypot } from '../../../shared/math.js'
import { Batch } from '../../../shared/batch.js'
import { buildHouse } from './houses.js'
import banks from '../assets/bridge.json' with { type: 'json' }

const { west, east } = banks
const north = banks.branchNorth.map(([x, z]) => [z, x])
const south = banks.branchSouth.map(([x, z]) => [z, x])
const level = 1.5,
  timber = 0x472e26,
  roof = 0x333943,
  stone = 0x88847b
function sample(line, t) {
  const i = line.findIndex((p) => p[1] >= t)
  if (i <= 0) return line[i === 0 ? 0 : line.length - 1][0]
  const [x, z] = line[i - 1],
    [X, Z] = line[i]
  return lerp(x, X, (t - z) / (Z - z))
}
export const streetX = (z) => sample(west, z) - 20.5

// Commercial signs are illustrative, not a directory of specific businesses.
// One atlas contains all the vertical cloth signs and horizontal fascia boards.
const shops = [
  '惠山泥人',
  '江南茶楼',
  '木版年画',
  '无锡小笼',
  '太湖丝绸',
  '运河书屋',
  '梅花糕',
  '陶艺坊',
  '酱排骨',
  '黄酒坊',
  '桂花糕',
  '豆腐花',
  '锡绣',
  '清名茶社',
  '江南面馆',
  '南长街'
]
function shopAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const ctx = canvas.getContext('2d')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let i = 0; i < 32; i++) {
    const horizontal = i < 16,
      x = (i % 4) * 512,
      y = Math.floor(i / 4) * 256
    ctx.fillStyle = horizontal ? '#30221d' : i % 3 === 0 ? '#f2d9a6' : i % 3 === 1 ? '#812c1b' : '#243a46'
    ctx.fillRect(x, y, 512, 256)
    ctx.fillStyle = ctx.strokeStyle = horizontal ? '#fce098' : i % 3 === 0 ? '#342723' : '#ffe3a9'
    ctx.lineWidth = horizontal ? 5 : 3
    ctx.strokeRect(x + 11, y + 9, 490, 238)
    ctx.strokeRect(x + 18, y + 16, 476, 224)
    const word = shops[i % 16]
    ctx.save()
    ctx.translate(x + 256, y + 128)
    if (!horizontal) ctx.rotate(-PI / 2)
    ctx.scale(horizontal ? 1 : 1.24, horizontal ? 1.64 : 1)
    ctx.font = 'bold 102px STKaiti,KaiTi,"Noto Serif SC",serif'
    Array.from(word).forEach((ch, k) => {
      const offset = (k - (word.length - 1) * 0.5) * 112
      if (horizontal) ctx.fillText(ch, offset, 3)
      else {
        ctx.save()
        ctx.translate(0, offset)
        ctx.fillText(ch, 0, 3)
        ctx.restore()
      }
    })
    ctx.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function streets(scene, world, foliage) {
  const rng = random(553661),
    choose = (a) => a[Math.floor(rng() * a.length)]
  const city = new Batch(),
    street = new Batch(),
    lights = new Batch(),
    texts = new Batch()
  // Local axes of each shop front. Right and forward are tangent and normal
  // to its own wall, so the signs and projecting awnings follow every bend.
  function frame(x, z, yaw) {
    const c = cos(yaw),
      s = sin(yaw)
    const pt = (a, b, d) => [x + a * c + d * s, level + b, z - a * s + d * c]
    function box(batch, a, b, d, w, h, t, col) {
      const [X, Y, Z] = pt(a, b, d)
      batch.block(X, Y, Z, w, h, t, yaw, col)
    }
    const face = (batch, a, b, d, w, h, col) =>
      batch.face(
        pt(a - w / 2, b, d),
        pt(a + w / 2, b, d),
        pt(a + w / 2, b + h, d),
        pt(a - w / 2, b + h, d),
        col
      )
    return { pt, box, face }
  }
  function sign(points, i, vertical = false) {
    const u = (i % 4) / 4,
      v = 1 - (Math.floor(i / 4) + 1) / 8
    const uv = [
      [u + 0.001, v + 0.002],
      [u + 0.249, v + 0.002],
      [u + 0.249, v + 0.123],
      [u + 0.001, v + 0.123]
    ]
    for (let k = 0; k < 4; k++) texts.point(points[k], 0xffffff, 1, ...uv[vertical ? (k + 1) % 4 : k])
    const j = texts.p.length / 3 - 4
    texts.idx.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  function branch(a, b, r, hue = timber, n = 5) {
    street.tube(V(...a), V(...b), r, r * 0.76, hue, n, true)
  }
  function lantern([x, y, z], r) {
    const p = (h) => V(x, y + h * r, z)
    for (const [b, t, a, c, col] of [
      [-1.1, -0.72, 0.54, 0.91, 0xd02610],
      [-0.72, 0.65, 0.91, 0.96, 0xf43d13],
      [0.65, 1.08, 0.96, 0.5, 0xcd2513]
    ])
      lights.tube(p(b), p(t), a * r, c * r, col, 9, true)
    for (const h of [-1.16, 1.05]) street.block(x, y + h * r, z, r, r * 0.18, r, 0, 0xe3a64b)
    street.block(x, y - 2.06 * r, z, 0.045, 0.94 * r, 0.045, 0, 0xcb351e)
  }
  function tree(x, z, h) {
    const col = choose([0x506f3e, 0x71873c, 0x496633, 0x587040])
    const fork = [x, level + h * 0.46, z]
    branch([x, level, z], fork, h * 0.031, 0x544435, 7)
    for (let i = 0; i < 7; i++) {
      const a = i * 2.37,
        r = h * (i + 1) * 0.033
      const p = [x + sin(a) * r, level + h * (0.94 - (0.24 * i) / 6), z + cos(a) * r]
      branch(fork, p, h * 0.011, 0x584234)
      foliage(...p, h * 0.54, h * 0.48, 6 + (i % 2), col, 0.86 + rng() * 0.29)
    }
  }
  function planter(x, z, size) {
    const y = level + size * 0.77
    street.tube(V(x, level, z), V(x, y, z), size * 0.34, size * 0.48, 0x745144, 9, true)
    street.tube(V(x, y - 0.056, z), V(x, y + 0.035, z), size * 0.51, size * 0.51, 0x98694d, 9, true)
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4
      foliage(
        x + size * 0.26 * cos(a),
        y + size * 0.43,
        z + size * 0.24 * sin(a),
        size * 1.15,
        size * 1.26,
        6 + (i % 2),
        0x60803a,
        1.1
      )
    }
  }
  function house(x, z, yaw, w, d, n) {
    const h = buildHouse(w, d, n, Math.floor(rng() * 1e6))
    h.position.set(x, level, z)
    h.rotation.y = yaw
    scene.add(world.prep(h))
  }
  function shop(x, z, a, w, index, isRear) {
    const { pt, face, box } = frame(x, z, a)
    const post = choose([0x6c3d2c, 0x593728, 0x472c20, 0x483330])
    const edge = w * 0.5 - 0.32
    if (isRear) {
      // Additional storefront attached to the street side of a canal house.
      box(street, 0, 0, -0.035, w - 0.27, 3.1, 0.43, post)
      box(street, 0, 0, 0.24, w - 0.27, 0.186, 0.71, stone)
      box(street, 0, 0.172, 0.32, w - 0.39, 0.143, 0.41, 0xb3a99b)
      const n = Math.max(5, Math.round(w / 0.8)),
        step = (2 * edge) / n
      for (let j = 0; j < n; j++) {
        const u = -edge + (j + 0.5) * step
        const pane = rng() < 0.78
        face(
          pane ? lights : street,
          u,
          0.92,
          0.208,
          step - 0.1,
          1.49,
          pane ? choose([0xad693d, 0xc37b35, 0xcd914a]) : 0x33373a
        )
        box(street, u, 0.334, 0.202, step - 0.125, 0.48, 0.047, timber)
        box(street, u - 0.5 * step, 0.285, 0.22, 0.075, 2.28, 0.083, post)
        face(street, u, 0.918, 0.223, 0.047, 1.48, timber)
        for (const b of [1.35, 2.04]) face(street, u, b, 0.224, step, 0.052, timber)
        if (j % 3 === 1) box(street, u, 0.94, 0.283, 0.04, 0.206, 0.048, 0xc0945b)
      }
      for (const dx of [-edge, 0, edge]) box(street, dx, 0, 0.23, 0.18, 3.09, 0.19, timber)
      box(street, 0, 2.48, 0.29, w - 0.18, 0.45, 0.21, timber)
      const ntiles = Math.ceil(w / 0.17)
      for (let i = 0; i < ntiles; i++) {
        const u = (i / ntiles - 0.5) * w,
          v = ((i + 1) / ntiles - 0.5) * w
        street.face(
          pt(u, 3.01, 1),
          pt(v, 3.01, 1),
          pt(v, 3.46, -0.33),
          pt(u, 3.46, -0.33),
          i % 2 ? 0x3c4044 : 0x535764
        )
      }
      box(street, 0, 2.89, 0.97, w, 0.145, 0.106, roof)
      box(street, 0, 2.87, 0.9, w - 0.06, 0.048, 0.064, 0x876443)
      face(lights, 0, 2.886, 0.975, w - 0.11, 0.027, 0x904a1c)
      for (const dir of [-1, 1]) {
        const u = dir * (edge - 0.27)
        branch(pt(u, 2.97, 0.78), pt(u, 2.62, 0.78), 0.022)
        lantern(pt(u, 2.42, 0.78), 0.24)
      }
      const half = 1.07
      sign(
        [pt(-half, 2.452, 0.406), pt(half, 2.452, 0.406), pt(half, 2.94, 0.406), pt(-half, 2.94, 0.406)],
        index
      )
    }
    // Projecting banners read in both directions along the street.
    if (rng() < 0.82 || Math.abs(z) < 23) {
      const p = choose([-1, 1]) * (edge - 0.24)
      box(street, p, 2.98, 0.82, 0.074, 0.074, 1.72, timber)
      box(street, p, 2.06, 1.293, 0.064, 0.058, 0.74, post)
      for (const s of [-1, 1]) {
        const u = p + s * 0.016,
          r = 1.293
        sign(
          [
            pt(u, 2.106, r + s * 0.314),
            pt(u, 2.106, r - s * 0.314),
            pt(u, 2.995, r - s * 0.314),
            pt(u, 2.995, r + s * 0.314)
          ],
          index + 16,
          true
        )
      }
    }
    const [u, , v] = pt(edge - 0.31, 0, 1.05)
    if (rng() < 0.71) planter(u, v, 0.48 + rng() * 0.35)
    if (rng() < 0.52) {
      // Small low seats and square tables outside the tea shops.
      const pos = -edge * 0.46
      for (const dx of [-0.78, 0, 0.78]) {
        const size = dx === 0 ? 0.87 : 0.38,
          h = dx === 0 ? 0.742 : 0.41
        box(street, pos + dx, h, 1.36, size, 0.078, size, post)
        for (const i of [-0.4, 0.4])
          for (const j of [-0.4, 0.4])
            box(street, pos + dx + size * i, 0, 1.36 + size * j, 0.065, h, 0.065, timber)
      }
      for (const i of [-0.27, 0.18]) box(street, pos + i, 0.82, 1.26, 0.105, 0.104, 0.115, 0xf4e5c7)
    }
  }

  // Build only the visible sides of the second frontage. The east shops
  // share walls with the already placed houses on the west bank.
  let signId = 0
  for (const h of scene.children) {
    if (h.name !== '江南水弄堂' || h.position.x > 0 || Math.abs(h.position.z) > 89) continue
    const g = h.children[0].geometry
    if (!g.boundingBox) g.computeBoundingBox()
    const b = g.boundingBox,
      a = h.rotation.y
    if (sin(a) < 0.7) continue
    const d = b.min.z - 0.028
    shop(h.position.x + sin(a) * d, h.position.z + cos(a) * d, a + PI, b.max.x - b.min.x, signId++ % 15, true)
  }
  signId += 7
  for (let z = -72; z < 77; z += 9.6) {
    const a = PI / 2 + atan2(streetX(z + 4) - streetX(z - 4), 8)
    const x = streetX(z) - 3.35 - rng() * 0.6
    const floors = rng() < 0.13 ? 1 : 2
    house(x, z, a, 9.43, 8 + rng() * 2, floors)
    shop(x, z, a, 9.42, signId++ % 15, false)
  }
  // Double stone channels frame the broad central run of grey pavers.
  for (let s of [-1, 1]) {
    for (let z = -91; z < 90; z += 1.25) {
      const z1 = z + 1.245,
        x0 = streetX(z) + 1.97 * s,
        x1 = streetX(z1) + 1.97 * s
      const a = atan2(x1 - x0, z1 - z),
        d = hypot(x1 - x0, z1 - z)
      street.block(
        (x0 + x1) / 2,
        level + 0.003,
        (z + z1) / 2,
        0.24,
        0.016,
        d,
        a,
        choose([0x84837c, 0x76736e, 0x787672])
      )
      street.block((x0 + x1) / 2 + 0.084 * s, level + 0.017, (z + z1) / 2, 0.023, 0.004, d, a, 0x444440)
    }
  }
  // Sagging festoon cables and coloured paper lanterns.
  for (const z of [-53, -36, -21, -8, 9, 20, 36, 54]) {
    const x = streetX(z)
    const cord = (t) => [x + 5.68 * t, level + 4.17 + 2.15 * t * t, z + 0.86 * t]
    for (const side of [-0.5, 0.5]) {
      const [px, y, pz] = cord(side)
      street.block(px, level, pz, 0.266, 0.48, 0.266, 0, stone)
      street.block(px, level + 0.43, pz, 0.117, y - level - 0.27, 0.117, 0, timber)
      street.block(px, y + 0.16, pz, 0.172, 0.08, 0.172, 0, 0x997441)
      street.block(px, y - 0.14, pz, 0.16, 0.17, 0.16, 0, 0x60402d)
    }
    for (let i = -5; i < 5; i++) branch(cord(i / 10), cord((i + 1) / 10), 0.025)
    for (let i = -3; i <= 3; i++) {
      const [px, y, pz] = cord(i * 0.128)
      branch([px, y, pz], [px, y - 0.19, pz], 0.016)
      lantern([px, y - 0.32, pz], i % 2 ? 0.174 : 0.225)
    }
  }
  for (const z of [-64, -30, -11, 2, 26, 49, 68]) {
    const x = streetX(z) - 2.51
    street.block(x, level, z, 0.96, 0.35, 0.96, 0, stone)
    tree(x, z, 5.1 + rng() * 2.2)
  }
  // The gateway towards the western landing of Qingming Bridge.
  const gateX = streetX(-4.73) + 2.86
  const gateway = frame(gateX, -4.73, -0.25)
  gateway.box(street, 0, 0, 0, 0.97, 0.49, 0.81, stone)
  gateway.box(street, 0, 0.42, 0, 0.743, 2.89, 0.314, timber)
  gateway.box(street, 0, 3.23, 0, 0.946, 0.112, 0.498, 0x956340)
  gateway.box(street, 0, 3.34, 0, 1.11, 0.119, 0.62, roof)
  gateway.box(street, 0, 3.46, 0, 0.91, 0.102, 0.38, roof)
  const p = gateway.pt
  for (const s of [-1, 1]) {
    const d = 0.166 * s
    sign(
      [p(-s * 0.334, 1.13, d), p(s * 0.334, 1.13, d), p(s * 0.334, 3.14, d), p(-s * 0.334, 3.14, d)],
      31,
      true
    )
    gateway.face(lights, 0, 1.074, d, s * 0.694, 0.031, 0xc8833c)
    gateway.face(lights, 0, 3.167, d, s * 0.741, 0.033, 0xc8833c)
  }
  planter(gateX + 0.59, -4.27, 0.63)
  planter(gateX - 0.25, -4.04, 0.42)
  // Waterfront junction at Bodu. Derive normals from the branch polylines
  // and leave the access to the transverse crossing unobstructed.
  for (const sign of [-1, 1]) {
    const line = sign < 0 ? north : south
    for (let x = sign < 0 ? 27 : 30.3; x < 148; x += 9.3) {
      if (x > 43 && x < 60) continue
      const z = sample(line, x),
        a = -atan2(sample(line, x + 4) - sample(line, x - 4), 8) + (sign < 0 ? 0 : PI)
      const d = 4.36 + rng() * 0.44,
        bx = x - d * sin(a),
        bz = z - d * cos(a)
      if (x < 82) house(bx, bz, a, 9.26, 8.1, rng() < 0.24 ? 1 : 2)
      else cottage(bx - 4 * sin(a), bz - 4 * cos(a), 10, 8, 5.75, a, true)
      const px = x - 1.18 * sin(a),
        pz = z - 1.18 * cos(a)
      if (rng() < 0.66) tree(px, pz, 4.4 + 3 * rng())
      else planter(px, pz, 0.78)
    }
  }
  for (const [x, z] of [
    [20, 34],
    [21, 28],
    [16, 76],
    [24, 76],
    [51, 53],
    [51, 84],
    [39, 43],
    [57, 54],
    [63, 86]
  ])
    tree(x, z, 5 + rng() * 4)

  function cottage(x, z, w, d, h, yaw, detail) {
    const { pt, box, face } = frame(x, z, yaw)
    const wall = choose([0xe0ded1, 0xcfc8b7, 0xe3e1d9, 0xb8b4a8, 0xd1c3b0])
    const col = choose([0x383e42, 0x434950, 0x454443, 0x41484c])
    const l = w * 0.5 + 0.22,
      b = d * 0.5 + 0.35,
      r = d * 0.208
    box(city, 0, -0.04, 0, w, h + 0.05, d, wall)
    for (let s of [-1, 1]) {
      city.face(pt(-l, h, b * s), pt(-l, h + r, 0), pt(l, h + r, 0), pt(l, h, b * s), col)
      city.face(pt((s * w) / 2, h, -b), pt((s * w) / 2, h + r, 0), pt((s * w) / 2, h, b), null, wall)
    }
    if (!detail) return
    box(city, 0, h + r - 0.061, 0, w + 0.74, 0.205, 0.24, roof)
    box(city, 0, h - 0.25, 0, w + 0.12, 0.24, d + 0.295, 0x504740)
    for (let s of [-1, 1]) {
      const levels = h < 5 ? 1 : 2
      for (let i = 0; i < levels; i++) {
        const y = ((i + 0.26) * h) / levels
        for (let j = -1; j <= 1; j++) {
          const u = j * w * 0.302
          const on = rng() < 0.16
          face(
            on ? lights : city,
            u,
            y,
            s * (d / 2 + 0.055),
            s * w * 0.183,
            (h * 0.422) / levels,
            on ? 0x88643e : 0x493d35
          )
          face(city, u, y, s * (d / 2 + 0.081), 0.081, (h * 0.422) / levels, 0x452e23)
        }
      }
    }
  }
  // Narrow, muted roofs dominate the historic core. Taller apartment blocks
  // are confined to the far edge with shadowed reveals and setbacks.
  function apartments(x, z) {
    const n = 4 + Math.floor(6 * rng()),
      h = 3.12 * n,
      w = 12 + rng() * 3
    const tint = choose([0xb7b5a9, 0x999d9f, 0x8c969c, 0xa59d91])
    const { box, face } = frame(x, z, 0)
    box(city, 0, 0, 0, w, h, 9, tint)
    box(city, 0, h, 0, w + 0.35, 0.27, 9.38, 0x667177)
    box(city, 0, h + 0.26, 0, w * 0.53, 1.56, 4, tint)
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const y = 3.12 * i + 1.14
        face(city, 0, y, s * 4.545, s * w * 0.9, 1.17, 0x415464)
        city.face(
          [x + s * (w / 2 + 0.06), level + y, z - 3.7],
          [x + s * (w / 2 + 0.06), level + y, z + 3.7],
          [x + s * (w / 2 + 0.06), level + y + 1.17, z + 3.7],
          [x + s * (w / 2 + 0.06), level + y + 1.17, z - 3.7],
          0x535f66
        )
        for (let j = -2; j <= 2; j++) {
          const u = w * 0.175 * j
          face(city, u, y, s * 4.59, 0.4, 1.18, tint)
          if (rng() < 0.21) face(lights, u + 0.93, y + 0.06, s * 4.68, 1.39, 1.06, 0x815331)
        }
      }
  }
  for (let i = -20; i <= 20; i++)
    for (let j = -27; j <= 27; j++) {
      const x = i * 15.5 + sin(i * 0.9 + j * 1.76) * 1.16,
        z = j * 12.3 + 2.87 * cos(i * 0.44)
      const dist = hypot(x, z)
      const l = sample(west, z) - x,
        r = x - sample(east, z)
      const westLimit = Math.abs(z) < 86 ? 43 : Math.abs(z) < 170 ? 25 : 10
      const eastLimit = Math.abs(z) < 170 ? 25 : 10
      if (l < westLimit && r < eastLimit) continue
      if (x > 10 && x < 301) {
        const buffer = x < 149 ? 18 : 9
        if (z > sample(north, x) - buffer && z < sample(south, x) + buffer) continue
      }
      if (rng() < 0.15) {
        const h = 6 + rng() * 7
        foliage(x, level + h * 0.54, z, h * 1.15, h, 6 + Math.floor(rng() * 2), 0x526b40, 1)
      } else if (dist > 219 && rng() < 0.095) apartments(x, z)
      else {
        const a = rng() < 0.71 ? PI / 2 : 0
        cottage(x, z, 9 + rng() * 2.25, 8 + rng() * 2.93, 3.3 + rng() * 4.58, a, dist < 135)
        if (dist < 143 && rng() < 0.47) tree(x + 6.27, z + 4, 4.6 + rng() * 4.65)
      }
    }
  city.add(world)
  street.add(world)
  const lit = lights.add(world, 'GLOW', false)
  const colors = lit.geometry.attributes.color.array
  for (let i = 0; i < colors.length; i++) colors[i] **= 2.2
  if (typeof document !== 'undefined' && texts.idx.length) {
    const label = new T.Mesh(texts.build(), world.material('SIGN', shopAtlas()))
    scene.add(label)
  }
}
