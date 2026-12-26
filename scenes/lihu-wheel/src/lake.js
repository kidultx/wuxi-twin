import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { V, PI, sin, cos, random, srgb, inside, lerp } from '../../../shared/math.js'
import shore from '../assets/shore.json'
import dem from '../assets/ridge.bin'

const top = 1.52,
  both = [-1, 1]
const tube = (b, p, q, r, color, n = 5) => b.tube(p, q, r, r, color, n)
const rod = (b, p, q, r, color) => tube(b, p, q, r, color, 4)
const rand = random(720)
const choose = (arr) => arr[Math.floor(rand() * arr.length)]

function ground(world, lights) {
  const ground = new Batch(),
    stone = new Batch(),
    paving = new Batch()
  for (const patch of shore.patches) {
    const rings = patch.map((ring) => ring.map((x) => new T.Vector2(...x)))
    const start = ground.p.length / 3
    const indices = T.ShapeUtils.triangulateShape(rings[0], rings.slice(1))
    for (const ring of rings) for (const pt of ring) ground.point(V(pt.x, top, pt.y), 0x65904b)
    for (const [a, b, c] of indices) ground.idx.push(start + a, start + c, start + b)
    for (const ring of patch) {
      for (let i = 0; i < ring.length; i++) {
        const [x, z] = ring[i],
          [u, v] = ring[(i + 1) % ring.length],
          d = Math.hypot(x, z)
        const edge = (y, h, color) => stone.face(V(x, y, z), V(u, y, v), V(u, h, v), V(x, h, z), color)
        if (d < 300) {
          edge(-0.35, 0.32, 0x6d7867)
          edge(0.32, 1.37, 0xb3ab9d)
          edge(1.37, top, 0xe1d9c9)
          if (d > 38 && z > -100) {
            const L = Math.hypot(x - u, z - v),
              n = Math.ceil(L / 11)
            for (let j = 0; j < n; j++) {
              const a = lerp(x, u, j / n),
                b = lerp(z, v, j / n)
              stone.block(a, top, b, 0.21, 0.71, 0.21, 0, 0x674e39)
              lights.lamp(V(a, top + 0.72, b), 0.25, 0xffc67c, 1.38)
            }
          }
        } else {
          edge(-0.4, top, 0x807d63)
          // Warm park lights emphasize the long shore as seen from the top.
          if (d < 2100 && (v > 325 || u < -170 || v < -19)) {
            const L = Math.hypot(u - x, v - z),
              count = Math.ceil(L / 27)
            for (let k = 0; k < count; k++) {
              const X = lerp(x, u, k / count),
                Z = lerp(z, v, k / count)
              const h = top + (d > 870 ? 4.9 : 3.7)
              stone.block(X, top, Z, 0.18, h - top, 0.18, 0, 0x5a513c)
              lights.lamp(V(X, h, Z), d > 870 ? 1.75 : 0.89, 0xffbc61, d > 870 ? 13 : 6.5)
            }
          }
        }
      }
    }
  }
  for (const [w, line] of shore.roads) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i]
      const l = Math.hypot(u - x, v - z)
      const right = V(z - v, 0, u - x)
        .normalize()
        .multiplyScalar(0.5 * w)
      const a = V(x, top + 0.039, z),
        b = V(u, top + 0.039, v)
      paving.face(
        a.clone().sub(right),
        a.clone().add(right),
        b.clone().add(right),
        b.clone().sub(right),
        w > 4 ? 0x898a82 : 0xdac7ac
      )
      if (w >= 9 && l > 23)
        for (let j = 0; j < l; j += 42) {
          const p = a
            .clone()
            .lerp(b, j / l)
            .add(right)
          tube(stone, p, p.clone().add(V(0, 7, 0)), 0.17, 0x808275, 4)
          lights.lamp(p.add(V(0, 7, 0)), 1.8, 0xffcd85, 6)
        }
    }
  }
  ground.add(world, 'LAND')
  stone.add(world)
  paving.add(world, 'SOLID', false)
  const ridge = new Batch()
  for (let j = 0; j < 161; j++)
    for (let i = 0; i < 211; i++) {
      const x = -10500 + i * 75,
        z = -4800 + j * 75,
        h = dem[i + j * 211]
      const y = Math.max(-36, (h - 23) * 1.18)
      const k = ridge.point(V(x, y, z), h > 130 ? 0x436556 : 0x4b775a, 0.81 + 0.21 * rand())
      if (i && j) ridge.idx.push(k, k - 211, k - 1, k - 212, k - 1, k - 211)
    }
  ridge.add(world, 'LAND', false)
}

