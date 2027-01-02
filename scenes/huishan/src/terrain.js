import fields from '../assets/elevation.json' with { type: 'json' }
import data from '../assets/paths.json' with { type: 'json' }
import { walkLine } from '../../../shared/walk-line.js'
export const { ways, peaks } = data
const clamp = (t) => Math.max(0, Math.min(t, 1))
export const fade = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const mix = (a, b, t) => a + (b - a) * t
const grids = fields.map(([x0, z0, w, h, step, encoded]) => {
  const a = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
  const data = new Float32Array(a.length / 2)
  for (let i = 0; i < data.length; i++) data[i] = (a[2 * i] + 256 * a[2 * i + 1]) / 10
  return (x, z) => {
    const u = clamp((x - x0) / (step * (w - 1))) * (w - 1.00001),
      v = clamp((z - z0) / (step * (h - 1))) * (h - 1.00001)
    const i = Math.floor(u),
      j = Math.floor(v),
      k = i + j * w
    return mix(mix(data[k], data[k + 1], u - i), mix(data[k + w], data[k + w + 1], u - i), v - j)
  }
})
const heights = [230, 302, 328.98, 75]
export function surface(x, z) {
  const edge = Math.min(x + 3600, 1500 - x, z + 2100, 1200 - z)
  let h =
    edge > 120
      ? grids[0](x, z)
      : edge < 0
        ? grids[1](x, z)
        : mix(grids[1](x, z), grids[0](x, z), fade(edge / 120))
  for (let i = 0; i < peaks.length; i++) {
    const [a, b] = peaks[i],
      d = Math.hypot(x - a, z - b)
    const pad = [24, 62, 39, 21][i]
    if (d < pad + 100) {
      const limit = heights[i] - Math.max(0, d - pad) * 0.1
      h = mix(heights[i], mix(Math.min(h, limit), h, fade((d - pad - 45) / 55)), fade((d - pad) / 70))
    }
  }
  return Math.min(328.98, h)
}
// OSM stair flights, with short connections near the broadcasting station and saddle.
const source = [
  ...ways[704458336].slice(0, -2),
  ...ways[221016256],
  [-577, -241],
  [-611, -235],
  ...ways[704458339].slice(11).slice(0, -1),
  ...ways[704458338],
  ...ways[244794583],
  ...ways[221016257].slice(6, 12).reverse()
]
function round(line) {
  const out = [line[0]]
  for (let i = 1; i < line.length - 1; i++) {
    const [x, z] = line[i]
    for (const [a, b] of [line[i - 1], line[i + 1]]) {
      const t = Math.min(0.28, 5 / Math.hypot(x - a, z - b))
      out.push([mix(x, a, t), mix(z, b, t)])
    }
  }
  return [...out, line.at(-1)]
}
export const trail = walkLine(round(round(source)))
const profile = Array.from({ length: Math.ceil(trail.length) + 1 }, (_, s) => {
  let sum = 0
  for (let i = -5; i <= 5; i++) sum += surface(...trail.at(s + i)) * (6 - Math.abs(i))
  return sum / 36
})
export function level(s) {
  const d = Math.max(0, Math.min(trail.length, s)),
    i = Math.floor(d)
  return mix(profile[i], profile[i + 1], d - i)
}
export function terrainY(x, z) {
  const h = surface(x, z)
  if (x < -1750 || x > 542 || z < -897 || z > 53) return h
  const [s, d] = trail.nearest(x, z)
  return mix(level(s) - 0.19, h, fade((d - 2.3) / 5))
}
export const along = (d, h = 1.92, side = 0) => {
  d = Math.max(0, Math.min(trail.length, d))
  const [x, z] = trail.at(d),
    [a, b] = trail.at(d - 1),
    [c, e] = trail.at(d + 1)
  const t = side / Math.hypot(c - a, e - b)
  return [x + (b - e) * t, level(d) + h, z + (c - a) * t]
}
