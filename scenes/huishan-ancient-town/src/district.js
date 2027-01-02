import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { V, random, PI, cos, sin } from '../../../shared/math.js'
import { frame, roof, hall, pagoda } from '../../jichang-garden/src/architecture.js'
import { shrineFront, streetHouse, stoneArch } from './real-architecture.js'
import { addRegionalContext, terrainY } from './regional-context.js'
import {
  straight,
  cross,
  water,
  west,
  streetZ,
  riverAt,
  riverStart,
  riverEnd,
  riverHalf,
  bridgeX
} from './streets.js'
export { terrainY }

const compounds = [
  { x: 118, z: -4.7, yaw: 0, width: 13.8 },
  { x: -138, z: -31, yaw: Math.PI / 2, width: 13.6 }
]
const rows = [
  { from: 18, to: 106, front: -4.7 },
  { from: 130, to: 265, front: -4.7 },
  { from: 271, to: 427, front: -4.7 },
  { from: 18, to: 172, front: 4.9 },
  { from: 180, to: 334, front: 4.9 },
  { from: 342, to: 429, front: 4.9 },
  { from: -75, to: -12, front: 5.2 },
  { from: -75, to: -18, front: -5.3 }
].map((r) => ({ ...r, axis: 'x', yaw: r.front < 0 ? 0 : Math.PI, depth: 10 }))