function skyline(world, lights) {
  const city = new Batch(),
    stone = new Batch()
  const trims = [0xdde3e4, 0xd7c9ac, 0xc9bdab, 0xc6d5d0, 0xf2ead9],
    windows = [0x7092a3, 0x7d8e92, 0x577383, 0x6993ac, 0x5c7380]
  function tower(x, z, w, d, yaw, h, variant = 0) {
    const color = choose(trims),
      glass = choose(windows),
      theta = -yaw
    const pt = (a, y, b) =>
      V(x + a * cos(theta) - b * sin(theta), top + y, z + a * sin(theta) + b * cos(theta))
    const rect = (k) =>
      [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1]
      ].map(([a, b]) => pt((a * w) / 2, k, (b * d) / 2))
    const lower = rect(0),
      upper = rect(h)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        out = city.p.length / 3
      const u = Math.max(2, Math.round((i % 2 ? d : w) / 3.27)),
        v = Math.max(2, Math.round(h / 3.31))
      city.point(lower[i], glass, 0.8, 0, 0)
      city.point(lower[j], glass, 0.8, u, 0)
      city.point(upper[j], glass, 1, u, v)
      city.point(upper[i], glass, 1, 0, v)
      city.idx.push(out, out + 1, out + 2, out, out + 2, out + 3)
    }
    stone.face(...upper, color)
    if (h < 18) return
    stone.block(x, top + h, z, w + 1.7, 1.52, d + 1.7, yaw, color)
    stone.block(x, top + h + 1.5, z, w * 0.52, 4.3, d * 0.7, yaw, color)
    for (const s of both) {
      for (const f of both) {
        const p = pt((w * 0.5 - 1) * s, 0, (d * 0.5 - 1) * f)
        stone.block(p.x, top, p.z, 3.1, h, 3.3, yaw, color)
      }
      if (variant === 1) {
        const p = pt(s * w * 0.27, 0, 0)
        stone.block(p.x, top, p.z, w * 0.076, h + 4, d + 1.8, yaw, color)
      }
    }
    if (h > 45 && rand() > 0.27) {
      const warm = choose([0xffbc6a, 0xffc477, 0xffdda4, 0x9cdfff])
      lights.bulbs.block(x, top + h + 1.42, z, w + 1.52, 1.24, d + 1.52, yaw, warm)
      if (x > 840 || z > 600) {
        for (const f of both) {
          const pt0 = pt((w / 2 + 1.11) * f, 1, d / 2)
          lights.bulbs.block(pt0.x, top + h * 0.62, pt0.z, 1.22, 0.38 * h, 1.16, yaw, warm)
        }
      }
      if (rand() < 0.37) lights.lamp(pt(0, h + 5.9, 0), 1.54, 0xff5434, 6.5)
    }
  }
  for (const [x, z, w, d, yaw, n] of shore.buildings) {
    if (
      (z > -174 && x > -420 && x < -203) ||
      (z > -110 && x > -240 && x < 240) ||
      !shore.patches[0].every((p, k) => inside(x, z, p) === (k === 0))
    )
      continue
    const h = n ? n * 3.44 : Math.hypot(x, z) > 560 && w * d < 2300 ? 13 + rand() ** 2 * 72 : 6 + rand() * 8
    tower(x, z, w, d, yaw, h)
  }
  // Fill gaps in OSM building coverage with representative apartment blocks.
  const districts = [
    [-410, -480, 7, 2, 97, 90, 82],
    [51, -475, 6, 3, 77, 97, 106],
    [780, -328, 6, 2, 84, 106, 106],
    [1054, 667, 8, 4, 82, 96, 100],
    [775, 1160, 5, 3, 83, 92, 83],
    [1916, 445, 5, 3, 104, 78, 145],
    [-889, -583, 5, 3, 95, 128, 76],
    [603, -964, 10, 2, 108, 120, 90],
    [1250, -1276, 7, 3, 73, 103, 107],
    [-1510, -931, 8, 2, 119, 106, 92],
    [286, 2145, 8, 3, 134, 121, 79],
    [-1840, 1603, 5, 2, 136, 123, 51]
  ]
  for (const [x, z, n, m, s, t, h] of districts)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const a = x + s * i + rand() * 21,
          u = z - t * j + (rand() - 0.5) * 29
        if (!shore.patches[0].every((p, k) => inside(a, u, p) === (k === 0))) continue
        const high = h * (0.59 + 0.48 * rand())
        tower(a, u, 33 + rand() * 18, 21 + rand() * 13, 0.1 + (rand() - 0.5) * 0.21, high, 1)
      }
  city.add(world, 'CITY', false)
  stone.add(world, 'SOLID', false)
}

