// Local XY wheel plane. Origin below axle, Y above lake level, +Z faces the lake.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch } from '../../../shared/batch.js'
import { V, sin, cos, PI, TAU, lerp } from '../../../shared/math.js'

export const AZIMUTH = (-20 * PI) / 180
// Height of the eye below the suspension joint in cabin 01.
export const CABIN_DROP = 1.246
export const HUB = 61.34,
  R = 53.5,
  COUNT = 64
export const worldPos = (x, y, z) =>
  V(cos(AZIMUTH) * x + sin(AZIMUTH) * z, y, cos(AZIMUTH) * z - sin(AZIMUTH) * x)
const pearl = 0xfff8e7,
  white = 0xe5ebea,
  zinc = 0xa9bbca,
  steel = 0x72858d,
  iron = 0x384953,
  chrome = 0xd7e8ec
const enamel = [0xf74448, 0xffb436, 0x45ba8c, 0x44aae4, 0xb782d6, 0xf45981, 0xff9039, 0x49ccc1]
const both = [-1, 1],
  step = TAU / COUNT
const rod = (b, a, c, r, color, n = 5) => b.tube(a, c, r, r, color, n)
const polar = (r, i, z = 0) => V(r * sin(i * step), -r * cos(i * step), z)
const leg = (sgn, side, y) =>
  V(sgn * lerp(17, 1.2, (y - 1.6) / 59.7), y, side * lerp(sgn === 0 ? 11.5 : 6.7, 4.7, (y - 1.6) / 59.7))

