import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { random, V, srgb } from '../../../shared/math.js'
import { terrainY, rawHeight } from './terrain.js'
import { paths } from './settings.js'
import { addGardens, gardenContains } from './gardens.js'
import { addLandmarks, landmarkContains } from './landmarks.js'
export { terrainY }
const clamp = (a, b, c) => Math.max(b, Math.min(c, a)),
  rng = random(65161),
  pick = (a) => a[Math.floor(rng() * a.length)]
const segs = paths.flatMap((p) => p.slice(1).map((q, i) => [p[i], q]))
function distPath(x, z) {
  let m = 1e10
  for (const [[a, b], [c, d]] of segs) {
    const q = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2), 0, 1)
    m = Math.min(m, (x - a - q * (c - a)) ** 2 + (z - b - q * (d - b)) ** 2)
  }
  return Math.sqrt(m)
}
const farBounds = [-9000, -6900, 9000, 10800],
  nearBounds = [-825, -675, 825, 675]
function terrainMesh(x0, z0, x1, z1, step, near = false) {
  const b = new Batch(),
    w = Math.round((x1 - x0) / step) + 1,
    h = Math.round((z1 - z0) / step) + 1
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = x0 + i * step,
        z = z0 + j * step
      let y = terrainY(x, z)
      if (near && (i === 0 || j === 0 || i === w - 1 || j === h - 1)) {
        const a = i === 0 || i === w - 1 ? z : x,
          start = Math.floor(a / 75) * 75,
          t = (a - start) / 75
        y =
          i === 0 || i === w - 1
            ? terrainY(x, start) * (1 - t) + terrainY(x, start + 75) * t
            : terrainY(start, z) * (1 - t) + terrainY(start + 75, z) * t
      }
      // A muted, patchy understory: cool forest floor on summits, irregular
      // grassy clearings and ochre weathered soil instead of a uniform green plane.
      const variation =
        0.5 +
        0.18 * Math.sin(x * 0.037 + z * 0.019) +
        0.16 * Math.sin(x * 0.009 - z * 0.013) +
        0.1 * Math.sin(x * 0.17 - z * 0.11) +
        0.07 * Math.cos(x * 0.051 - z * 0.062)
      const p = Math.max(0, Math.min(1, (y - 12) / (near ? 43 : 35)))
      const low = [0.39, 0.45, 0.33],
        high = [0.2, 0.32, 0.19],
        grass = [0.5, 0.56, 0.32]
      let c = low.map((l, k) => (l + (high[k] - l) * p) * (0.82 + 0.34 * variation))
      const opening = Math.max(0, variation - 0.7) * 1.1
      c = c.map((a, k) => a * (1 - opening) + grass[k] * opening)
      if (near && gardenContains(x, z)) c = [0.39, 0.4, 0.21].map((a) => a * (0.86 + variation * 0.27))
      if (y < 2) c = [0.47, 0.48, 0.33].map((a) => a * (0.9 + 0.18 * variation))
      b.p.push(x, y, z)
      b.c.push(...c)
      b.uv.push(x * 0.1, z * 0.1)
      if (i && j) {
        const a = j * w + i,
          inside = !near && x > nearBounds[0] && x <= nearBounds[2] && z > nearBounds[1] && z <= nearBounds[3]
        if (
          !inside &&
          (y > -0.1 ||
            b.p[(a - 1) * 3 + 1] > -0.1 ||
            b.p[(a - w) * 3 + 1] > -0.1 ||
            b.p[(a - w - 1) * 3 + 1] > -0.1)
        )
          b.idx.push(a - w - 1, a - 1, a - w, a - 1, a, a - w)
      }
    }
  return b.build()
}
export function makeLakeSurface() {
  const g = new T.PlaneGeometry(27000, 27000)
  g.rotateX(-Math.PI / 2)
  const c = new Float32Array(g.attributes.position.count * 3)
  for (let k = 0; k < c.length; k += 3) c.set([0.28, 0.46, 0.53], k)
  g.setAttribute('color', new T.BufferAttribute(c, 3))
  return g
}
function addTrails(world) {
  const b = new Batch()
  for (const path of paths)
    for (let k = 1; k < path.length; k++) {
      const [x, z] = path[k - 1],
        [X, Z] = path[k],
        dx = X - x,
        dz = Z - z,
        n = Math.ceil(Math.hypot(dx, dz) / 2.2),
        l = Math.hypot(dx, dz),
        ux = -dz / l,
        uz = dx / l,
        w = k === 1 && path === paths[0] ? 5.2 : 3.8
      for (let i = 0; i < n; i++) {
        const at = (t, s) => {
          const a = x + dx * t + ux * w * 0.5 * s,
            c = z + dz * t + uz * w * 0.5 * s
          return [a, terrainY(a, c) + 0.2, c]
        }
        if (path === paths[0] && x > 450 && z > 0) continue // garden paths already modelled in detail
        const a = i / n,
          t = (i + 1) / n
        b.face(
          at(a, -1.15),
          at(a, -0.81),
          at(t, -0.81),
          at(t, -1.15),
          pick([0x8e896b, 0x969073, 0xa1987b]),
          1
        )
        b.face(
          at(a, -0.81),
          at(a, 0.81),
          at(t, 0.81),
          at(t, -0.81),
          pick([0xb5a78d, 0xafa288, 0xb9ac93, 0xb6a88d]),
          1
        )
        b.face(at(a, 0.81), at(a, 1.15), at(t, 1.15), at(t, 0.81), pick([0x8e896b, 0x969073, 0xa1987b]), 1)
      }
    }
  for (let i = 0; i < 18; i++) {
    const z = -66.55 + 1.08 * i
    for (let j = -4; j <= 4; j++) {
      const x = 440 + j * 1.35
      const pt = (a, b) => [a, terrainY(a, b) + 0.13, b]
      b.face(
        pt(x - 0.66, z),
        pt(x - 0.66, z + 1.06),
        pt(x + 0.66, z + 1.06),
        pt(x + 0.66, z),
        pick([0xa39b89, 0xb3ab9b, 0xa39d91])
      )
    }
  }
  b.add(world, 'SOLID', false)
}
function forest(world) {
  const leaf = { root: [], shape: [], tint: [] },
    wood = new Batch()
  const cols = [
    0x455932, 0x47603c, 0x5c773e, 0x415235, 0x536438, 0x687e4d, 0x324d39, 0x405836, 0x646635, 0x304839,
    0x4a6337
  ]
  const layer = (x, y, z, h, species, w = h * 1.06, col = pick(cols), mul = 1) => {
    leaf.root.push(x, y, z)
    leaf.shape.push(w * (rng() > 0.5 ? 1 : -1), h, species)
    leaf.tint.push(...srgb(col, mul))
  }
  const stamp = (x, z, h, species, w = h * 1.06, near = false) => {
    const y = terrainY(x, z),
      col = pick(cols),
      tone = 0.87 + rng() * 0.26
    const base = species >= 4 ? y + h * 0.06 : y
    layer(x, base, z, h, species, w, col, tone)
    // A lower branch silhouette and overlapping individual crowns break up
    // the old uniform columns of identical foliage around the actual stops.
    if (near && species !== 3 && rng() < 0.62) {
      const a = rng() * Math.PI * 2,
        dist = h * (0.14 + rng() * 0.16)
      layer(
        x + Math.cos(a) * dist,
        y + h * 0.29,
        z + Math.sin(a) * dist,
        h * 0.56,
        6 + (rng() > 0.45 ? 1 : 0),
        w * 0.65,
        col,
        0.86 + rng() * 0.2
      )
    }
    if (near && species < 4 && rng() < 0.44) {
      wood.tube(V(x, y, z), V(x + 0.12, y + h * 0.55, z + 0.06), h * 0.023, h * 0.009, 0x665742, 6)
    }
  }
  // Dense mixed broadleaf woods, following actual hills rather than a uniform grid.
  for (let z = -670; z < 675; z += 6.2)
    for (let x = -820; x < 820; x += 6.2) {
      const X = x + (rng() - 0.5) * 7,
        Z = z + (rng() - 0.5) * 7,
        y = terrainY(X, Z)
      // The summit reflecting terrace has an open viewing apron towards the lake.
      const openSummit = X > -9 && X < 72 && Z > -30 && Z < 60,
        dp = distPath(X, Z)
      const forecourt = X > 425 && X < 462 && Z > -73 && Z < -31
      if (y < 2 || forecourt || openSummit || gardenContains(X, Z) || landmarkContains(X, Z) || dp < 4.1)
        continue
      const mosaic = 0.52 + 0.22 * Math.sin(X * 0.021 + Z * 0.039) + 0.16 * Math.sin(X * 0.048 - Z * 0.032)
      const p = y > 43 ? 0.95 : y > 23 ? 0.6 + 0.22 * mosaic : 0.32 + 0.25 * mosaic
      if (rng() > p) continue
      const near = (Math.abs(X) < 230 && Math.abs(Z) < 210) || (X > 350 && X < 720 && Math.abs(Z) < 210)
      const h = (4.7 + rng() * 8.9 + 2 * mosaic) * (Math.hypot(X + 35, Z + 25) < 62 ? 0.65 : 1)
      const species = rng() < 0.14 ? 3 : near && dp < 22 ? (rng() > 0.5 ? 0 : 1) : 6 + (rng() > 0.45 ? 1 : 0)
      stamp(X, Z, h, species, h * (0.78 + rng() * 0.51), near)
      if (near && rng() < 0.24 && dp > 6.5) {
        const sX = X + 2.5 * (rng() - 0.5),
          sZ = Z + 2.5 * (rng() - 0.5)
        if (!gardenContains(sX, sZ) && !landmarkContains(sX, sZ))
          layer(
            sX,
            terrainY(sX, sZ) + 0.05,
            sZ,
            1.4 + rng() * 1.8,
            6 + (rng() > 0.55 ? 1 : 0),
            3.4 + rng() * 1.8,
            0x587b3d,
            0.95
          )
      }
    }
  // Multi-layer forested surroundings, sparse lowland vegetation.
  for (let z = -4200; z < 3960; z += 28)
    for (let x = -5200; x < 3500; x += 28) {
      if (
        x > nearBounds[0] - 20 &&
        x < nearBounds[2] + 20 &&
        z > nearBounds[1] - 20 &&
        z < nearBounds[3] + 20
      )
        continue
      const X = x + (rng() - 0.5) * 32,
        Z = z + (rng() - 0.5) * 32,
        y = terrainY(X, Z)
      if (y < 1 || rng() > (y > 30 ? 0.95 : y > 12 ? 0.6 : 0.19)) continue
      const h = 9 + rng() * 11
      // Distant crowns are larger clusters, not individual survey trees.
      stamp(X, Z, h, 6 + (rng() > 0.5 ? 1 : 0), h * (2 + rng() * 0.78))
    }
  wood.add(world, 'SOLID', true)
  // Low planting on the terrace embankments leaves the central sightline open.
  const hedge = random(7841)
  for (let i = 0; i < 440; i++) {
    const x = hedge() * 78 - 11,
      z = hedge() * 55 - 27
    if (landmarkContains(x, z) || distPath(x, z) < 2.5) continue
    const h = 0.55 + hedge() * (x < 7 || z < 2 ? 2.4 : 1.5)
    layer(x, terrainY(x, z) - 0.3, z, h, 6, h * 1.5, pick(cols), 0.87)
  }
  for (const [x, z, h] of [
    [17, -4, 6],
    [12, -3, 4.7],
    [33, -1, 7],
    [39, 1, 4.9],
    [4, 18, 7.6],
    [-7, 6, 5.5],
    [7, 27, 4.5],
    [427, -53, 8],
    [457, -54, 9],
    [424, -57, 7],
    [459, -60, 8],
    [425, -60, 6],
    [452, -62, 5.8]
  ]) {
    stamp(x, z, h, 0, 0.96 * h)
  }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3))
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  g.setIndex([0, 1, 2, 0, 2, 3])
  for (const [k, a] of Object.entries(leaf))
    g.setAttribute(k, new T.InstancedBufferAttribute(Float32Array.from(a), 3))
  g.instanceCount = leaf.root.length / 3
  const m = world.mesh(g, 'LEAF', true)
  m.frustumCulled = false
  return g.instanceCount
}
function city(world) {
  const b = new Batch(),
    facades = [0xb5beb8, 0xb6bdbd, 0xa4b1b3, 0xa7ada4, 0xc4c5b7]
  // Contextual silhouettes in the basin; avoid implying individually mapped buildings.
  for (let j = 0; j < 2100; j++) {
    const x = -1300 + rng() * 4400,
      z = 80 - rng() * 4600,
      y = terrainY(x, z)
    if (y < 1 || y > 18 || (Math.abs(x) < 850 && z > -780)) continue
    const tall = rng() < 0.19,
      h = tall ? 24 + rng() * 44 : 5 + rng() * 17,
      w = tall ? 13 + rng() * 11 : 14 + rng() * 22,
      d = 10 + rng() * 20,
      yaw = rng() < 0.85 ? 0 : Math.PI / 2,
      col = pick(facades)
    b.block(x, y, z, w, h, d, yaw, col)
    if (tall)
      for (let k = 3; k < h - 2; k += 4.5) b.block(x, y + k, z, w + 0.08, 0.75, d + 0.06, yaw, 0x758994)
    // Groups of neighbouring houses at the foot of the hills.
    for (let a = 0; a < 4; a++) {
      const X = x + 35 * (a % 2),
        Z = z + 32 + 30 * (a >> 1),
        Y = terrainY(X, Z)
      if (Y < 1 || Y > 15 || (Math.abs(X) < 850 && Z > -750)) continue
      const H = 5 + 6 * rng()
      b.block(X, Y - 2, Z, 22, H + 2, 12, 0, 0xb9b4a3)
      b.block(X, Y + H, Z, 23, 1, 13, 0, 0x5f6b71)
    }
  }
  b.add(world, 'SOLID', false)
}
export function buildDistrict(scene, world) {
  world.mesh(terrainMesh(...farBounds, 75), 'LAND', false)
  world.mesh(terrainMesh(...nearBounds, 7.5, true), 'LAND', true)
  if (world.previewWater) world.mesh(makeLakeSurface(), 'WATER_LOCAL', false)
  addTrails(world)
  addGardens({ ...world, scene }, terrainY)
  addLandmarks({ ...world, scene }, terrainY)
  city(world)
  const trees = forest(world)
  return { trees }
}
