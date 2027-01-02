// Huishan and Xishan use the same elevations as the mountain scene.
// Level the visitor area, removing the surface height of blocks and trees.
import { Batch } from '../../../shared/batch.js'
import { random, srgb } from '../../../shared/math.js'
import { surface, fade } from '../../huishan/src/terrain.js'
import { region, water, axis } from './streets.js'
export function terrainY(x, z) {
  const distance = Math.max(0, -188 - x, z - 59, -z - 327, x - 635)
  const y = 1.5 + fade(distance / 78) * Math.max(0, surface(...region(x, z)) - 10)
  if (x >= water.nodes[0][0] - 2 && x < water.nodes.at(-1)[0]) {
    const gap = Math.abs(z - axis(water, x))
    if (gap < 9) return 1.5 - 4.4 * fade((9 - gap) / 3.9)
  }
  return y
}
export function addRegionalContext(world, terrain, leaf) {
  const rng = random(376),
    city = new Batch()
  for (let j = -6; j < 6; j++)
    for (let i = -6; i < 6; i++) {
      const b = new Batch(),
        n = i >= -1 && i < 2 && j >= -1 && j < 1 ? 300 : 45
      for (let r = 0; r <= n; r++)
        for (let k = 0; k <= n; k++) {
          const x = 900 * (i + k / n),
            z = 900 * (j + r / n),
            y = terrain(x, z)
          const urban = x >= -188 && x < 580 && z > -300 && z < 59
          const index = b.point(
            [x, y - 0.05, z],
            urban ? 0xaba89c : y > 12 ? 0x647c47 : 0x899768,
            0.96 + 0.05 * Math.sin(x * 0.07 + z * 0.1) + 0.03 * Math.cos(x * 0.1 - z * 0.08),
            x / 6,
            z / 6
          )
          if (r && k) b.idx.push(index - n - 2, index - 1, index, index - n - 2, index, index - n - 1)
        }
      b.add(world, 'LAND', true)
    }
  for (let i = 0; i < 8000; i++) {
    const x = -1150 + rng() * 4200,
      z = -2350 + rng() * 3800,
      y = terrain(x, z)
    if ((x > -245 && x < 730 && z > -475 && z < 139) || y > 10 || y < 1 || Math.abs(z - axis(water, x)) < 35)
      continue
    const h = 6 + rng() ** 3 * 29
    city.block(x, y - 5, z, 18, h + 5, 13, 0, 0xbbb9ad)
    city.block(x, y + h, z, 18.3, 0.4, 13.4, 0, 0x858a8b)
    if (Math.hypot(x, z) < 1800)
      for (let k = 3; k < h; k += 3.6) city.block(x, y + k, z, 18.13, 1.23, 13.17, 0, 0x697578)
  }
  city.add(world, 'SOLID', false)
  for (let z = -1490; z < 1420; z += 11)
    for (let x = -3260; x < 1250; x += 11) {
      const X = x + 11 * rng(),
        Z = z + 11 * rng(),
        y = terrain(X, Z)
      if (
        (y < 10 && ((X > -196 && X < 546 && Z > -300 && Z < 62) || rng() < 0.65 || y < 1.1)) ||
        Math.hypot(X - 317, Z - 192) < 17
      )
        continue
      const h = 8 + rng() * 13
      leaf.root.push(X, y - 2, Z)
      leaf.shape.push(h * 1.42, h, 6 + (rng() > 0.5 ? 1 : 0))
      leaf.tint.push(...srgb(0x526e47, 0.77 + rng() * 0.5))
    }
}
