import { grids } from './elevation.js'
const fields = grids.map(([x, z, w, h, step, b64]) => ({
  x,
  z,
  w,
  h,
  step,
  data: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}))
const blend = (a, b, t) => a + (b - a) * t,
  smooth = (t) => {
    t = Math.max(0, Math.min(1, t))
    return t * t * (3 - 2 * t)
  }
function sample(f, x, z) {
  const u = Math.max(0, Math.min(f.w - 1.001, (x - f.x) / f.step)),
    v = Math.max(0, Math.min(f.h - 1.001, (z - f.z) / f.step)),
    i = Math.floor(u),
    j = Math.floor(v),
    n = j * f.w + i,
    a = u - i,
    b = v - j
  return blend(blend(f.data[n], f.data[n + 1], a), blend(f.data[n + f.w], f.data[n + f.w + 1], a), b)
}
export function rawHeight(x, z) {
  const far = sample(fields[1], x, z),
    near = fields[0],
    edge = Math.min(
      x - near.x,
      z - near.z,
      near.x + (near.w - 1) * near.step - x,
      near.z + (near.h - 1) * near.step - z
    )
  return blend(far, sample(near, x, z), smooth(edge / 70)) - 4
}
// Actual DEM is preserved outside locally levelled, approximate landmark terraces.
const pads = [
  [-35, -25, 32, 25, 130, 18],
  [32, 20, 25, 15, 130, 15],
  [-80, 110, 27, 20, 110, 24],
  [440, -100, 35, 34, 23, 22]
]
// Bring the local DEM high point (144 m) to the published 146 m.
// Y=0 is the 4 m lake reference. Leave the rest of the ridge unchanged.
const delta = 146 - 4 - rawHeight(30, -75)
export function terrainY(x, z) {
  let y = rawHeight(x, z) + delta * smooth(1 - Math.hypot(x - 30, z + 75) / 55)
  for (const [cx, cz, w, d, h, margin] of pads) {
    const edge = Math.max(Math.abs(x - cx) - w, Math.abs(z - cz) - d)
    if (edge < margin) y = blend(h, y, smooth(Math.max(0, edge) / margin))
  }
  return y
}