function structure() {
  const b = new Batch()
  for (const f of both) {
    for (const s of [-1, 0, 1]) {
      const foot = leg(s, f, 1.56)
      b.block(foot.x, 1.52, foot.z, 2.85, 0.87, 2.8, 0, 0xc2bfb7)
      b.block(foot.x, 2.39, foot.z, 2.18, 0.19, 2.1, 0, steel)
      rod(b, foot, leg(s, f, HUB), s === 0 ? 0.56 : 0.69, white, 14)
      for (let j = 0; j < 10; j++) {
        const y = 2.62 + j * 5.92
        rod(b, leg(s, f, y), leg(s, f, y + 0.17), s === 0 ? 0.64 : 0.77, j % 2 ? zinc : steel, 12)
      }
      for (let j = 0; j < 9; j++) {
        const a = (j * TAU) / 9
        rod(
          b,
          foot.clone().add(V(0.89 * cos(a), 0.93, 0.89 * sin(a))),
          foot.clone().add(V(0.89 * cos(a), 1.14, 0.89 * sin(a))),
          0.061,
          iron
        )
      }
    }
    // Six columns tied by four horizontal trusses and diagonal stays.
    for (let j = 0; j < 4; j++) {
      const y = 13.2 + j * 10.8
      for (const [m, n] of [
        [-1, 0],
        [0, 1],
        [-1, 1]
      ]) {
        const A = leg(m, f, y),
          B = leg(n, f, y)
        for (const dy of [-0.72, 0.72])
          rod(b, A.clone().add(V(0, dy, 0)), B.clone().add(V(0, dy, 0)), 0.135, white)
        const L = (5 - j) * 2
        for (let k = 0; k < L; k++)
          rod(
            b,
            A.clone()
              .lerp(B, k / L)
              .add(V(0, k % 2 ? -0.72 : 0.72, 0)),
            A.clone()
              .lerp(B, (k + 1) / L)
              .add(V(0, k % 2 ? 0.72 : -0.72, 0)),
            0.07,
            zinc,
            4
          )
        if (m * n !== -1 || j === 0) {
          rod(b, leg(m, f, j ? y - 10.8 : 2.6), B, j ? 0.095 : 0.181, white)
          rod(b, leg(n, f, j ? y - 10.8 : 2.6), A, j ? 0.095 : 0.181, zinc)
        }
      }
    }
    // Maintenance ladder and safety hoops outside the column
    const ladder = (y) => leg(0, f, y).add(V(0, 0, 0.64 * f))
    for (const s of both)
      rod(b, ladder(2.5).add(V(s * 0.35, 0, 0)), ladder(59.9).add(V(s * 0.35, 0, 0)), 0.052, zinc)
    for (let i = 0; i < 146; i++) {
      const p = ladder(2.8 + i * 0.39)
      rod(b, p.clone().add(V(-0.35, 0, 0)), p.clone().add(V(0.35, 0, 0)), 0.025, steel, 4)
      if (i % 5 === 0 && i > 6) {
        const arch = (t) => p.clone().add(V(0.39 * cos(t), 0, 0.65 * f * sin(t)))
        for (let j = 0; j < 5; j++) rod(b, arch((j * PI) / 5), arch(((j + 1) * PI) / 5), 0.029, zinc, 4)
      }
    }
    b.block(0, HUB - 1.93, 5.37 * f, 4.3, 0.29, 3.85, 0, steel)
    for (const s of both) {
      rod(b, leg(s, f, HUB - 6), V(s * 1.98, HUB - 1.93, 7.08 * f), 0.139, zinc)
      for (const y of [HUB - 1.18, HUB - 0.72])
        rod(b, V(s * 2.07, y, f * 3.64), V(s * 2.07, y, f * 7.18), 0.043, pearl)
    }
    for (let i = -2; i <= 2; i++) rod(b, V(i, HUB - 1.88, 7.18 * f), V(i, HUB - 0.72, 7.18 * f), 0.039, white)
    for (const y of [HUB - 1.18, HUB - 0.72])
      rod(b, V(-2.07, y, f * 7.18), V(2.07, y, f * 7.18), 0.043, pearl)
    for (const [z0, z1, r, color] of [
      [2.4, 3.7, 2.38, zinc],
      [3.7, 4, 2.47, white],
      [4, 5.6, 1.89, steel],
      [5.6, 5.92, 1.65, white],
      [5.92, 6, 0.99, iron],
      [6, 6.11, 0.84, zinc]
    ]) {
      b.tube(V(0, HUB, z0 * f), V(0, HUB, z1 * f), r, r, color, 36, true)
    }
    for (let i = 0; i < 16; i++) {
      const p = polar(1.29, 4 * i, 5.9 * f).add(V(0, HUB, 0))
      b.tube(p, p.clone().add(V(0, 0, 0.11 * f)), 0.083, 0.083, steel, 6, true)
    }
    for (const s of both)
      rod(
        b,
        leg(s, f, 2.82).add(V(s * 0.7, 0, 0.36 * f)),
        leg(s, f, 55).add(V(s * 0.7, 0, 0.36 * f)),
        0.058,
        0xe7cc9e
      )
  }
  rod(b, V(0, HUB, -3.2), V(0, HUB, 3.2), 1.72, zinc, 36)
  for (const s of both) {
    // Friction drive tires and reduction housings meet the outer ring at the lower quadrants.
    const u = 3.08 * s
    for (const side of both) {
      const x = 49.84 * sin(u * step),
        y = HUB - 49.84 * cos(u * step)
      b.block(x, 10.42, side * 3.57, 3.92, 1.02, 3.8, 0, steel)
      for (let k = -1; k <= 1; k++) {
        const a = u + k * 0.255,
          p = polar(49.81, a, side * 1.72).add(V(0, HUB, 0))
        rod(b, p, p.clone().add(V(0, 0, side * 1.05)), 0.61, 0x26303a, 12)
        b.tube(
          p.clone().add(V(0, 0, side * 2.94)),
          p.clone().add(V(0, 0, side * 3.78)),
          0.4,
          0.4,
          0x599eaa,
          10,
          true
        )
        b.block(p.x, p.y - 0.62, side * 3.34, 1.07, 1.28, 1.53, 0, zinc)
        b.block(p.x, p.y + 0.65, side * 3.34, 1.11, 0.085, 1.58, 0, pearl)
      }
    }
  }
  return b
}

