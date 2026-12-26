import * as T from 'three'
import heights from '../assets/elevation.bin'
import distances from '../assets/coast.bin'
import map from '../geo/map.json'
import { unpack, sample, smooth, lerp, min, max, clamp, abs, hypot, sqrt, cos, sin, srgb } from './math.js'

export { map }
let dem, fields
const sites = [
  [-41.59, -868.82, 17, 31],
  [345.98, -784.65, 16, 34],
  [-3050, 212, 23, 45],
  [-3078, 117, 19, 36],
  [-3030, 266, 13, 26],
  [-913.17, -860.88, 8, 13],
  [-724, -732, 8, 17],
  [-535, -698, 17, 32]
]
export async function initGround() {
  const data = await unpack(distances)
  dem = await unpack(heights)
  fields = [
    [-6500, -4275, 1700, 7.5],
    [-1100, -1520, 1500, 1.5],
    [-3450, -500, 1000, 1],
    [-975, -1030, 1200, 0.25]
  ]
  let offset = 0
  for (const f of fields) {
    let n = f[2] ** 2
    f.push(data.subarray(offset, offset + n))
    offset += n
  }
  for (let s of sites) s[4] = raw(s[0], s[1])
}
export function shore(x, z) {
  for (let j = 3; j >= 0; j--) {
    const f = fields[j],
      u = (x - f[0]) / f[3],
      v = (z - f[1]) / f[3]
    if (u < 1 || v < 1 || u >= f[2] - 2 || v >= f[2] - 2) continue
    let gray = sample(f[4], f[2], u, v)
    if (j === 3 && (gray < 2 || gray > 253)) continue
    return (gray - 127) * 0.25 * f[3]
  }
  return 100
}
function raw(x, z, d = shore(x, z)) {
  const h = sample(dem, 1401, clamp(700 + x / 15, 0, 1399.99), clamp(700 + z / 15, 0, 1399.99))
  let blend = smooth(3150, 4250, max(abs(z), abs(x) * 0.74))
  if (blend >= 1) return h < 2 ? -2 : h * 1.19
  if (d < 0) return lerp(max(-4, d * 1.13), h < 2 ? -2 : h * 1.19, blend)
  let edge = 1.07 * smooth(-0.23, 1.46, d)
  let hill = max(0, h - 3.6) * smooth(2, 33, d)
  hill *= 1 - 0.74 * smooth(-680, -745, x) * smooth(-825, -910, z) * smooth(-1130, -1040, z)
  return lerp(edge + hill, h < 2 ? -2 : h * 1.19, blend)
}
export function ground(x, z, d) {
  if (!fields || !dem) return 0
  let y = raw(x, z, d)
  if (y <= 0) return y
  for (let i = 0; i < sites.length; i++) {
    const s = sites[i],
      dx = x - s[0],
      dz = z - s[1]
    if (abs(dx) < s[3] && abs(dz) < s[3]) y = lerp(s[4], y, smooth(s[2], s[3], sqrt(dx * dx + dz * dz)))
  }
  return y
}
export function terrain(world) {
  // Refine the grid on the peninsula and around the bridge, interpolating tile seams.
  const quality = (x, z) => {
    const a = abs(x + 780),
      b = abs(z + 950)
    if (a < 50 && b < 55) return 0.3125
    if (a < 188 && b < 152) return 1.25
    if ((abs(x + 40) < 140 && abs(z + 870) < 128) || (abs(x + 3050) < 150 && abs(z - 174) < 160)) return 2.5
    if ((x > -1100 && x < 1100 && z > -1480 && z < 550) || (abs(x + 3000) < 430 && abs(z) < 480)) return 7.5
    return 30
  }
  function tile(x0, z0, n, step, bound) {
    const w = n + 1,
      positions = new Float32Array(w * w * 3),
      colors = new Float32Array(w * w * 3),
      indices = []
    const edges = [
      quality(x0 - 30, z0 + 30),
      quality(x0 + 90, z0 + 30),
      quality(x0 + 30, z0 - 30),
      quality(x0 + 30, z0 + 90)
    ]
    let i = 0
    for (let row = 0; row < w; row++)
      for (let col = 0; col < w; col++, i++) {
        const x = x0 + step * col,
          z = z0 + step * row,
          d = shore(x, z)
        let y = ground(x, z, d)
        if (bound && (!col || !row || col === n || row === n)) {
          const along = !col || col === n,
            j = along ? row : col
          const dx = edges[along ? (col === 0 ? 0 : 1) : row === 0 ? 2 : 3]
          if (dx > step && (j * step) % dx) {
            const t = (j * step) % dx
            y = along
              ? lerp(ground(x, z - t), ground(x, z + dx - t), t / dx)
              : lerp(ground(x - t, z), ground(x + dx - t, z), t / dx)
          }
        }
        let k = smooth(0.42, 1.34, y)
        let f = 0.81 + 0.19 * smooth(3, 14, d) + 0.08 * sin(x * 0.31 + z * 0.37)
        positions.set([x, y, z], 3 * i)
        colors.set([lerp(0.49, 0.279, k) * f, lerp(0.435, 0.425, k) * f, lerp(0.356, 0.216, k) * f], i * 3)
        if (col && row) {
          let p = i - w - 1
          if (max(y, positions[p * 3 + 1], positions[(i - 1) * 3 + 1], positions[(p + 1) * 3 + 1]) > -0.05)
            indices.push(p, i - 1, p + 1, i - 1, i, p + 1)
        }
      }
    if (!indices.length) return
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(positions, 3))
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  function group(x, z, size, fn) {
    const geos = fn().filter(Boolean)
    if (!geos.length) return
    let l = 0,
      ii = 0
    for (const g of geos) {
      l += g.attributes.position.count
      ii += g.index.count
    }
    const merged = new T.BufferGeometry(),
      index = new Uint32Array(ii)
    for (const a of ['position', 'normal', 'color']) {
      const buffer = new Float32Array(l * 3)
      let start = 0
      for (const g of geos) {
        buffer.set(g.attributes[a].array, start)
        start += g.attributes[a].array.length
      }
      merged.setAttribute(a, new T.BufferAttribute(buffer, 3))
    }
    let h = 0,
      st = 0
    for (const g of geos) {
      const e = g.index.array
      for (let j = 0; j < e.length; j++) index[h++] = e[j] + st
      st += g.attributes.position.count
    }
    merged.setIndex(new T.BufferAttribute(index, 1))
    world.mesh(merged, 'LAND', size < 2000)
  }
  for (let x = -9600; x < 9600; x += 960)
    for (let z = -9600; z < 9600; z += 960) {
      const r = x >= -3840 && x < 1920 && z >= -1920 && z < 960
      if (!r) {
        const g = tile(x, z, 32, 30, false)
        if (g) world.mesh(g, 'LAND', false)
        continue
      }
      for (let bx = x; bx < x + 960; bx += 240)
        for (let bz = z; bz < z + 960; bz += 240) {
          if (shore(bx + 120, bz + 120) < -176) continue
          group(bx, bz, 240, () => {
            const arr = []
            for (let dx = 0; dx < 240; dx += 60)
              for (let dz = 0; dz < 240; dz += 60) {
                const a = bx + dx,
                  b = bz + dz,
                  q = quality(a + 30, b + 30)
                arr.push(tile(a, b, 60 / q, q, true))
              }
            return arr
          })
        }
    }
}
