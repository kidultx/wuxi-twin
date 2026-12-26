import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { V, sin, cos, PI, TAU, random, smooth, lerp, sample, inside, srgb } from '../../../shared/math.js'
import grid from '../assets/elevation.bin'
import layout from '../assets/layout.json'

export const Y = 1.3
const rect = [
  [-216, -504],
  [312, -504],
  [312, 408],
  [-216, 408]
]
const { water, islands, paths } = layout
const roadSegments = paths.flatMap((line) =>
  line.slice(1).map(([x, z], i) => {
    const dx = line[i][0] - x,
      dz = line[i][1] - z
    return [x, z, dx, dz, 1 / (dx * dx + dz * dz)]
  })
)
export function nearRoad(x, z, r) {
  return roadSegments.some(([u, v, dx, dz, scale]) => {
    const t = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) * scale))
    return (x - u - t * dx) ** 2 + (z - v - t * dz) ** 2 < r * r
  })
}
export function wet(x, z) {
  return water.some((r) => inside(x, z, r)) && !islands.some((r) => inside(x, z, r))
}
function outer(x, z) {
  return Math.max(0, -216 - x, x - 312, -504 - z, z - 408)
}
export function ground(x, z) {
  const d = outer(x, z)
  const m = sample(grid, 257, 128 + x / 24, 128 + z / 24)
  return lerp(Y, m < 2 ? -2 : (m - 3) * 1.15, smooth(0, 86, d))
}

