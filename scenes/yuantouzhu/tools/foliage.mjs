// Bake normals, occlusion and cutouts for eight kinds of foliage.
// This tool is only needed when changing leaf shapes.
import sharp from 'sharp'
import { random, clamp, sin, cos, sqrt, TAU } from '../src/math.js'
const R = random(5821),
  S = 512,
  W = S * 4,
  H = S * 2,
  buf = Buffer.alloc(W * H * 4)
function point() {
  const h = R() * 2 - 1,
    a = R() * TAU,
    r = sqrt(1 - h * h)
  return [r * sin(a), h, r * cos(a)]
}
for (let idx = 0; idx < 8; idx++) {
  const depth = new Float32Array(S * S).fill(-10000),
    ox = (idx % 4) * S,
    oy = (idx >> 2) * S
  function splat(x, y, z, r, h, nx, ny, b) {
    let i0 = Math.max(4, Math.floor(x - r)),
      i1 = Math.min(S - 5, x + r),
      j0 = Math.max(4, Math.floor(y - h)),
      j1 = Math.min(S - 5, y + h)
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        let u = (i - x) / r,
          v = (j - y) / h,
          d = 1 - u * u - v * v
        if (d < 0) continue
        let height = z + sqrt(d) * r,
          k = i + j * S
        if (depth[k] > height) continue
        depth[k] = height
        k = (ox + i + (H - 1 - j - oy) * W) * 4
        buf[k] = 128 + 125 * clamp(nx + 0.13 * u, -1, 1)
        buf[k + 1] = 128 + 125 * clamp(ny + 0.13 * v, -1, 1)
        buf[k + 2] = clamp(b * (0.95 + 0.1 * d)) * 255
        buf[k + 3] = 255
      }
  }
  const shrub = idx >= 4,
    pine = idx === 3,
    pink = idx === 2 || idx === 4 || idx === 5
  const size = shrub ? 150 : 168,
    cy = shrub ? 253 : pine ? 235 : 298
  function stem(x, y, z, u, v, w, r) {
    const n = Math.floor(Math.hypot(x - u, y - v, z - w) * 1.5) + 1
    for (let j = 0; j <= n; j++) {
      let f = j / n,
        h = r * (1 - 0.57 * f)
      splat(x + f * (u - x), y + f * (v - y), z + f * (w - z), h, h, 0.1, 0.1, 0.07)
    }
  }
  if (!shrub) stem(256, 5, 0, 252, pine ? 426 : 245, -5, pine ? 6 : 9)
  let n = shrub ? 17 : pine ? 85 : idx === 0 ? 43 : 56
  for (let i = 0; i < n; i++) {
    let [u, v, w] = point(),
      a = R() * TAU,
      f = i / n
    let k = 0.58 + R() * 0.37,
      r = (0.29 + R() * 0.26) * size
    let x = u * k * size,
      y = v * k * size * (pink ? 0.73 : idx === 1 ? 0.85 : 1),
      z = w * k * size
    if (shrub) {
      r = (0.28 + R() * 0.19) * size
      x *= 1.2
      y *= 1.11
    }
    if (pine) {
      let l = (1 - f * 0.91) * (0.5 + R() * 0.36)
      x = sin(a) * l * size
      y = 360 * f - 157
      z = cos(a) * l * size
      r = (0.4 - 0.24 * f) * size
    }
    if (!shrub) {
      const fy = pine ? cy + y + 35 : 110 + R() * 40
      stem(254, fy, 0, 256 + x * 0.38, (cy + y + fy) * 0.5, z * 0.6, 4)
      stem(256 + x * 0.38, (cy + y + fy) * 0.5, z * 0.6, 256 + x, cy + y, z, 2)
    }
    for (let j = 0; j < 42; j++) {
      let [m, t, s] = point(),
        q = 0.43 + R() * 0.57
      let xx = x + m * r * q,
        yy = y + t * r * q * (pine ? 0.42 : 0.83),
        zz = z + s * r * q
      let ao = 0.42 + 0.19 * t + 0.18 * s + (0.12 * yy) / size + (0.12 * zz) / size + R() * 0.18
      for (let l = 0; l < (shrub ? 58 : 36); l++) {
        let [e, g, p] = point(),
          d = (0.1 + 0.28 * R()) * r
        let nx = 0.37 * m + 0.31 * e + (0.34 * xx) / size,
          ny = 0.37 * t + 0.3 * g + (0.35 * yy) / size
        let b = 0.27 + 0.6 * ao + 0.14 * g + 0.125 * p + 0.25 * (R() - 0.5)
        let radius = shrub ? 2.4 + R() * 4 : 1.25 + R() * 2.4
        splat(
          256 + xx + e * d,
          cy + yy + g * d * (pine ? 0.7 : 1),
          zz + p * d,
          radius,
          radius * (0.46 + R() * 0.7),
          nx,
          ny,
          clamp(b, 0.2, 1)
        )
      }
    }
  }
}
await sharp(buf, { raw: { width: W, height: H, channels: 4 } })
  .webp({ quality: 89, alphaQuality: 94 })
  .toFile('../../shared/assets/foliage.webp')
