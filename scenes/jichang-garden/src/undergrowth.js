import { Batch } from '../../../shared/batch.js'
import { random, V, sin, cos, TAU } from '../../../shared/math.js'

// Sword-shaped leaves in crevices, and small groves of bamboo seen through
// the eastern corridor. Keep stems behind the wall and out of the route.
export function undergrowth(world, pond) {
  const rng = random(91376)
  const b = new Batch()
  const pick = (colors) => colors[Math.floor(rng() * colors.length)]
  const palette = [0x506d31, 0x637b35, 0x7c8c3c, 0x758937, 0x527334, 0x3a6739]
  const frond = (root, a, h, w, l, color) => {
    const t = V(cos(a), 0, sin(a))
    const p = (side, up, out) => [
      root.x + t.x * l * out - t.z * w * side,
      root.y + up * h,
      root.z + t.z * l * out + t.x * w * side
    ]
    b.face(root.toArray(), p(-1, 0.723, 0.211), p(0.5, 0.894, 0.43), null, color, 0.67)
    b.face(root.toArray(), p(1, 0.732, 0.271), p(0.5, 0.894, 0.43), null, color, 0.83)
    b.face(p(-1, 0.723, 0.211), p(0.5, 0.894, 0.43), p(-0.09, 0.773, 1), null, color, 1.16)
    b.face(p(1, 0.732, 0.271), p(0.5, 0.894, 0.43), p(-0.09, 0.773, 1), null, color, 0.89)
  }
  const tussock = (x, y, z, s) => {
    for (let j = 0; j < 14; j++) {
      const a = j * 2.4 + sin(j + x)
      const l = (0.36 + 0.58 * rng()) * s
      const h = (1.29 - 0.067 * j) * s
      const root = V(x + 0.14 * cos(a), y, z + 0.14 * sin(a))
      frond(root, a, h, 0.034 + 0.03 * s, l, pick(palette))
    }
  }
  for (const [x, z] of pond) {
    if ((z < -23 && x > -24) || (z > 18 && x > -0.7) || (z < -6 && z > -9 && x > 8)) continue
    const k = x > 0 ? -1 : 1
    if (rng() > 0.41) {
      const w = 0.314 + 0.26 * rng(),
        s = 0.29 + 0.42 * rng()
      if (x < -8 && x > -13 && z < -11 && z > -18) continue
      tussock(x + k * w, 0.476, z, s)
    }
  }
  for (const [x, z, s] of [
    [12.64, 1.26, 0.44],
    [12.63, 2.16, 0.64],
    [12.33, 2.56, 0.448],
    [14.92, 11.84, 0.62],
    [14.91, 10.33, 0.51],
    [3.12, -19.81, 0.56],
    [1.38, -29.63, 0.75],
    [-7.29, -6.33, 0.71],
    [-6.37, -7.31, 0.87],
    [-8, -12.56, 0.25],
    [8.2, -14.54, 0.62],
    [10.7, 19.24, 0.711],
    [11.7, 19.23, 0.581],
    [11.2, 19.44, 0.92]
  ]) {
    tussock(x, 0.724, z, s)
  }
  function bamboo(x, z, h, n, r) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4
      const root = V(x + cos(a) * r * rng(), 0.46, z + sin(a) * r * rng())
      const top = root.clone().add(V((rng() - 0.5) * 1.52, h * (0.61 + 0.43 * rng()), (rng() - 0.5) * 1.82))
      const col = pick([0x7d9145, 0x657834, 0x5f773b, 0x809052])
      b.tube(root, top, 0.054, 0.022, col, 5)
      for (let j = 0; j < 7; j++) {
        const q = j * 2.399 + a
        const base = root.clone().lerp(top, 0.41 + j * 0.093)
        const axis = V(cos(q) * 0.77, 0.62, sin(q) * 0.77)
        const end = base.clone().add(axis)
        b.tube(base, end, 0.012, 0.009, 0x587335, 3)
        for (let u = 0; u < 8; u++) {
          const p = base.clone().lerp(end, (u + 1) / 8)
          const v = q + ((u % 2) - 0.5) * (0.92 + rng())
          frond(p, v, 0.12 + 0.29 * rng(), 0.033, 0.43 + 0.25 * rng(), pick(palette))
        }
      }
    }
  }
  for (const spec of [
    [8.45, -27.77, 5.9, 15, 2.07],
    [10.32, -26.8, 6.9, 9, 1.24],
    [18.41, -14.98, 6.6, 17, 2.04],
    [20.69, 3.01, 6.18, 14, 1.762],
    [22.46, 1.063, 6.51, 14, 1.41],
    [21.75, 10.4, 5.53, 11, 1.24],
    [24.31, 7.25, 6.7, 12, 1.17],
    [-3.6, 23.9, 6.63, 18, 1.83],
    [-9, -6.54, 5.91, 17, 1.78]
  ]) {
    bamboo(...spec)
  }
  b.add(world, 'UNDERSTOREY')
}