function garden(world) {
  const plants = { root: [], shape: [], tint: [] },
    wood = new Batch()
  function leaf(x, y, z, w, h, id, color, f = 1) {
    plants.root.push(x, y, z)
    plants.shape.push(w * (rand() < 0.5 ? 1 : -1), h, id)
    plants.tint.push(...srgb(color, f))
  }
  function tree(x, z, h, close = false) {
    const color = choose([0x93a54c, 0x758c45, 0x62873c, 0x4f7339, 0x6c983f, 0x477344, 0x4e884d])
    if (!close) {
      leaf(x, top + h * 0.46, z, h * 0.99, h, choose([0, 1, 3]), color, 1 + 0.14 * rand())
      return
    }
    const root = V(x, top, z),
      fork = root.clone().add(V(0.17, h * 0.42, 0.19))
    wood.tube(root, fork, h * 0.028, h * 0.019, 0x5f4730, 5)
    for (let i = 0; i < 7; i++) {
      const a = (i + rand() * 0.33) * 2.4,
        r = h * (0.065 + 0.044 * i)
      const end = V(x + r * cos(a), top + h * (0.8 - 0.035 * i + rand() * 0.12), z + r * sin(a))
      wood.tube(fork, end, h * 0.014, h * 0.004, 0x574632, 4)
      leaf(end.x, end.y, end.z, h * 0.62, h * 0.53, (i % 2) + 6, color, 1.02 + (7 - i) * 0.019)
    }
    leaf(x + 1, top + 0.75, z, h * 0.43, 2.13, 7, 0x608932)
  }
  for (const patch of shore.patches) {
    if (patch[0].length < 4) continue
    for (const ring of patch)
      for (let i = 0; i < ring.length; i++) {
        const [x, z] = ring[i],
          [u, v] = ring[(i + 1) % ring.length]
        const d = Math.hypot(x, z)
        if (d > 2950) continue
        const density = d < 390 ? 6.8 : 13
        const n = Math.max(1, Math.floor(Math.hypot(x - u, z - v) / density))
        const a = Math.atan2(v - z, u - x)
        for (let j = 0; j < n; j++) {
          for (let m = 0; m < (d > 500 ? 3 : 2); m++) {
            const t = (j + rand()) / n,
              r = 4.1 + rand() * 4.1 + m * (8 + rand() * 37)
            const px = lerp(x, u, t) + sin(a) * r,
              pz = lerp(z, v, t) - cos(a) * r
            if ((Math.abs(px) < 118 && pz > -147) || (px > -204 && px < -132 && pz > -65 && pz < 4)) continue
            if (!patch.every((p, k) => inside(px, pz, p) === (k === 0))) continue
            tree(px, pz, 6.2 + rand() * 9, d < 175 && m === 0)
          }
        }
      }
  }
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 1310 - 705,
      z = -346 + rand() * 318
    if ((x > -56 && x < 127 && z > -153) || (x < 0 && x > -196 && z > -80)) continue
    if ((x > -412 && x < -200 && z > -177 && z < -78) || (x > -140 && x < -68 && z > -118 && z < -99))
      continue
    if (shore.patches[0].every((p, k) => inside(x, z, p) === (k === 0))) tree(x, z, 7 + rand() * 8)
  }
  for (const [x, z] of [
    [-44, -75],
    [-29, -59],
    [-14, -49],
    [11, -37],
    [14, -47],
    [37, -43],
    [58, -46],
    [103, -43],
    [-62, -50],
    [-85, -55],
    [-110, -61],
    [114, -56],
    [77, -72]
  ])
    tree(x, z, 7 + rand() * 5, true)
  wood.add(world)
  const leaves = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1))
  for (const [key, a] of Object.entries(plants))
    leaves.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(a), 3))
  leaves.instanceCount = plants.root.length / 3
  world.mesh(leaves, 'LEAF').frustumCulled = false
}

