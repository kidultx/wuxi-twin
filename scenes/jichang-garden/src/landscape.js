import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { V, TAU, cos, sin, hypot, lerp, random, srgb, inside } from '../../../shared/math.js'
import map from '../assets/plan.json' with { type: 'json' }
import { mapleAtlas } from './canopy.js'
import { undergrowth } from './undergrowth.js'
import { tower } from './garden.js'

const rngBase = 196351
const ring = map.pond.map((p) => new T.Vector3(p[0], 0, p[1]))
export const pond = new T.CatmullRomCurve3(ring, true)
  .getSpacedPoints(152)
  .slice(0, -1)
  .map((p) => [p.x, p.z])
const ridge = (x, z) =>
  0.631 +
  4.41 * Math.exp(-((x + 21) ** 2 / 69 + (z + 0.01) ** 2 / 183)) +
  2.85 * Math.exp(-((x + 32) ** 2 / 47 + (z + 8) ** 2 / 118)) +
  2.28 * Math.exp(-((x + 11) ** 2 / 26 + (z - 9) ** 2 / 159))

function grounds(world, rng) {
  const land = new Batch()
  const outer = [
    [-1800, -1800],
    [1800, -1800],
    [1800, 1800],
    [-1800, 1800]
  ]
  const v = (p) => p.map(([x, z]) => new T.Vector2(x, z))
  const faces = T.ShapeUtils.triangulateShape(v(outer), [v(pond)])
  for (const [x, z] of [...outer, ...pond]) land.point([x, 0.612, z], 0x989162)
  for (const [i, j, k] of faces) land.idx.push(i, k, j)
  for (let i = 0; i < pond.length; i++) {
    const [x, z] = pond[i],
      [u, w] = pond[(i + 1) % pond.length]
    land.face([x, 0.613, z], [u, 0.613, w], [u, -0.69, w], [x, -0.69, z], 0x6a6451)
  }
  // West rockery; vertices are limited to the garden, leaving the pond open.
  const nx = 79,
    nz = 87
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = -42 + i * 0.5,
        z = -22 + j * 0.5
      const v = Math.max(0, ridge(x, z) - 0.615)
      const h = 0.545 + v * (0.957 + 0.083 * rng() + 0.073 * sin(x * 2.58) * cos(z * 1.32))
      const k = land.point([x, h, z], 0x6b7235, 0.82 + 0.22 * rng())
      if (!i || !j || inside(x, z, pond)) continue
      const a = k - nx - 2
      land.idx.push(a, k - 1, k, a, k, a + 1)
    }
  land.add(world, 'LAND')
}

