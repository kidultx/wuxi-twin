import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { V, random, PI, cos, sin } from '../../../shared/math.js'
import { buildHouse } from '../../qingmingqiao/src/houses.js'
import {
  bridgeZ,
  gateZ,
  dockZ,
  laneZ,
  point,
  projectX,
  startZ,
  endZ,
  pedestrianStart,
  pedestrianEnd
} from './alignment.js'
import { buildBoat, buildBridge } from '../../qingmingqiao/src/landmarks.js'
const level = 1.5
export const shopNames = [
  '江南茶楼',
  '无锡小笼',
  '运河书屋',
  '木版年画',
  '惠山泥人',
  '梅花糕',
  '陶艺坊',
  '太湖丝绸',
  '清名茶社',
  '桂花糕',
  '江南面馆',
  '黄酒坊'
]
export function buildDistrict(scene, world) {
  const rng = random(72814),
    pick = (a) => a[Math.floor(rng() * a.length)]
  let stone, wood, glow, plants, signs, lampPoints, leaves
  const blocks = (x, y, z, w, h, d, c, yaw = 0) => stone.block(x, y, z, w, h, d, yaw, c)
  const timber = (x, y, z, w, h, d, c = 0x51392f, yaw = 0) => wood.block(x, y, z, w, h, d, yaw, c)
  const tube = (a, b, r1, r2, c, batch = wood, n = 8) => batch.tube(V(...a), V(...b), r1, r2, c, n, true)
  const colors = [0xa8a397, 0xb7b1a2, 0x989489, 0xa09a8c, 0x8b8983, 0xb9b6ac]
  const bridge = world.prep(buildBridge())
  bridge.position.z = bridgeZ
  scene.add(bridge)
  const sections = []
  const houses = new Map()
  function begin() {
    stone = new Batch()
    wood = new Batch()
    glow = new Batch()
    plants = new Batch()
    signs = new Batch()
    lampPoints = []
    leaves = { root: [], shape: [], tint: [] }
    return scene.children.length
  }
  // Batch coordinates are expressed relative to each street cross-section.
  function bend(positions) {
    for (let i = 0; i < positions.length; i += 3) positions[i] = projectX(positions[i], positions[i + 2])
  }
  function ground(a, b, historic) {
    // Subdivide both banks so their edges follow the bends without spanning the canal.
    for (let z = a; z < b; ) {
      const next = Math.min(b, z + (historic ? 1 : 3))
      for (const side of [-1, 1]) {
        const x = side * 9
        stone.face(
          [x, level, z],
          [x, level, next],
          [side * 240, level, next],
          [side * 240, level, z],
          0x918d83
        )
        stone.face([x, -1, z], [x, level, z], [x, level, next], [x, -1, next], 0x77756c)
      }
      z = next
    }
    if (!historic) return
    for (const side of [-1, 1]) {
      for (let z = a + 0.55; z < b; z += 1.1) {
        for (let row = 0; row < 5; row++)
          blocks(side * 9.08, -0.33 + row * 0.35, z + (row % 2) * 0.52, 0.48, 0.335, 1.05, pick(colors))
        blocks(side * 9.23, 1.43, z, 0.78, 0.13, 1.09, 0xbbb5a6)
      }
      for (let z = a; z < b; z += 2.3) {
        if (Math.abs(z) < 4 || (side < 0 && Math.abs(z - dockZ) < 4)) continue
        blocks(side * 9.6, level, z, 0.29, 0.78, 0.29, 0xa9a394)
        blocks(side * 9.6, 2.27, z, 0.39, 0.12, 0.39, 0xc4bcaa)
        if (!(side < 0 && Math.abs(z + 1.15 - dockZ) < 4.7))
          for (const y of [1.8, 2.14]) timber(side * 9.6, y, z + 1.15, 0.12, 0.092, 2.31, 0x625044)
      }
    }
    paving(-25, 8.1, a, b)
    paving(-11.2, 3.35, a, b)
    paving(11.3, 3.5, a, b)
  }
  // Dense paving, laid in staggered courses instead of a flat grey surface.
  function paving(x, w, z0, z1) {
    for (let z = z0, i = 0; z < z1; z += 0.95, i++) {
      const n = Math.ceil(w / 0.86)
      for (let j = 0; j < n; j++) {
        let u = x - w / 2 + ((j + 0.5) * w) / n + (i % 2 ? 0.12 : -0.12)
        blocks(u, level + 0.006 + rng() * 0.008, z, (0.96 * w) / n, 0.04, 0.91, pick(colors))
      }
    }
  }
  function dock() {
    for (let i = 0; i < 15; i++)
      for (let j = 0; j < 6; j++)
        blocks(-20 + i * 0.68, 1.53, dockZ - 2.35 + j * 0.94, 0.64, 0.04, 0.9, pick(colors))
    for (let i = 0; i < 9; i++) blocks(-9 + i * 0.36, -0.32, dockZ, 0.56, 1.85 - i * 0.18, 6.3, pick(colors))
    const moored = world.prep(buildBoat())
    moored.scale.setScalar(0.67)
    moored.position.set(...point(-4.2, 0, dockZ - 2.7))
    scene.add(moored)
    for (const z of [dockZ - 3.05, dockZ + 3.05]) {
      tube([-5.85, -0.1, z], [-5.85, 1.24, z], 0.12, 0.105, 0x51433b)
      tube([-5.85, 1.02, z], [-5.1, 0.7, z - 2.5], 0.025, 0.025, 0xaf9166)
      for (let i = 0; i < 4; i++)
        tube([-5.85, 0.9 + i * 0.05, z], [-5.85, 0.944 + i * 0.05, z], 0.13, 0.13, 0xaf9166)
    }
  }
  const names = shopNames
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 2048
  const ctx = canvas.getContext('2d')
  ctx.scale(2, 2)
  for (let i = 0; i < 16; i++) {
    let x = (i % 2) * 512,
      y = Math.floor(i / 2) * 128
    ctx.fillStyle = i === 15 ? '#612a22' : i % 3 === 0 ? '#51362a' : '#302823'
    ctx.fillRect(x, y, 512, 128)
    ctx.strokeStyle = '#cba66d'
    ctx.lineWidth = 3
    ctx.strokeRect(x + 8, y + 8, 496, 112)
    ctx.strokeRect(x + 15, y + 15, 482, 98)
    ctx.fillStyle = '#f5d9a1'
    ctx.font = i === 15 ? '90px Shan, STKaiti, serif' : 'bold 76px STKaiti, KaiTi, Songti SC, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(i === 15 ? '南长街' : names[i % names.length], x + 256, y + 68)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  function sign(x, y, z, w, h, yaw, i) {
    const c = cos(yaw),
      s = sin(yaw)
    const pos = (a, b) => [x + a * c, y + b, z - a * s]
    const u = (i % 2) / 2,
      v = 1 - (Math.floor(i / 2) + 1) / 8,
      k = signs.p.length / 3
    const points = [pos(-w / 2, 0), pos(w / 2, 0), pos(w / 2, h), pos(-w / 2, h)]
    const uv = [
      [u + 0.003, v + 0.003],
      [u + 0.497, v + 0.003],
      [u + 0.497, v + 0.122],
      [u + 0.003, v + 0.122]
    ]
    points.forEach((p, j) => signs.point(p, 0xffffff, 1, ...uv[j]))
    signs.idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  function lantern(x, y, z, r = 0.24, color) {
    tube([x, y + r * 1.5, z], [x, y + r * 0.93, z], 0.018, 0.018, 0x4e3a2d)
    const c = color || pick([0xff4216, 0xf9521b, 0xf53b12, 0xff9c3a])
    lampPoints.push(x, y, z)
    // A ribbed paper shade. Bake the falloff towards the collars into its rings.
    const n = 12
    for (let i = 0; i <= 8; i++) {
      const t = (i - 4) / 4,
        rad = r * Math.sqrt(1 - 0.78 * t * t)
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * PI) / n
        const k = glow.point(
          [x + cos(a) * rad, y + t * r, z + sin(a) * rad],
          c,
          (1 - 0.32 * t * t) * (j % 2 ? 0.83 : 1.12)
        )
        if (i) {
          const next = j === n - 1 ? k + 1 - n : k + 1
          glow.idx.push(k - n, k, next, next, next - n, k - n)
        }
      }
    }
    for (const off of [-1.08, 0.96])
      tube([x, y + off * r, z], [x, y + (off + 0.12) * r, z], r * 0.55, r * 0.55, 0xd9a556, wood, 12)
    tube([x, y - r * 1.09, z], [x, y - r * 1.33, z], r * 0.105, r * 0.13, 0xf9b641)
    tube([x, y - r * 1.33, z], [x, y - r * 1.92, z], r * 0.118, r * 0.165, 0xbc231b)
  }
  function storefront(x, z, yaw, w, index) {
    let s = sin(yaw),
      c = cos(yaw)
    const pt = (u, v, d) => [x + u * c + d * s, level + v, z - u * s + d * c]
    const add = (u, v, d, w, h, t, col) => timber(...pt(u, v, d), w, h, t, col, yaw)
    add(0, 2.68, 0.95, Math.min(w * 0.72, 3.35), 0.67, 0.1, 0x362923)
    sign(...pt(0, 2.71, 1.01), Math.min(w * 0.7, 3.24), 0.6, yaw, index % 12)
    for (const dir of [-1, 1]) {
      add(dir * 0.9, 3.15, 0.54, 0.067, 0.084, 0.76, 0x39261e)
      const r = 0.22 + rng() * 0.05
      if (dir === 1 || index % 3 === 0) lantern(...pt(dir * w * 0.37, 2.37, 1.02), r)
      if (rng() < 0.32) {
        const p = pt(dir * w * 0.38, 0.2, 1.05)
        const radius = 0.27 + rng() * 0.12
        if (Math.abs(p[2] - gateZ) > 1.4) planter(p[0], p[2], radius)
      }
    }
    if (index % 5 === 1) {
      const [px, py, pz] = pt(0, 0, 1.07)
      timber(px, py + 0.65, pz, 0.95, 0.1, 0.54, 0x6e4930, yaw)
      for (const dx of [-0.37, 0.37])
        for (const dz of [-0.19, 0.19]) add(dx, 0.04, 1.07 + dz, 0.08, 0.65, 0.08, 0x49382e)
      for (let j = 0; j < 3; j++) {
        const p = pt((j - 1) * 0.27, 0.78, 1.07)
        tube(p, [p[0], p[1] + 0.18, p[2]], 0.075, 0.093, 0xb69a69, stone)
      }
    }
  }
  function house(x, z, yaw, w, d, n, store, index) {
    // Share detailed meshes between different plots. A 5 km scene cannot afford
    // to regenerate the same tiles and window lattices for every shop.
    const variant = Math.floor(rng() * 10)
    const key = n * 10 + variant
    if (!houses.has(key)) {
      const h = buildHouse(7, 7, n, key * 9187 + 53)
      const parts = []
      h.traverse((o) => {
        if (!o.isMesh) return
        parts.push({ geometry: o.geometry, kind: o.userData.glow ? 'GLOW' : 'MODEL' })
        o.material.dispose()
      })
      houses.set(key, parts)
    }
    const px = projectX(x, z)
    const slope = (projectX(x, z + w / 2) - projectX(x, z - w / 2)) / w
    for (const { geometry, kind } of houses.get(key)) {
      const obj = world.mesh(geometry, kind, kind !== 'GLOW')
      obj.position.set(px, level, z)
      obj.rotation.y = yaw + Math.atan(slope)
      obj.scale.set(w / 7, 1, d / 7)
    }
    if (store) storefront(x, z, yaw, w, index)
  }
  function row(x, yaw, from, to, depth, store) {
    let z = from,
      i = Math.floor(rng() * 12)
    while (z + 2 < to) {
      const w = Math.min(5.8 + rng() * 3.2, to - z)
      if (w < 2.9) break
      house(
        x + (rng() - 0.5) * 0.26,
        z + w / 2,
        yaw,
        w - 0.21,
        depth + rng() * 0.58,
        rng() < 0.18 ? 1 : rng() < 0.12 ? 3 : 2,
        store,
        i++
      )
      z += w
    }
  }
  function planter(x, z, r) {
    tube([x, level, z], [x, level + r * 1.8, z], r * 0.66, r, 0x815f48, stone, 12)
    tube([x, level + r * 1.7, z], [x, level + r * 1.87, z], r * 1.05, r * 1.05, 0x9b7858, stone, 12)
    for (let j = 0; j < 21; j++) {
      const a = j * 2.399,
        rd = r * (0.35 + rng() * 1.1),
        h = r * (1.8 + rng() * 1.7)
      const col = pick([0x527547, 0x6b8b48, 0x77924f, 0x405c37])
      const x1 = x + cos(a) * rd,
        z1 = z + sin(a) * rd,
        dx = sin(a) * 0.047,
        dz = -cos(a) * 0.047
      const leaf = [x1, level + h, z1]
      const tip = [x1 + 0.18 * cos(a), level + h + 0.09, z1 + 0.18 * sin(a)]
      const center = [x1, level + h + 0.19, z1]
      plants.face([x, level + r * 1.65, z], [x1 + dx, level + h + 0.14, z1 + dz], tip, center, col)
      plants.face([x, level + r * 1.65, z], center, tip, [x1 - dx, level + h + 0.14, z1 - dz], col, 0.76)
      if (j % 5 === 0)
        tube(leaf, [x1, level + h + 0.14, z1], 0.043, 0.066, pick([0xde856b, 0xf3c078, 0xc55c52]), plants, 6)
    }
  }
  function strings(z) {
    let last
    for (let j = 0; j <= 10; j++) {
      const u = j / 10,
        x = -29.1 + u * 8.2,
        y = level + 5.6 - 0.55 * 4 * u * (1 - u)
      if (last) tube(last, [x, y, z], 0.013, 0.013, 0x51443a, wood, 5)
      last = [x, y, z]
      if (j % 2 === 1) lantern(x, y - 0.43, z, 0.23 + (j === 5 ? 0.07 : 0))
    }
  }
  // Landmark gateway at the opening of the lane, with layered tiled eaves.
  function gateway() {
    const gz = gateZ
    for (const x of [-28.75, -21.25]) {
      blocks(x, level, gz, 0.85, 0.52, 0.9, 0xbcb5a5)
      timber(x, level + 0.48, gz, 0.42, 5.25, 0.43, 0x5c3427)
      timber(x, level + 4.59, gz, 0.76, 0.25, 0.75, 0x865339)
    }
    timber(-25, level + 4.55, gz, 8.05, 0.85, 0.66, 0x5b3227)
    for (const h of [4.52, 5.36]) timber(-25, level + h, gz, 8.3, 0.075, 0.76, 0xc28a49)
    for (const dir of [-1, 1]) {
      for (const x of [-28.65, -21.35]) {
        for (let j = 0; j < 3; j++)
          timber(x, level + 4.05 + 0.16 * j, gz + dir * 0.31, 0.65 + j * 0.47, 0.145, 0.25, 0x935433)
        for (let j = 0; j < 2; j++)
          timber(x, level + 5.4 + 0.16 * j, gz, 0.68 + j * 0.46, 0.16, 1.5 + j * 0.82, 0x754334)
      }
      timber(-25, level + 4.41, gz + dir * 0.42, 3.85, 1.15, 0.21, 0x692f25)
      sign(-25, level + 4.43, gz + dir * 0.532, 3.8, 1.11, dir > 0 ? 0 : PI, 15)
      const y = level + 5.7
      const pt = (u, t) => [
        -25 + u,
        y + 0.91 * t * t + 0.14 * t + 0.49 * (Math.abs(u) / 4.7) ** 6 * (1 - 0.61 * t),
        gz + dir * 1.39 * (1 - t)
      ]
      for (let i = 0; i < 55; i++) {
        const a = (i / 55 - 0.5) * 9.4,
          b = ((i + 1) / 55 - 0.5) * 9.4
        for (let j = 0; j < 5; j++) {
          const t = j / 5,
            v = (j + 1) / 5
          stone.face(pt(a, t), pt(b, t), pt(b, v), pt(a, v), i % 2 ? 0x394044 : 0x4b5256)
          tube(pt(a, t), pt(a, v), 0.043, 0.041, 0x636465, stone, 6)
        }
        tube(pt(a, 0), pt(b, 0), 0.084, 0.084, 0x393537)
        tube(pt(a, 1), pt(b, 1), 0.116, 0.116, 0x484c50, stone)
      }
      for (const x of [-28, -22]) lantern(x, level + 3.93, gz + dir * 0.42, 0.37, 0xff4819)
    }
    // Bracket arms, gilt fretwork and vertical trim on the gate.
    for (const s of [-1, 1]) {
      const x = -25 + s * 3.75
      for (const dz of [-0.223, 0.223]) {
        for (const dx of [-0.13, 0.13]) timber(x + dx, level + 0.66, gz + dz, 0.021, 3.39, 0.02, 0xce9953)
        for (const dy of [0.66, 4.04]) timber(x, level + dy, gz + dz, 0.29, 0.025, 0.02, 0xce9953)
      }
      for (let j = 0; j < 5; j++) {
        const u = -25 + s * (2.12 + j * 0.27)
        for (const dir of [-1, 1])
          for (const dz of [-0.35, 0.35]) {
            tube(
              [u - 0.13, level + 4.99, gz + dz],
              [u, level + 4.99 + dir * 0.23, gz + dz],
              0.016,
              0.016,
              0xe5ac65
            )
            tube(
              [u + 0.13, level + 4.99, gz + dz],
              [u, level + 4.99 + dir * 0.23, gz + dz],
              0.016,
              0.016,
              0xe5ac65
            )
          }
      }
      for (const dz of [-0.44, 0.44]) {
        tube([x, level + 3.65, gz + dz], [x - s * 0.94, level + 4.54, gz + dz], 0.083, 0.13, 0x8b4d2a)
        tube([x, level + 4.1, gz + dz], [x - s * 0.49, level + 4.56, gz + dz], 0.072, 0.084, 0xb5814e)
      }
    }
  }
  function tree(x, z, h) {
    const fork = [x, level + h * 0.52, z]
    tube([x, level, z], fork, h * 0.035, h * 0.022, 0x514137)
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        r = h * (0.12 + j * 0.017),
        p = [x + cos(a) * r, level + h * (0.92 - rng() * 0.23), z + sin(a) * r]
      tube(fork, p, h * 0.012, h * 0.004, 0x594836)
      leaves.root.push(...p)
      leaves.shape.push(h * 0.53, h * 0.47, 6 + (j % 2))
      leaves.tint.push(
        ...new T.Color(pick([0x577747, 0x6d8c46, 0x415f3c])).toArray().map((c) => Math.pow(c, 1 / 2.2))
      )
      for (let k = 0; k < 3; k++) {
        let p2 = [p[0] + cos(a + k) * h * 0.22, p[1] - h * 0.18, p[2] + sin(a + k) * h * 0.22]
        leaves.root.push(...p2)
        leaves.shape.push(h * 0.15, h * 0.5, 6 + (k % 2))
        leaves.tint.push(0.36, 0.53, 0.23)
      }
    }
  }
  function oldStreet(a, b) {
    const has = (z) => z >= a && z < b
    if (has(gateZ)) gateway()
    if (has(dockZ)) dock()
    // Open transverse lanes at both landings and periodically between shops.
    const gaps = [
      [pedestrianStart, gateZ - 12],
      [-700, -694],
      [-547, -540],
      [-405, -386],
      [-323, -308],
      [-247, -241],
      [dockZ - 3.5, dockZ + 4],
      [-11, 11],
      [85, 92],
      [220, 228],
      [352, 360]
    ]
    function frontage(x, yaw, d, store, openings) {
      let z = a
      for (const [lo, hi] of openings) {
        if (hi <= a || lo >= b) continue
        row(x, yaw, z, Math.min(b, lo), d, store)
        z = Math.max(z, hi)
      }
      if (z < b) row(x, yaw, z, b, d, store)
    }
    frontage(
      -29.45,
      PI / 2,
      9,
      true,
      gaps.filter(([lo]) => lo !== -11 && lo !== dockZ - 3.5)
    )
    frontage(-20.55, -PI / 2, 3.65, true, gaps)
    frontage(-13.2, PI / 2, 4.3, false, gaps)
    frontage(13.2, -PI / 2, 10, false, [
      [-405, -386],
      [-323, -308],
      [-6, 6],
      [36, 75]
    ])
    for (let z = a + 4; z < b; z += 13) {
      if (Math.abs(z - dockZ) < 9 || Math.abs(z) < 10) continue
      for (const side of [-1, 1]) {
        const x = side * 10.25
        blocks(x, level, z, 0.44, 0.22, 0.44, 0x989183)
        tube([x, level + 0.18, z], [x, level + 3, z], 0.073, 0.063, 0x4d3b31)
        timber(x - side * 0.35, level + 2.81, z, 1.02, 0.09, 0.115)
        tube([x, level + 2.25, z], [x - side * 0.51, level + 2.84, z], 0.05, 0.04, 0x593622)
        lantern(x - side * 0.67, level + 2.46, z, 0.25)
        if (rng() < 0.54) tree(side * 10.3, z + 4.2, 4.7 + rng() * 2)
      }
    }
    // The first string and a second group in the lane have close-up annotations.
    for (let z = gateZ + 5.2; z < b; z += 8.2) {
      if (!has(z) || Math.abs(z - laneZ) < 16 || Math.abs(z) < 15 || Math.abs(z + 395) < 14) continue
      if (z < gateZ + 45 || rng() < (z < 0 ? 0.6 : 0.25)) strings(z)
    }
    if (has(laneZ)) strings(laneZ + 13.2)
    for (let z = a + 12; z < b; z += 22) {
      if (z < gateZ + 8 || Math.abs(z - dockZ) < 9 || Math.abs(z) < 13) continue
      const x = rng() > 0.5 ? -27.55 : -22.45
      blocks(x, level, z, 1.06, 0.4, 1.06, 0x676460)
      blocks(x, level + 0.4, z, 1.16, 0.11, 1.16, 0xa59a89)
      tree(x, z, 3.9 + rng() * 1.2)
    }
  }
  // Neighbourhoods outside the pedestrian area use simpler street façades,
  // deeper setbacks and asphalt. Leave junctions clear across the route.
  const urban = random(9340)
  function town(a, b) {
    const half = b <= pedestrianStart ? 10 : 5
    for (let z = a; z < b; z += 2) {
      const span = Math.min(2, b - z),
        mid = z + span / 2
      // The road turns across a broad underpass before it reaches the gate.
      if (mid > -950 && mid < pedestrianStart) continue
      blocks(-25, level + 0.005, mid, half * 2, 0.025, span, 0x55595b)
      if (Math.floor((z - a) / 2) % 3 === 0) blocks(-25, level + 0.035, mid, 0.14, 0.01, span, 0xe5c58a)
      for (const side of [-1, 1]) {
        blocks(-25 + side * (half + 1.45), level + 0.02, mid, 2.9, 0.14, span, 0xa7a59c)
        blocks(-25 + side * (half - 0.25), level + 0.035, mid, 0.12, 0.01, span, 0xe3ded1)
      }
    }

    for (let z = a; z < b - 1; z += 2.5) {
      if (z > -951 && z < pedestrianStart) continue
      blocks(-9.6, level, z, 0.24, 0.83, 0.24, 0xaba594)
      for (const h of [0.32, 0.69]) timber(-9.6, level + h, z + 1.25, 0.085, 0.09, 2.52, 0x56626a)
    }
    for (let z = a + 10; z < b - 4; z += 16) {
      if (z > -971 && z < -930) continue
      if ([480, 1250, 2520, 3485].some((k) => Math.abs(z - k) < 22)) continue
      for (const side of [-1, 1]) {
        const x = side === 1 ? 21 : -25 - half - 10 - urban() * 1.8
        const face = x - side * 6
        const paint = [0x38434a, 0x934d3c, 0x35535b, 0x666153][Math.floor(urban() * 4)]
        const courtyard = z > 1750 && urban() < 0.2
        const industrial = z > 1850 && z < 3470
        const floors = 2 + Math.floor(rng() * (z < 0 ? 5 : 3))
        const wall = pick([0xbcb2a3, 0xbbb9ad, 0xada292])
        if (courtyard) {
          blocks(face, level, z, 0.38, 1.36, 14, 0x978e7e)
          blocks(face, level + 1.36, z, 0.55, 0.13, 14.1, paint)
          for (let dz of [-6.9, 0, 6.9]) blocks(face, level, z + dz, 0.51, 1.75, 0.5, 0xc8bda6)
        } else {
          blocks(x, level, z, 12, floors * 3.3, 14, wall)
          blocks(x, level + floors * 3.3, z, 12.6, 0.35, 14.6, 0x464648)
          for (let j = 0; j < floors; j++) {
            const y = level + j * 3.3
            blocks(x - side * 6, y + 0.44, z, 0.18, 1.97, 13, 0x354450)
            blocks(x - side * 6, y + 0.26, z, 0.52, 0.18, 13.7, 0x837a6a)
            for (let k = -5; k <= 5; k += 2) {
              if (rng() < 0.44)
                glow.block(
                  face - side * 0.12,
                  y + 0.52,
                  z + k,
                  0.09,
                  1.69,
                  1.43,
                  0,
                  urban() < 0.75 ? 0xe5aa77 : 0xb5c6d3
                )
              timber(face - side * 0.19, y + 0.48, z + k, 0.05, 1.8, 0.055, 0x394048)
              if (!industrial) blocks(face - side * 0.12, y + 0.43, z + k - 1, 0.22, 2, 0.45, wall)
            }
            timber(face - side * 0.2, y + 1.83, z, 0.065, 0.06, 12.9, 0x394048)
          }
          if (industrial) {
            for (let k of [-6.45, 0, 6.45])
              blocks(face - side * 0.28, level, z + k, 0.38, 3.3 * floors, 0.5, paint)
            for (let j = 0; j < 10; j++)
              blocks(face - side * 0.32, level + 0.26 * j, z, 0.08, 0.24, 4.8, 0x606c72)
          } else {
            for (let k of [-3.3, 3.3]) {
              blocks(face - side * 0.75, level + 2.51, z + k, 1.67, 0.16, 6.4, paint)
              timber(face - side * 1.5, level + 2.32, z + k, 0.18, 0.23, 6.4, paint)
              blocks(face - side * 0.25, level, z + k, 0.14, 2.34, 1.74, 0x303d43)
              for (let d of [-0.45, 0.45])
                blocks(face - side * 0.36, level + 0.23, z + k + d, 0.09, 1.83, 0.72, 0x896f56)
              blocks(face - side * 0.54, level, z + k, 0.93, 0.14, 2.12, 0xa69e8b)
            }
          }
        }
        const edge = -25 + side * (half + 1.6)
        tree(edge, z, 5 + rng() * 3.5)
        const post = z + 6
        blocks(edge, level, post, 0.36, 0.52, 0.36, 0x4c5154)
        timber(edge, level, post, 0.14, 5.35, 0.14, 0x3d4646)
        timber(edge - side * 0.7, level + 5.22, post, 1.55, 0.12, 0.15, 0x3d4646)
        tube([edge, level + 4.5, post], [edge - side * 0.84, level + 5.22, post], 0.048, 0.048, 0x3d4646)
        timber(edge - side * 1.6, level + 5.18, post, 0.92, 0.19, 0.46, 0x3d4646)
        glow.block(edge - side * 1.6, level + 5.09, post, 0.83, 0.095, 0.37, 0, 0xffd68b)
      }
    }
  }
  function crossing(z, span, h) {
    // Raised crossings retain continuous headroom for the towpath and boats.
    blocks(-2, h, z, 84, 0.7, span, 0x8e897d)
    for (const side of [-1, 1]) {
      blocks(-2, h + 0.7, z + side * (span / 2 - 0.15), 84, 0.7, 0.3, 0xa39a8d)
      glow.block(-2, h + 0.56, z + side * (span / 2 + 0.03), 84, 0.095, 0.09, 0, 0xf8c789)
      for (const x of [-16, 17]) blocks(x, level, z + side * (span / 2 - 1), 1.2, h - level, 1.2, 0x777469)
    }
  }
  function background(a, b, historic) {
    // Simplified rear courtyards and a canopy beyond the detailed frontages.
    const rear = new Batch()
    const garden = random(Math.round(a * 100))
    for (const side of [-1, 1]) {
      for (let lane = 0; lane < (historic ? 6 : 3); lane++) {
        const x = side * ((side < 0 ? (historic ? 46 : 57) : 33) + lane * 13)
        for (let z = a + 5; z < b; z += 10) {
          const w = 8 + rng() * 3,
            d = 7 + rng() * 2,
            h = 4 + rng() * 5,
            y = level + h
          const col = pick([0x383d42, 0x4a4948, 0x393b3a])
          const wall = pick([0xdfd7c8, 0xaaa59a, 0xccc5b8])
          if (garden() < 0.14) {
            leaves.root.push(x, level, z)
            leaves.shape.push(9, 12, 6)
            leaves.tint.push(0.42, 0.54, 0.31)
            continue
          }
          rear.block(x, level, z, w, h, d, 0, wall)
          for (const dir of [-1, 1]) {
            for (const offset of [-2.3, 0, 2.3]) {
              const glass = garden() < 0.25 ? 0xe5aa65 : 0x484d50
              rear.block(x + offset, y - 2.33, z + (dir * d) / 2, 1.2, 1.55, 0.11, 0, glass)
              rear.block(x + (dir * w) / 2, y - 2.33, z + offset, 0.11, 1.55, 1.2, 0, glass)
            }
          }
          rear.block(x, y + 1.7, z, w + 0.54, 0.14, 0.18, 0, col)
          for (const s of [-1, 1]) {
            const edge = z + s * (d / 2 + 0.31),
              left = x - w / 2 - 0.2,
              right = x + w / 2 + 0.2
            rear.face([left, y, edge], [right, y, edge], [right, y + 1.72, z], [left, y + 1.72, z], col)
            const wall = x + (s * w) / 2
            rear.face([wall, y, z - d / 2], [wall, y + 1.72, z], [wall, y, z + d / 2], null, 0xb3ad9f)
          }
          if (rng() < 0.8) {
            leaves.root.push(x + side * 5.8, level, z + 4)
            const size = 5 + rng() * 8
            leaves.shape.push(size, size, 0)
            leaves.tint.push(0.42, 0.54, 0.31)
          }
        }
      }
    }
    bend(rear.p)
    rear.add(world)
  }
  function finish(a, b, start) {
    for (const batch of [stone, wood, plants, glow, signs]) bend(batch.p)
    bend(leaves.root)
    bend(lampPoints)
    stone.add(world)
    wood.add(world)
    plants.add(world)
    const lampBatch = glow.add(world, 'GLOW', false)
    lampBatch?.geometry.attributes.color.array.forEach((c, i, a) => (a[i] = c ** 2.2))
    if (signs.idx.length) {
      const signMesh = world.mesh(signs.build(), 'MODEL', false)
      signMesh.material = world.material('SIGN', texture)
      signMesh.userData.kind = 'SIGN'
    }
    if (leaves.root.length) {
      const g = new T.InstancedBufferGeometry()
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)
      )
      g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
      g.setIndex([0, 1, 2, 0, 2, 3])
      for (const [name, data] of Object.entries(leaves))
        g.setAttribute(name, new T.InstancedBufferAttribute(Float32Array.from(data), 3))
      g.instanceCount = leaves.root.length / 3
      const mesh = world.mesh(g, 'LEAF', false)
      mesh.frustumCulled = false
    }
    if (world.uniforms && lampPoints.length) {
      const points = new T.BufferGeometry()
      points.setAttribute('position', new T.Float32BufferAttribute(lampPoints, 3))
      const light = new T.Points(
        points,
        new T.ShaderMaterial({
          uniforms: world.uniforms,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          vertexShader: `void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(710./gl_Position.w,3.,160.);}`,
          fragmentShader: `uniform float lamps;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.48,.16,lamps*.26*exp(-r*r*4.8));}`
        })
      )
      scene.add(light)
    }
    sections.push({ a, b, objects: scene.children.slice(start) })
  }
  function build(a, b, historic) {
    const start = begin()
    ground(a, b, historic)
    if (historic) oldStreet(a, b)
    else town(a, b)
    for (const [z, w, h] of [
      [-934, 18, 6.4],
      [-396, 18, 6.8],
      [-316, 4.2, 5.25],
      [485, 16, 6.1],
      [1250, 35, 7],
      [2520, 21, 6.6],
      [3485, 24, 7]
    ])
      if (z >= a && z < b) crossing(z, w, h)
    background(a, b, historic)
    finish(a, b, start)
  }
  for (let b = pedestrianStart; b > startZ - 160; b -= 150) build(b - 150, b, false)
  for (let a = pedestrianStart; a < pedestrianEnd; a += 100) build(a, Math.min(a + 100, pedestrianEnd), true)
  for (let a = pedestrianEnd; a < endZ + 160; a += 150) build(a, a + 150, false)
  function update(z, height) {
    const range = Math.max(235, height * 3.6)
    for (const section of sections) {
      const visible = section.a < z + range && section.b > z - range
      if (section.visible === visible) continue
      section.visible = visible
      for (const o of section.objects) o.visible = visible
    }
  }
  const boat = world.prep(buildBoat())
  boat.scale.setScalar(0.85)
  scene.add(boat)
  boat.traverse((o) => o.layers.disable(1))
  return { boat, update }
}