function bridge(world, lights, scene) {
  const b = new Batch(),
    warm = lights.bulbs
  const span = Math.hypot(237, 712),
    yaw = Math.atan2(237, 712)
  const p = (x, y, z) => V(760.5 + sin(yaw) * z + cos(yaw) * x, y, 300 + cos(yaw) * z - sin(yaw) * x)
  const deck = (z) => 5 + 10 * (1 - (z / (span * 0.5)) ** 2)
  for (let i = -17; i < 17; i++) {
    const a = (span * i) / 34,
      c = (span * (i + 1)) / 34
    b.face(p(-15, deck(a), a), p(15, deck(a), a), p(15, deck(c), c), p(-15, deck(c), c), 0x787e83)
    for (const s of both) {
      b.face(
        p(15 * s, deck(a), a),
        p(15 * s, deck(c), c),
        p(15 * s, deck(c) - 2.1, c),
        p(15 * s, deck(a) - 2.1, a),
        0xe1d4bc
      )
      tube(warm, p(15 * s, deck(a), a), p(15 * s, deck(c), c), 0.41, 0xffca7d)
      const post = p(14.1 * s, deck(a), a)
      rod(b, post, post.clone().add(V(0, 6.6, 0)), 0.193, 0x767a7e)
      for (const lane of [1.05, 4.64, 8.23, 11.82, 14.39]) {
        const count = lane === 4.64 || lane === 8.23 ? 3 : 1
        for (let j = 0; j < count; j++) {
          const z0 = lerp(a, c, j / count),
            z1 = lerp(a, c, (j + (count === 1 ? 1 : 0.52)) / count)
          const line = (z, d) => p(lane * s + d, deck(z) + 0.093, z)
          b.face(
            line(z0, -0.12),
            line(z1, -0.12),
            line(z1, 0.12),
            line(z0, 0.12),
            lane === 1.05 ? 0xffcc57 : 0xf2f3e9
          )
        }
      }
      for (const height of [0.39, 0.97]) {
        rod(b, p(14.84 * s, deck(a) + height, a), p(14.84 * s, deck(c) + height, c), 0.133, 0xc8cfd2)
      }
      for (let j = 0; j < 7; j++) {
        const z = lerp(a, c, j / 7)
        rod(b, p(14.84 * s, deck(z), z), p(14.84 * s, deck(z) + 1.01, z), 0.096, 0xe8e8e0)
      }
      b.face(
        p(0.78 * s, deck(a) + 0.71, a),
        p(0.78 * s, deck(c) + 0.71, c),
        p(0.78 * s, deck(c), c),
        p(0.78 * s, deck(a), a),
        0xc2bcaa
      )
      rod(b, p(0, deck(a) + 0.81, a), p(0, deck(c) + 0.81, c), 0.84, 0x5a7a42)
      const stem = post.clone().add(V(0, 6.6, 0)),
        arm = p(12.06 * s, deck(a) + 7.83, a)
      rod(b, stem, p(13.45 * s, deck(a) + 7.64, a), 0.16, 0x737e84)
      rod(b, p(13.45 * s, deck(a) + 7.64, a), arm, 0.16, 0x737e84)
      lights.lamp(arm, 0.73, 0xffc47d, 7.4)

      if (Math.abs(i) > 2) {
        const bot = p(s * 10, -0.4, a),
          h = deck(a)
        tube(b, bot, p(s * 10, h - 4.15, a), 1.47, 0xada797, 8)
        b.tube(p(s * 10, h - 4.15, a), p(s * 10, h - 1.8, a), 1.47, 4.16, 0xe7cda0)
        lights.lamp(p(s * 13, h - 2.9, a), 1.2, 0xff982b, 7)
      }
    }
  }
  for (const side of both) {
    const v = (y, z) => p(side * 15.35, y, z)
    for (const s of both) {
      const base = v(1, 64 * s),
        tip = v(39, 84 * s)
      tube(b, base, tip, 1.82, 0xf0ece0, 8)
      tube(warm, base, tip, 0.92, 0xffb662)
      tube(b, base, v(13, 107 * s), 2.46, 0xeddac3, 8)
      for (let i = 0; i <= 21; i++) {
        const l = i / 21,
          z = s * lerp(84, 0, l),
          h = 39 - (1 - (1 - l) ** 2) * 21.5
        tube(warm, v(h, z), v(deck(z), z), 0.18, 0xff978c)
        if (i > 0) {
          const k = (i - 1) / 21
          tube(b, v(h, z), v(39 - (1 - (1 - k) ** 2) * 21.5, s * lerp(84, 0, k)), 0.66, 0xf0dcc5)
        }
        if (i < 16) {
          const f = (t) => v(1 + 11 * Math.sqrt(1 - (1 - t) ** 2), 64 * (1 - t) * s)
          tube(b, f(i / 16), f((i + 1) / 16), 1.64, 0xe9d6b8, 8)
          tube(
            warm,
            f(i / 16).add(V(side * 1.65, 0, 0)),
            f((i + 1) / 16).add(V(side * 1.65, 0, 0)),
            0.52,
            0xffad45
          )
        }
      }
      lights.lamp(tip, 2.23, 0xffdc93, 9)
    }
  }
  b.add(world, 'SOLID', false)
  // Reuse chassis and light meshes across all vehicles of one type.
  const rng = random(5870)
  function chassis(bus, color, count) {
    const body = new Batch(),
      headlights = new Batch()
    const w = bus ? 2.67 : 1.94,
      d = bus ? 10.89 : 4.62
    body.block(0, 0.27, 0, w, bus ? 1.15 : 0.67, d, 0, color)
    body.block(
      0,
      bus ? 1.42 : 0.94,
      -0.12,
      w - 0.22,
      bus ? 1.17 : 0.61,
      d * (bus ? 0.957 : 0.65),
      0,
      0x435266
    )
    body.block(0, bus ? 2.59 : 1.55, -0.12, w - 0.22, 0.159, d * (bus ? 0.98 : 0.61), 0, color)
    for (const s of both) {
      headlights.block(w * 0.34 * s, 0.62, d * 0.5, 0.48, 0.231, 0.13, 0, 0xfff0c5)
      headlights.block(w * 0.34 * s, 0.62, -d * 0.5, 0.48, 0.227, 0.13, 0, 0xff412d)
      for (const f of both)
        rod(body, V(w * 0.44 * s, 0.33, d * 0.34 * f), V(w * 0.521 * s, 0.33, d * 0.34 * f), 0.35, 0x202229)
    }
    return [
      [body, 'SOLID'],
      [headlights, 'Lamp']
    ].map(([batch, kind]) => {
      const mesh = new T.InstancedMesh(batch.build(), world.material(kind), count)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.boundingSphere = new T.Sphere(p(0, 8, 0), span * 0.5 + 24)
      scene.add(mesh)
      return mesh
    })
  }
  const colors = [0x22618b, 0x385566, 0xb75535, 0xe5e3db, 0x787e80, 0xf6e1a1]
  const vehicles = colors.map(() => [])
  for (let i = 0; i < 33; i++) {
    const lane = (i % 3) + 1,
      dir = i % 2 ? 1 : -1
    const kind = i % 9 === 0 ? 5 : Math.floor(rng() * 5)
    vehicles[kind].push({
      x: -dir * (1.03 + lane * 3.58 - 1.76),
      dir,
      offset: (i / 33 + 0.053 * rng()) % 1,
      speed: 9 + 2.3 * lane
    })
  }
  const fleet = vehicles.map((list, i) => [chassis(i === 5, colors[i], list.length), list])
  const transform = new T.Object3D()
  return (time) => {
    for (const [parts, list] of fleet) {
      list.forEach(({ x, dir, offset, speed }, i) => {
        const z = (((offset + (speed * time) / span) % 1) - 0.5) * span * dir
        transform.position.copy(p(x, deck(z) + 0.068, z))
        transform.rotation.set((80 * z * dir) / (span * span), yaw + (dir > 0 ? 0 : PI), 0, 'YXZ')
        transform.updateMatrix()
        for (const obj of parts) obj.setMatrixAt(i, transform.matrix)
      })
      for (const obj of parts) obj.instanceMatrix.needsUpdate = true
    }
  }
}

export function makeLake(world, lights, scene) {
  ground(world, lights)
  skyline(world, lights)
  garden(world)
  return bridge(world, lights, scene)
}
