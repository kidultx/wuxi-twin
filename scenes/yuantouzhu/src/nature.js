import * as T from 'three'
import {
  V,
  TAU,
  cos,
  sin,
  hypot,
  min,
  max,
  abs,
  smooth,
  random,
  inside,
  srgb,
  floor,
  bridgeXY,
  clamp,
  lerp
} from './math.js'
import { ground, shore, map } from './terrain.js'
import { Batch } from '../../../shared/batch.js'
import { clearings } from './garden.js'
const greens = [0x4c7040, 0x4f7235, 0x64813a, 0x718b3d, 0x87a243, 0xa3aa4c, 0x426445, 0x415c30]
const pinks = [
  0xffc7de, 0xffd9e9, 0xffbad3, 0xffd4df, 0xff9bc0, 0xfde0e6, 0xffccda, 0xffa9c7, 0xffd0df, 0xffd8e8
]

export function plant(world) {
  const groups = new Map(),
    rnd = random(723)
  const choose = (a) => a[floor(rnd() * a.length)]
  function sprite(x, y, z, w, h, id, color, f = 1) {
    const key = floor(x / 360) + ':' + floor(z / 360)
    if (!groups.has(key)) groups.set(key, { root: [], shape: [], tint: [] })
    let o = groups.get(key)
    o.root.push(x, y, z)
    o.shape.push(rnd() > 0.5 ? w : -w, h, id)
    o.tint.push(...srgb(color, f))
  }
  // Prune the seeding grid along paths, entrances and stone terraces.
  const used = new Set()
  function block(x, z, w) {
    const r = Math.ceil(w / 2)
    for (let j = -r; j <= r; j++)
      for (let k = -r; k <= r; k++)
        if (j * j + k * k <= (w * 0.5 + 0.29) ** 2)
          used.add(Math.round(x / 2) + j + (Math.round(z / 2) + k) * 10000)
  }
  for (let [x, z, r] of clearings) block(x, z, r + 2.3)
  for (const { pts, width } of map.paths)
    for (let j = 1; j < pts.length; j++) {
      const [x, z] = pts[j - 1],
        [a, b] = pts[j],
        len = hypot(a - x, b - z)
      for (let f = 0; f < 1; f += 1.6 / len) block(lerp(x, a, f), lerp(z, b, f), width * 0.5 + 1.1)
    }
  const free = (x, z) => !used.has(Math.round(x / 2) + Math.round(z / 2) * 10000)
  function region(x0, x1, z0, z1, step, far) {
    for (let a = x0; a < x1; a += step)
      for (let b = z0; b < z1; b += step) {
        let x = a + step * rnd(),
          z = b + step * rnd()
        if (
          far &&
          ((x > -1040 && x < 1200 && z > -1520 && z < 600) || (x > -3380 && x < -2680 && z > -410 && z < 437))
        )
          continue
        let d = shore(x, z)
        if (d < 0.96 || !free(x, z)) continue
        const r = hypot(x + 780, z + 950),
          t = hypot(x + 42, z + 869),
          l = hypot(x + 913, z + 861)
        if (r < 53 || t < 47 || l < 16) continue
        let y = ground(x, z, d)
        if (y < 0.86) continue
        const hill =
          sin(x * 0.038 - z * 0.012) +
          0.75 * sin(z * 0.073 + cos(x * 0.03) * 2) +
          0.7 * cos(x * 0.104 + z * 0.051)
        const pink =
          !far &&
          ((x > -420 && x < 26 && z > -1290 && z < -721 && inside(x, z, map.cherry) && rnd() < 0.88) ||
            (r < 140 && rnd() > 0.47) ||
            (d < 14 && x > -660 && x < 102 && rnd() < 0.56) ||
            (t < 88 && rnd() > 0.36))
        let pine = !pink && rnd() < 0.16
        if (!far && d > 38 && !pink && hill < -1.8 && rnd() > 0.32) continue
        let h = far ? 14 + rnd() * 15 : 5.3 + rnd() * 5.6
        if (pine) h *= 1.4
        if (pink) h *= 0.84
        let w = h * (pink ? 1.28 : pine ? 0.53 : 0.79 + rnd() * 0.57)
        const species = pink ? 2 : pine ? 3 : floor(rnd() * 2)
        let color = pink
          ? choose(pinks)
          : pine
            ? 0x345d4c
            : greens[clamp(floor((hill + 2.71) * 1.21 + rnd() * 3 - 1.6), 0, 7)]
        let slope = (ground(x - 6, z) - ground(x + 6, z) + ground(x, z + 6) - ground(x, z - 6)) / 16
        const f = (pink ? 0.92 + rnd() * 0.12 : 0.8 + rnd() * 0.3) * clamp(0.98 + 0.31 * slope, 0.65, 1.17)
        sprite(x, y + h * 0.433, z, w, h, species, color, f)
      }
  }
  region(-1040, 1200, -1520, 600, 5.62, false)
  region(-3380, -2680, -410, 437, 5.21, false)
  region(-3800, 3380, -3350, 2200, 16.5, true)

  // Near the water each cherry tree has a forked bole, spreading lateral
  // branches and separate billows of flowers. Clusters are lit in view space.
  const trunks = new Batch(),
    twig = random(482)
  function mature(x, z, h, angle = 0, pink = true) {
    let y = max(0.41, ground(x, z))
    const bark = pink ? 0x68423c : 0x645342,
      col = pink ? choose(pinks) : choose(greens)
    const root = V(x, y - 0.3, z)
    let bend = V(sin(angle), 0, cos(angle))
    const p = root.clone().addScaledVector(bend, h * 0.08)
    p.y += h * 0.21
    trunks.tube(root, p, h * 0.033, h * 0.023, bark, 9)
    const q = p.clone().addScaledVector(bend, -h * 0.022)
    q.y += h * 0.145
    trunks.tube(p, q, h * 0.027, h * 0.017, bark)
    let n = 7 + floor(rnd() * 3)
    for (let i = 0; i < n; i++) {
      const t = i * 2.4 + angle,
        d = V(sin(t), 0, cos(t)),
        r = h * (i === 0 ? 0.12 : 0.21 + 0.27 * rnd())
      let reach = h * (i === 0 ? 0.92 : 0.43 + rnd() * 0.43)
      const a = i % 2 ? q : p
      let elbow = a
        .clone()
        .addScaledVector(d, r * 0.55)
        .addScaledVector(bend, h * 0.077)
      elbow.y = y + reach * 0.67
      let joint = a
        .clone()
        .lerp(elbow, 0.41)
        .add(V((twig() - 0.5) * 0.47, (twig() - 0.5) * 0.37, (twig() - 0.5) * 0.48))
      trunks.tube(a, joint, h * 0.014, h * 0.0105, bark, 6)
      trunks.tube(joint, elbow, h * 0.0105, h * 0.008, bark, 5)
      let end = root
        .clone()
        .addScaledVector(d, r * 0.87)
        .addScaledVector(bend, h * 0.165)
      end.y = y + reach
      trunks.tube(elbow, end, h * 0.009, h * 0.004, bark, 5)
      if (pink && x < -743) {
        for (let k = 0; k < 6; k++) {
          let branch = elbow.clone().lerp(end, twig() * 0.72)
          const tip = branch.clone().add(V(twig() * 1.67 - 0.89, twig() * 0.99 - 0.35, twig() * 1.68 - 0.83))
          trunks.tube(branch, tip, 0.027, 0.008, bark, 4)
          const sz = 0.27 + twig() * 0.84
          sprite(tip.x, tip.y, tip.z, sz, sz * 0.78, 4 + floor(twig() * 2), col, 0.83 + twig() * 0.2)
        }
      }
      for (let j = 0; j < 4; j++) {
        const theta = t + (TAU * j) / 4 + rnd() * 0.6,
          len = h * (0.062 + rnd() * 0.132)
        const w = end.clone().add(V(sin(theta) * len, h * (rnd() * 0.28 - 0.098), cos(theta) * len))
        trunks.tube(elbow.clone().lerp(end, 0.57), w, h * 0.0045, h * 0.0013, bark, 4)
        const size = h * (0.34 + rnd() * 0.22)
        const c = rnd() < 0.22 ? (pink ? choose(pinks) : choose(greens)) : col
        sprite(
          w.x,
          w.y,
          w.z,
          size,
          size * (0.67 + rnd() * 0.32),
          floor(rnd() * 2) + (pink ? 4 : 6),
          c,
          (0.85 + 0.22 * rnd()) * (0.77 + ((w.y - y) * 0.26) / h)
        )
      }
    }
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const l = side * (10.6 + i * 5.37)
      for (let sign of [-1, 1]) {
        let [x, z] = bridgeXY(l, sign * 2.48 + (side < 0 ? max(0, i - 2) * 1.09 : 0.18 * i))
        if (shore(x, z) < -0.14) continue
        mature(x, z, (i === 0 ? 5.8 : 6.8) + rnd() * 2.2, sign > 0 ? 1.45 : -1.74)
      }
    }
  for (const [u, v, s, a] of [
    [-12, 2, 7.2, 0.27],
    [13, 1.7, 7.3, 2.34],
    [-18, -1.3, 8.8, -2.8],
    [18, -2, 7.3, -0.42],
    [-16, 34, 8, -2.5],
    [19, 24, 6, -0.46],
    [-26, 36, 7.4, -2.8],
    [22, 21, 7, -1],
    [0, 37, 8, 1.9],
    [9, 30, 6, 1.4],
    [-34, 26, 7, 0.5]
  ]) {
    let [x, z] = bridgeXY(u, v)
    if (shore(x, z) > 0) mature(x, z, s, a)
  }
  for (let i = 0; i < 80; i++) {
    const a = i * 2.398,
      r = 23 + 25 * Math.sqrt(rnd())
    let x = -41.59 + sin(a) * r,
      z = -868.82 + cos(a) * r
    if (free(x, z) && ground(x, z) > 0) mature(x, z, 5.5 + rnd() * 3, a, rnd() > 0.14)
  }
  for (let i = 0; i < 58; i++) {
    let x = -828 + rnd() * 102,
      z = -1002 + rnd() * 104
    if (shore(x, z) < 0.6 || !free(x, z) || hypot(x + 780, z + 950) < 30) continue
    mature(x, z, 6 + rnd() * 3.6, rnd() * TAU, rnd() > 0.37)
  }
  for (let [x, z] of [
    [-905, -857],
    [-901, -880],
    [-895, -846],
    [-889, -879],
    [-901, -865],
    [-884, -888],
    [-877, -890]
  ]) {
    mature(x, z, 7 + rnd() * 5, rnd() * TAU, false)
  }
  for (let j = 0; j < 4200; j++) {
    let around = j < 2200
    let x = around ? -977 + rnd() * 295 : -111 + rnd() * 153,
      z = around ? -1030 + rnd() * 226 : -937 + rnd() * 155
    if (!free(x, z) || shore(x, z) < 0.15) continue
    const size = 0.73 + rnd() * 2.67
    sprite(
      x,
      ground(x, z) + 0.2 * size,
      z,
      size,
      size * 0.74,
      6 + floor(rnd() * 2),
      choose(greens),
      0.77 + rnd() * 0.38
    )
  }
  for (let side of [-1, 1])
    for (let i = 0; i < 75; i++) {
      let [x, z] = bridgeXY(side * (8.8 + rnd() * 26), choose([-1, 1]) * (2.3 + rnd() * 1.7))
      if (shore(x, z) < 0.24) continue
      let size = 0.77 + rnd() * 1.47
      sprite(
        x,
        ground(x, z) + size * 0.22,
        z,
        size * 1.32,
        size * 0.92,
        6 + floor(rnd() * 2),
        choose(greens),
        0.8 + rnd() * 0.34
      )
    }
  for (let i = 0; i < 550; i++) {
    let a = rnd() * TAU,
      d = 18 + rnd() * 56,
      x = -41.59 + d * sin(a),
      z = -868.82 + d * cos(a)
    if (!free(x, z) || shore(x, z) < 1) continue
    if (i % 3 === 0 && d > 20) {
      let h = 5 + 5 * rnd()
      sprite(x, ground(x, z) + h * 0.43, z, h * 1.27, h, 2, choose(pinks))
    }
  }
  for (let s of [-1, 1]) {
    for (let j = 0; j < 60; j++) {
      let [x, z] = bridgeXY(s * (8.7 + 16 * rnd()), 3.9 + rnd() * 1.8)
      let r = 1.7 * rnd() + 0.37
      if (shore(x, z) < -0.51) continue
      sprite(
        x,
        max(0.51, ground(x, z)) + 0.18 * r,
        z,
        r * 1.3,
        r * 0.87,
        6 + floor(rnd() * 2),
        choose(greens)
      )
    }
  }
  trunks.add(world)
  for (const data of groups.values()) {
    const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1))
    for (const [key, v] of Object.entries(data))
      g.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(v), 3))
    g.instanceCount = data.root.length / 3
    g.boundingSphere = new T.Sphere().setFromPoints([])
    const box = new T.Box3().setFromBufferAttribute(g.getAttribute('root')).expandByScalar(23)
    box.getBoundingSphere(g.boundingSphere)
    world.mesh(g, 'LEAF', box.min.x < 1350 && box.max.z > -1800 && box.min.z < 750)
  }
}
