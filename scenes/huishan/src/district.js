import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { random, srgb, V, PI, cos, sin } from '../../../shared/math.js'
import { frame, roof, pavilion, hall, pagoda } from '../../jichang-garden/src/architecture.js'
import { surface, terrainY, level, trail, along, ways } from './terrain.js'

const rng = random(317),
  pick = (a) => a[Math.floor(rng() * a.length)]
const stone = [0x9f9b8b, 0x928d80, 0xb5ad99, 0xc4b9a2, 0x87857d]
const pine = [0x385336, 0x506941, 0x687942, 0x455f36, 0x334e34, 0x809649, 0x657d43, 0x869347, 0x335840]
export function forest(world, trees, shadow = false) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3))
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  g.setIndex([0, 1, 2, 0, 2, 3])
  for (const [key, values] of Object.entries(trees))
    g.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(values), 3))
  g.instanceCount = trees.root.length / 3
  world.mesh(g, 'LEAF', shadow).frustumCulled = false
}
export const tower = [-699, 302, -254],
  temple = [-1719, 328.98, -856],
  pines = [-109, 230, -35]
function land(world) {
  // Recess the high-detail strip just under the tread line. Mesh in tiles to keep ground-level views cheap.
  for (let iz = -7; iz < 7; iz++)
    for (let ix = -7; ix < 7; ix++) {
      const b = new Batch(),
        n = ix >= -2 && ix <= 0 && iz >= -1 && iz <= 0 ? 180 : 32
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const x = 1000 * (ix + i / n),
            z = 1000 * (iz + j / n)
          let y = surface(x, z)
          if (n === 180 && y > 12 && x >= -1760 && x < 560 && z < 60 && z > -900) {
            const [s, d] = trail.nearest(x, z)
            if (d < 8) y = Math.min(y, level(s) - 0.37)
          }
          const color = y > 35 ? 0x567441 : y > 19 ? 0x788954 : 0xaaa898
          const k = b.point(
            [x, y - 0.17, z],
            color,
            0.94 + 0.06 * sin(x * 0.064 + z * 0.091) + 0.07 * rng(),
            x * 0.18,
            z * 0.18
          )
          if (i && j) b.idx.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
        }
      b.add(world, 'LAND', false)
    }
}
function steps(world) {
  for (let section = 0; section < trail.length; section += 120) {
    const b = new Batch(),
      f = frame(b),
      end = Math.min(section + 120, trail.length)
    for (let s = section; s < end - 0.001; ) {
      const next = Math.min(end, s + 0.48),
        h = level((s + next) / 2) + 0.21
      const edge = (d, t, y) => {
        const [x, , z] = along(d, 0, t)
        return [x, y, z]
      }
      const rim = (t) => edge(s, t, h),
        back = (t) => edge(next, t, h)
      const split = rng() - 0.5
      for (const [u, v] of [
        [-1.49, split],
        [split + 0.012, 1.49]
      ]) {
        const col = pick(stone)
        b.face(rim(u), rim(v), back(v), back(u), col)
        for (const d of [s, next])
          b.face(edge(d, u, h), edge(d, v, h), edge(d, v, h - 1.9), edge(d, u, h - 1.9), 0x787366)
      }
      for (const t of [-1, 1]) {
        const k = 1.65 * t,
          l = 1.48 * t
        b.face(rim(l), back(l), back(k), rim(k), 0x726f60)
        b.face(rim(k), back(k), edge(next, k, h - 3), edge(s, k, h - 3), 0x736f64)
      }
      s = next
    }
    for (let s = section; s < end; s += 2.4) {
      const a = Math.min(end, s + 2.4)
      if (Math.abs(s - 776) < 13 || s > trail.length - 10) continue
      for (const t of [-1, 1]) {
        if (t < 0 && Math.floor(s / 60) % 3 === 1) continue
        const p = (h) => along(s, h, 1.48 * t),
          q = (h) => along(a, h, 1.48 * t)
        f.rod(p(-0.24), p(1.27), 0.083, 0x573e2b, 0.074, 7)
        f.rod(p(0.18), p(0.39), 0.134, 0x817c70, 0.134, 7)
        for (const h of [0.6, 1.16]) f.rod(p(h), q(h), h === 0.6 ? 0.041 : 0.067, 0x805736)
      }
    }
    b.add(world)
  }
}
function woods(world) {
  const far = { root: [], shape: [], tint: [] },
    near = { root: [], shape: [], tint: [] },
    b = new Batch(),
    f = frame(b)
  const crown = (t, x, y, z, w, h, c, k) => {
    t.root.push(x, y, z)
    t.shape.push(w, h, k)
    t.tint.push(...srgb(c, 0.87 + 0.24 * rng()))
  }
  const clearing = (x, z) =>
    Math.hypot(x + 109, z + 35) < 26 ||
    Math.hypot(x + 700, z + 254) < 54 ||
    Math.hypot(x + 1728, z + 866) < 40 ||
    Math.hypot(x - 1038, z + 57) < 23 ||
    Math.hypot(x - 530, z - 40) < 16
  for (let z = -2140; z < 1780; z += 9)
    for (let x = -4320; x < 1600; x += 9) {
      const a = x + rng() * 9,
        c = z + rng() * 9,
        y = surface(a, c)
      if (
        (y < 29 && (y < 3 || rng() > 0.36)) ||
        clearing(a, c) ||
        (a > -1770 && a < 560 && c < 65 && c > -910 && trail.nearest(a, c)[1] < 10)
      )
        continue
      const h = y < 29 ? 6 + rng() * 7 : 10 + rng() * 10
      // Vary the canopy across contour and aspect, including in distant views.
      const wide = h * (rng() > 0.5 ? 1 : -1) * 1.32
      const tone = pick(pine),
        type = rng() > 0.54 ? 6 : 7
      const slope = (surface(a + 15, c + 15) - surface(a - 15, c - 15)) / 42
      const sun = Math.max(
        0.48,
        Math.min(
          1.26,
          0.87 - 0.65 * slope + 0.12 * sin(a * 0.032 + c * 0.017) + 0.08 * cos(a * 0.016 - c * 0.028)
        )
      )
      crown(far, a, y - 2.6, c, wide, h, tone, type)
      for (let k = 1; k <= 3; k++) far.tint[far.tint.length - k] *= sun
    }
  for (let s = 0; s < trail.length; s += 2.7) {
    for (const t of [-1, 1]) {
      const [x, , z] = along(s, 0, t * (3.6 + 7 * rng()))
      if (clearing(x, z) || trail.nearest(x, z)[1] < 3.1) continue
      const h = 5 + rng() * 8,
        y = terrainY(x, z),
        c = pick(pine)
      const r = 0.08 + h * 0.008
      f.rod([x, y - 2.2, z], [x, y + h * 0.84, z], r, 0x524338, r * 0.41, 7)
      for (let i = 0; i < 4; i++) {
        const a = 2.4 * i + s,
          w = h * (0.12 + rng() * 0.15),
          u = x + w * cos(a),
          v = z + w * sin(a),
          k = y + h * (0.68 + 0.07 * i)
        f.rod([x, y + h * (0.4 + i * 0.06), z], [u, k, v], r * 0.53, 0x584836, 0.026, 5)
        crown(near, u, k - h * 0.15, v, h * 0.6, h * 0.48, c, 6 + (i % 2))
      }
      for (let i = 0; i < 3; i++) {
        const [u, , v] = along(s + i * 0.7, 0, t * (2.3 + rng() * 1.7)),
          k = terrainY(u, v)
        crown(near, u, k - 0.6, v, 1.7 + rng() * 1.8, 1.3 + rng() * 1.9, pick(pine), 6)
      }
    }
  }
  // Tall pines frame the terraces and trailhead.
  for (const [cx, cz, rad] of [
    [-109, -35, 23],
    [529, 40, 15],
    [-1719, -856, 32],
    [-699, -254, 50]
  ]) {
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        r = rad * (0.82 + rng() * 0.42),
        x = cx + r * cos(a),
        z = cz + r * sin(a),
        y = terrainY(x, z)
      if (trail.nearest(x, z)[1] < 4 || (cx === -1719 && x < cx && z > cz)) continue
      const h = 7 + rng() * 8
      f.rod([x, y - 2, z], [x, y + h * 0.94, z], 0.27, 0x463325, 0.09, 8)
      for (let j = 0; j < 6; j++) {
        const u = x + cos(j * 2.4) * 3,
          v = z + sin(j * 2.4) * 3,
          k = y + h * (0.69 + 0.06 * j)
        f.rod([x, k - 1.6, z], [u, k, v], 0.105, 0x594030, 0.04, 6)
        crown(near, u, k - 1, v, 6, 4, pick(pine), 6 + (j % 2))
      }
    }
  }
  b.add(world)
  forest(world, far)
  forest(world, near, true)
}
function inscription(world, f, w, h, label, y, z) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const c = canvas.getContext('2d')
  c.fillStyle = '#302f28'
  c.fillRect(0, 0, 1024, 256)
  c.strokeStyle = '#bc9654'
  c.lineWidth = 7
  c.strokeRect(14, 14, 996, 228)
  c.fillStyle = '#ffde92'
  c.font = '178px Shan,STKaiti,serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(label, 512, 135, 940)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  const b = new Batch()
  for (const [u, v] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1]
  ])
    b.point(f.p((u - 0.5) * w, y + (v - 0.5) * h, z), 0xffffff, 1, u, v)
  b.idx.push(0, 1, 2, 0, 2, 3)
  world.mesh(b.build(), 'MODEL', false).material = world.material('SIGN', tex)
  f.cub(0, y - h * 0.5, z - 0.09, w + 0.07, h + 0.04, 0.16, 0x61452e)
}
function landmarks(world) {
  const b = new Batch(),
    glow = new Batch()
  const platform = (f, w, d) => {
    f.cub(0, -4.5, 0, w, 4.5, d, 0x817f75)
    for (let i = 0; i < w; i++)
      for (let j = 0; j < d; j++) f.cub(i + 0.5 - w / 2, 0, j + 0.5 - d / 2, 0.982, 0.105, 0.982, pick(stone))
  }
  const gazebo = frame(b, ...pines, 0.52)
  platform(gazebo, 15, 14)
  const p = pavilion().build()
  p.scale(1.55, 1.55, 1.55)
  p.rotateY(0.52)
  p.translate(...pines)
  world.mesh(p, 'SOLID', true)
  inscription(world, gazebo, 2.48, 0.72, '听 松 亭', 5.62, 3.31)
  for (let i = 0; i < 7; i++) gazebo.cub(0, 0.1, 3.66 + i * 0.43, 3.6, 1.3 - i * 0.184, 0.44, 0xb3aa9b)
  for (const t of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      gazebo.cub(t * 6.85, 0, i * 1.9 - 6, 0.31, 1.1, 0.31, 0xcfc8b5)
      if (i < 6)
        for (const y of [0.47, 0.98]) gazebo.cub(t * 6.85, y, i * 1.9 - 5, 0.18, 0.12, 1.86, 0xc1bca8)
    }
    const [x, y, z] = gazebo.p(t * 3, 4.88, 3.1)
    for (let i = 0; i < 10; i++) {
      const rad = (n) => 0.34 * Math.sqrt(1 - 0.84 * ((n - 5) / 5) ** 2)
      glow.tube(
        V(x, y - 0.34 + i * 0.068, z),
        V(x, y - 0.34 + (i + 1) * 0.068, z),
        rad(i),
        rad(i + 1),
        0xff652b,
        16,
        false
      )
    }
    for (const s of [-1, 1])
      gazebo.rod([t * 3, 4.88 + s * 0.34, 3.1], [t * 3, 4.88 + s * 0.41, 3.1], 0.155, 0xc5913b, 0.155, 14)
    gazebo.rod([t * 3, 4.47, 3.1], [t * 3, 4.2, 3.1], 0.03, 0x992d19, 0.073)
    gazebo.rod([t * 3, 4.55, 3.1], [t * 3, 5.96, 3.1], 0.06, 0xa37d3c)
  }
  const gate = frame(b, ...along(12, -0.22), 0.22)
  for (const t of [-1, 1]) {
    gate.cub(3 * t, -1.55, 0, 0.92, 2.36, 0.95, 0xa9a194)
    gate.rod([3 * t, 0.65, 0], [3 * t, 5.9, 0], 0.31, 0x833924, 0.27)
    for (let i = 0; i < 4; i++)
      gate.cub(t * 3, 4.9 + i * 0.22, 0, 0.98 + i * 0.55, 0.2, 1.2 + i * 0.62, 0x694028)
  }
  for (const y of [4.35, 5.55]) gate.cub(0, y, 0, 8.1, 0.29, 0.49, 0x754121)
  roof(gate, 4.9, 2.05, 5.95, 1.54, 0.74)
  inscription(world, gate, 3.42, 1.12, '惠 山', 5.12, 0.35)
  for (const t of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      gate.cub(t * (3.75 + i * 0.9), -3, 0, 0.91, 5.07, 0.52, 0xe3ddca)
      gate.cub(t * (3.75 + i * 0.9), 2.05, 0, 0.91, 0.21, 0.81, 0x4b4a48)
    }
  }
  const peak = frame(b, -1746.8, 328.98, -885.4, 1.57)
  platform(peak, 14, 15)
  peak.cub(0, 0.1, 0, 6.6, 0.43, 2.7, 0x858384)
  peak.cub(0, 0.51, 0, 5.9, 0.27, 2.3, 0xb4a89a)
  peak.cub(0, 0.76, 0, 5, 2.4, 1.7, 0x746b59)
  peak.cub(0, 3.16, 0, 5.25, 0.28, 1.88, 0xa49a86)
  inscription(world, peak, 3.86, 0.98, '三 茅 峰', 2.36, 0.98)
  inscription(world, peak, 2.91, 0.73, '328.98 m', 1.39, 0.98)
  const top = frame(b, ...temple, -0.65)
  platform(top, 24, 21)
  hall(top, 17, 10, 0.86, 5, true)
  inscription(world, top, 3.52, 0.91, '老 祖 庙', 5.08, 5.31)
  for (let i = 0; i < 5; i++) top.cub(0, 0.1, 5 + i * 0.41, 5, 0.77 - 0.148 * i, 0.43, 0xb7ac9d)
  const tv = frame(b, ...tower, -0.33)
  platform(tv, 35, 22)
  tv.cub(0, 0, 0, 30, 8, 15, 0xdad4c2)
  for (let j = 0; j < 2; j++)
    for (let k = -7; k <= 7; k++) tv.cub(k * 1.9, j * 3.5 + 1, 7.55, 1.54, 2.37, 0.17, 0x526971)
  for (let i = 0; i < 24; i++) {
    const y = i * 5 + 7,
      r = 7.6 - i * 0.3,
      R = r - 0.3,
      col = i % 6 < 3 ? 0xc6533d : 0xe1dfd6
    for (const a of [-1, 1])
      for (const v of [-1, 1]) {
        tv.rod([a * r, y, v * r], [a * R, y + 5, v * R], 0.24, col, 0.22, 6)
        tv.rod([a * r, y, v * r], [-a * R, y + 5, v * R], 0.093, col, 0.09, 5)
        tv.rod([a * r, y, v * r], [a * R, y + 5, -v * R], 0.093, col, 0.09, 5)
        tv.rod([a * r, y, v * r], [-a * r, y, v * r], 0.116, col)
      }
    if ([7, 12, 16].includes(i)) tv.rod([0, y, 0], [0, y + 1.3, 0], r * 1.74, 0x676566, r * 1.74, 24)
  }
  tv.rod([0, 126, 0], [0, 150, 0], 0.47, 0xe0d5cb, 0.11)
  const pag = pagoda().build()
  pag.translate(1038, 75, -57)
  world.mesh(pag, 'SOLID', true)
  const g = glow.add(world, 'GLOW', false)
  g.geometry.attributes.color.array.forEach((c, i, a) => (a[i] = c ** 2.2))
  b.add(world)
}
function cableway(world) {
  const line = frame(new Batch()),
    a = ways[244925570][0],
    b = ways[244925570].at(-1)
  const pos = (t) => [
    a[0] + (b[0] - a[0]) * t,
    215 - 173 * t - 10 * Math.abs(sin(t * PI * 4)),
    a[1] + (b[1] - a[1]) * t
  ]
  for (let i = 0; i <= 160; i++) {
    const [x, y, z] = pos(i / 160)
    if (i % 40 === 0) {
      const h = surface(x, z) - 4
      line.rod([x, h, z], [x, y, z], 0.71, 0x59655e, 0.38)
      line.cub(x, y, z, 0.65, 0.55, 7, 0x62736e)
    }
    for (const t of [-1, 1]) {
      const Z = z + t * 2.7
      if (i) {
        const [u, v, w] = pos((i - 1) / 160)
        line.rod([x, y, Z], [u, v, w + t * 2.7], 0.065, 0x282928)
      }
      if (i % 9 !== 3) continue
      line.rod([x, y, Z], [x, y - 1.5, Z], 0.073, 0x333633)
      const car = frame(line.b, x, y - 3.8, Z, 0.108)
      car.cub(0, -0.08, 0, 2, 0.16, 1.52, 0x393d3a)
      car.cub(0, 0, 0, 2.3, 0.88, 1.68, 0xb74222)
      car.cub(0, 0.74, 0, 2.36, 0.12, 1.74, 0xf4db9f)
      car.cub(0, 0.89, 0, 2.35, 0.083, 1.73, 0x404039)
      car.cub(0, 2.28, 0, 0.72, 0.14, 0.68, 0x5f6863)
      for (const side of [-1, 1]) {
        for (const h of [1.03, 1.92]) car.cub(0, h, side * 0.814, 2.27, 0.044, 0.038, 0x879999)
        car.cub(side * 1.115, 0.94, 0, 0.052, 1.13, 0.055, 0xe9cf99)
        car.cub(0, 0.11, side * 0.844, 0.052, 0.72, 0.025, 0x613627)
        car.cub(0, 0.48, side * 0.858, 0.34, 0.049, 0.038, 0x382c21)
        car.rod([0, 3.42, 0], [side * 0.46, 3.8, 0], 0.048, 0x494b4c)
        car.rod([side * 0.42, 3.8, -0.1], [side * 0.42, 3.8, 0.1], 0.115, 0x4c4a47, 0.115, 10)
      }
      car.cub(0, 0.88, 0, 2.21, 1.23, 1.61, 0x304657)
      car.cub(0, 2.11, 0, 2.41, 0.17, 1.8, 0xc53018)
      for (const s of [-1, 1])
        for (const k of [-1, 0, 1]) car.cub(k * 1.07, 0.86, s * 0.81, 0.072, 1.31, 0.068, 0xecc796)
    }
  }
  line.b.add(world)
}
export function buildDistrict(scene, world) {
  land(world)
  woods(world)
  steps(world)
  landmarks(world)
  cableway(world)
  const city = new Batch()
  for (let i = 0; i < 9200; i++) {
    const x = -4400 + 10000 * rng(),
      z = -4200 + 9200 * rng(),
      y = surface(x, z)
    if (y > 22 || y < 3 || Math.hypot(x - 530, z) < 240 || Math.hypot(x - 1038, z + 57) < 200) continue
    const w = 14 + rng() * 22,
      h = 10 + rng() ** 3 * 55
    const block = frame(city, x, y, z, 0.11)
    block.cub(0, -7, 0, w, h + 7, w * 0.64, pick([0xb9b9af, 0xadb8b9, 0xa5adae, 0xc8c7bb]))
    block.cub(0, h, 0, w + 0.6, 1, w * 0.64 + 0.6, 0x838a8b)
    if (Math.hypot(x, z) < 2850)
      for (let j = 3; j < h - 1; j += 4) block.cub(0, j, 0, w + 0.1, 1.65, w * 0.64 + 0.1, 0x526470)
  }
  city.add(world, 'SOLID', false)
}