// Two carriers per sector, radial and concentric steel trusses on both faces.
function sector() {
  const b = new Batch(),
    leds = new Batch()
  const web = (r) => lerp(2.93, 1.66, r / 51)
  for (const f of both) {
    const arm = (r, i = 0, t = 0) => polar(r, i, f * (web(r) + t))
    const chord = (r) => 0.28 + 0.006 * r
    const chordPos = (r, s) => arm(r, (s * chord(r)) / (r * step))
    for (const s of both) {
      rod(b, chordPos(2.21, s), chordPos(50.51, s), 0.112, white, 7)
      if (s === 1)
        rod(
          leds,
          chordPos(3.4, s).add(V(0, 0, 0.114 * f)),
          chordPos(50.38, s).add(V(0, 0, 0.114 * f)),
          0.125,
          0xffffff,
          6
        )
    }
    for (let j = 0; j < 13; j++) {
      const r0 = 2.22 + j * 3.716,
        r1 = r0 + 3.716
      const s = j % 2 ? 1 : -1
      rod(b, chordPos(r0, s), chordPos(r1, -s), 0.052, white, 4)
      if (j % 2 === 0 && f === 1) rod(b, arm(r0), polar(r1, 0, -web(r1)), 0.038, zinc, 4)
    }
    for (const r of [10.4, 20.65, 30.88, 41.06]) {
      rod(b, arm(r - 0.39), arm(r - 0.39, 2), 0.067, zinc)
      rod(b, arm(r + 0.39), arm(r + 0.39, 2), 0.075, white)
      const n = r < 21 ? 2 : 4
      for (let j = 0; j < n; j++)
        rod(
          b,
          arm(r + (j % 2 ? -0.39 : 0.39), (2 * j) / n),
          arm(r + (j % 2 ? 0.39 : -0.39), (2 * (j + 1)) / n),
          0.041,
          zinc,
          4
        )
      rod(b, arm(r), arm(r + 10.05, 2), 0.031, steel, 4)
      if (f < 0) rod(b, arm(r), polar(r, 0, web(r)), 0.055, zinc, 4)
    }
    for (let j = 0; j < 2; j++) {
      for (const r of [49.92, 50.82]) {
        rod(b, arm(r, j), arm(r, j + 1), r > 50 ? 0.152 : 0.184, r > 50 ? zinc : steel, 7)
      }
      for (let k = 0; k < 4; k++) {
        const i = j + k / 4,
          r = k % 2 ? 49.92 : 50.82
        rod(b, arm(r, i), arm(100.74 - r, i + 0.25), 0.066, white)
      }
      for (const s of both) {
        const elbow = polar(R - 0.34, j + s * 0.241, f * 1.41)
        rod(b, arm(50.4, j + s * 0.306), elbow, 0.103, white, 6)
        rod(b, elbow, polar(R, j, f * 1.29), 0.102, zinc, 6)
        const joint = elbow.clone().add(V(0, 0, f * 0.128))
        b.tube(elbow.clone().add(V(0, 0, -f * 0.116)), joint, 0.143, 0.143, steel, 8, true)
        b.tube(joint, joint.clone().add(V(0, 0, f * 0.04)), 0.078, 0.078, white, 6, true)
      }
      b.tube(polar(R, j, f * 1.11), polar(R, j, f * 1.41), 0.153, 0.153, steel, 9, true)
      b.tube(arm(50.36, j), arm(50.36, j, 0.22), 0.33, 0.28, zinc, 8, true)
      leds.tube(arm(50.36, j, 0.219), arm(50.36, j, 0.34), 0.26, 0.257, 0x7dffff, 9, true)
      if (f === 1) {
        rod(b, polar(R, j, -1.31), polar(R, j, 1.32), 0.103, zinc, 8)
        rod(b, arm(50.37, j), polar(50.37, j, -web(50.37)), 0.068, white)
      }
    }
  }
  return [b, leds]
}