export const shopNames = [
  '塍香里五',
  '范文正公祠',
  '二泉书院',
  '門山華古',
  '靈地傑人',
  '秦园小笼',
  '惠山泥人',
  '张巡庙',
  '张明公祠',
  '钱武肃王祠',
  '顾洞阳先生祠',
  '宝善桥',
  '上河塘',
  '下河塘',
  '后乐堂',
  '惠麓钟灵'
]
const base = 1.5
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export function makeRiverSurface() {
  const waterMesh = new Batch()
  for (let m = 0; m < water.length; m += 2) {
    const point = (d, t) => {
      const [x, z] = riverAt(d, t)
      return [x, 0, z]
    }
    const w = m < riverEnd ? 4.9 : 7
    waterMesh.face(point(m, -w), point(m, w), point(m + 2, w), point(m + 2, -w), 0x476d57)
  }
  return waterMesh.build()
}
export function buildDistrict(scene, world) {
  const rng = random(918371),
    pick = (a) => a[Math.floor(rng() * a.length)]
  const paving = new Batch(),
    buildingChunks = new Map(),
    details = new Batch(),
    wood = new Batch(),
    glow = new Batch(),
    signs = new Batch(),
    leaf = { root: [], shape: [], tint: [] }
  const rock = [0x96978f, 0xa0a199, 0x999b94, 0xa6a9a0, 0xaaa79e, 0x969990, 0xa1a49e]
  const gray = 0x555b58,
    stone = 0x989c96,
    plaster = 0xe6e3d7,
    woodDark = 0x524036
  const pine = [0x3f633d, 0x547147, 0x5a774b, 0x71854d, 0x5e7848, 0x425a38, 0x647b3b, 0x797d46, 0x577752]
  const shade = (c, f) => {
    let ch = (v) => Math.round(Math.max(0, Math.min(255, v * f)))
    return (ch((c >>> 16) & 255) << 16) | (ch((c >>> 8) & 255) << 8) | ch(c & 255)
  }
  const block = (x, y, z, w, h, d, c, yaw = 0, b = paving) => b.block(x, y, z, w, h, d, yaw, c)
  const rod = (a, b, r, R, col, batch = wood, n = 8) => batch.tube(V(...a), V(...b), r, R, col, n, true)
  // Transform only vertices added in a given street block, keeping the
  // original metre dimensions of tiled roofs, signs, lanterns and paving.
  const buffers = () =>
    [paving, details, wood, glow, signs, ...buildingChunks.values()].map((b) => b.p).concat([leaf.root])
  function section(transform, build) {
    const start = new Map(buffers().map((p) => [p, p.length]))
    build()
    for (const p of buffers())
      for (let i = start.get(p) || 0; i < p.length; i += 3) {
        const [x, z] = transform(p[i], p[i + 2])
        p[i] = x
        p[i + 2] = z
      }
  }
  const direct = (x, z) => [x, z + streetZ(x)]
  const transverse = (x, z) => {
    const [a, b] = cross.at(-z),
      [u, v] = cross.at(-z - 4),
      [r, t] = cross.at(-z + 4)
    const k = x / Math.max(0.001, Math.hypot(u - r, v - t))
    return [a + (v - t) * k, b + (r - u) * k]
  }
  addRegionalContext(world, terrainY, leaf)
  if (world.previewWater) world.mesh(makeRiverSurface(), 'WATER_LOCAL', false)
  // Old gray stone pavers with an inset irregular edge and a gently worn top.
  // Replace six-sided boxes with the five visible faces. Neighboring slabs
  // never acquire a uniform perfectly square profile.
  let layer = 0
  function wornSlab(f, x, z, w, d, col) {
    const [X, , Z] = f.p(x, 0, z),
      phase = sin(X * 7.41 + Z * 9.617),
      depth = 0.041 + 0.012 * phase,
      edge = 0.018 + 0.006 * cos(X * 3.4 + Z * 2.7)
    const points = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1]
    ].map(([a, b], i) => [
      x + a * (w / 2 - edge) + 0.011 * sin(X * 11 + Z * 6 + i * 1.73),
      depth + 0.007 * sin(X * 9 - Z * 3 + i * 1.95),
      z + b * (d / 2 - edge) + 0.007 * cos(i * 2.55 + Z * 5)
    ])
    const lower = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1]
    ].map(([a, b]) => [x + (a * w) / 2, 0, z + (b * d) / 2])
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      f.face(lower[j], lower[k], points[k], points[j], shade(col, 0.73 + 0.035 * (j % 3)))
    }
    f.face(...points, col, 0.96 + 0.04 * phase)
  }
  function pave(x, z, w, d, step = 0.72, yaw = 0) {
    const f = frame(paving, x, base + 0.018 + layer++ * 0.001, z, yaw)
    const nz = Math.ceil(d / step)
    for (let j = 0; j < nz; j++) {
      let u = -w / 2,
        v = -d / 2 + ((j + 0.5) * d) / nz
      while (u < w / 2 - 0.025) {
        const a = Math.min(w / 2 - u, 0.68 + rng() * 0.87),
          col = pick(rock)
        if (a > 0.11) wornSlab(f, u + a / 2, v, Math.max(0.04, a - 0.023), d / nz - 0.027, col)
        u += a
      }
    }
  }
  section(direct, () => pave(181, 0, 526, 9.3, 0.68))
  pave(0, 0, 27, 24)
  pave(438, -1.3, 24, 19)
  pave(-115, 0, 65, 14)
  section(transverse, () => pave(0, -110, 10, 211))
  pave(-5, -70, 63, 10)
  for (let u = 0; u < 189; u += 2) {
    const [x, z] = straight.at(u),
      [a, b] = straight.at(u + 2)
    pave((x + a) / 2, (z + b) / 2, 2.07, 10, 0.69, Math.atan2(z - b, a - x))
  }
  section(riverAt, () => {
    // The river's walls and walkways hug its diagonal course; stone pier joints are visible.
    for (let x = riverStart; x < riverEnd; x += 2.3) {
      const X = Math.min(x + 2.3, riverEnd),
        L = X - x,
        yaw = 0,
        cx = (x + X) / 2,
        z = 0
      for (const s of [-1, 1]) {
        const rim = z + s * (riverHalf + 1.0)
        // Offset joints, dark recessed mortar and damp stone courses on the
        // water-facing side. Capstones remain accessible from the promenade.
        const bank = frame(details, cx, 0, rim, yaw + (s === 1 ? PI : 0))
        for (let j = 0; j < 3; j++) {
          const co = pick(rock)
          block(cx, j * 0.47 - 0.05, rim, L + 0.04, 0.47, 0.61, shade(co, 0.88), yaw, details)
          let u = -L / 2 - (j % 2) * 0.38
          while (u < L / 2) {
            const a = Math.max(u, -L / 2),
              B = Math.min(u + 0.78, L / 2),
              mid = (a + B) / 2,
              c = shade(co, 0.92 + 0.06 * sin(cx * 1.1 + j * 2.9 + mid))
            if (B - a > 0.05) {
              bank.panel(mid, j * 0.47 - 0.035, 0.314, B - a - 0.018, 0.445, j === 0 ? shade(c, 0.73) : c)
              bank.panel(mid, j * 0.47 + 0.396, 0.315, B - a - 0.024, 0.018, shade(c, 1.085))
              if (j === 0)
                bank.panel(mid, 0.02, 0.316, B - a - 0.024, 0.095 + 0.07 * sin(cx * 2.8 + mid) ** 2, 0x66735b)
            }
            u += 0.78
          }
        }
        block(cx, 1.36, rim, L + 0.035, 0.2, 0.95, 0x9c9e94, yaw, details)
        bank.cub(0, 1.39, 0.475, L + 0.01, 0.054, 0.03, 0x7a7a70)
        const f = frame(paving, cx, base + 0.055, z + s * 8.2, yaw)
        for (let j = 0; j < 4; j++)
          for (let k = 0; k < 3; k++)
            wornSlab(f, ((k - 1) * L) / 3, (j - 1.5) * 1.12, L / 3 - 0.018, 1.1, pick(rock))
      }
    }
  })
  // Hand-lettered plaques are embedded in the offline page.
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  for (let i = 0; i < 16; i++) {
    const x = (i % 2) * 512,
      y = Math.floor(i / 2) * 128
    ctx.fillStyle = i === 4 || i === 11 ? '#616665' : i === 0 || i === 15 ? '#233c51' : '#292724'
    ctx.fillRect(x, y, 512, 128)
    ctx.strokeStyle = '#b49c73'
    ctx.lineWidth = 3
    ctx.strokeRect(x + 7, y + 6, 498, 116)
    ctx.strokeRect(x + 15, y + 13, 482, 102)
    ctx.font = 'bold 72px STKaiti, KaiTi, Songti SC, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = i === 4 || i === 11 ? '#f2e7c8' : '#e6cd91'
    ctx.fillText(shopNames[i], x + 256, y + 66)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  function sign(f, u, v, d, w, h, i) {
    if (i === undefined || i === null || i < 0) return
    f.cub(u, v - 0.035, d - 0.055, w + 0.1, h + 0.07, 0.095, 0x493c30)
    const a = [f.p(u - w / 2, v, d), f.p(u + w / 2, v, d), f.p(u + w / 2, v + h, d), f.p(u - w / 2, v + h, d)]
    const U = (i % 2) / 2,
      W = 1 - (Math.floor(i / 2) + 1) / 8,
      k = signs.p.length / 3
    a.forEach((p, j) =>
      signs.point(
        p,
        0xffffff,
        1,
        ...[
          [U + 0.003, W + 0.003],
          [U + 0.497, W + 0.003],
          [U + 0.497, W + 0.122],
          [U + 0.003, W + 0.122]
        ][j]
      )
    )
    signs.idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  function F(x, z, yaw, b) {
    if (!b) {
      const key = Math.floor(x / 34) + ':' + Math.floor(z / 29)
      b = buildingChunks.get(key)
      if (!b) {
        b = new Batch()
        buildingChunks.set(key, b)
      }
    }
    return frame(b, x, base, z, yaw)
  }
  function simplifiedHouse(x, z, w, d, h, yaw) {
    const f = F(x, z, yaw),
      wall = pick([0xd7d5c8, 0xe0ded2, 0xdad8cc, 0xd1d0c5]),
      roofColor = pick([0x53595a, 0x4b4f53, 0x555b5c, 0x4d5253])
    f.cub(0, 0, -d / 2, w, 0.28, d, 0x999b91)
    f.cub(0, 0.28, -d / 2, w, h - 0.28, d, wall)
    const peak = 1.3 + d * 0.03,
      over = 0.25,
      n = Math.ceil(w / 0.32)
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n - 0.5) * (w + 0.35),
          b = ((i + 1) / n - 0.5) * (w + 0.35),
          z1 = -d / 2 + s * (d / 2 + over),
          z2 = -d / 2
        f.face([a, h, z1], [b, h, z1], [b, h + peak, z2], [a, h + peak, z2], roofColor, 0.92 + 0.11 * (i % 2))
      }
      f.face([(s * w) / 2, h, 0.03], [(s * w) / 2, h + peak, -d / 2], [(s * w) / 2, h, -d - 0.03], null, wall)
    }
    f.rod(
      [-w / 2 - 0.18, h + peak, -d / 2],
      [w / 2 + 0.18, h + peak, -d / 2],
      0.075,
      0x45494b,
      0.075,
      5,
      false
    )
  }
  function lantern(x, y, z, r = 0.17) {
    rod([x, y + r * 1.7, z], [x, y + r * 0.85, z], 0.01, 0.014, woodDark)
    const hues = [0xac392c, 0xc14330, 0xd94c33, 0xb9472f],
      f = frame(glow, x, y, z)
    // Curving silk ribs are visible from both street and gate close-ups.
    const rows = 10,
      n = 20,
      first = f.b.p.length / 3
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        v = (t * 2 - 1) * r,
        rad = r * (0.45 + 0.55 * Math.sin(t * PI) ** 0.64)
      for (let i = 0; i <= n; i++) {
        let a = (i * PI * 2) / n,
          R = rad * (i % 2 ? 0.985 : 1.013)
        const p = f.b.point(
          f.p(cos(a) * R, v, sin(a) * R),
          hues[Math.floor(i / 2) % hues.length],
          0.97 + 0.03 * cos(t * PI * 2)
        )
        if (i && j) f.b.idx.push(p - n - 2, p - n - 1, p, p - n - 2, p, p - 1)
      }
    }
    for (const s of [-1, 1])
      rod(
        [x, y + s * r * 0.98 - 0.016, z],
        [x, y + s * r * 0.98 + 0.016, z],
        r * 0.49,
        r * 0.49,
        0x855b36,
        details,
        16
      )
    rod([x, y - r, z], [x, y - r * 1.52, z], 0.014, 0.023, 0xad332b)
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3
      rod(
        [x + cos(a) * 0.014, y - r * 1.38, z + sin(a) * 0.014],
        [x + cos(a) * 0.039, y - r * 1.77, z + sin(a) * 0.039],
        0.005,
        0.002,
        0x9f3a2b,
        details,
        4
      )
    }
  }
  const leafTint = (c, f = 1) => new T.Color(shade(c, f)).toArray().map((k) => k ** 0.455)
  function cluster(x, y, z, w, h, c, type = 6) {
    leaf.root.push(x, y, z)
    leaf.shape.push(w, h, type)
    leaf.tint.push(...leafTint(c))
  }
  function tree(x, z, h, c = pick(pine), spread = 1) {
    const y = terrainY(x, z),
      local = random(Math.floor(271 + x * 135.17 + z * 347.81)),
      a0 = local() * PI * 2
    const trunk = [x, y, z],
      knee = [x + cos(a0) * h * 0.025, y + h * 0.21, z + sin(a0) * h * 0.025],
      p = [x + cos(a0) * h * 0.049, y + h * 0.47, z + sin(a0) * h * 0.049]
    rod(trunk, knee, h * 0.051, h * 0.039, 0x655844)
    rod(knee, p, h * 0.039, h * 0.023, 0x76654e)
    for (let k = 0; k < 6; k++) {
      const a = (k * PI) / 3 + a0,
        rr = h * (0.075 + local() * 0.05),
        q = [x + cos(a) * rr, y + 0.025, z + sin(a) * rr]
      rod(
        q,
        [x + cos(a) * h * 0.022, y + h * 0.055, z + sin(a) * h * 0.022],
        h * 0.017,
        h * 0.025,
        0x695a45,
        wood,
        6
      )
    }
    for (let k = 0; k < 12; k++) {
      const a = k * 2.399 + a0,
        r = h * (0.12 + (k % 5) * 0.077) * spread,
        q = [x + cos(a) * r, y + h * (0.76 + rng() * 0.18), z + sin(a) * r],
        mid = [p[0] + (q[0] - p[0]) * 0.56, y + h * (0.62 + local() * 0.06), p[2] + (q[2] - p[2]) * 0.56]
      rod(k % 3 === 0 ? knee : p, mid, h * 0.019, h * 0.012, 0x77654e)
      rod(mid, q, h * 0.012, h * 0.004, 0x73614b)
      const tint = leafTint(c)
      leaf.root.push(q[0], q[1] - h * 0.17, q[2])
      leaf.shape.push(h * 0.42 * spread * (k % 2 ? -1 : 1), h * 0.39, 6 + (k % 2))
      leaf.tint.push(...tint.map((n) => clamp(n * (0.9 + rng() * 0.18))))
      if (k < 8) {
        leaf.root.push(q[0] + cos(a) * h * 0.13, q[1] - h * 0.25, q[2] + sin(a) * h * 0.13)
        leaf.shape.push(h * 0.3 * spread, h * 0.32, 6 + (k % 2))
        leaf.tint.push(...tint.map((n) => n * 0.93))
      }
      // Smaller subsidiary leaf clusters close the silhouette between boughs;
      // instead of a row of identical spheres, use different atlas lobes.
      for (let j = 0; j < 2; j++) {
        const t = local(),
          rad = (0.055 + t * 0.145) * h * spread,
          b = a + (j ? 1 : -1) * 0.83
        const Q = [q[0] + cos(b) * rad, q[1] + (local() - 0.6) * h * 0.22, q[2] + sin(b) * rad]
        cluster(
          Q[0],
          Q[1] - h * 0.086,
          Q[2],
          h * (0.14 + local() * 0.13) * spread * (j ? -1 : 1),
          h * (0.16 + local() * 0.12),
          shade(c, 0.86 + local() * 0.19),
          4 + ((k + j) % 4)
        )
      }
    }
  }
  // Low ceramic pots filled with radial broad-leaved greenery at the gateways.
  function planter(x, z, r = 0.55) {
    const y = base
    rod([x, y, z], [x, y + 0.22, z], r * 0.67, r, 0x8d6951, details, 12)
    rod([x, y + 0.22, z], [x, y + 0.55, z], r, r * 0.83, 0xb08b69, details, 14)
    rod([x, y + 0.55, z], [x, y + 0.59, z], r * 0.78, r * 0.78, 0x6f7752, details, 12)
    for (let i = 0; i < 15; i++) {
      const a = i * 2.399,
        L = r * (1.4 + rng() * 0.65),
        h = 0.65 + rng() * 0.5,
        tip = [x + cos(a) * L, y + 0.58 + h * 0.3, z + sin(a) * L]
      const q = [x + cos(a) * L * 0.44, y + 0.58 + h, z + sin(a) * L * 0.44],
        B = [x, y + 0.56, z]
      const w = 0.095 + rng() * 0.055,
        p = [q[0] + sin(a) * w, q[1], q[2] - cos(a) * w],
        s = [q[0] - sin(a) * w, q[1], q[2] + cos(a) * w]
      const co = pick([0x567d3f, 0x668a43, 0x6e8e4a, 0x476b3b]),
        mid = [(B[0] + q[0]) * 0.5, (B[1] + q[1]) * 0.5 + 0.1, (B[2] + q[2]) * 0.5],
        tail = [(tip[0] + q[0]) * 0.5, (tip[1] + q[1]) * 0.5 + 0.05, (tip[2] + q[2]) * 0.5]
      const side = (pt, u) => [pt[0] + sin(a) * u, pt[1] - 0.03, pt[2] - cos(a) * u]
      for (const k of [-1, 1]) {
        const P = side(mid, w * 0.63 * k),
          Q = side(q, w * k),
          R = side(tail, w * 0.61 * k)
        details.face(B, P, mid, null, shade(co, 1.02 + k * 0.07))
        details.face(mid, P, Q, q, shade(co, 1.02 + k * 0.07))
        details.face(q, Q, R, tail, shade(co, 0.99 + k * 0.07))
        details.face(tail, R, tip, null, shade(co, 0.96 + k * 0.07))
      }
      rod(B, mid, 0.01, 0.005, 0x72914e, details, 5)
      rod(mid, q, 0.006, 0.003, 0x789951, details, 5)
    }
  }
  function teapot(x, y, z, r = 0.095) {
    // Small wheel-thrown pottery silhouette; cup rims catch the light.
    rod([x, y, z], [x, y + 0.025, z], r * 0.64, r * 0.85, 0x9f683f, details, 12)
    rod([x, y + 0.025, z], [x, y + r * 0.83, z], r * 0.85, r, 0xb58052, details, 12)
    rod([x, y + r * 0.83, z], [x, y + r * 1.19, z], r, r * 0.66, 0xad7247, details, 12)
    rod([x, y + r * 1.19, z], [x, y + r * 1.36, z], r * 0.67, r * 0.69, 0x91603e, details, 12)
    rod([x, y + r * 1.36, z], [x, y + r * 1.49, z], r * 0.15, r * 0.17, 0x76513c, details, 8)
    rod(
      [x + r * 0.6, y + r * 0.65, z],
      [x + r * 1.32, y + r * 0.98, z],
      r * 0.23,
      r * 0.18,
      0xa7734b,
      details,
      8
    )
    rod(
      [x + r * 1.32, y + r * 0.98, z],
      [x + r * 1.49, y + r * 1.22, z],
      r * 0.18,
      r * 0.14,
      0xa7734b,
      details,
      8
    )
    for (let j = 0; j < 8; j++) {
      const a = -PI / 2 + (j * PI) / 8,
        b = a + PI / 8,
        p = (t) => [x - r * 0.76 - cos(t) * r * 0.6, y + r * 0.77 + sin(t) * r * 0.42, z]
      rod(p(a), p(b), r * 0.105, r * 0.105, 0x8a5738, details, 5)
    }
  }
  function cup(x, y, z, co = 0xd1c6a8, r = 0.038) {
    rod([x, y, z], [x, y + 0.038, z], r * 0.73, r, co, details, 10)
    rod([x, y + 0.038, z], [x, y + 0.041, z], r * 0.94, r * 0.94, shade(co, 0.88), details, 10)
    rod([x, y + 0.041, z], [x, y + 0.042, z], r * 0.72, r * 0.72, 0x7e5a3d, details, 12)
  }
  function chair(x, z, yaw = 0) {
    const f = frame(details, x, base, z, yaw),
      col = 0x7e6750
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        f.rod([a * 0.19, 0, b * 0.18], [a * 0.16, 0.41, b * 0.15], 0.023, col, 0.021, 6, false)
    for (let i = 0; i < 6; i++)
      f.cub((i - 2.5) * 0.067, 0.41, 0, 0.06, 0.034, 0.37, shade(col, 0.94 + 0.02 * i))
    for (const a of [-1, 1])
      f.rod([a * 0.17, 0.42, -0.16], [a * 0.18, 0.86, -0.202], 0.027, col, 0.022, 7, false)
    for (const yy of [0.56, 0.7, 0.84]) f.cub(0, yy, -0.2, 0.37, 0.045, 0.045, col)
  }
  function whiteWall(f, w, h = 2.95) {
    f.cub(0, 0, 0, w, 0.36, 0.43, 0xa8a89f)
    f.cub(0, 0.36, 0, w, h - 0.36, 0.36, plaster)
    f.cub(0, h, 0, w + 0.04, 0.13, 0.56, gray)
    for (const side of [-1, 1]) {
      const g = side === 1 ? f : f.turn(PI)
      const n = Math.ceil(w / 0.72),
        step = w / n
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) * step - w / 2
          g.panel(
            x,
            0.02 + j * 0.111,
            0.219,
            step - 0.015,
            0.097,
            [0x98998d, 0x93958b, 0xa2a093, 0x8c9084][(i + j * 2) % 4]
          )
        }
      for (let j = 0, n = Math.ceil(w / 0.75); j < n; j++) {
        const X = ((j + 0.5) * w) / n - w / 2
        g.panel(
          X,
          0.366,
          0.184,
          w / n - 0.008,
          0.16 + 0.17 * sin(X * 2.1) ** 2,
          shade(plaster, 0.86 + 0.04 * sin(X))
        )
      }
    }
    for (let i = 0, n = Math.ceil(w / 0.21); i < n; i++)
      f.cub(((i + 0.5) * w) / n - w / 2, h + 0.13, 0, w / n - 0.01, 0.09, 0.6, i % 2 ? 0x454b4b : 0x606260)
  }
  // Three distinct real-world landmark forms: pale carved stone, ochre arched masonry, and modest street façades.
  stoneArch(F(435, -1.4, PI / 2), { width: 10.4, signIndex: 0, style: 'wulixiangcheng', sign })
  for (const z of [-3.8, -1.7, 1.7, 3.8]) {
    lantern(435.6, 5.05, z - 1.4, 0.28)
    rod([435.6, 5.37, z - 1.4], [435.15, 7.4, z - 1.4], 0.024, 0.024, woodDark)
  }
  stoneArch(F(-87, 0, PI / 2), { width: 11.5, signIndex: 3, style: 'mountain', sign })
  stoneArch(F(-11, -70, -PI / 2), { width: 8.7, signIndex: 4, style: 'stone', sign })
  section(transverse, () => stoneArch(F(0, -205, PI), { width: 8.2, signIndex: 15, style: 'wood', sign }))
  for (const s of [-1, 1]) {
    for (const [x, z, r] of [
      [437, s * 5.3 - 1.4, 0.64],
      [442, s * 4 - 1.4, 0.57],
      [431, s * 5.25 - 1.4, 0.61],
      [-10, -70 + s * 4.75, 0.47]
    ])
      planter(x, z, r)
    tree(434, s * 8.2 - 1.4, 9.3)
    tree(445, s * 7.2 - 1.4, 8.1)
  }
  // Varied single-storey halls, irregular roof heights and occasional actual shopfronts.
  let count = 0
  section(direct, () => {
    for (const r of rows) {
      let a = r.from
      while (a + 3 < r.to) {
        const w = Math.min(r.to - a, 5.5 + rng() * 4.4),
          t = a + w / 2
        const x = r.axis === 'x' ? t : r.front,
          z = r.axis === 'x' ? r.front : t
        const f = F(x, z, r.yaw),
          shop = r.axis === 'z' ? rng() < 0.54 : rng() < 0.2,
          d = r.depth * (0.82 + rng() * 0.35)
        if (shop) {
          streetHouse(f, {
            width: w - 0.18,
            depth: d,
            floors: rng() < 0.32 ? 2 : 1,
            style: 'shop',
            signIndex: count % 2 ? 5 : 6,
            sign
          })
          if (count % 3 === 0)
            for (const s of [-1, 1]) {
              const p = f.p(s * w * 0.3, 2.5, 0.73)
              lantern(...p, 0.15)
            }
        } else {
          shrineFront(f, {
            width: w - 0.12,
            depth: d,
            height: 3.4 + rng() * 0.9,
            style: count % 7 === 0 ? 'rich' : count % 3 === 0 ? 'brick' : 'plain',
            open: false,
            signIndex:
              r.axis === 'x' && Math.abs(t - 74) < 4
                ? 7
                : r.axis === 'z' && Math.abs(t + 99) < 4
                  ? 8
                  : r.axis === 'z' && Math.abs(t + 48) < 4
                    ? 9
                    : undefined,
            sign
          })
        }
        if (shop && count % 2 === 0) {
          const q = f.p(w * 0.29, 0, 0.94),
            q2 = f.p(-w * 0.29, 0, 0.92)
          for (const [X, Y, Z] of [q, q2]) {
            rod([X, Y, Z], [X, Y + 0.33, Z], 0.19, 0.25, 0xa6815d, details, 10)
            const c = new T.Color(0x799150).toArray().map((k) => k ** 0.455)
            leaf.root.push(X, Y + 0.27, Z)
            leaf.shape.push(0.66, 0.66, 6)
            leaf.tint.push(...c)
          }
          f.cub(0, 0.72, 1.07, 1.6, 0.08, 0.6, 0x8b6f51)
          for (const u of [-0.67, 0.67]) f.cub(u, 0.04, 1.07, 0.1, 0.68, 0.44, woodDark)
          for (let i = 0; i < 4; i++) {
            const [X, Y, Z] = f.p((i - 1.5) * 0.27, 0.8, 1.06),
              co = pick([0xc9a986, 0xcbc6a6, 0x9e8869])
            if (i === 0) teapot(X, Y, Z, 0.08)
            else cup(X, Y, Z, co, 0.045)
          }
        }
        count++
        a += w
      }
    }
  })
  // The northbound cross street and the long eastern turn have their own
  // alignments. Leave the connection to the waterfront clear.
  section(transverse, () => {
    for (const t of [-1, 1])
      for (let m = 23; m < 200; m += 8) {
        if (t === 1 && Math.abs(m - 77) < 15) continue
        streetHouse(F(5.3 * t, -m, (-t * PI) / 2), {
          width: 7.75,
          depth: 8,
          floors: rng() > 0.7 ? 2 : 1,
          style: 'shop',
          signIndex: (count++ % 2) + 5,
          sign
        })
        if (m % 24 === 23) tree(t * 4.3, -m + 1, 7)
      }
  })
  for (let m = 3; m < 165; m += 9) {
    const [x, z] = straight.at(m),
      [a, b] = straight.at(m + 3),
      angle = Math.atan2(z - b, a - x)
    for (const t of [-1, 1]) {
      const dx = sin(angle) * t,
        dz = cos(angle) * t
      if (m < 115)
        streetHouse(F(x + dx * 7, z + dz * 7, angle + (t === 1 ? PI : 0)), {
          width: 8.6,
          depth: 9,
          floors: m % 3 ? 1 : 2,
          style: 'shop',
          sign
        })
      if (m % 18 === 3) tree(x + dx * 5.3, z + dz * 5.3, 8)
    }
  }
  // Fan Wenzheng Shrine: street-facing entrance, successive courts, small garden and a rear hall.
  {
    const c = compounds[0],
      f = F(c.x, c.z, c.yaw)
    pave(c.x, c.z - 12.8, c.width - 1, 24.5, 0.77)
    shrineFront(f, {
      width: c.width,
      depth: 4.15,
      height: 3.55,
      style: 'fan',
      open: true,
      signIndex: 1,
      sign
    })
    for (const s of [-1, 1]) whiteWall(f.turn(PI / 2, s * (c.width / 2 - 0.18), 0, -13.5), 23, 2.75)
    const mid = f.turn(0, 0, 0, -9.0)
    hall(mid, 12, 4.5, 0.34, 3.15, false)
    const rear = f.turn(0, 0, 0, -24.0)
    hall(rear, 12.7, 4.1, 0.34, 3.45, false)
    sign(rear, 0, 3.25, 2.32, 3.35, 0.48, 14)
    const pool = f.turn(0, -2.4, 0, -16.3)
    pool.cub(0, 0.02, 0, 5.4, 0.24, 5.1, 0x94978a)
    pool.cub(0, 0.265, 0, 4.95, 0.04, 4.65, 0x537968)
    for (let j = 0; j < 7; j++) pool.cub(0, 0.32, (j - 3) * 0.68, 0.9, 0.1, 0.67, pick(rock))
    tree(c.x + 4.1, c.z - 15.5, 7.7, 0x74924e)
    rod(
      [c.x - 4.1, base, c.z - 19.0],
      [c.x - 4.1, base + 0.71, c.z - 19.0],
      0.47,
      0.47,
      0x8e9289,
      details,
      15
    )
  }
  // The academy lies in the western heritage area, north of the temple and west of the garden.
  {
    const c = compounds[1],
      f = F(c.x, c.z, c.yaw)
    pave(c.x + 8, c.z, 15, 15, 0.68)
    shrineFront(f, {
      width: c.width,
      depth: 4.2,
      height: 3.8,
      style: 'academy',
      open: true,
      signIndex: 2,
      sign
    })
    const g = f.turn(0, 0, 0, -8.2)
    hall(g, 11.8, 4.4, 0.3, 3.35, false)
    for (const s of [-1, 1]) whiteWall(f.turn(PI / 2, (s * c.width) / 2, 0, -6.6), 12.2, 2.5)
    const p = f.p(-6.7, 0, 0.55)
    tree(p[0], p[2], 11.2, 0xc09838, 1.1)
    const q = f.p(7.5, 0, -1)
    streetHouse(F(q[0], q[2], c.yaw), { width: 6, depth: 7, floors: 1, style: 'weathered', sign })
  }
  section(
    (x, z) => [x - 78, z],
    () => {
      // Former temple gateway looks into a layered courtyard rather than blank terrain.
      pave(-24, 0, 31, 15, 0.7)
      const inner = F(-32, 0, PI / 2)
      hall(inner, 13.4, 7.5, 0.48, 4.2, false)
      for (const s of [-1, 1]) {
        whiteWall(F(-21, s * 11.6, 0), 18, 2.8)
        const st = F(-12.7, s * 5.0, PI / 2, details)
        st.cub(0, 0, 0, 1.03, 0.27, 1.03, 0x9b9f95)
        st.rod([0, 0.27, 0], [0, 2.7, 0], 0.22, 0x9c9e92, 0.18, 8)
        for (let j = 0; j < 5; j++)
          st.rod([0, 0.36 + j * 0.46, 0], [0, 0.46 + j * 0.46, 0], 0.26, 0xb0b0a3, 0.26, 8)
        st.rod([0, 2.7, 0], [0, 3.09, 0], 0.39, 0x92998e, 0.14, 8)
        tree(-24, s * 8.9, 9.8, s === 1 ? 0xbca350 : 0x64854d)
      }
    }
  )
  for (let j = 0; j < 54; j++) {
    const x = -106 - rng() * 69,
      z = -57 - rng() * 133
    tree(x, z, 6 + 8 * rng())
  }
  whiteWall(F(-94, -30, PI / 2), 40, 3.1)
  pave(-117, -29, 32, 12)
  for (let j = 0; j < 6; j++) tree(-19 + j * 5, -78, 7 + rng() * 5)
  section(riverAt, () => {
    // Unfenced waterside walk; its opposite bank is lined with modest tea rooms and enclosed houses.
    for (const s of [-1, 1]) {
      let x = 8
      while (x < riverEnd - 13) {
        const w = 6.5 + rng() * 5.0,
          m = x + w / 2,
          z = s * (12.2 + rng() * 1.2)
        if (Math.abs(m - bridgeX) > 12) {
          const yaw = s === 1 ? PI : 0,
            f = F(m, z, yaw)
          streetHouse(f, {
            width: w - 0.22,
            depth: 6.5 + rng() * 2.7,
            floors: rng() < 0.28 ? 2 : 1,
            style: count % 3 === 0 ? 'shop' : 'house',
            signIndex: count % 5 === 0 ? 12 + (s === 1 ? 1 : 0) : undefined,
            sign
          })
          count++
        }
        x += w
      }
    }
    // Quarry-grey pedestrian stone bridge. Arched masonry side faces follow the deck.
    const bridgeZ = 0,
      bridge = frame(details, bridgeX, 0, bridgeZ, 0)
    const lift = (z) => 1.35 + 2.05 * Math.max(0, 1 - (z / 7.1) ** 2)
    for (let j = 0; j < 29; j++) {
      const a = -7.4 + (j * 14.8) / 29,
        b = a + 14.8 / 29,
        ya = lift(a),
        yb = lift(b)
      const bot = (z) =>
        Math.abs(z) > 5.05 ? -0.22 : 0.12 + 2.08 * Math.sqrt(Math.max(0, 1 - (z / 5.05) ** 2))
      bridge.face([-1.85, ya, a], [1.85, ya, a], [1.85, yb, b], [-1.85, yb, b], pick(rock))
      for (const s of [-1, 1]) {
        bridge.face(
          [s * 1.85, bot(a), a],
          [s * 1.85, bot(b), b],
          [s * 1.85, yb, b],
          [s * 1.85, ya, a],
          pick(rock)
        )
        // Thin joint face follows the arched deck rather than extruding blocks
        // into the canal. Each segment catches a different stone hue.
        if (j % 2 === 0)
          bridge.face(
            [s * 1.856, bot(a) + 0.025, a + 0.013],
            [s * 1.856, bot(b) + 0.025, b - 0.013],
            [s * 1.856, yb - 0.045, b - 0.013],
            [s * 1.856, ya - 0.045, a + 0.013],
            shade(stone, 1 + 0.08 * sin(j * 1.97))
          )
        bridge.rod([s * 1.72, ya + 0.12, a], [s * 1.72, yb + 0.12, b], 0.19, 0x9b9c94, 0.19, 7)
        if (j % 3 === 0) bridge.cub(s * 1.73, ya, a, 0.31, 0.75, 0.31, 0x9c9f95)
        bridge.rod([s * 1.73, ya + 0.81, a], [s * 1.73, yb + 0.81, b], 0.12, 0x999d95, 0.12, 7)
      }
    }
    // Individual radially jointed voussoirs around the arch opening.
    for (const s of [-1, 1])
      for (let j = 0; j < 32; j++) {
        const a = ((j + 0.019) * PI) / 32,
          b = ((j + 0.981) * PI) / 32
        const p = (t, r) => [s * 1.864, 0.12 + (2.08 + r) * sin(t), (5.05 + r) * cos(t)]
        bridge.face(p(a, 0), p(b, 0), p(b, 0.23), p(a, 0.23), [0xa1a398, 0x94988e, 0xb0b0a1, 0x95978c][j % 4])
        bridge.face(p(a, 0.233), p(b, 0.233), p(b, 0.256), p(a, 0.256), 0x767b70)
      }
    for (const s of [-1, 1]) {
      const f = F(bridgeX + s * 1.9, bridgeZ + s * 8.05, s === 1 ? PI : 0.0, details)
      sign(f, 0, 0.65, 0.14, 2.25, 0.4, 11)
    }
    // Short discontinuous low stone railings, trees, and tea tables on the water's edge.
    for (let x = 24; x < riverEnd; x += 3.7) {
      if (Math.abs(x - bridgeX) < 9 || x % 29 < 7) continue
      for (const s of [-1, 1]) {
        const z = s * 5.65,
          yaw = 0
        block(x, base, z, 0.29, 0.86, 0.29, 0xa4a49a, yaw, details)
        if (x % 13 < 10) block(x + 1.75, base + 0.6, s * 5.65, 3.5, 0.19, 0.19, 0xa3a499, yaw, details)
      }
    }
    for (let x = 31; x < riverEnd; x += 15.0) {
      for (const s of [-1, 1]) {
        const z = s * 10.5
        if (Math.abs(x - bridgeX) < 12 || Math.abs(x - 67) < 11) continue
        tree(x, z, 5.8 + rng() * 4, pick(pine))
      }
      if (x % 31 < 15) {
        const z = 10.7
        rod([x, base, z], [x, base + 0.62, z], 0.075, 0.075, woodDark)
        rod([x, base + 0.61, z], [x, base + 0.69, z], 0.41, 0.41, 0x806953, details, 14)
        teapot(x, base + 0.69, z, 0.087)
        for (let j = 0; j < 3; j++) {
          const a = (j * PI * 2) / 3 + 0.25
          cup(x + 0.25 * cos(a), base + 0.69, z + 0.25 * sin(a), j % 2 ? 0xcfc2a3 : 0xb8c1ad)
        }
        for (const s of [-1, 1]) chair(x + s * 0.63, z, s === 1 ? PI / 2 : -PI / 2)
      }
    }
  })
  for (let i = 0; i < 21; i++) {
    const x = 26 + i * 19.3,
      t = i % 2 ? 1 : -1
    tree(x, streetZ(x) + t * 4.25, 7 + rng() * 3)
  }
  for (const [x, z, h] of [
    [-83, 11, 12],
    [-82, -12, 9],
    [-96, -11, 14],
    [-97, 13, 10],
    [-132, -43, 10],
    [-141, -16, 12],
    [-6, -75, 8],
    [-3, -64, 10],
    [8, -65, 9],
    [128, 4, 8],
    [108, -4, 9]
  ])
    tree(x, z, h)
  for (let x = -184; x < -88; x += 12) {
    simplifiedHouse(x, 15, 11.2, 9.5, 5, PI)
    tree(x + 1, 10, 6 + rng() * 5)
  }
  for (let m = 306; m < 610; m += 9) {
    for (const side of [-1, 1]) {
      const [x, z] = riverAt(m, side * (10 + rng() * 5))
      tree(x, z, 7 + rng() * 5)
    }
  }
  // Rear courts are coarser than the public fronts. Keep them clear of all streets.
  for (let z = -287; z <= 48; z += 16) {
    for (let x = -182; x < 523; x += 13.5) {
      const X = x + 3 * rng(),
        Z = z + rng() * 2
      if (
        (X < -90 && Z > -203) ||
        (X < 0 && Z > -54) ||
        (Math.abs(Z + 70) < 16 && X < 24) ||
        (X > 103 && X < 136 && Z > -46 && Z < 0) ||
        straight.nearest(X, Z)[1] < 22 ||
        cross.nearest(X, Z)[1] < 24 ||
        west.nearest(X, Z)[1] < 22 ||
        water.nearest(X, Z)[1] < 31
      )
        continue
      if (rng() < 0.16) tree(X, Z, 7 + 5 * rng())
      else simplifiedHouse(X, Z, 11 + rng() * 2, 9.3, rng() > 0.68 ? 6.2 : 3.75, rng() > 0.5 ? PI : 0)
      count++
    }
  }
  // Mountain ridges follow a gentler, densely forested rounded silhouette with a separate Xishan peak.
  const towerX = 317,
    towerZ = 192,
    towerY = terrainY(towerX, towerZ)
  const tower = pagoda().build()
  tower.translate(towerX, towerY, towerZ)
  world.mesh(tower, 'SOLID', true)
  const rngHill = random(954317)
  for (let j = 0; j < 6850; j++) {
    const x = -180 + rngHill() * 650,
      z = 52 + rngHill() * 303,
      y = terrainY(x, z)
    const r = Math.hypot(x - towerX, z - towerZ)
    if (y < base + 2.8 || r < 8.5) continue
    const patch = 0.48 + 0.26 * sin(x * 0.061 + sin(z * 0.045) * 2.8) + 0.18 * cos(z * 0.085 - x * 0.044)
    const size = 4.4 + rngHill() * 5.6 + patch * 4.0,
      c =
        pine[
          Math.min(pine.length - 1, Math.floor(clamp(0.18 + patch * 0.49 + rngHill() * 0.42) * pine.length))
        ]
    // Full-tree cutouts and smaller crown clusters give a denser, more varied
    // wooded slope; the former anonymous billboard crowns left bare gaps.
    const h = r < 22 ? Math.min(7.4, size * 0.8) : size
    cluster(
      x,
      y - 0.32,
      z,
      h * (0.82 + rngHill() * 0.42) * (j % 2 ? -1 : 1),
      h,
      shade(c, 0.88 + rngHill() * 0.17),
      j % 9 === 0 ? 3 : j % 2
    )
    if (j % 7 === 0 && r > 15) {
      const a = j * 2.399
      cluster(
        x + cos(a) * h * 0.2,
        y + h * 0.36,
        z + sin(a) * h * 0.15,
        h * 0.66,
        h * 0.64,
        shade(c, 0.91 + rngHill() * 0.24),
        6 + (j % 2)
      )
    }
    if (z < 90 && j % 3 === 0) rod([x, y, z], [x, y + h * 0.68, z], h * 0.028, h * 0.011, 0x6d5a45, wood)
  }
  for (let j = 0; j < 32; j++) {
    const a = j * 2.399,
      r = 11 + rngHill() * 18,
      x = towerX + cos(a) * r,
      z = towerZ + sin(a) * r,
      h = 5.5 + rngHill() * 4,
      y = terrainY(x, z)
    cluster(x, y - 0.1, z, h, h, pine[j % pine.length], j % 3 === 0 ? 3 : j % 2)
  }
  // Visitors are scaled to human height and kept off the camera's walking route.
  function person(x, z, i) {
    const y = terrainY(x, z) + 0.05,
      h = 1.55 + rng() * 0.24,
      c = pick([0x687d79, 0xa28870, 0x596c79, 0x946b60, 0x646d5a, 0xbfb8ab])
    const r = random(Math.floor(791 + x * 113.4 + z * 59.3)),
      f = frame(wood, x, y, z, (r() - 0.5) * PI * 2),
      scale = h / 1.7
    const skin = [0xc8a78c, 0xd0b197, 0xb99279][Math.floor(r() * 3)],
      pants = [0x45504e, 0x4b4d52, 0x6e6658][Math.floor(r() * 3)]
    const v = (p) => p.map((n) => n * scale),
      rodS = (a, b, R, S, col, n = 8) => f.rod(v(a), v(b), R * scale, col, S * scale, n, true)
    function ell(cx, cy, cz, rx, ry, rz, col) {
      const n = 12,
        rows = 8,
        k = f.b.p.length / 3
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= n; i++) {
          let a = (i * PI * 2) / n,
            t = (j * PI) / rows
          const id = f.b.point(
            f.p(...v([cx + rx * sin(t) * cos(a), cy + ry * cos(t), cz + rz * sin(t) * sin(a)])),
            col,
            0.88 + 0.12 * sin(t)
          )
          if (i && j) {
            let a = id - n - 2
            f.b.idx.push(a, a + 1, id, a, id, id - 1)
          }
        }
    }
    for (const side of [-1, 1]) {
      const s = side * 0.1,
        offset = side * (0.025 + r() * 0.045)
      rodS([s, 0.09, offset], [s * 1.05, 0.44, offset * 0.35], 0.057, 0.072, pants)
      rodS([s * 1.05, 0.44, offset * 0.35], [s, 0.76, 0], 0.072, 0.097, pants)
      ell(s, 0.053, offset + 0.041, 0.068, 0.044, 0.108, 0x3b3d3c)
      const bend = side * (0.012 + r() * 0.038)
      rodS([side * 0.19, 1.34, 0], [side * 0.23, 1.115, 0.024], 0.064, 0.047, c)
      rodS(
        [side * 0.23, 1.115, 0.024],
        [side * (0.23 + bend), 0.94, 0.031 + side * 0.04],
        0.045,
        0.031,
        skin,
        7
      )
      ell(side * (0.23 + bend), 0.922, 0.031 + side * 0.04, 0.036, 0.057, 0.031, skin)
    }
    ell(0, 1.075, 0, 0.18, 0.27, 0.103, c)
    ell(0, 0.8, 0, 0.154, 0.125, 0.098, pants)
    rodS([0, 1.31, 0], [0, 1.43, 0], 0.065, 0.064, skin)
    ell(0, 1.54, 0.012, 0.088, 0.122, 0.085, skin)
    ell(0, 1.615, -0.005, 0.089, 0.067, 0.083, 0x3d3630)
    for (const side of [-1, 1]) ell(side * 0.09, 1.54, 0.012, 0.017, 0.03, 0.022, skin)
    if (r() > 0.59) {
      f.cub(0.12 * scale, 0.88 * scale, -0.1 * scale, 0.14 * scale, 0.22 * scale, 0.13 * scale, 0x696354)
      rodS([-0.115, 1.32, 0.1], [0.13, 0.9, 0.105], 0.016, 0.016, 0x655442, 5)
    }
  }
  for (let i = 0; i < 42; i++) {
    const x = 20 + i * 9.6
    person(x, streetZ(x) + (i % 2 ? -1 : 1) * (2.55 + rng() * 0.55), i)
  }
  section(riverAt, () => {
    for (let x = 19; x < 250; x += 14) person(x, 10.3, 1)
  })
  section(transverse, () => {
    for (let z = -26; z > -190; z -= 17) person(-2.7, z, 2)
  })
  for (const [x, z] of [
    [440, -4.5],
    [446, 1.7],
    [431, 1.6],
    [17, -4],
    [6, 3.4],
    [-3, -3.5],
    [-6, -73]
  ])
    person(x, z, 3)
  paving.add(world)
  for (const chunk of buildingChunks.values()) chunk.add(world)
  details.add(world)
  wood.add(world)
  const g = glow.add(world, 'GLOW', false)
  if (g) g.geometry.attributes.color.array.forEach((v, i, a) => (a[i] = v ** 2.2))
  const sm = world.mesh(signs.build(), 'MODEL', false)
  sm.material = world.material('SIGN', texture)
  sm.userData.kind = 'SIGN'
  const lg = new T.InstancedBufferGeometry()
  lg.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3))
  lg.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  lg.setIndex([0, 1, 2, 0, 2, 3])
  for (const [n, a] of Object.entries(leaf))
    lg.setAttribute(n, new T.InstancedBufferAttribute(Float32Array.from(a), 3))
  lg.instanceCount = leaf.root.length / 3
  const lm = world.mesh(lg, 'LEAF', true)
  lm.frustumCulled = false
  return { tower: [towerX, towerY, towerZ], houseCount: count }
}
