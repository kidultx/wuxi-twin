import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { Batch } from '../../../shared/batch.js'
import { V, PI, sin, cos, lerp } from '../../../shared/math.js'
import { frame } from '../../jichang-garden/src/architecture.js'

// Relative geography and architectural massing are informed by photographs
// and the local government's descriptions, rather than a survey or CAD plan.
// x points east, z south; the summit is near the origin.
const places = [
  { x: -35, z: -25, w: 60, d: 43 },
  { x: 32, z: 20, w: 44, d: 23 },
  { x: -80, z: 110, w: 48, d: 31 },
  { x: 440, z: -100, w: 64, d: 58 }
]
export function landmarkContains(x, z) {
  return places.some(
    (p, i) =>
      Math.abs(x - p.x) < p.w / 2 + 3 && Math.abs(z - p.z - (i === 3 ? 3 : 0)) < p.d / 2 + (i === 3 ? 11 : 4)
  )
}

const wood = 0x6b4231
const warmWood = 0x905133
const redWood = 0x963f32
const windowDark = 0x302e2c
const glassGray = 0x727b76
const stone = 0xaaa89e
const stoneLight = 0xcbc7bb
const darkStone = 0x92958b
const tile = 0x373c3f
const wall = 0xe2dfd1
const yellow = 0xd8ab51