function cabin() {
  const b = new Batch(),
    paint = new Batch(),
    glass = new Batch(),
    glow = new Batch()
  const frame = (x, z) => [
    [-x + 0.26, z],
    [x - 0.26, z],
    [x, z - 0.26],
    [x, -z + 0.26],
    [x - 0.26, -z],
    [-x + 0.26, -z],
    [-x, -z + 0.26],
    [-x, z - 0.26]
  ]
  const band = (batch, y0, y1, x0, x1, color, cap = false) => {
    const ring = (w, y) => frame(w, w - 0.052).map(([x, z]) => V(x, y, z))
    const a = ring(x0, y0),
      c = ring(x1, y1)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      batch.face(a[i], a[j], c[j], c[i], color, i % 2 ? 0.84 : 1)
      if (cap) {
        batch.face(V(0, y1, 0), c[i], c[j], null, color)
        batch.face(V(0, y0, 0), a[j], a[i], null, color, 0.58)
      }
    }
  }
  band(paint, -2.71, -2.21, 0.88, 1.075, 0xffffff, true)
  band(b, -2.22, -2.147, 1.085, 1.085, pearl)
  band(b, -2.155, -2.112, 1.075, 1.075, iron)
  band(glass, -2.12, -0.565, 1.064, 1.064, 0x567d8b)
  band(b, -0.588, -0.482, 1.082, 1.082, pearl)
  band(paint, -0.49, -0.334, 1.127, 1.066, 0xffffff, true)
  band(paint, -0.334, -0.216, 1.066, 0.725, 0xeeeedd)
  band(b, -0.22, -0.195, 0.725, 0.725, pearl, true)
  for (const [x, z] of frame(1.067, 1.015)) rod(b, V(x, -2.16, z), V(x, -0.547, z), 0.046, pearl, 6)
  for (const s of both) {
    rod(b, V(0, 0, s * 0.81), V(s * 0.65, -0.368, s * 0.81), 0.058, pearl)
    rod(b, V(0, 0, s * 0.81), V(-s * 0.65, -0.368, s * 0.81), 0.058, pearl)
    rod(b, V(0, 0, s * 0.69), V(0, 0, s * 0.946), 0.16, white, 10)
    b.block(s * 0.798, -2.21, 0, 0.422, 0.068, 1.514, 0, 0x663627)
    b.block(s * 0.816, -2.43, 0, 0.39, 0.231, 1.485, 0, pearl)
    for (const y of [-1.77, -1.58]) {
      rod(b, V(-0.814, y, s * 0.94), V(0.814, y, s * 0.94), 0.016, chrome)
      rod(b, V(s * 0.974, y, -0.774), V(s * 0.974, y, 0.774), 0.015, chrome)
      for (const k of both) rod(b, V(s * 0.974, y, k * 0.774), V(s * 0.814, y, k * 0.94), 0.016, chrome)
    }
    // Powder-coated frame, dark rubber beads and a small upper ventilation sash.
    for (const k of both) {
      rod(b, V(k * 0.763, -2.146, s * 0.994), V(k * 0.763, -0.584, s * 0.994), 0.014, iron)
      rod(b, V(s * 1.051, -2.146, k * 0.705), V(s * 1.051, -0.584, k * 0.705), 0.014, iron)
      for (const y of [-1.77, -1.58]) {
        rod(b, V(k * 0.739, y, s * 0.937), V(k * 0.813, y, s * 0.937), 0.027, steel, 8)
        rod(b, V(k * 0.777, y, s * 0.937), V(k * 0.777, y, s * 0.996), 0.024, steel)
      }
    }
    for (const y of [-0.879, -0.572]) {
      b.block(0, y, s * 1.002, 1.583, 0.043, 0.052, 0, zinc)
      b.block(0, y - 0.0187, s * 0.997, 1.576, 0.012, 0.046, 0, iron)
      b.block(s * 1.056, y, 0, 0.048, 0.041, 1.502, 0, zinc)
      b.block(s * 1.052, y - 0.019, 0, 0.038, 0.013, 1.501, 0, iron)
    }
    for (const x of [-0.49, 0.49]) {
      b.block(x, -0.896, s * 0.971, 0.072, 0.061, 0.025, 0, steel)
      b.block(x, -0.881, s * 0.956, 0.031, 0.055, 0.017, 0, pearl)
    }
    if (s < 0)
      for (const x of [-0.42, 0.42]) rod(b, V(x, -2.135, s * 1.016), V(x, -0.57, s * 1.016), 0.028, zinc)
    if (s < 0) b.block(0.307, -1.8, s * 1.049, 0.15, 0.052, 0.048, 0, chrome)
    b.block(0, -2.414, s * 0.972, 0.197, 0.135, 0.036, 0, pearl)
    glow.block(0, -0.476, s * 1.087, 0.52, 0.076, 0.048, 0, 0xffe1ad)
  }
  return [b, paint, glass, glow]
}

const names = ['Frame', 'Paint', 'Glass', 'Lamp']
const modelMaterial = (layer, color) =>
  new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    color,
    metalness: layer === 'Glass' ? 0.43 : 0.17,
    roughness: layer === 'Glass' ? 0.18 : 0.51,
    transparent: layer === 'Glass',
    opacity: layer === 'Glass' ? 0.53 : 1,
    emissive: ['Lamp', 'LED'].includes(layer) ? 0x736647 : 0
  })
function geometry(batch, web) {
  const g = batch.build()
  g.deleteAttribute('uv')
  if (!web) {
    const c = g.getAttribute('color')
    for (let i = 0; i < c.array.length; i++)
      c.array[i] = T.ColorManagement.colorSpaceToWorking(new T.Color(c.array[i], 0, 0), T.SRGBColorSpace).r
  }
  return g
}