function landscapeTools(world) {
  const rng = random(rngBase)
  world.uniforms.atlas.value = mapleAtlas(world.uniforms.atlas.value)
  const pick = (a) => a[Math.floor(rng() * a.length)]
  const stones = new Batch(),
    trunks = new Batch(),
    far = new Batch()
  const data = { root: [], tint: [], shape: [] }
  function leaves(x, y, z, w, h, col, tone = 1, species = 6 + Math.floor(2 * rng())) {
    data.root.push(x, y, z)
    data.tint.push(...srgb(col, tone))
    data.shape.push((rng() > 0.5 ? 1 : -1) * w, h, species)
  }
  // Small eroded ledges, lighter on top, darkest at their wet feet.
  function rock(x, y, z, rx, h, rz, col, steps = 7) {
    const a = rng() * TAU,
      rxScale = 0.73 + rng() * 0.67
    const biasX = (rng() - 0.5) * rx * 0.52,
      biasZ = (rng() - 0.5) * rz * 0.38
    const rings = []
    const d = Array.from({ length: steps }, () => 0.73 + rng() * 0.42)
    for (let j = 0; j <= 3; j++) {
      const f = [0.71, 1, 0.91, 0.57][j],
        layer = []
      for (let i = 0; i < steps; i++) {
        const k = a + ((i + rng() * 0.25) * TAU) / steps,
          w = f * d[i] * (0.92 + 0.11 * rng())
        const t = [0, 0.31, 0.73, 0.94][j] + (rng() - 0.5) * 0.156
        layer.push([x + sin(k) * w * rx + biasX * t, y + t * h, z + cos(k) * w * rz * rxScale + biasZ * t])
      }
      if (j)
        for (let i = 0; i < steps; i++) {
          const k = (i + 1) % steps,
            r = rings[j - 1]
          const c = [0, 0.53, 0.73, 0.95][j] * (0.79 + 0.33 * rng())
          stones.face(r[i], r[k], layer[k], layer[i], col, c)
          if (j === 3)
            stones.face(
              layer[i],
              layer[k],
              [x + biasX * 0.64, y + h, z + biasZ * 0.68],
              null,
              rng() < 0.17 ? 0x727d46 : col,
              c * 1.07
            )
        }
      rings.push(layer)
    }
  }
  const green = [0x638338, 0x728e36, 0x568038, 0x426838, 0x385b35, 0x788039]
  const amber = [0xe99b2a, 0xd89127, 0xefa22f, 0xe0ab38, 0xffcb43]
  const maple = [0xbf3418, 0xda3f1d, 0xf76422, 0xed4a16, 0xc12918]
  const bark = [0x5e4c38, 0x544333, 0x453927, 0x6c6051]
  function bush(x, y, z, w, col = pick(green)) {
    const n = 4 + Math.floor(rng() * 3)
    for (let i = 0; i < n; i++) {
      const a = 2.399 * i
      leaves(
        x + 0.24 * w * cos(a),
        y + w * (0.27 + 0.23 * rng()),
        z + 0.29 * w * sin(a),
        w * (0.73 + 0.21 * rng()),
        w * 0.82,
        col,
        0.77 + 0.23 * rng()
      )
    }
  }
  function tree(x, z, h, color = pick(green), type = 0, dx = 0, dz = 0, y = 0.59) {
    const crown = type === 1 ? maple : type === 2 ? amber : null
    const size = h * (type === 3 ? 0.86 : 1)
    const col = pick(bark)
    const root = V(x, y - 0.19, z)
    const joints = [root]
    // Trunk tapers and sweeps; the oldest limbs turn out towards the water.
    const radius = h * (type === 3 ? 0.044 : crown ? 0.03 : 0.025)
    for (let i = 1; i <= 4; i++) {
      const v = i / 4,
        p = V(
          x + v * dx * 0.41 + (rng() - 0.5) * 0.61,
          y + h * 0.457 * v,
          z + v * dz * 0.39 + (rng() - 0.5) * 0.63
        )
      joints.push(p)
      if (i === 1 && type)
        for (let k = 0; k < 5; k++) {
          const a = (k * TAU) / 5
          trunks.tube(
            p,
            V(x + cos(a) * radius * 3.21, y - 0.12, z + sin(a) * radius * 3.21),
            radius * 0.42,
            0.09,
            col,
            6,
            true
          )
        }
    }
    // Taper one continuous fluted stem through the four bends. Branches
    // start on the actual stem centreline rather than on a straight chord.
    const strips = type ? 11 : 7
    const start = trunks.p.length / 3
    for (let j = 0; j < joints.length; j++) {
      const p = joints[j]
      for (let i = 0; i < strips; i++) {
        const angle = (TAU * i) / strips + 0.074 * j
        const r = radius * (1.37 - 0.185 * j + 0.07 * sin(i * 1.761 + x) + 0.174 * (j === 0))
        const k = trunks.point(
          [p.x + r * cos(angle), p.y, p.z + r * sin(angle)],
          col,
          0.94 + 0.122 * sin(3.971 * i + z)
        )
        if (!j) continue
        const q = start + j * strips + ((i + 1) % strips)
        trunks.idx.push(k - strips, k, q, q, q - strips, k - strips)
      }
    }
    const n = type ? 11 : 6
    for (let k = 0; k < n; k++) {
      const a = k * 2.399 + sin(x + z) * 1.8,
        r = size * (0.126 + (0.293 * k) / n)
      const end = V(x + dx + sin(a) * r, y + h * (1.03 - (0.42 * k) / n + 0.09 * rng()), z + dz + cos(a) * r)
      const junction = 3.893 - (k / n) * 1.264
      const whole = Math.floor(junction)
      const endBase = joints[whole].clone().lerp(joints[whole + 1], junction - whole)
      const mid = endBase
        .clone()
        .lerp(end, 0.54)
        .add(V((rng() - 0.5) * 0.146 * h, 0.062 * h, (rng() - 0.5) * 0.124 * h))
      trunks.tube(endBase, mid, radius * 0.606, radius * 0.29, col, 6)
      trunks.tube(mid, end, radius * 0.317, radius * 0.097, col, 5)
      const tone = 0.84 + rng() * 0.24 - (0.16 * k) / n
      if (type)
        for (let j = 0; j < 6; j++) {
          const u = 2.399 * j
          const l = size * (0.081 + 0.14 * rng())
          const tip = end.clone().add(V(l * sin(u), size * (rng() - 0.45) * 0.172, l * cos(u)))
          const start = mid.clone().lerp(end, 0.51 + rng() * 0.33)
          const elbow = start
            .clone()
            .lerp(tip, 0.64)
            .add(V(0, 0.27, 0))
          trunks.tube(start, elbow, radius * 0.213, radius * 0.088, col, 5)
          trunks.tube(elbow, tip, radius * 0.09, 0.009, col, 4)
          const c = crown ? pick(crown) : color
          for (let t = 0; t < 3; t++) {
            const w = size * (0.173 + 0.093 * rng()),
              rad = w * 0.23
            leaves(
              tip.x + rad * sin(t * 2.4),
              tip.y + rad * (rng() - 0.42),
              tip.z + rad * cos(t * 2.4),
              w,
              w * (0.63 + 0.32 * rng()),
              c,
              tone * (0.77 + 0.39 * rng())
            )
          }
        }
      if (!crown) leaves(end.x, end.y, end.z, size * 0.572, size * 0.521, color, tone)
    }
  }
  function mountains() {
    // The borrowed view is anchored to the mapped footprint of Longguang
    // Pagoda. Relative relief is a visual approximation, not a survey.
    const ranges = [
      [...tower, 190, 71.21, 0x496938],
      [-261, 196, 271, 132.2, 0x3c6333],
      [-336, -84, 238, 106.8, 0x48643d]
    ]
    for (const [x, z, r, h, col] of ranges) {
      const pos = (a, t) => {
        const v = t * (1 + 0.08 * sin(3 * a + 0.64) + 0.045 * cos(7 * a))
        const y = 1 + h * Math.pow(1 - t * t, 2.03) * (1 + 0.073 * t * sin(a * 5) + 0.04 * t * cos(a * 9))
        return [x + v * r * cos(a), y, z + v * r * sin(a)]
      }
      for (let j = 0; j < 18; j++)
        for (let i = 0; i < 52; i++) {
          const a = (TAU * i) / 52,
            v = (TAU * (i + 1)) / 52
          far.face(
            pos(a, j / 18),
            pos(v, j / 18),
            pos(v, (j + 1) / 18),
            pos(a, (j + 1) / 18),
            col,
            0.75 + 0.21 * rng()
          )
        }
      for (let j = 0; j < 620; j++) {
        const t = 0.068 + 0.913 * Math.sqrt(rng())
        const p = pos(rng() * TAU, t),
          size = (12 + 14 * rng()) * (x > 0 && t < 0.29 ? 0.614 : 1)
        leaves(
          p[0],
          p[1] + size * 0.268,
          p[2],
          size,
          size * 0.855,
          col,
          0.93 + 0.28 * rng(),
          Math.floor(rng() * 2)
        )
      }
    }
    far.add(world, 'SOLID', false)
  }
  function finish() {
    stones.add(world, 'STONE')
    trunks.add(world, 'BARK')
    const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1))
    for (const [k, a] of Object.entries(data))
      geo.setAttribute(k, new T.InstancedBufferAttribute(Float32Array.from(a), 3))
    geo.instanceCount = data.root.length / 3
    world.mesh(geo, 'LEAF').frustumCulled = false
  }
  return { rng, pick, rock, bush, tree, leaves, mountains, finish, green }
}

