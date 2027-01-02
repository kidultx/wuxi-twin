import { shootPlots } from './shoots.js'
import { Batch } from '../../../shared/batch.js'
import { V, random, sin, cos, TAU, lerp } from '../../../shared/math.js'

// The fields at the east entrance are broad, low plots with narrow earthen
// aisles, not flower-covered mountains. The old tribute tea garden is above
// them, among the woods. These footprints are a scenic approximation.
const flower = { x0: 450, x1: 690, z0: -20, z1: 160 }
const tea = { x0: 15, x1: 230, z0: 45, z1: 200 }
const inRect = (x, z, r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1
export function gardenContains(x, z) {
  return inRect(x, z, flower) || inRect(x, z, tea)
}

const lavender = {
  edge: 0x526c58,
  sides: [0x52516a, 0x605182, 0x515767, 0x57446e],
  crown: [0x7955ae, 0x614193, 0x9269c4, 0x7849a5, 0xa37adc, 0x603884],
  heads: [0x8d67b7, 0x9873cc, 0x7955b3, 0xa986d0, 0x654a9c]
}
const coral = {
  edge: 0x596747,
  sides: [0x97725c, 0x9d7258],
  crown: [0xb56755, 0xc77c60, 0xd99c7a, 0xc98174]
}
const yellow = {
  edge: 0x5e733c,
  sides: [0x87854d, 0x8f9146],
  crown: [0xd1b13f, 0xe1be54, 0xe4c564, 0xc8a83b]
}
const white = {
  edge: 0x597344,
  sides: [0x89966d, 0x879774],
  crown: [0xd3d6bd, 0xe5dfcc, 0xcad8c5, 0xe4e3d7]
}
const leaf = {
  edge: 0x354e2d,
  sides: [0x375a30, 0x466e36, 0x406430, 0x527840],
  crown: [0x49692e, 0x567839, 0x739335, 0x446831, 0x42622b, 0x69883c]
}

/** Place a segmented, terrain-conforming earthen strip along a centre line. */
function strip(batch, height, start, end, line, width, color, lift = 0.14, spacing = 3) {
  const n = Math.ceil((end - start) / spacing)
  const base = batch.p.length / 3
  const columns = 5
  for (let i = 0; i <= n; i++) {
    const u = lerp(start, end, i / n)
    const [x, z] = line(u)
    const [X, Z] = line(u + 0.1)
    const t = Math.atan2(Z - z, X - x)
    for (let j = 0; j < columns; j++) {
      const s = width * (j / (columns - 1) - 0.5)
      const a = x - sin(t) * s,
        b = z + cos(t) * s
      batch.point(
        [a, height(a, b) + lift, b],
        color,
        0.91 + 0.11 * sin(i * 1.87 + j * 2.71) + 0.03 * sin(i * 0.68 + j)
      )
      if (i && j) {
        const k = base + i * columns + j
        batch.idx.push(k - columns - 1, k - columns, k - 1, k - columns, k, k - 1)
      }
    }
  }
}

/** Three-dimensional crop rows. Rounded, gently uneven profiles catch the
 * light much like clipped tea shrubs or low lavender plants. Rows use their
 * own local smoothed cross section, with exposed soil visible between. */
function crop(batch, height, start, end, line, width, plantHeight, palette, rng, step, isTea = false) {
  const count = Math.ceil((end - start) / step)
  const profile = [-1, -0.87, -0.55, 0, 0.55, 0.87, 1]
  const h = [0, 0.48, 0.82, 1, 0.85, 0.47, 0]
  const base = batch.p.length / 3
  for (let i = 0; i <= count; i++) {
    const u = lerp(start, end, i / count)
    const [x, z] = line(u),
      [X, Z] = line(u + 0.08)
    const yaw = Math.atan2(Z - z, X - x)
    const taper = Math.min(1, 0.55 + i * 0.31, 0.55 + (count - i) * 0.31)
    const scallop = 0.93 + 0.075 * sin(u * 7.12) + 0.035 * cos(u * 12.38)
    const w = width * taper * scallop * (0.92 + rng() * 0.15)
    const ph = plantHeight * (0.84 + rng() * 0.29) * taper * scallop
    for (let j = 0; j < profile.length; j++) {
      const v = (w * profile[j]) / 2
      const a = x - sin(yaw) * v,
        b = z + cos(yaw) * v
      const cols = j === 0 || j === 6 ? [palette.edge] : j === 1 || j === 5 ? palette.sides : palette.crown
      const shade = (isTea ? 0.84 : 0.82) + rng() * 0.31
      const y = height(a, b) + (j === 0 || j === 6 ? -0.14 : 0.1) + ph * h[j] * (0.89 + 0.21 * rng())
      batch.point([a, y, b], cols[Math.floor(rng() * cols.length)], shade)
      if (i && j) {
        const k = base + i * profile.length + j
        batch.idx.push(k - profile.length - 1, k - profile.length, k - 1, k - profile.length, k, k - 1)
      }
    }
  }
}

// A compact three-dimensional spike (as opposed to a billboard): tiny purple
// heads project above the crowded stems on alternating sides of the rows.
function spike(batch, x, y, z, r, h, color, tiltX, tiltZ) {
  const k = batch.p.length / 3,
    n = 4
  for (let j = 0; j < n; j++) {
    const t = (j / n) * TAU
    batch.point([x + r * 0.9 * cos(t), y + h * 0.08, z + r * 0.9 * sin(t)], color, 0.76)
    batch.point([x + tiltX * 0.48 + r * cos(t), y + h * 0.48, z + tiltZ * 0.48 + r * sin(t)], color, 1.02)
  }
  const tip = batch.point([x + tiltX, y + h, z + tiltZ], color, 0.95)
  for (let j = 0; j < n; j++) {
    const a = k + j * 2,
      b = k + ((j + 1) % n) * 2
    batch.idx.push(a, a + 1, b, a + 1, b + 1, b, a + 1, tip, b + 1)
  }
  // Skinny grey-green stems visible between the flower heads.
  const short = 0.16 + h * 0.2,
    r0 = 0.014
  batch.face([x - r0, y - short, z], [x + r0, y - short, z], [x, y + 0.03, z], null, 0x61795b)
  batch.face([x, y - short, z - r0], [x, y - short, z + r0], [x, y + 0.03, z], null, 0x516b50)
}
function blade(b, x, y, z, theta, len, w, rise, col) {
  const u = cos(theta),
    v = sin(theta),
    mx = x + len * 0.46 * u,
    mz = z + len * 0.46 * v
  const a = [x, y, z],
    tip = [x + len * u, y + rise, z + len * v],
    left = [mx - w * v, y + rise * 0.38, mz + w * u],
    right = [mx + w * v, y + rise * 0.38, mz - w * u],
    crown = [mx, y + rise * 0.66 + 0.018, mz]
  b.face(a, left, crown, null, col, 0.92)
  b.face(left, tip, crown, null, col, 1.02)
  b.face(tip, right, crown, null, col, 0.92)
  b.face(right, a, crown, null, col, 0.82)
}
function fieldGeometry(world, terrainY) {
  const shoots = shootPlots(world, false)
  const soil = new Batch(),
    crops = new Batch(),
    blooms = new Batch(),
    rng = random(162904)
  // E-W planting lanes along the gentle foot of the hill. A wide trail runs
  // from the east entrance between two planting blocks, then branches N-S.
  const across = (x) => [x, 69 + 3 * sin((x - 451) * 0.016)]
  const down = (z) => [572 + 2.5 * sin((z + 20) * 0.025), z]
  strip(soil, terrainY, flower.x0, flower.x1, across, 5.2, 0xc9b599, 0.16, 2.6)
  strip(soil, terrainY, flower.z0, flower.z1, down, 4.6, 0xc3b398, 0.17, 2.6)
  strip(soil, terrainY, flower.z0, flower.z1, (z) => [687, z], 4.2, 0xbca78b, 0.15)
  strip(soil, terrainY, 451, 686, (x) => [x, 157 - 1.4 * sin((x - 451) / 48)], 3.6, 0xc3b092, 0.16)

  function plantField(x0, x1, z0, z1, bend, colorOf) {
    const rows = Math.floor((z1 - z0) / 2.48)
    for (let row = 0; row <= rows; row++) {
      const z = z0 + 2.48 * row
      const start = x0 + rng() * 2.1,
        end = x1 - rng() * 2.1
      const palette = colorOf(row, rows)
      const line = (x) => [x, z + bend * sin((x - 520) / 53 + z * 0.009)]
      strip(soil, terrainY, start, end, line, 2.28, 0x74613f, 0.11, 2.8)
      const w = 1.92 + rng() * 0.24,
        h = 0.42 + rng() * 0.1
      crop(crops, terrainY, start, end, line, w, h, palette, rng, 0.68)
      const isLav = palette === lavender
      if (isLav)
        for (let x = start + 0.25; x < end; x += 0.4) {
          const [, center] = line(x)
          for (const s of [-0.66, -0.24, 0.24, 0.66]) {
            const b = center + s + 0.23 * (rng() - 0.5)
            shoots.seed(x + rng() * 0.28, terrainY(x, b) + h * (1 - 0.47 * Math.abs(s)) + 0.07, b)
          }
        }
      // The denser blooms lie along both major paths, including at the ends
      // of rows, as seen at eye level. Farther out the plant profile is enough.
      for (let u = start + 0.5; u < end - 0.5; ) {
        const close = Math.hypot(u - 572, z - 100) < 47 || Math.abs(z - 69) < 8 || Math.abs(u - 572) < 8
        const detail = close || Math.hypot(u - 617, z - 71) < 35
        const [x, zz] = line(u),
          mass = detail ? 4 : rng() > 0.42 ? 2 : 1
        if (detail || rng() > 0.27) {
          for (let j = 0; j < mass; j++) {
            const a = x + (rng() - 0.5) * 0.58,
              b = zz + (rng() - 0.5) * w * 0.86
            const heads = palette.heads || palette.crown
            const c = heads[Math.floor(rng() * heads.length)]
            const frac = Math.sqrt(Math.max(0, 1 - (((b - zz) * 2) / w) ** 2))
            const py = terrainY(a, b) + h * (0.64 + 0.28 * frac) + 0.1
            spike(
              blooms,
              a,
              py,
              b,
              (isLav ? 0.014 : 0.049) + rng() * 0.009,
              (isLav ? 0.115 : 0.09) + rng() * 0.13,
              c,
              (rng() - 0.5) * 0.12,
              (rng() - 0.5) * 0.12
            )
          }
          if (detail) {
            const side = rng() > 0.5 ? -1 : 1
            const a = x + (rng() - 0.5) * 0.25,
              b = zz + side * w * 0.41
            blade(
              blooms,
              a,
              terrainY(a, b) + 0.14,
              b,
              rng() * TAU,
              0.22 + rng() * 0.12,
              0.024,
              0.09,
              0x66866b
            )
          }
        }
        u += detail ? 1.05 + rng() * 0.35 : 2.1 + rng() * 0.62
      }
    }
  }

  // Lavender dominates; a few distinct plots represent the adjacent seasonal
  // mixed flower beds (the larger plantings must read purple from a distance).
  plantField(455, 567, -15, 61, 2.2, () => lavender)
  plantField(578, 683, -15, 28, 1.9, () => lavender)
  plantField(578, 683, 31, 61, 1.5, (r) => (r < 2 ? white : r > 8 ? coral : lavender))
  plantField(455, 567, 77, 150, 2.1, () => lavender)
  plantField(578, 683, 77, 150, -1.6, (r) => (r > 22 ? yellow : r > 18 ? coral : lavender))

  soil.add(world, 'SOLID', false)
  crops.add(world, 'FLOWERS', false)
  blooms.add(world, 'SOLID', false)
  shoots.add()
  windmill(world, terrainY, 554, 65)
}

function teaGeometry(world, terrainY) {
  const leaves = shootPlots(world, true)
  const soil = new Batch(),
    plants = new Batch(),
    shoots = new Batch(),
    rng = random(38524)
  const lane = (z) => [119 + 5.0 * sin((z - 38) * 0.031), z]
  strip(soil, terrainY, 43, 202, lane, 4.5, 0xb1a18a, 0.17, 2)
  // Contour lines wrap around the ridge in two bands. Breaks in the paths
  // allow sight lines across the green rows to surrounding wooded hilltops.
  for (let i = 0; i < 29; i++) {
    const z = 50 + 4.8 * i
    const curve = (x) => [x, z + 6.3 * sin((x - 22) / 68) + 0.00048 * (x - 121) ** 2]
    const left = 21 + i * 0.26 + 8 * sin(i * 0.26) ** 2
    const right = 222 - 8 * sin(i * 0.3) ** 2 - i * 0.18
    const mid = lane(z)[0]
    for (const [lo, hi] of [
      [left, mid - 3.7],
      [mid + 3.7, right]
    ]) {
      strip(soil, terrainY, lo, hi, curve, 2.8, 0x817956, 0.13, 2.6)
      const width = 3.16 + rng() * 0.28,
        h = 0.84 + rng() * 0.18
      crop(plants, terrainY, lo, hi, curve, width, h, leaf, rng, 0.65, true)
      for (let x = lo + 0.2; x < hi; x += 0.48) {
        const [, center] = curve(x)
        for (let j = -3; j <= 3; j++) {
          const offset = j * 0.43 + rng() * 0.12
          const b = center + offset
          leaves.seed(
            x + rng() * 0.2,
            terrainY(x, b) + h * Math.sqrt(1 - ((offset * 2) / width) ** 2) - 0.015,
            b
          )
        }
      }
      // Broad tea leaf silhouettes at shoulder and crest. Keep the distant
      // crop profile simple, with the greatest leaf density near the visitor route.
      for (let x = lo + 0.45; x < hi - 0.35; ) {
        const [, zz] = curve(x),
          detail = Math.hypot(x - 63, zz - 69) < 77 || Math.abs(x - mid) < 14
        const num = detail ? 5 : 2
        for (let j = 0; j < num; j++) {
          const a = x + (rng() - 0.5) * 0.42,
            target = (rng() - 0.5) * width * 0.94,
            b = zz + target
          const y = terrainY(a, b) + 0.11 + h * Math.sqrt(Math.max(0, 1 - ((target * 2) / width) ** 2)) * 0.89
          const col = leaf.crown[Math.floor(rng() * leaf.crown.length)]
          blade(
            shoots,
            a,
            y,
            b,
            rng() * TAU,
            0.13 + rng() * 0.22,
            0.043 + rng() * 0.035,
            0.06 + rng() * 0.15,
            col
          )
        }
        x += detail ? 0.7 + rng() * 0.3 : 1.75 + rng() * 0.55
      }
    }
  }
  // Short perimeter path and stone stops where hikers can pause and view
  // the green tea garden from within, without a generic fence across the hill.
  strip(soil, terrainY, 20, 227, (x) => [x, 45 + 0.00048 * (x - 121) ** 2], 2.9, 0xb5a795, 0.18)
  soil.add(world, 'SOLID', false)
  plants.add(world, 'TEA', false)
  shoots.add(world, 'SOLID', false)
  leaves.add()
}

function windmill(world, terrainY, x, z) {
  const b = new Batch(),
    y = terrainY(x, z)
  const base = 0xb4aaa0,
    red = 0xb63621,
    roof = 0x753c37,
    frame = 0xfff5d6
  // The red European-style windmill is visible in actual lavender field
  // photographs. Here its location and size are approximate.
  b.tube(V(x, y - 1.2, z), V(x, y + 0.52, z), 3.3, 3.3, base, 16, true)
  b.tube(V(x, y + 0.52, z), V(x, y + 4.95, z), 1.66, 1.13, red, 12)
  b.tube(V(x, y + 4.95, z), V(x, y + 6.14, z), 1.25, 0.07, roof, 12, true)
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16
    b.tube(
      V(x + 3.05 * sin(a), y + 0.52, z + 3.05 * cos(a)),
      V(x + 3.05 * sin(a), y + 1.17, z + 3.05 * cos(a)),
      0.05,
      0.045,
      frame,
      5
    )
    for (const h of [0.82, 1.16]) {
      const pt = (q) => V(x + 3.05 * sin(q), y + h, z + 3.05 * cos(q))
      if (i !== 0 && i !== 15) b.tube(pt(a), pt(a + TAU / 16), 0.035, 0.035, frame, 5)
    }
  }
  for (let k = 0; k < 3; k++) {
    b.block(x, y - 0.08, z + 3.34 + k * 0.32, 1.86, 0.6 - k * 0.17, 0.34, 0, base)
  }
  for (const h of [2.39, 4.83]) {
    const r = 1.72 - (h - 0.52) * 0.12
    b.tube(V(x, y + h, z), V(x, y + h + 0.1, z), r, r - 0.01, frame, 12, true)
  }
  b.block(x, y + 0.52, z + 1.58, 1.02, 1.69, 0.19, 0, frame)
  b.block(x, y + 0.52, z + 1.7, 0.84, 1.55, 0.08, 0, 0x553929)
  for (const s of [-1, 1]) {
    b.block(x + s * 1.34, y + 2.8, z, 0.2, 0.75, 0.63, 0, frame)
    b.block(x + s * 1.45, y + 2.9, z, 0.04, 0.55, 0.46, 0, 0x554439)
  }
  b.block(x, y + 2.82, z + 1.38, 0.46, 0.64, 0.12, 0, frame)
  b.block(x, y + 2.9, z + 1.45, 0.31, 0.46, 0.05, 0, 0x544d3e)
  b.tube(V(x, y + 4.54, z + 0.72), V(x, y + 4.54, z + 1.75), 0.2, 0.16, roof, 8, true)
  for (let i = 0; i < 4; i++) {
    const a = 0.64 + (i * TAU) / 4,
      dx = cos(a),
      dy = sin(a)
    const p = (r, s = 0) => V(x + dx * r - dy * s, y + 4.54 + dy * r + dx * s, z + 1.77)
    b.tube(p(0.14), p(3.75), 0.083, 0.09, frame, 5)
    b.tube(p(0.96, 0.5), p(3.62, 0.77), 0.037, 0.042, frame, 5)
    for (let j = 0; j <= 8; j++) {
      const t = j / 8,
        r = lerp(0.96, 3.62, t)
      b.tube(p(r), p(r, lerp(0.5, 0.77, t)), 0.028, 0.028, frame, 4)
    }
  }
  b.add(world)
}

export function addGardens(world, terrainY) {
  fieldGeometry(world, terrainY)
  teaGeometry(world, terrainY)
}