// For GLB, 32 sectors and 64 cabins share immutable geometry and use glTF nodes.
// In the viewer we merge the rotor and use instanced cabin parts.
export function wheelModel(world = null) {
  const root = new T.Group(),
    rotor = new T.Group(),
    instances = [],
    cabins = []
  root.name = 'StarOfTaihu'
  rotor.name = 'Rotor'
  rotor.position.y = HUB
  root.add(rotor)
  const web = !!world
  function part(g, key, parent) {
    const obj = new T.Mesh(g, web ? world.material(key) : modelMaterial(key, 0xffffff))
    obj.name = key
    if (key !== 'LED') obj.layers.enable(1)
    parent.add(obj)
    return obj
  }
  part(geometry(structure(), web), 'Tower', root)
  for (const [index, b] of sector().entries()) {
    const g = geometry(b, web),
      key = index ? 'LED' : 'Spokes'
    if (web) {
      const slices = Array.from({ length: 32 }, (_, i) => g.clone().rotateZ(i * step * 2))
      part(mergeGeometries(slices), key, rotor)
    } else {
      const section = part(g, key, rotor)
      for (let i = 1; i < 32; i++) {
        const clone = section.clone()
        clone.rotation.z = i * step * 2
        rotor.add(clone)
      }
    }
  }
  let ridePlate
  const layers = cabin().map((b) => geometry(b, web))
  if (web) {
    // A number plaque clipped to the front handrail of the ride camera's cabin.
    const plaque = new Batch()
    plaque.block(-0.482, -1.725, 0.908, 0.193, 0.126, 0.026, 0, 0x293c49)
    plaque.block(-0.482, -1.716, 0.894, 0.177, 0.105, 0.013, 0, 0xb4945e)
    const mark = (x, y, w, h) => plaque.block(x, y, 0.884, w, h, 0.003, 0, 0x271c18)
    mark(-0.45, -1.703, 0.044, 0.008)
    mark(-0.45, -1.629, 0.044, 0.008)
    mark(-0.468, -1.7, 0.008, 0.074)
    mark(-0.432, -1.7, 0.008, 0.074)
    mark(-0.523, -1.703, 0.009, 0.081)
    for (const x of [-0.548, -0.416]) plaque.block(x, -1.613, 0.91, 0.014, 0.038, 0.041, 0, zinc)
    ridePlate = part(geometry(plaque, true), 'Frame', root)
    for (const [j, g] of layers.entries()) {
      const mat = world.material(names[j])
      if (j === 1) mat.vertexShader = mat.vertexShader.replace('C=color;', 'C=color*instanceColor;')
      if (j === 2) {
        mat.transparent = true
        mat.depthWrite = false
        mat.forceSinglePass = true
      }
      const obj = new T.InstancedMesh(g, mat, COUNT)
      obj.frustumCulled = false
      if (j < 2) obj.layers.enable(1)
      if (j === 1)
        for (let i = 0; i < COUNT; i++)
          obj.setColorAt(i, new T.Color(enamel[Math.floor(i / 8)]).convertLinearToSRGB())
      obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
      root.add(obj)
      instances.push(obj)
    }
  } else {
    const mats = names.map((k) => modelMaterial(k, 0xffffff)),
      paints = enamel.map((c) => modelMaterial('Paint', c))
    for (let i = 0; i < COUNT; i++) {
      const carrier = new T.Group()
      carrier.name = 'Cabin' + String(i + 1).padStart(2, '0')
      carrier.position.copy(polar(R, i))
      layers.forEach((g, j) => carrier.add(new T.Mesh(g, j === 1 ? paints[Math.floor(i / 8)] : mats[j])))
      rotor.add(carrier)
      cabins.push(carrier)
    }
  }
  const matrix = new T.Matrix4()
  function spin(a) {
    rotor.rotation.z = a
    if (web) {
      for (let i = 0; i < COUNT; i++) {
        const t = a + step * i
        matrix.makeTranslation(R * sin(t), HUB - R * cos(t), 0)
        for (const part of instances) part.setMatrixAt(i, matrix)
      }
      ridePlate.position.set(R * sin(a), HUB - R * cos(a), 0)
      for (const obj of instances) obj.instanceMatrix.needsUpdate = true
    } else for (const child of cabins) child.rotation.z = -a
  }
  spin(0)
  root.rotation.y = AZIMUTH
  return { root, spin, rotor, cabins }
}