export function landscape(world) {
  const { rng, pick, rock, bush, tree, leaves, mountains, finish, green } = landscapeTools(world)
  grounds(world, rng)
  mountains()
  const grey = [0x9a8f7c, 0x898777, 0x938b7f, 0x8d897d, 0xb2a394]
  const ochre = [0xb6a079, 0xae9474, 0x9a896e, 0x86755d]
  for (let i = 0; i < pond.length; i++) {
    const [x, z] = pond[i]
    const [X, Z] = pond[(i + 1) % pond.length]
    const dx = X - x,
      dz = Z - z,
      l = hypot(dx, dz)
    for (let k = 0; k < 2; k++) {
      const t = k * 0.49,
        v = lerp(x, X, t),
        w = lerp(z, Z, t)
      const s = 0.6 + 0.43 * rng(),
        h = 0.64 + 0.49 * rng()
      rock(v, -0.157, w, s, h, s * 0.811, pick(grey))
      rock(v - (dz / l) * 0.36, 0.046, w + (dx / l) * 0.36, s * 0.48, h * 0.457, s * 0.56, pick(grey), 6)
    }
    if (x > 3 && z > -23 && z < 20) {
      bush(x - (z < -3 ? 0.33 : z < 10 ? 0.33 : 0.89), 0.48, z, 0.34 + rng() * 0.34)
    } else if (i % 2 === 1 && !(x < -22 && z < -22) && !(x > 1 && z < -23) && !(x > -0.8 && z > 18.5)) {
      const side = 0.279 + rng() * 0.84
      bush(x + (dz / l) * side, 0.531, z - (dx / l) * side, 0.61 + rng() * 0.86)
    }
  }
  // Outcrops staggered in height between the western hill and the coves.
  for (let i = 0; i < 344; i++) {
    const x = -36 + rng() * 33,
      z = -19 + rng() * 40
    if (inside(x, z, pond) || ridge(x, z) < 0.72) continue
    const y = ridge(x, z),
      l = 0.47 + rng() * 1.28
    rock(x, y - 0.31, z, l, 0.63 + l * rng(), l * 0.82, pick(ochre))
    if (i % 3 === 0) bush(x, y + 0.5, z, 1.9)
  }
  for (const [x, z, h, r] of [
    [-8, -7, 3.1, 1.14],
    [-4.6, 6.7, 2.3, 0.93],
    [-5.6, 15.65, 2.7, 1.3],
    [1.68, -28.46, 2.3, 0.97],
    [11, 19.4, 3.3, 0.88],
    [-25, -23.6, 2.4, 1.13]
  ]) {
    for (let i = 0; i < 9; i++) {
      const a = (i * TAU) / 9,
        q = i * 0.117
      rock(
        x + 0.53 * r * sin(a),
        0.25 + h * q * 0.73,
        z + 0.59 * r * cos(a),
        r * (1 - q * 0.6),
        h * 0.52,
        r * 0.72,
        pick(grey),
        8
      )
    }
  }
  // Individually directed branches frame the sightline from Jiashu Hall.
  const accents = [
    [4.3, -20.08, 8.25, 1, -3.6, 2.72],
    [9.18, -14.82, 7.32, 1, -2, 1.64],
    [13.32, 1.67, 7.34, 2, -1.68, 1.47],
    [15.78, 11.17, 6.88, 1, -2.23, -0.92],
    [11.96, 20.44, 10.79, 1, -2.65, -2.35],
    [-1.54, 20.57, 11.03, 2, 1.53, -1.14],
    [-9.81, 8.1, 11.67, 2, 4.1, 0.57],
    [-14.58, -16.96, 8.79, 3, 2.86, -1.87],
    [-24.51, -23.68, 10.95, 1, 2.36, 1.63],
    [-27.77, -31.86, 11.4, 3, 4.67, 2.61],
    [-3.52, -32.64, 12.3, 3, 2.77, -0.43],
    [-17.85, -36.63, 9.26, 2, 2.34, 2.42],
    [14.43, -19.41, 16, 3, 1.4, -3.6],
    [-5.8, 2.78, 12.83, 3, 1.2, 1.42],
    [-26.79, -5.38, 13.66, 3, 2.46, 2.42]
  ]
  for (const [x, z, h, k, dx, dz] of accents)
    tree(x, z, h, k === 3 ? 0x5b7539 : pick(green), k, dx, dz, ridge(x, z))
  for (let i = 0; i < 165; i++) {
    const x = rng() * 103 - 53,
      z = rng() * 116 - 52
    if (
      inside(x, z, pond) ||
      (x > -10 && x < 23 && z > -21 && z < 24) ||
      (x > 2 && Math.abs(0.557 * x - 9.65 - z) < 10)
    )
      continue
    if (z < -21 && x > -41 && x < 18 && z > -41) continue
    if (x > -37 && x < -23 && z > -30 && z < -14) continue
    if (x > -22 && x < 1 && z > 14 && z < 30) continue
    const h = 6.8 + rng() * 9.3
    tree(x, z, h, rng() > 0.81 ? pick([0xb78934, 0xa25930, 0xd69124]) : pick(green), 0, 0, 0, ridge(x, z))
    bush(x, 0.42, z, 2.75)
  }
  for (let i = 0; i < 676; i++) {
    const a = TAU * rng(),
      r = 56 + 82 * rng(),
      x = cos(a) * r,
      z = sin(a) * r
    if (x > 0 && Math.abs(x * 0.557 - 9.65 - z) < 11) continue
    const h = 7 + rng() * 16
    leaves(x, h * 0.48, z, h * 1.04, h, pick(green), 0.7 + rng() * 0.39, Math.floor(2 * rng()))
  }
  // Coves projecting from the mapped shoreline support the old trees.
  for (const [x, z, r] of [
    [13.21, 1.62, 1.067],
    [15.41, 11.14, 0.914],
    [4.25, -20.01, 1.008],
    [9.09, -14.82, 1.101],
    [-3.47, -32.87, 1.33]
  ]) {
    rock(x, -0.38, z, r, 1.189, r * 1.38, pick(grey), 9)
    for (let i = 0; i < 17; i++) {
      const a = (i * TAU) / 17,
        s = r * (0.274 + 0.31 * rng())
      const u = x + 0.812 * r * cos(a),
        v = z + 1.27 * r * sin(a)
      rock(u, -0.27, v, s, 0.682 + rng() * 0.611, s * 1.398, pick(grey), 7)
      if (i > 5 && i < 10) bush(u, 0.718, v, 0.621)
    }
  }
  for (const [x, z, r] of [
    [1.23, -28.47, 0.87],
    [-5.62, -7.83, 0.66],
    [-6.24, -8.46, 0.78],
    [-6.74, -8.73, 0.59]
  ]) {
    rock(x, -0.16, z, r, 1.068, r * 0.85, 0x7c7669)
  }
  for (let j = 0; j < 26; j++) {
    const x = 13.39 + sin(j * 0.63) * 0.236,
      z = -0.44 + j * 0.176
    rock(x, -0.241, z, 0.616, 0.801 + 0.312 * rng(), 0.593, pick(grey))
  }
  // Chinese garden planting behind the perforated screens.
  for (const [x, z, h] of [
    [7.28, -26.5, 3.86],
    [9.48, -28.17, 4.4],
    [20.36, -8.53, 5.2],
    [21.16, 0.01, 4.1],
    [19.69, 4.23, 3.97],
    [21.97, 8.56, 4.32],
    [23.29, 9.072, 4.28],
    [-10.89, -6.1, 3.76],
    [-13.87, -9.16, 3.8]
  ]) {
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        s = 0.27 + 0.71 * rng(),
        u = x + 1.81 * cos(a) * s,
        v = z + 1.71 * sin(a) * s
      const y = ridge(u, v)
      if (i % 3 === 1) rock(u, y - 0.13, v, s * 1.145, s * h * 0.39, s, pick(ochre))
      else bush(u, y - 0.13, v, 0.67 + s * 0.89)
    }
  }
  for (let i = 0; i < 45; i++) {
    const x = -21 + rng() * 14,
      z = -15.63 + rng() * 27
    if (inside(x, z, pond)) continue
    const y = ridge(x, z)
    bush(x, y - 0.19, z, 1.34 + 1.038 * rng())
  }
  undergrowth(world, pond)
  finish()
}