// Rectangular aged granite blocks, with grout and subtle ochre/lichen tones.
const stoneHues = [0xbabab0, 0xb6b5aa, 0xc4c0b4, 0xb0b3a9, 0xc8c4b8, 0xb5aea1, 0xacada4]
const shade = (palette, i, j) => palette[Math.abs((i * 73 + j * 151 + i * j * 19) % palette.length)]
function masonry(f, width, bottom, top, z, courses = 3) {
  const rise = (top - bottom) / courses,
    n = Math.ceil(width / 1.24),
    unit = width / n
  for (let j = 0; j < courses; j++) {
    for (let i = -1; i < n; i++) {
      const a = Math.max(-width / 2, -width / 2 + (i + (j % 2) * 0.5) * unit)
      const b = Math.min(width / 2, -width / 2 + (i + 1 + (j % 2) * 0.5) * unit)
      if (b - a < 0.05) continue
      f.panel(
        (a + b) / 2,
        bottom + j * rise + 0.012,
        z,
        b - a - 0.025,
        rise - 0.024,
        shade([0x999b92, 0xa6a69d, 0x979a90, 0xaead9f, 0xa2a59a], i, j)
      )
    }
  }
}
// Swept hip roof with individually articulated channel-and-cap grey ceramic
// tiles. End discs are lightweight geometry; overlapping row edges vary slate
// tones so the floor roofs read as separate, aged roof surfaces, not flat bands.
function roof(f, w, d, y, h, lift = 0.63, detail = true) {
  const ridge = Math.max(0.1, w - d * 0.68)
  for (let side = 0; side < 4; side++) {
    const g = f.turn((side * PI) / 2),
      W = side % 2 ? d : w,
      D = side % 2 ? w : d,
      topW = side % 2 ? 0 : ridge,
      topD = side % 2 ? ridge : 0
    const batch = g.b,
      count = 2 * Math.ceil((2 * W) / 0.265),
      rows = Math.min(10, Math.max(5, Math.ceil(D / 0.89)))
    const at = (u, t, dy = 0) => {
      const bend = lift * (0.14 * u * u + 0.86 * Math.abs(u) ** 6) * (1 - t) ** 2
      return [lerp(W, topW, t) * u, y + h * (0.38 * t + 0.62 * t * t) + bend + dy, lerp(D, topD, t)]
    }
    const base = batch.p.length / 3
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        collapse = !topW && j === rows
      if (collapse) {
        const apex = batch.point(g.p(...at(0, 1)), 0x454e52, 0.9)
        for (let i = 0; i < count; i++) {
          const k = base + (j - 1) * (count + 1) + i
          batch.idx.push(k, k + 1, apex)
        }
        continue
      }
      for (let i = 0; i <= count; i++) {
        const u = (2 * i) / count - 1,
          crest = i % 2
        const shift = crest ? 0.042 * (1 - t) ** 0.65 : 0
        const tone = shade(
          crest ? [0x596367, 0x535d61, 0x636a69, 0x50585c] : [0x3d454a, 0x404b50, 0x485052, 0x363e43],
          Math.floor(i / 2),
          j
        )
        const k = batch.point(
          g.p(...at(u, t, shift)),
          tone,
          0.94 + 0.08 * sin(Math.floor(i / 2) * 47.7 + j * 17.4)
        )
        if (i && j) {
          const v = k - count - 2
          batch.idx.push(v, v + 1, k, v, k, k - 1)
        }
      }
    }
    // The dark wooden soffit and narrow fascia follow the curved edge.
    const edgeSegments = Math.ceil(W * 1.7)
    for (let i = 0; i < edgeSegments; i++) {
      const a = (2 * i) / edgeSegments - 1,
        b = (2 * (i + 1)) / edgeSegments - 1
      g.face(at(a, 0, -0.25), at(b, 0, -0.25), at(b, 0, 0.025), at(a, 0, 0.025), tile)
      for (let j = 0; j < 3; j++) {
        const t = j / 3,
          u = (j + 1) / 3
        g.face(
          at(a, t, -0.25),
          at(b, t, -0.25),
          at(b, u, -0.25),
          !topW && j === 2 ? null : at(a, u, -0.25),
          0x393632
        )
      }
    }
    for (let i = 1; i < count; i += 2) {
      const [x, Y, z] = at((2 * i) / count - 1, 0, 0.012),
        r = 0.063
      for (let j = 0; j < 6; j++) {
        const a = (j * PI) / 3,
          b = ((j + 1) * PI) / 3
        g.face(
          [x, Y, z + 0.037],
          [x + r * cos(a), Y + r * sin(a), z + 0.037],
          [x + r * cos(b), Y + r * sin(b), z + 0.037],
          null,
          0x525955,
          0.93
        )
      }
    }
    for (let i = 0; i < 7; i++) {
      const p = at(1, i / 7, 0.094),
        q = at(1, (i + 1) / 7, 0.094)
      g.rod(p, q, 0.105, tile, 0.11, 7, false)
    }
    const [x, Y, z] = at(1, 0, 0.02)
    g.rod([x - 0.08, Y, z - 0.08], [x + 0.2, Y + 0.27, z + 0.22], 0.11, tile, 0.067, 6)
    g.rod([x + 0.2, Y + 0.27, z + 0.22], [x + 0.23, Y + 0.48, z + 0.25], 0.066, 0x464b4d, 0.024, 6)
  }
  f.cub(0, y + h - 0.035, 0, ridge * 2 + 0.18, 0.14, 0.27, tile)
  f.cub(0, y + h + 0.09, 0, ridge * 2 + 0.14, 0.07, 0.165, 0x757a72)
}
function stairs(f, width, y, z, height, n = 5, tread = 0.56) {
  const count = Math.ceil(width / 1.17),
    unit = width / count
  for (let i = 0; i < n; i++) {
    const h = (height * (n - i)) / n,
      top = y - height + h,
      centre = z + (i + 0.5) * tread
    f.cub(0, y - height, centre, width, h, tread, stone)
    for (let j = 0; j < count; j++) {
      const x = -width / 2 + (j + 0.5) * unit,
        col = shade(stoneHues, j, i)
      f.face(
        [x - unit * 0.485, top + 0.008, centre + tread * 0.49],
        [x + unit * 0.485, top + 0.008, centre + tread * 0.49],
        [x + unit * 0.485, top + 0.008, centre - tread * 0.49],
        [x - unit * 0.485, top + 0.008, centre - tread * 0.49],
        col
      )
      f.panel(
        x,
        top - Math.min(height / n - 0.014, 0.19),
        centre + tread * 0.5 + 0.007,
        unit - 0.025,
        Math.min(height / n - 0.014, 0.19),
        col
      )
      f.panel(x, top - 0.035, centre + tread * 0.5 + 0.011, unit - 0.035, 0.025, stoneLight)
    }
  }
}
function terrace(f, w, d, elevation = 0.55, depth = 2.4, unit = 2.3) {
  f.cub(0, -depth, 0, w, depth + elevation - 0.15, d, darkStone)
  // Regular slabs are subtly staggered rather than a large checkerboard.
  f.cub(0, elevation - 0.17, 0, w + 0.25, 0.15, d + 0.25, 0x918f84)
  const nx = Math.ceil(w / (unit * 0.57)),
    nz = Math.ceil(d / (unit * 0.68)),
    W = w / nx,
    D = d / nz
  for (let iz = 0; iz < nz; iz++)
    for (let ix = -1; ix < nx; ix++) {
      const a = Math.max(-w / 2, -w / 2 + (ix + (iz % 2) * 0.5) * W),
        b = Math.min(w / 2, -w / 2 + (ix + 1 + (iz % 2) * 0.5) * W)
      if (b - a < 0.045) continue
      const z = -d / 2 + iz * D,
        y = elevation + 0.012
      f.face(
        [a + 0.014, y, z + 0.014],
        [a + 0.014, y, z + D - 0.014],
        [b - 0.014, y, z + D - 0.014],
        [b - 0.014, y, z + 0.014],
        shade(stoneHues, ix, iz)
      )
    }
  for (let i = 0; i < 4; i++) {
    const g = f.turn((i * PI) / 2),
      l = i % 2 ? d : w,
      z = (i % 2 ? w : d) / 2
    masonry(g, l, -0.66, elevation - 0.16, z + 0.006, 3)
    g.cub(0, elevation - 0.16, z + 0.03, l + 0.16, 0.15, 0.29, stoneLight)
  }
}
// Open rail segments with a continuous sill and paired small balusters.
function rail(f, width, y, z, color = wood, height = 0.95) {
  const sections = Math.max(1, Math.ceil(width / 2.0))
  const dx = width / sections
  f.cub(0, y + 0.06, z, width, 0.14, 0.2, color)
  f.cub(0, y + height - 0.13, z, width + 0.12, 0.15, 0.23, color)
  for (let j = 0; j <= sections; j++) {
    const x = -width / 2 + j * dx
    f.cub(x, y, z, 0.23, height, 0.25, color)
    f.cub(x, y + height + 0.01, z, 0.3, 0.09, 0.3, color)
    if (j === sections) break
    for (const k of [0.25, 0.5, 0.75]) {
      const px = x + k * dx
      if (color === stoneLight) {
        f.cub(px, y + 0.14, z, 0.107, 0.075, 0.11, color)
        f.cub(px, y + 0.21, z, 0.075, height - 0.4, 0.078, color)
        f.cub(px, y + height - 0.2, z, 0.107, 0.075, 0.11, color)
      } else f.cub(px, y + 0.145, z, 0.075, height - 0.28, 0.078, color)
    }
  }
}

