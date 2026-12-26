import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import {
  V,
  PI,
  TAU,
  cos,
  sin,
  atan2,
  hypot,
  min,
  max,
  smooth,
  abs,
  lerp,
  random,
  bridgeAngle,
  bridgeXY
} from './math.js'
import { map, ground, shore } from './terrain.js'
import { buildTower, buildPavilion, buildHall, buildIslandPalace, buildLudingTower } from './architecture.js'
import { buildBridge, buildSailboat, buildFerry } from './lake.js'

const rnd = random(34871)
const east = [-41.59, -868.82],
  south = [-3050, 212]
export const clearings = []
export function buildGarden(world, scene) {
  const stone = new Batch(),
    paths = new Batch()
  const bases = new Map()
  function instance(builder, x, z, yaw = 0, k = 1, y = ground(x, z), r = 0) {
    if (!bases.has(builder)) bases.set(builder, world.prep(builder()))
    const obj = bases.get(builder).clone()
    obj.rotation.y = yaw
    obj.scale.setScalar(k)
    obj.position.set(x, y, z)
    scene.add(obj)
    if (r > 0) {
      clearings.push([x, z, k * r])
      let size = r * k * 1.44
      stone.block(x, y - 3, z, size, 3.03, size, yaw, 0xbcb5a2)
      stone.block(x, y - 0.48, z, size + 0.42, 0.42, size + 0.42, yaw, 0xc5c1ae)
    }
    return obj
  }
  instance(buildBridge, ...map.pois.长春桥, bridgeAngle, 1, 0)
  instance(buildTower, ...east, -0.36, 1, undefined, 16.8)
  instance(buildIslandPalace, ...south, 0.14, 1, undefined, 20)
  instance(buildLudingTower, ...map.pois.舒天阁, 0.22, 1, undefined, 15)
  instance(buildHall, -753, -910, 2.7, 1.15, 1.56, 0)
  instance(buildHall, -825.4, -884, -0.08, 1.19, 1.68, 0)
  instance(buildHall, -755, -998, -0.52, 0.94, 1.62)
  for (const [x, z, a, b] of [
    [-753, -910, -0.44, 19],
    [-825.4, -884, -0.08, 20],
    [-755, -998, -0.52, 16]
  ]) {
    clearings.push([x, z, 10])
    stone.block(x, -0.5, z, b, 2.21, 11, a, 0x948c7a)
  }
  for (let [x, z, k = 1] of [
    [-724, -732, 1.4],
    [157, -885],
    [311, -816],
    [381, -866],
    [-10, -737],
    [-864, -897],
    [-711, -1012],
    [-3138, -194, 1.3],
    [-2946, 67, 1.1],
    [-2880, 202, 1.2],
    [-3030, 266, 1.6],
    [-79, -917],
    [-300, -1002]
  ]) {
    instance(buildPavilion, x, z, -0.2, k, undefined, 6.4)
  }
  instance(buildHall, -535, -698, -0.32, 1.5, undefined, 14)
  for (let [x, z, a, k] of [
    [-3078, 117, 3.1, 1.26],
    [-3078, 102, 3.1, 1.05],
    [-3095, 56, 1.52, 1],
    [-3086, 68, -1.5, 1],
    [-3106, 20, 1.3, 1],
    [-3128, -169, -1.45, 0.8],
    [-3054, 286, 0.06, 1.18]
  ]) {
    instance(buildHall, x, z, a, k, undefined, 9)
  }
  // Outlying blocks follow OSM building outlines, with shallow pitched roofs.
  const houses = new Batch()
  for (const { pts, name, id } of map.buildings) {
    const n = pts.length,
      x = pts.reduce((a, b) => a + b[0] / n, 0),
      z = pts.reduce((a, b) => a + b[1] / n, 0)
    if (clearings.some(([a, b, r]) => hypot(x - a, z - b) < r)) continue
    let y = ground(x, z),
      h = 3.3 + rnd() * 1.92
    if (y < 0.1) continue
    let r = 1
    for (let i = 0; i < n; i++) {
      let [a, b] = pts[i],
        [c, d] = pts[(i + 1) % n],
        u = y + h
      r = max(r, hypot(x - a, z - b))
      let L = hypot(c - a, d - b),
        yaw = atan2(c - a, d - b)
      for (let j = 1.24; j < L - 0.73; j += 2.66) {
        let tx = lerp(a, c, j / L),
          tz = lerp(b, d, j / L)
        houses.block(tx, y + 1, tz, 0.26, 1.97, 1.52, yaw, 0x464e4e)
        houses.block(tx, y + 2.01, tz, 0.29, 0.08, 1.54, yaw, 0xbab69f)
        houses.block(tx, y + 1, tz, 0.29, 2, 0.076, yaw, 0x987959)
      }
      houses.block((a + c) * 0.5, u - 0.31, (b + d) * 0.5, 0.91, 0.33, L + 0.59, yaw, 0x343b42)
      houses.block((a + c) * 0.5, y + 0.4, (b + d) * 0.5, 0.58, 0.21, L + 0.51, yaw, 0x90775a)

      houses.face([a, y - 5, b], [c, y - 5, d], [c, u, d], [a, u, b], 0xe7deca)
      houses.face(
        [x + (a - x) * 1.09, u, b + (b - z) * 0.09],
        [x, u + 2.15, z],
        [x + (c - x) * 1.09, u, d + (d - z) * 0.09],
        null,
        0x4f5860
      )
    }
    clearings.push([x, z, min(15, r * 0.69)])
  }
  houses.add(world)
  lighthouse(stone)
  const walks = [
    ...map.paths,
    {
      width: 3.4,
      pts: [
        [-913, -860],
        [-890, -865],
        [-855, -874]
      ]
    },
    {
      width: 3.2,
      pts: [[-168, -850], [-104, -846], [-81, -840], [-50, -841], east, [-25, -916], [-37, -958]]
    },
    { width: 3.2, pts: [[-100, -950], [-73, -917], [-80, -886], east] },
    {
      width: 4.2,
      pts: [
        [-3084, -22],
        [-3100, 24],
        [-3085, 69],
        [-3078, 117],
        [-3068, 159],
        south,
        [-3030, 266],
        [-3050, 287]
      ]
    }
  ]
  for (const path of walks) {
    if (path.id === 742414434) continue
    const pts = path.pts
    const w = path.id === 742414432 || path.id === 742414433 ? 3.42 : path.width
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1],
        [a, b] = pts[i],
        dx = a - x,
        dz = b - z,
        L = hypot(dx, dz),
        ax = dz / L,
        az = -dx / L
      if (L < 0.05) continue
      if (path.bridge) {
        boardwalk(stone, x, z, a, b, w, 2.3, true)
        continue
      }
      const n = Math.ceil(L / (x < -706 && x > -940 ? 0.68 : 2.3))
      for (let j = 0; j <= n; j++) {
        for (let side of [-1, 1]) {
          let u = x + (dx * j) / n + ax * w * side * 0.5,
            v = z + (dz * j) / n + az * w * side * 0.5
          let y = ground(u, v)
          if (hypot(u + 780, v + 951) < 17) y = 1
          let k = paths.point(
            [u, y + 0.088, v],
            0xc1b897,
            0.88 + 0.11 * rnd(),
            (side + 1) * w * 0.5,
            ((j * L) / n) * 1.44
          )
          if (j > 0 && side === 1) paths.idx.push(k - 3, k - 2, k - 1, k - 2, k, k - 1)
        }
      }
    }
  }
  for (const { pts, width } of map.piers)
    for (let i = 1; i < pts.length; i++) {
      boardwalk(stone, ...pts[i - 1], ...pts[i], width, 1.41, false)
    }
  paths.add(world, 'PATH', false)
  stone.add(world)
  banks(world)
  return boats(instance, world)
}
function lighthouse(m) {
  const [x, z] = map.pois.灯塔,
    h = ground(x, z)
  clearings.push([x, z, 9])
  const layer = (y, r, q, b, c = 0xf3ede3, n = 8) =>
    m.tube(V(x, y + h, z), V(x, y + h + b, z), r, q, c, n, true)
  layer(-1, 5, 5, 1.16, 0xc3bbaf, 24)
  for (let j = 0; j < 5; j++) layer(0.16 + j * 0.22, 3.38 - j * 0.21, 3.38 - j * 0.21, 0.22, 0xcfc6b8, 16)
  layer(1.26, 2.15, 1.98, 0.67)
  layer(1.93, 1.82, 1.58, 5.8)
  layer(7.73, 1.73, 1.94, 0.39)
  layer(8.12, 1.99, 2.09, 0.28, 0x994530)
  layer(8.4, 2.34, 2.34, 0.21, 0xc75332)
  layer(8.61, 2.34, 1.25, 0.75, 0x88382c)
  layer(9.36, 1.58, 1.58, 0.3)
  layer(9.66, 1.02, 1.02, 1.62, 0x5e8190, 16)
  layer(11.28, 1.37, 1.37, 0.22, 0xb54c2c)
  layer(11.5, 1.64, 0.25, 0.83, 0x8f3027)
  layer(12.33, 0.18, 0.045, 1.45, 0x472927)
  for (let t = 0; t < TAU - 0.01; t += TAU / 8) {
    const u = sin(t),
      v = cos(t)
    m.block(x + u * 1.6, h + 5, z + v * 1.6, 0.48, 1.1, 0.22, t, 0x284550)
    m.block(x + u * 1.46, h + 9.56, z + v * 1.46, 0.09, 0.79, 0.09, t, 0xe8dfca)
    m.block(x + u * 1.36, h + 10.25, z + v * 1.36, 1.2, 0.08, 0.11, t, 0xf6ead8)
    m.block(x + u * 1.03, h + 9.66, z + v * 1.03, 0.09, 1.64, 0.09, t, 0x522924)
  }
}
function boardwalk(m, x, z, a, b, w, y, bridge) {
  const dx = a - x,
    dz = b - z,
    L = hypot(dx, dz),
    yaw = atan2(dx, dz)
  if (L < 0.1) return
  m.block((x + a) / 2, y - 0.44, (z + b) / 2, w, 0.44, L + 0.18, yaw, bridge ? 0xaaa492 : 0x786956)
  for (let s of [-1, 1]) {
    const U = ((s * dz) / L) * (w * 0.5 - 0.1),
      V = ((-s * dx) / L) * (w * 0.5 - 0.1)
    for (let j = 0; j < L; j += 2.82)
      m.block(
        x + (dx * j) / L + U,
        -0.6,
        z + (dz * j) / L + V,
        0.23,
        y + 1.5,
        0.23,
        yaw,
        bridge ? 0xe3dcc9 : 0x595041
      )
    m.block(
      (x + a) / 2 + U,
      y + 0.82,
      (z + b) / 2 + V,
      0.17,
      0.15,
      L + 0.15,
      yaw,
      bridge ? 0xece5d2 : 0x986e57
    )
  }
}
function banks(world) {
  const ringList = [map.land[0], map.water[1], map.water[2], map.land[1], map.land[2]]
  const m = new Batch()
  for (const pts of ringList)
    for (let j = 0; j < pts.length; j++) {
      const [x, z] = pts[j],
        [a, b] = pts[(j + 1) % pts.length]
      if (!(hypot(x + 802, z + 920) < 259 || hypot(x + 3000, z) < 480)) continue
      const L = hypot(a - x, b - z)
      for (let d = 0; d < L; d += 0.45 + rnd() * 0.69) {
        let u = lerp(x, a, d / L) + 0.92 * (rnd() - 0.5),
          v = lerp(z, b, d / L) + 0.92 * (rnd() - 0.5)
        if (hypot(u + 780.25, v + 950.6) < 6.6) continue
        let t = rnd() * 0.56 + 0.25,
          r = 1.05 * t * (0.8 + rnd() * 0.6)
        const c = [0xb5aa97, 0x938e83, 0x989487, 0x878781, 0x756f68, 0xaea69c][Math.floor(rnd() * 6)]
        let n = 7,
          arr = [[], [], []]
        for (let k = 0; k < n; k++) {
          let theta = (TAU * (k + rnd() * 0.53)) / n,
            dx = sin(theta) * r,
            dz = cos(theta) * r
          arr[0].push([u + dx, -0.4, v + dz])
          arr[1].push([u + dx * 1.26, t * (0.47 + rnd() * 0.4), v + dz * 1.21])
          arr[2].push([u + dx * 0.72, t * (1.04 + rnd() * 0.49), v + dz * 0.84])
        }
        for (let k = 0; k < n; k++) {
          let l = (k + 1) % n
          for (let i = 0; i < 2; i++)
            m.face(arr[i][k], arr[i][l], arr[i + 1][l], arr[i + 1][k], c, i ? 0.91 : 0.67)
          m.face(arr[2][k], arr[2][l], [u, t * 1.36, v], null, c)
        }
      }
    }
  m.add(world)
}
function boats(place, world) {
  let fleet = []
  for (let [u, v, a, s] of [
    [-28, -101, 0.38, 0.99],
    [13, -162, -0.47, 1.04],
    [44, -129, 0.19, 1.05],
    [-82, -227, 1.84, 0.9],
    [38, -268, 2.55, 0.97],
    [-133, -237, 2.1, 1.1],
    [-24, -318, 0.33, 1.1],
    [-140, -284, 0.22, 1],
    [-120, -215, 1.1, 1.14],
    [-104, -177, 1.52, 1.18]
  ]) {
    const [x, z] = bridgeXY(u, v)
    if (shore(x, z) > -4) continue
    fleet.push(place(buildSailboat, x, z, a, s, 0))
  }
  for (let [x, z, a] of [
    [-1249, -620, 0.3],
    [-3375, -147, -1.1],
    [-2778, 301, 0.3],
    [-3121, 536, 1.57],
    [-2820, -102, -0.84],
    [-1370, -411, -0.6],
    [-783, -1081, 0.76],
    [-981, -832, 1.4]
  ]) {
    fleet.push(place(buildSailboat, x, z, a, 1, 0))
  }
  for (let [x, z] of [
    [-720, -1095],
    [-740, -1060],
    [-2967, -214]
  ])
    place(buildFerry, x, z, 1.37, 1, 0)
  const ferries = [-1, 1, 1].map(() => place(buildFerry, 0, 0, 0, 1, 0))
  const route = new T.CatmullRomCurve3(map.ferry.map(([x, z]) => V(x, 0, z)))
  const L = route.getLength(),
    leg = (L * 0.976) / 5.6,
    turn = (PI * 10) / 5.6,
    time = leg + turn
  world.ferries = ferries
  world.route = route.getSpacedPoints(96)
  ferries.forEach((o) => o.layers.disable(1))
  return (t) => {
    fleet.forEach((boat, i) => {
      boat.rotation.z = 0.011 * sin(0.86 * t + i * 5)
      boat.position.y = 0.028 * sin(0.76 * t + i * 1.8)
    })
    ferries.forEach((f, i) => {
      const phase = (t / time + [0.129, 0.74, 1.35][i]) % 2
      const along = phase < 1 ? 1 : -1,
        elapsed = (phase % 1) * time,
        progress = min(1, elapsed / leg)
      const s = 0.012 + 0.976 * (along > 0 ? progress : 1 - progress)
      const angle = (PI * max(0, elapsed - leg)) / turn
      const p = route.getPointAt(s),
        v = route.getTangentAt(s).multiplyScalar(along)
      f.userData.outbound = along > 0
      f.userData.progress = progress
      // The two lanes join with a semicircle offshore at each terminus.
      const dx = v.x * cos(angle) + v.z * sin(angle),
        dz = v.z * cos(angle) - v.x * sin(angle)
      f.position.set(p.x - dz * 10, 0, p.z + dx * 10)
      v.set(dx, 0, dz)
      f.rotation.y = atan2(dx, dz)
      world.uniforms.wakes.value[i].set(f.position.x - v.x * 6, f.position.z - v.z * 6)
      world.uniforms.bows.value[i].set(v.x, v.z)
    })
  }
}