export function terrain(world) {
  const b = new Batch()
  const rnd = random(142)
  // The central valley floor is levelled locally. Preserve OSM wetland rings.
  function flat(ring, holes = []) {
    const vectors = (r) => r.map(([x, z]) => new T.Vector2(x, z))
    const faces = T.ShapeUtils.triangulateShape(vectors(ring), holes.map(vectors))
    const points = [...ring, ...holes.flat()].map(([x, z]) => [x, Y, z])
    for (const [i, j, k] of faces) b.face(points[k], points[j], points[i], null, 0x758943)
  }
  flat(rect, water)
  for (const r of islands) flat(r)
  // Grade down to the water along stone embankments.
  for (const ring of [...water, ...islands]) {
    for (let i = 0; i < ring.length; i++) {
      let [x, z] = ring[i],
        [X, Z] = ring[(i + 1) % ring.length],
        l = Math.hypot(X - x, Z - z)
      b.face([x, -1, z], [X, -1, Z], [X, Y, Z], [x, Y, z], 0x7c8072)
      const n = Math.ceil(l / (l < 15 ? 1.6 : 3))
      for (let j = 0; j < n; j++) {
        b.block(
          lerp(x, X, (j + 0.5) / n),
          Y - 0.14,
          lerp(z, Z, (j + 0.5) / n),
          l / n - 0.018,
          0.188,
          0.39,
          Math.atan2(z - Z, X - x),
          0xbfb199
        )
      }
    }
  }
  b.add(world)
  const hills = new Batch()
  const radius = 2880,
    step = 24,
    side = (2 * radius) / step + 1
  for (let z = -radius; z <= radius; z += step) {
    for (let x = -radius; x <= radius; x += step) {
      const h = ground(x, z)
      const k = hills.point([x, h, z], h > 30 ? 0x4b693b : 0x758448, 0.8 + 0.32 * rnd())
      if (x > -radius && z > -radius && outer(x - 12, z - 12) > 0)
        hills.idx.push(k - side - 1, k - 1, k, k, k - side, k - side - 1)
    }
  }
  hills.add(world, 'LAND', false)
  const paving = new Batch()
  function slab(a, b, c, d, w, t, color) {
    const i = paving.point(a, color, 0.95, 0, 0)
    paving.point(b, color, 1, w, 0)
    paving.point(c, color, 1, w, t)
    paving.point(d, color, 0.96, 0, t)
    paving.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  function path(line, width, y, scale = 0.85, color = 0xb8ac97) {
    for (let i = 1; i < line.length; i++) {
      let [x, z] = line[i - 1],
        [X, Z] = line[i],
        dx = X - x,
        dz = Z - z,
        l = Math.hypot(dx, dz)
      if (l < 0.01) continue
      const u = ((dz / l) * width) / 2,
        v = ((-dx / l) * width) / 2
      slab(
        [x - u, y, z - v],
        [x + u, y, z + v],
        [X + u, y, Z + v],
        [X - u, y, Z - v],
        width / scale,
        l / scale,
        color
      )
    }
  }
  for (const line of paths) path(line, 5.8, Y + 0.006)
  path(
    [
      [0, 8],
      [0, 144],
      [4, 280]
    ],
    13,
    Y + 0.012,
    0.68,
    0xbab19f
  )
  path(
    [
      [-26, -7],
      [-28, -80],
      [-24, -131],
      [-20, -165],
      [-3, -211]
    ],
    7,
    Y + 0.012,
    0.88
  )
  path(
    [
      [0, -7],
      [0, -60],
      [27, -93],
      [30, -152]
    ],
    8,
    Y + 0.016
  )
  path(
    [
      [-37, -34],
      [32, -34]
    ],
    6,
    Y + 0.017
  )
  path(
    [
      [-31, -154],
      [-23, -154]
    ],
    18,
    Y + 0.02
  )
  for (let s of [-1, 1]) {
    path(
      [
        [s * 4, 11],
        [s * 4, 133]
      ],
      0.41,
      Y + 0.02,
      0.4,
      0x88867f
    )
    path(
      [
        [s * 4.34, 11],
        [s * 4.34, 133]
      ],
      0.11,
      Y + 0.025,
      0.74,
      0xddd4bf
    )
  }
  slab(
    [-18, Y + 0.026, -18],
    [18, Y + 0.026, -18],
    [18, Y + 0.026, 18],
    [-18, Y + 0.026, 18],
    46,
    46,
    0xcac1ab
  )
  for (let i = 0; i < 96; i++) {
    const p = (j, r) => [sin((j * TAU) / 96) * r, Y + 0.034, cos((j * TAU) / 96) * r]
    for (const [r, R, c] of [
      [8.5, 11.8, 0xb5a68e],
      [11.8, 12.1, 0x807b71],
      [12.1, 12.28, 0xe6d8b3],
      [12.28, 12.55, 0x847b68],
      [12.55, 13.02, 0xc59862]
    ]) {
      slab(p(i, r), p(i + 1, r), p(i + 1, R), p(i, R), 1, Math.round((R - r) * 1.6) || 1, c)
    }
  }
  paving.add(world, 'PATH', false)
}

export function garden(world, plots) {
  const rnd = random(4242),
    trunk = new Batch(),
    groups = new Map()
  const green = [0x5a8947, 0x5e853a, 0x57703d, 0x466d32, 0x789240, 0x8ea74e, 0x3c6638]
  const blossoms = [0xffcad9, 0xffc2d5, 0xffb2cc, 0xfde2df, 0xffe2ea, 0xff98b6]
  function leaf(x, y, z, w, h, id, col, f = 1) {
    const key = Math.floor(x / 145) + ',' + Math.floor(z / 145)
    if (!groups.has(key)) groups.set(key, { root: [], tint: [], shape: [] })
    const data = groups.get(key)
    data.root.push(x, y, z)
    data.tint.push(...srgb(col, f))
    data.shape.push(w * (rnd() > 0.5 ? 1 : -1), h, id)
  }
  function tree(x, z, height, pink = false) {
    const start = V(x, Y, z)
    const main = V(x + height * (rnd() - 0.5) * 0.18, Y + height * 0.42, z + (rnd() - 0.5) * height * 0.23)
    const base = pink ? 0x49362c : 0x443724
    trunk.tube(start, main, height * 0.032, height * 0.019, base, 9)
    const colors = pink ? blossoms : green
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.4,
        r = height * (0.34 - 0.031 * i) * (0.68 + rnd() * 0.43)
      const end = V(x + r * sin(angle), Y + height * (0.5 + i * 0.052 + rnd() * 0.075), z + r * cos(angle))
      const stem = main.clone().lerp(end, 0.57)
      stem.y -= 0.19
      stem.z += (rnd() - 0.5) * 0.6
      trunk.tube(main, stem, height * 0.016, height * 0.011, base, 7)
      trunk.tube(stem, end, height * 0.011, height * 0.004, base, 6)
      for (let j = 0; j < 4; j++) {
        const branch = end
          .clone()
          .add(V((rnd() - 0.5) * 0.29 * height, 0.138 * height * rnd(), (rnd() - 0.5) * 0.32 * height))
        trunk.tube(j % 2 ? end : stem, branch, height * 0.006, height * 0.0017, base, 4)
        const w = height * (0.23 + 0.28 * rnd())
        leaf(
          ...branch.toArray(),
          w,
          w * (pink ? 0.82 : 0.69),
          (pink ? 4 : 6) + (j % 2),
          colors[Math.floor(rnd() * colors.length)],
          0.85 + rnd() * 0.16
        )
      }
    }
  }
  for (let s of [-1, 1]) {
    tree(s * 13.9, 9.4, 8.2 + 0.52 * s, true)
    tree(s * 11.7, -8.7, 9.5, true)
    tree(s * 7.52, 17.7, 6.85 + s * 0.33, true)
    tree(s * 6.5, 41.3, 6.7, true)
    tree(s * 6.6, 72.5, 7.2)
    for (let i = 0; i < 6; i++) tree(s * (16 + 3 * rnd()), -35 - 8 * i, 7.5 + rnd() * 4, i % 3 !== 0)
    for (let i = 0; i < 24; i++) {
      const x = s * (7 + 3 * rnd()),
        z = 11 + 3 * rnd()
      leaf(x, Y + 0.43, z, 1.65, 1.24, 6 + (i % 2), green[i % 7])
    }
  }
  for (let i = 0; i < 50; i++) {
    const x = -20 - rnd() * 12,
      z = -90 - 2.5 * i
    if (!wet(x, z) && Math.abs(z + 103) > 5) tree(x, z, 4.7 + 4 * rnd(), i % 4 === 2)
  }
  // Shrub borders separated from the shops, the bridge and the lanterns.
  for (let side of [-1, 1]) {
    for (let t of [8.9, -9.4]) {
      for (let i = 0; i < 35; i++) {
        let x = side * (12.7 + (rnd() - 0.5) * 3.56),
          z = t + (rnd() - 0.5) * 3.8
        const f = i % 4 === 3,
          w = f ? 0.7 : 1.46
        leaf(
          x,
          Y + 0.37 + rnd() * 0.41,
          z,
          w,
          w * 0.82,
          (f ? 4 : 6) + (i % 2),
          f ? blossoms[i % 6] : green[i % 7]
        )
      }
    }
    // The garden path behind the pagoda.
    for (let i = 0; i < 102; i++) {
      const x = side * (6.58 + rnd() * 1.08),
        z = -30 - i * 0.64
      leaf(x, Y + 0.54, z, 2.42, 1.44, 6 + (i % 2), green[i % 7])
      if (i % 2 === 0) leaf(x + 0.19, Y + 0.93, z, 0.91, 0.68, 4 + (i % 2), blossoms[i % 6], 0.83)
    }
  }
  for (let i = 0; i < 15017; i++) {
    const x = rnd() * 525 - 220,
      z = rnd() * 760 - 430
    if (outer(x, z) > 0 || wet(x, z) || nearRoad(x, z, 3.4)) continue
    if ((Math.abs(x) < 28 && Math.abs(z) < 29) || (Math.abs(x) < 19 && z > 0 && z < 134)) continue
    if ((Math.abs(x) < 8 && z > -95 && z < -27) || (x < -22 && x > -34 && z > -220 && z < -70)) continue
    if ((x < -112 && x > -152 && z < -93 && z > -199) || (x < -28 && x > -45 && z < -122 && z > -165))
      continue
    if (plots.some(([X, Z, W, D]) => Math.abs(X - x) < W + 0.91 && Math.abs(Z - z) < D + 0.91)) continue
    let h = 3 + rnd() * 7.6
    leaf(
      x,
      Y + h * 0.43,
      z,
      h * 1.27,
      h,
      i % 9 === 0 ? 2 : i % 3 === 0 ? 3 : i % 2,
      i % 9 === 0 ? blossoms[i % 6] : green[i % 7],
      0.8 + rnd() * 0.3
    )
  }
  // Mature woodland in the belt between the lake and the surrounding hills.
  for (let i = 0; i < 1332; i++) {
    let x = -166 - rnd() * 78,
      z = rnd() * 332 - 304
    if (wet(x, z)) continue
    let h = 9 + rnd() * 12
    leaf(
      x,
      ground(x, z) + h * 0.34,
      z,
      h * 1.41,
      h,
      i % 8 === 2 ? 3 : i % 2,
      green[i % 7],
      0.8 + rnd() * 0.22
    )
  }
  for (let z = -1560; z <= 1650; z += 12) {
    for (let x = -1550; x <= 1690; x += 12) {
      if (outer(x, z) < 14) continue
      const X = x + rnd() * 12,
        Z = z + rnd() * 12,
        h = ground(X, Z)
      if (h <= 0.2) continue
      const height = 9 + rnd() * 15
      leaf(
        X,
        h + height * 0.33,
        Z,
        height * 1.26,
        height,
        rnd() < 0.28 ? 3 : Math.round(rnd()),
        green[Math.floor(rnd() * green.length)],
        0.76 + 0.23 * rnd()
      )
    }
  }
  trunk.add(world)
  for (const data of groups.values()) {
    const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
    for (const [key, array] of Object.entries(data))
      g.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(array), 3))
    g.instanceCount = data.root.length / 3
    g.boundingSphere = new T.Box3()
      .setFromBufferAttribute(g.getAttribute('root'))
      .expandByScalar(20)
      .getBoundingSphere(new T.Sphere())
    world.mesh(g, 'LEAF', g.boundingSphere.center.length() < 540)
  }
}