function surroundRail(f, w, d, y, color = wood, height = 0.95, opening = 0) {
  for (let i = 0; i < 4; i++) {
    const g = f.turn((i * PI) / 2)
    const width = i % 2 ? d : w
    const z = (i % 2 ? w : d) / 2
    if (i === 0 && opening > 0) {
      const len = (width - opening) / 2
      for (const s of [-1, 1]) rail(g.turn(0, (s * (opening + len)) / 2), len, y, z, color, height)
    } else rail(g, width, y, z, color, height)
  }
}

// A floor with solid framed glazing, perimeter columns and a recessed balcony.
// The wide low floors and projecting wings distinguish the actual tea house
// from the silhouette of a narrow stupa.
function timberFloor(f, width, depth, y, h, opts = {}) {
  const {
    col = wood,
    fill = 0x89877c,
    bays = 5,
    balcony = true,
    frontDoors = false,
    setback = 1.12,
    rails = true
  } = opts
  f.cub(0, y - 0.28, 0, width + 0.45, 0.31, depth + 0.45, col)
  f.cub(0, y, 0, width - 2 * setback, h - 0.15, depth - 2 * setback, fill)
  for (let s = 0; s < 4; s++) {
    const g = f.turn((s * PI) / 2)
    const panes = frame(f.b.panes, ...g.p(0, 0, 0), g.yaw)
    const length = (s % 2 ? depth : width) - 2 * setback
    const front = (s % 2 ? width : depth) / 2
    const rear = front - setback
    const n = s % 2 ? Math.max(3, bays - 2) : bays
    const dx = length / n
    for (let i = 0; i <= n; i++) {
      const x = (i / n - 0.5) * length
      g.cub(x, y, rear + 0.04, 0.18, h - 0.05, 0.19, col)
      if (i === n) continue
      const a = x + dx / 2
      const isDoor = frontDoors && s === 0 && i === Math.floor(n / 2)
      const bottom = y + (isDoor ? 0.08 : 0.69)
      const top = y + h - 0.55
      const H = top - bottom,
        W = dx * 0.84,
        recess = rear + 0.19
      g.cub(a, bottom, rear + 0.1, W, H, 0.09, isDoor ? 0x3d3931 : 0x3d4a46)
      g.cub(a, bottom - 0.08, recess, dx * 0.89, 0.13, 0.095, col)
      // Deep wooden door panel and fine square lattice in the upper sash.
      const panels = Math.max(3, Math.min(6, Math.round(W / 0.7)))
      for (let j = 0; j < panels; j++) {
        const xx = a - W / 2 + (W * (j + 0.5)) / panels,
          pw = W / panels
        g.panel(
          xx,
          bottom + 0.035,
          recess + 0.006,
          pw - 0.055,
          H * 0.24,
          shade([0x60473b, 0x695044, 0x594239, 0x765448], j, i)
        )
        panes.panel(
          xx,
          bottom + H * 0.27,
          recess + 0.018,
          pw - 0.064,
          H * 0.69,
          shade([0x52635d, glassGray, 0x61706e, 0x4b5656], j, i)
        )
        g.panel(xx, bottom + H * 0.055, recess + 0.025, pw - 0.15, H * 0.125, 0x453730)
        for (let k = 1; k <= 3; k++)
          g.panel(xx - pw * 0.5 + pw * k * 0.25, bottom + H * 0.28, recess + 0.029, 0.037, H * 0.68, col)
        for (let k = 1; k <= 4; k++)
          g.panel(xx, bottom + H * (0.28 + k * 0.132), recess + 0.035, pw - 0.04, 0.042, col)
        if (isDoor && j >= panels / 2 - 1 && j <= panels / 2)
          g.rod(
            [xx, bottom + H * 0.46, recess + 0.08],
            [xx, bottom + H * 0.46, recess + 0.12],
            0.047,
            0xad824e,
            0.039,
            8,
            true
          )
      }
      for (let j = 0; j <= panels; j++) {
        g.cub(a + W * (j / panels - 0.5), bottom, recess + 0.025, 0.072, H, 0.081, col)
      }
      for (const frac of [0.255, 0.965])
        g.cub(a, bottom + H * frac - 0.045, recess + 0.028, W + 0.095, 0.1, 0.11, col)
      if (!isDoor) {
        g.cub(a, y + 0.07, rear + 0.14, W, 0.46, 0.08, col)
        for (let j = 0; j < panels; j++)
          g.panel(
            a - W / 2 + (W * (j + 0.5)) / panels,
            y + 0.14,
            rear + 0.188,
            W / panels - 0.07,
            0.3,
            0x614b3e
          )
      }
    }
    const outerLength = s % 2 ? depth : width
    const count = s % 2 ? Math.max(2, bays - 2) : bays
    g.cub(0, y + h - 0.31, front, outerLength + 0.45, 0.33, 0.36, col)
    g.cub(0, y + h - 0.48, front, outerLength + 0.38, 0.14, 0.29, warmWood)
    for (let i = 0; i <= count; i++) {
      const px = outerLength * (i / count - 0.5)
      g.rod([px, y, front], [px, y + h, front], 0.17, col, 0.14, 8, true)
      g.cub(px, y, front, 0.44, 0.19, 0.44, stoneLight)
      // Dou-gong inspired stepped braces and cantilevered tie ends.
      g.cub(px, y + h - 0.66, front, 0.43, 0.16, 0.45, warmWood)
      g.cub(px, y + h - 0.52, front, 0.7, 0.14, 0.57, col)
      g.cub(px, y + h - 0.37, front, 0.94, 0.14, 0.67, warmWood)
      g.cub(px, y + h - 0.22, front, 1.14, 0.13, 0.79, col)
      for (const side of [-1, 1]) {
        g.rod(
          [px + side * 0.09, y + h - 0.76, front],
          [px + side * 0.46, y + h - 0.31, front + 0.065],
          0.072,
          col,
          0.084,
          5,
          false
        )
        g.cub(px + side * 0.41, y + h - 0.41, front, 0.34, 0.094, 0.43, warmWood)
      }
      g.cub(px, y + h - 0.21, front + 0.13, 0.33, 0.13, 0.65, 0x4c3229)
    }
    const rafters = Math.ceil(outerLength / 0.49)
    for (let i = 0; i < rafters; i++) {
      const x = outerLength * ((i + 0.5) / rafters - 0.5)
      g.cub(x, y + h - 0.14, front + 0.1, 0.105, 0.15, 0.58, i % 3 ? warmWood : col)
    }
    if (balcony && rails && s !== 0) rail(g, outerLength, y + 0.025, front, col, 0.85)
    if (balcony && rails && s === 0) {
      if (!frontDoors) rail(g, outerLength, y + 0.025, front, col, 0.85)
      else {
        const gap = 4.4
        for (const dir of [-1, 1])
          rail(g.turn(0, (dir * (outerLength + gap)) / 4), (outerLength - gap) / 2, y, front, col, 0.85)
      }
    }
  }
}

