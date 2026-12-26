import * as T from 'three'
export const { sin, cos, PI, min, max, abs, sqrt, atan2, floor, hypot, pow } = Math
export const TAU = 2 * PI
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b)
export const lerp = (a, b, t) => a + (b - a) * t
export function smooth(a, b, t) {
  let k = clamp((t - a) / (b - a))
  return k * k * (3 - 2 * k)
}
export function random(seed = 2417) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
export function inside(x, z, ring) {
  let state = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x0, z0] = ring[j],
      [x1, z1] = ring[i]
    if (z0 > z !== z1 > z && x < ((x1 - x0) * (z - z0)) / (z1 - z0) + x0) state = !state
  }
  return state
}
export const srgb = (hex, f = 1) => [
  ((hex >> 16) * f) / 255,
  (((hex >> 8) & 255) * f) / 255,
  ((hex & 255) * f) / 255
]
export function sample(arr, size, u, v) {
  let x = floor(u),
    z = floor(v),
    i = x + size * z,
    tx = u - x,
    tz = v - z
  return lerp(lerp(arr[i], arr[i + 1], tx), lerp(arr[i + size], arr[i + size + 1], tx), tz)
}