function plaque(f, world, text, localY, z, w, h, color = 0x242d35) {
  // Physical frame + dark inset stay present in geometry-only previews.
  f.cub(0, localY - h / 2, z, w + 0.21, h + 0.17, 0.16, 0xa67d42)
  f.cub(0, localY - h / 2 + 0.045, z + 0.1, w, h - 0.02, 0.06, color)
  const geo = new T.PlaneGeometry(w - 0.08, h - 0.08)
  const mesh = world.mesh(geo, 'SIGN', false)
  if (mesh.userData)
    Object.assign(mesh.userData, { plaqueText: text, plaqueColor: color, plaqueAspect: w / h })
  if (mesh.position) {
    mesh.position.set(...f.p(0, localY, z + 0.145))
    mesh.rotation.y = f.yaw
  }
  if (!world.material || typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(Math.max(384, Math.min(1024, (w / h) * 192)))
  canvas.height = 192
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#' + color.toString(16).padStart(6, '0')
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#e9c784'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 138px "STKaiti", "KaiTi", "Noto Serif SC", "PingFang SC", serif'
  ctx.fillText(text, canvas.width / 2, 99, canvas.width - 30)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  mesh.material = world.material('SIGN', tex)
}

function teahouse(world, terrainY) {
  const { x, z, w, d } = places[0]
  const b = new Batch(),
    f = frame(b, x, terrainY(x, z), z)
  b.panes = new Batch()
  terrace(f, w, d, 0.85, 2.5, 2.7)
  surroundRail(f, w - 0.7, d - 0.7, 0.855, stoneLight, 0.87, 11)
  stairs(f, 11, 0.85, d / 2 - 0.02, 0.85, 5, 0.56)
  f.cub(0, 0.86, 0, 46, 0.43, 23.4, stone)
  f.cub(0, 1.23, 0, 46.5, 0.17, 23.85, stoneLight)

  // Stone planters around the stairs, outside the central approach.
  for (const s of [-1, 1])
    for (const dx of [9, 20]) {
      f.cub(s * dx, 0.85, 18, 5, 0.34, 1.8, darkStone)
      f.cub(s * dx, 1.19, 18, 5.12, 0.14, 1.88, stoneLight)
      f.cub(s * dx, 1.33, 18, 4.82, 0.07, 1.58, 0x535738)
      bedPlants(f, s * dx, 18, 1.4, 4.6, 1.48, 16, 5)
    }
  // Low, two-storey wing pavilions flank the central stack.
  for (const side of [-1, 1]) {
    const g = f.turn(0, side * 17.1, 0, 1.2)
    timberFloor(g, 12.3, 15.0, 1.4, 3.8, {
      bays: 3,
      fill: 0x867d6d,
      frontDoors: true,
      rails: false,
      setback: 0.92
    })
    roof(g, 7.5, 8.9, 5.14, 2.02, 0.88, true)
    timberFloor(g, 11.5, 12.8, 5.23, 3.04, { bays: 3, fill: 0x958c7c, setback: 0.93 })
    roof(g, 7.32, 8.0, 8.25, 2.42, 1.08, true)
  }
  const central = [
    [22.6, 20.2, 1.4, 4.0, 5.45, 0, 0],
    [21.2, 18.8, 5.4, 3.7, 9.1, 2.15, 1.1],
    [19.0, 16.4, 9.05, 4.12, 13.11, 2.12, 1.1],
    [15.8, 13.4, 13.1, 4.24, 17.33, 2.28, 1.12],
    [13.0, 10.5, 17.33, 4.17, 21.44, 4.16, 1.22]
  ]
  for (let i = 0; i < central.length; i++) {
    const [bw, bd, y, h, eave, rh, lift] = central[i]
    timberFloor(f, bw, bd, y, h, {
      bays: i > 2 ? 3 : 5,
      fill: 0x87877e,
      frontDoors: i === 0,
      setback: i > 2 ? 0.84 : 1.1,
      rails: i !== 0
    })
    if (rh) roof(f, bw / 2 + 1.53, bd / 2 + 1.64, eave, rh, lift, true)
  }
  stairs(f, 7.7, 1.4, 11.95, 0.54, 3, 0.52)
  plaque(f, world, '御茶楼', 4.23, 10.35, 4.55, 0.98)
  plaque(f, world, '太湖第一峰', 20.22, 5.49, 6.4, 1.18)
  b.panes.add(world, 'GLOW', false)
  b.add(world)
}

function skyPool(world, terrainY) {
  const { x, z, w, d } = places[1]
  const b = new Batch(),
    f = frame(b, x, terrainY(x, z), z)
  terrace(f, w, d, 0.5, 2.2, 2.0)
  const pw = 36.5,
    pd = 15.7
  f.cub(0, 0.49, 0, pw + 0.52, 0.25, pd + 0.52, 0x414c50)
  for (const s of [-1, 1]) {
    f.cub(0, 0.72, (s * (pd + 0.08)) / 2, pw + 0.5, 0.13, 0.22, 0x848886)
    f.cub((s * (pw + 0.08)) / 2, 0.72, 0, 0.22, 0.13, pd + 0.3, 0x848886)
  }
  // Low perimeter guardrail, leaving the south-facing viewpoint visually open.
  for (const side of [-1, 1]) rail(f.turn((side * PI) / 2), d - 0.8, 0.51, w / 2 - 0.3, 0x676f71, 0.9)
  rail(f.turn(PI), w - 0.5, 0.51, d / 2 - 0.3, 0x676f71, 0.9)
  stairs(f, 7.0, 0.5, d / 2, 0.5, 3, 0.43)
  plaque(f.turn(0, 0, 0, -d / 2 + 0.6), world, '天空之境', 1.1, 0.05, 3.1, 0.56)
  b.add(world)

  // Clip a second camera at the pool elevation, independent of Taihu at y=0.
  if (world.uniforms && world.common) {
    const mirror = new Reflector(new T.PlaneGeometry(pw, pd), {
      textureWidth: 896,
      textureHeight: 672,
      multisample: 0,
      shader: {
        ...Reflector.ReflectorShader,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          varying vec4 vUv;
          void main(){
            vec2 uv = vUv.xy/vUv.w;
            vec3 reflection = texture2D(tDiffuse,uv).rgb;
            gl_FragColor = vec4(reflection*vec3(.87,.92,.96)+vec3(.016,.027,.035),1.);
          }`
      }
    })
    // No HDR values are needed. Use a renderable format on mobile WebGL 2.
    mirror.getRenderTarget().texture.type = T.UnsignedByteType
    mirror.rotation.x = -PI / 2
    mirror.position.set(x, terrainY(x, z) + 0.79, z)
    const reflect = mirror.onBeforeRender
    mirror.onBeforeRender = function (renderer, scene, camera) {
      if (world.uniforms.mirror.value || camera.position.y <= this.position.y) return
      world.uniforms.mirror.value = 1
      try {
        reflect.call(this, renderer, scene, camera)
      } finally {
        world.uniforms.mirror.value = 0
      }
    }
    world.scene.add(mirror)
  } else {
    const pool = new Batch()
    pool.face(
      f.p(-pw / 2, 0.79, pd / 2),
      f.p(pw / 2, 0.79, pd / 2),
      f.p(pw / 2, 0.79, -pd / 2),
      f.p(-pw / 2, 0.79, -pd / 2),
      0x6c97af
    )
    pool.add(world, 'SOLID', false).userData.previewMirror = true
  }
}

function walls(f, width, depth, y, h, surface, frontGap = 6.2) {
  for (let i = 0; i < 4; i++) {
    const g = f.turn((i * PI) / 2)
    const len = i % 2 ? depth : width
    const z = (i % 2 ? width : depth) / 2
    const segments =
      i === 0
        ? [-(len + frontGap) / 4, (len + frontGap) / 4].map((cx) => [cx, (len - frontGap) / 2])
        : [[0, len]]
    for (const [cx, l] of segments) {
      g.cub(cx, y, z, l, h, 0.37, surface)
      g.cub(cx, y, z, l + 0.05, 0.27, 0.48, darkStone)
      g.cub(cx, y + h - 0.07, z, l + 0.12, 0.16, 0.65, tile)
      g.cub(cx, y + h + 0.08, z, l + 0.19, 0.1, 0.43, tile)
    }
  }
}

function hall(f, world, { width, depth, y, h, fill, col, sign, tiers = 1, plaster = false }) {
  const base = 0.3
  f.cub(0, y, 0, width + 1.05, base, depth + 1.2, stone)
  const f0 = y + base
  if (plaster) {
    // A compact white-walled academy hall with dark sash doors and stone footings.
    f.cub(0, f0, 0, width - 0.3, h - 0.14, depth - 0.48, fill)
    for (const a of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const pos = (j - 1) * (depth / 4)
        f.cub(a * (width / 2 - 0.07), f0 + 1.2, pos, 0.13, 1.2, 1.15, col)
        f.cub(a * (width / 2 + 0.015), f0 + 1.3, pos, 0.08, 1.0, 0.88, 0x69716b)
      }
    }
    timberFloor(f, width, depth, f0, h, { bays: 5, fill, col, rails: false, frontDoors: true, setback: 0.34 })
  } else {
    timberFloor(f, width, depth, f0, h, { bays: 5, fill, col, rails: false, frontDoors: true, setback: 0.55 })
  }
  roof(f, width / 2 + 0.95, depth / 2 + 1.0, f0 + h, depth * 0.24, 0.78, true)
  if (tiers === 2) {
    const tw = width * 0.79,
      td = depth * 0.82
    const floorY = f0 + h + 0.2
    timberFloor(f, tw, td, floorY, 3.15, { bays: 3, fill, col, rails: true, setback: 0.6 })
    roof(f, tw / 2 + 1.04, td / 2 + 1.07, floorY + 3.15, td * 0.27, 0.84, true)
    if (sign) plaque(f, world, sign, floorY + 2.28, td / 2 + 0.11, Math.min(4.0, tw * 0.6), 0.7)
  } else if (sign) plaque(f, world, sign, f0 + h - 0.6, depth / 2 + 0.13, Math.min(4.3, width * 0.52), 0.71)
}

// Small bed plants made of layered folded leaves, without adding
// new invented architectural features. The near courtyard shots benefit.
function bedPlants(f, cx, z, y, width, depth, nx, nz) {
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = cx - width / 2 + (width * (i + 0.5)) / nx + 0.08 * sin(i * 12.1 + j * 57.2),
        zz = z - depth / 2 + (depth * (j + 0.5)) / nz + 0.1 * cos(i * 41.3 + j)
      const size = 0.2 + 0.1 * (0.5 + 0.5 * sin(i * 42.5 + j * 12))
      for (let k = 0; k < 8; k++) {
        const a = (k * PI) / 4 + i * 0.52 + j * 0.38,
          ux = cos(a),
          uz = sin(a),
          r = size * (0.82 + 0.18 * sin(k * 7.2 + i)),
          w = 0.047,
          py = y + 0.018
        const col = shade([0x5b7a47, 0x628e48, 0x789858, 0x4a723d], i + k, j)
        const root = [x, py, zz],
          tip = [x + r * ux, py + r * 0.73, zz + r * uz],
          mid = [x + r * 0.47 * ux, py + r * 0.64, zz + r * 0.47 * uz]
        f.face(root, [mid[0] - uz * w, mid[1] - 0.025, mid[2] + ux * w], tip, mid, col)
        f.face(root, mid, tip, [mid[0] + uz * w, mid[1] - 0.025, mid[2] - ux * w], col, 0.88)
      }
    }
}

function academy(world, terrainY) {
  const { x, z, w, d } = places[2]
  const b = new Batch(),
    f = frame(b, x, terrainY(x, z), z)
  b.panes = new Batch()
  terrace(f, w, d, 0.26, 1.8, 1.9)
  walls(f, w - 1.0, d - 1.0, 0.26, 1.8, wall, 5.4)
  hall(f.turn(0, -3.8, 0, -9.3), world, {
    width: 24,
    depth: 7.7,
    y: 0.27,
    h: 3.3,
    fill: wall,
    col: wood,
    sign: '蒋子书院',
    plaster: true
  })
  hall(f.turn(-PI / 2, -18.15, 0, 0.5), world, {
    width: 15.0,
    depth: 5.7,
    y: 0.27,
    h: 3.1,
    fill: wall,
    col: wood,
    plaster: true
  })
  hall(f.turn(0, 14.9, 0, -3.0), world, {
    width: 11.8,
    depth: 8.8,
    y: 0.27,
    h: 3.35,
    fill: 0xb7b9b0,
    col: wood,
    sign: '蒋子阁',
    tiers: 2
  })
  // Compact academy gateway and central stone path.
  const gate = f.turn(0, 0, 0, d / 2 - 0.7)
  for (const s of [-1, 1]) {
    gate.cub(s * 2.4, 0.26, 0, 0.52, 3.3, 0.53, stone)
    gate.cub(s * 2.4, 0.26, 0, 0.81, 0.25, 0.79, stoneLight)
  }
  gate.cub(0, 3.36, 0, 5.35, 0.31, 0.46, warmWood)
  roof(gate, 3.25, 1.21, 3.65, 0.89, 0.5, true)
  plaque(gate, world, '蒋子书院', 2.95, 0.44, 3.2, 0.55)
  for (const s of [-1, 1]) {
    f.cub(s * 7.2, 0.25, 7.1, 5.4, 0.13, 5.1, 0x949b83)
    f.cub(s * 7.2, 0.38, 7.1, 5.05, 0.09, 4.7, 0x66784f)
    bedPlants(f, s * 7.2, 7.1, 0.47, 4.76, 4.4, 9, 8)
  }
  stairs(f, 5.0, 0.27, d / 2, 0.27, 2, 0.42)
  b.panes.add(world, 'GLOW', false)
  b.add(world)
}

function temple(world, terrainY) {
  const { x, z, w, d } = places[3]
  const b = new Batch(),
    f = frame(b, x, terrainY(x, z), z)
  b.panes = new Batch()
  terrace(f, w, d, 1.15, 2.4, 2.3)
  walls(f, w - 1.2, d - 1.3, 1.15, 2.45, yellow, 15.0)

  // Real entrance has three dark arched openings in yellow masonry, a
  // double-eaved black roof and a wide stone staircase on its south front.
  const gate = f.turn(0, 0, 0, 24.6)
  gate.cub(0, 1.15, 0, 15.9, 0.44, 5.7, stone)
  // Recessed arched bays, instead of black silhouettes on a flat ochre box.
  gate.cub(0, 1.57, -0.44, 15.3, 3.3, 4.12, yellow)
  const doors = [
    [-4.2, 1.75],
    [0, 2.3],
    [4.2, 1.75]
  ]
  let edge = -7.65
  for (const [cx, width] of doors) {
    const base = 1.58,
      y = base + 1.64,
      R = width * 0.5
    const left = cx - R,
      right = cx + R
    gate.cub((edge + left) / 2, 1.57, 2.06, left - edge, 3.3, 0.88, yellow)
    edge = right
    // Splayed ochre arch soffits and small stone threshold, a dark rear inside.
    gate.cub(cx, base, 1.68, width, 2.0, 0.15, 0x302c28)
    gate.cub(cx, base - 0.025, 2.11, width + 0.2, 0.105, 0.79, stone)
    for (const dir of [-1, 1]) {
      gate.cub(cx + dir * (R + 0.038), base, 2.48, 0.105, 1.65, 0.17, 0xbd9651)
      gate.face(
        [cx + dir * R, base, 1.66],
        [cx + dir * R, y, 1.66],
        [cx + dir * R, y, 2.5],
        [cx + dir * R, base, 2.5],
        null,
        0x94733e
      )
    }
    const n = 18
    for (let i = 0; i < n; i++) {
      const a = (i * PI) / n,
        b = ((i + 1) * PI) / n,
        p = (t, r, z) => [cx + Math.cos(t) * r, y + Math.sin(t) * r, z]
      gate.face([cx, y, 1.767], p(a, R, 1.767), p(b, R, 1.767), null, 0x302c28)
      gate.face(
        p(a, R, 2.5),
        p(b, R, 2.5),
        [p(b, R, 2.5)[0], 4.87, 2.5],
        [p(a, R, 2.5)[0], 4.87, 2.5],
        yellow
      )
      gate.face(p(a, R, 2.5), p(a, R, 1.66), p(b, R, 1.66), p(b, R, 2.5), 0xa17a3e)
      gate.face(
        p(a, R, 2.515),
        p(b, R, 2.515),
        p(b, R + 0.13, 2.515),
        p(a, R + 0.13, 2.515),
        shade([0xb28b4a, 0xc39a4c, 0xc6a05b], i, 0)
      )
    }
  }
  gate.cub((edge + 7.65) / 2, 1.57, 2.06, 7.65 - edge, 3.3, 0.88, yellow)
  gate.cub(0, 4.75, 0, 15.6, 0.31, 5.3, redWood)
  roof(gate, 9.1, 3.5, 5.0, 1.25, 0.78, true)
  gate.cub(0, 5.1, 0, 12.1, 1.32, 3.9, redWood)
  roof(gate, 7.7, 3.3, 6.41, 1.95, 0.94, true)
  plaque(gate, world, '横山寺', 4.14, 2.72, 3.7, 0.75)
  stairs(f, 13.6, 1.15, d / 2 - 0.05, 1.5, 8, 0.52)

  hall(f.turn(0, 0, 0, -13.8), world, {
    width: 28.0,
    depth: 14.2,
    y: 1.16,
    h: 4.8,
    fill: yellow,
    col: redWood,
    sign: '大雄宝殿',
    tiers: 2
  })
  for (const s of [-1, 1]) {
    hall(f.turn((-s * PI) / 2, s * 23.2, 0, -0.8), world, {
      width: 21.6,
      depth: 7.8,
      y: 1.16,
      h: 3.65,
      fill: yellow,
      col: redWood
    })
  }
  for (const s of [-1, 1]) {
    f.cub(s * 8.9, 1.16, 2.6, 5.0, 0.34, 8.8, darkStone)
    f.cub(s * 8.9, 1.5, 2.6, 4.62, 0.055, 8.43, 0x758656)
    bedPlants(f, s * 8.9, 2.6, 1.56, 4.35, 8.12, 8, 12)
  }
  // Incense burner at the head of the approach courtyard.
  f.cub(0, 1.18, 3.4, 2.8, 0.33, 1.65, stone)
  for (const s of [-1, 1]) f.cub(s * 0.85, 1.5, 3.4, 0.26, 0.76, 0.45, 0x514c45)
  f.cub(0, 2.12, 3.4, 2.2, 0.62, 1.03, 0x574738)
  f.cub(0, 2.72, 3.4, 2.36, 0.16, 1.15, 0x333530)
  b.panes.add(world, 'GLOW', false)
  b.add(world)
}

export function addLandmarks(world, terrainY) {
  teahouse(world, terrainY)
  skyPool(world, terrainY)
  academy(world, terrainY)
  temple(world, terrainY)
}
