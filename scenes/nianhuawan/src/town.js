import * as T from 'three'
import { Frame, roof, railing } from './carpentry.js'
import { flags } from './flags.js'
import { Y, wet, nearRoad } from './ground.js'
import { Batch } from '../../../shared/batch.js'
import { random, TAU, PI, sin, cos } from '../../../shared/math.js'

const wood = 0x663921,
  brown = 0x8e4d2d,
  bone = 0xe9dfc1
const pair = [-1, 1]

// A small glyph atlas is created locally. All boards share one texture and one draw call.
function plaques(scene, world) {
  const names = [
    '花月',
    '云水茶寮',
    '禅意坊',
    '听雨',
    '山房',
    '拈花客栈',
    '春见',
    '香月花街',
    '拈花塔',
    '清和',
    '松风阁',
    '一叶',
    '春盏',
    '问花',
    '竹隐',
    '花间'
  ]
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const c = canvas.getContext('2d')
  for (let i = 0; i < names.length; i++) {
    const x = (i % 4) * 512,
      y = Math.floor(i / 4) * 256
    c.fillStyle = '#39201a'
    c.fillRect(x, y, 512, 256)
    c.strokeStyle = '#d6b268'
    c.lineWidth = 9
    c.strokeRect(x + 9, y + 9, 494, 238)
    c.lineWidth = 2
    c.strokeRect(x + 23, y + 23, 466, 210)
    c.fillStyle = '#ffe694'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '700 143px "STKaiti","Kaiti SC","Songti SC",serif'
    c.fillText(names[i], x + 256, y + 136, 418)
  }
  const signs = new Batch()
  function add(f, x, y, z, w, h, id) {
    let u = (id % 4) / 4,
      v = 1 - Math.floor(id / 4) / 4
    const start = signs.p.length / 3
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1]
    ])
      signs.point(
        f.p(x + (a - 0.5) * w, y + (b - 0.5) * h, z),
        0xffffff,
        1,
        u + 0.002 + a * 0.246,
        v - 0.248 + b * 0.246
      )
    signs.idx.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  function draw() {
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    const mesh = new T.Mesh(signs.build(), world.material('SIGN', tex))
    scene.add(mesh)
  }
  return { add, draw }
}

// Additive lantern halos use the same depth test and projection as the buildings.
export function halos(scene, world, points) {
  if (!points.length) return
  const geom = new T.BufferGeometry()
  geom.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      points.flatMap((p) => p.slice(0, 3)),
      3
    )
  )
  geom.setAttribute(
    'glare',
    new T.Float32BufferAttribute(
      points.flatMap((p) => p.slice(3)),
      4
    )
  )
  const mat = new T.ShaderMaterial({
    uniforms: { ...world.uniforms, px: { value: 900 } },
    vertexShader: `uniform float px,lamps,clockT;
    attribute vec4 glare;varying vec3 tint;
    void main(){
    vec4 vp=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*vp;
    gl_PointSize=clamp(glare.w*px*projectionMatrix[1][1]*.5/max(.1,-vp.z),1.,216.);
    tint=glare.rgb*lamps*(.94+.06*sin(clockT*2.1+position.z))*(1.-smoothstep(68.,260.,-vp.z));
    gl_Position.z-=.00009*gl_Position.w;
   }`,
    fragmentShader: `varying vec3 tint;
    void main(){float d=length(gl_PointCoord-.5)*2.;float k=.55*exp(-9.*d*d)+.16*exp(-3.*d);gl_FragColor=vec4(tint*k*(1.-smoothstep(.76,1.,d)),1.);}`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending
  })
  const pts = new T.Points(geom, mat)
  pts.onBeforeRender = (renderer) => {
    mat.uniforms.px.value = renderer.getRenderTarget()?.height || renderer.domElement.height
  }
  pts.renderOrder = 4
  scene.add(pts)
}
export function lantern(f, lamps, x, y, z, size = 1, red = false) {
  const c = red ? 0xed3924 : 0xffc06a,
    w = size * 0.24
  f.post(x, y - 0.13 * size, z, 0.112 * size, 0.89 * size, 0x402018, 8)
  const rings = [
    [-0.04, 0.52],
    [0, 0.8],
    [0.165, 1],
    [0.45, 1.01],
    [0.59, 0.81],
    [0.61, 0.54]
  ].map(([a, b]) => [a * size, b * w, c])
  lamps.lathe(x, y, z, rings, 12)
  for (const t of [0.07, 0.18, 0.29, 0.4, 0.51])
    f.lathe(
      x,
      y,
      z,
      [
        [t * size, w * 1.01, red ? 0xbb311a : 0xc89256],
        [(t + 0.009) * size, w * 1.01, red ? 0xbb311a : 0xc89256]
      ],
      12
    )
  for (let t of [-0.06, 0.61]) f.post(x, y + t * size, z, w * 0.73, 0.056 * size, wood, 10)
  f.post(x, y - 0.34 * size, z, 0.02 * size, 0.22 * size, 0xb22416, 5)
  f.post(x, y - 0.41 * size, z, 0.047 * size, 0.14 * size, 0xd83f19, 5)
}
function shade(f, x, z, scale, red) {
  const h = 2.6 * scale
  f.post(x, 0, z, 0.046, h, 0x533023)
  f.post(x, 0, z, 0.24, 0.13, 0x857662)
  let a = f.shift(x, h, z)
  const count = 26,
    r = 1.67 * scale
  function p(i, frac) {
    return [
      r * frac * sin((TAU * i) / count),
      -0.56 * scale * frac ** 1.47,
      r * frac * cos((TAU * i) / count)
    ]
  }
  for (let i = 0; i < count; i++) {
    let col = red ? 0xbe382c : 0xeac592
    a.quad(p(i, 1), p(i + 1, 1), p(i + 1, 0.55), p(i, 0.55), col, i % 2 ? 0.92 : 1)
    a.quad(p(i, 0.55), p(i + 1, 0.55), p(i, 0), null, col)
    a.rod(p(i, 1), p(i, 0.55), 0.014, wood, 4)
    a.rod(p(i, 0.55), p(i, 0), 0.015, wood, 4)
  }
  a.post(0, -0.03, 0, 0.073, 0.14, wood, 7)
  // Low tea table, cups and stools.
  f.post(x, 0.67, z, 0.68, 0.083, 0xa07442, 12)
  f.post(x, 0, z, 0.14, 0.7, wood, 7)
  for (let i = 0; i < 4; i++) {
    let q = (i * PI) / 2,
      xx = x + sin(q),
      zz = z + cos(q)
    f.post(xx, 0, zz, 0.156, 0.38, wood)
    f.post(xx, 0.38, zz, 0.235, 0.071, 0xbb8652)
    f.post(x + 0.42 * sin(q), 0.753, z + 0.42 * cos(q), 0.045, 0.084, bone)
  }
}
function shop(f, l, w, d, h, index, boards, spots) {
  const double = h > 5
  const dark = [0x552a17, 0x673420, 0x7e4528, 0x854225][index % 4]
  const tile = [0x485058, 0x525867, 0x3b4a50][index % 3]
  const far = d / 2
  f.box(0, 0, 0, w, 0.28, d + 0.87, 0xafa18c)
  f.box(0, 0.27, 0, w - 0.2, h - 0.17, d, 0xd9c9a5)
  f.box(0, 0.12, far + 0.77, w * 0.53, 0.1, 0.68, 0xbca38a)
  f.box(0, 0.22, far + 0.52, w * 0.51, 0.1, 0.4, 0xcebe9d)
  for (let side = 0; side < 4; side++) {
    const span = side % 2 ? d : w
    const a = f.shift(0, 0, 0, (side * PI) / 2).shift(0, 0, side % 2 ? w * 0.5 : d * 0.5)
    const lamp = l.shift(0, 0, 0, (side * PI) / 2).shift(0, 0, side % 2 ? w * 0.5 : d * 0.5)
    a.box(0, 0.28, 0, span, 0.69, 0.085, dark)
    const bays = Math.round(span / (side ? 3.5 : 2.36)),
      sw = span / bays
    for (let i = 0; i <= bays; i++) a.box((i - bays / 2) * sw, 0.24, 0.044, 0.159, h - 0.3, 0.16, dark)
    for (let i = 0; i < bays; i++) {
      let x = (i + 0.5 - bays / 2) * sw
      for (let section = 0; section < (double ? 2 : 1); section++) {
        let low = section ? 3.98 : i === Math.floor(bays / 2) ? 0.31 : 0.87
        let top = section ? h - 0.52 : 3
        if (side && section === 0 && i % 2 === 0) continue
        const height = top - low
        const lum = section && index % 3 === 1 ? 0x7d5836 : index % 3 === 0 ? 0xffb572 : 0xffce8e
        lamp.box(x, low, 0.029, sw - 0.22, height, 0.09, lum)
        a.box(x, low, 0.089, sw - 0.18, 0.084, 0.07, wood)
        a.box(x, top - 0.056, 0.08, sw - 0.2, 0.088, 0.069, wood)
        const bars = side > 0 ? 4 : 10
        for (let j = 1; j < bars; j++) {
          a.box(
            x + (j / bars - 0.5) * (sw - 0.18),
            low,
            0.085,
            j === bars / 2 ? 0.074 : 0.041,
            height,
            0.054,
            wood
          )
        }
        for (let y of [0.35, 0.7, 0.85]) a.box(x, low + y * height, 0.105, sw - 0.23, 0.042, 0.04, wood)
        if (!section && !side && i !== Math.floor(bays / 2)) {
          for (let j = 0; j < 5; j++) a.box(x + (j - 2) * 0.274, 0.352, 0.07, 0.249, 0.38, 0.074, brown)
        }
      }
    }
    a.box(0, 2.98, 0.098, span, 0.32, 0.22, dark)
    a.box(0, h - 0.49, 0.068, span, 0.2, 0.148, wood)
    if (double) a.box(0, 3.52, 0.055, span, 0.28, 0.22, wood)
    if (side) continue
    if (double) {
      a.box(0, 3.48, 0.61, span, 0.14, 1.33, 0x674126)
      railing(a, 0, 3.61, 1.2, span - 0.22, Math.round(span * 2.4), false, 0.73)
    }
    for (let side of pair) {
      let x = side * (span / 2 - 0.48)
      a.post(x, 0.19, 0.93, 0.119, 3.15, dark, 9)
      a.post(x, 0.08, 0.93, 0.17, 0.28, 0xbbae99)
      a.box(x, 3.11, 0.85, 0.22, 0.21, 1.68, dark)
      lantern(a, lamp, x, 2.26, 1.38, 1.13, index % 3 !== 0)
      spots.push([...a.p(x, 2.59, 1.64), 1, 0.35, 0.08, 3.7])
      if (double) {
        lantern(a, lamp, x, 4.88, 1.14, 0.83, index % 3 === 0)
        spots.push([...a.p(x, 5.14, 1.32), 1, 0.42, 0.11, 2.75])
      }
    }
    let shadeColor = [0x37536b, 0x933829, 0x436753, 0x9c6239][index % 4]
    let broad = Math.min(w / 2, 3.8)
    for (let i = 0; i < 5; i++) {
      let px = ((i - 2) * broad) / 5
      const drape = a.shift(px, 0, 0.43)
      const top = 2.92
      drape.quad(
        [-broad / 10 + 0.01, top - 0.57, 0.15],
        [broad / 10 - 0.01, top - 0.57, 0.15],
        [broad / 10 - 0.01, top, 0],
        [-broad / 10 + 0.01, top, 0],
        shadeColor
      )
      drape.box(0, top - 0.51, 0.153, broad / 5 - 0.02, 0.023, 0.011, 0xf4d7a6)
      drape.rod([0, top - 0.34, 0.113], [0, top - 0.34, 0.122], 0.082, bone, 9, 0.082, true)
    }
    boards.add(a, 0, 3.078, 1.391, 2.22, 0.72, index % 8)
    a.box(0, 2.665, 1.315, 2.32, 0.826, 0.144, wood)
    a.box(0, 2.91, 0.37, broad + 0.23, 0.062, 0.069, brown)
    if (index % 3 === 0) shade(a, -1.35, 3.12, 0.85, index % 2 === 0)
    for (let i = 0; i < 3; i++) {
      let x = span * 0.34 - 0.37 * i,
        z = 0.72 + (i % 2) * 0.29
      a.lathe(
        x,
        0.28,
        z,
        [
          [0, 0.1, 0x764929],
          [0.18, 0.172, 0xab6640],
          [0.32, 0.21, 0xb58150],
          [0.43, 0.12, 0x995230],
          [0.48, 0.146, 0x603621]
        ],
        10
      )
      for (let j = 0; j < 4; j++) {
        let s = sin(i + j) * 0.23,
          t = cos(i * 5 + j) * 0.22
        a.rod([x, 0.61, z], [x + s, 0.96 + j * 0.067, z + t], 0.064, 0x6a8440, 4, 0.015)
        a.post(x + s, 0.95 + j * 0.067, z + t, 0.058, 0.074, j % 2 ? 0xffd1ab : 0xf87166, 6)
      }
    }
  }
  roof(f, l, h, w * 0.5 + 1.02, d * 0.5 + 1.24, 1.99, w * 0.37, 1, tile)
  if (double) roof(f, l, 3.47, w / 2 + 0.84, far + 1.58, 0.91, w * 0.34, 1, tile)
}
function distant(f, l, w, d, h, kind) {
  const wall = [0xddd2b0, 0xd8bc9a, 0xb9977a, 0xe8dec7][kind % 4]
  const dark = kind % 3 ? 0x754729 : 0x4f3325
  f.box(0, 0, 0, w, h, d, wall)
  for (let side of pair) {
    f.box(0, 0.15, side * d * 0.5, w, 0.69, 0.24, dark)
    for (let j = 0; j < (h > 5 ? 2 : 1); j++) {
      let y = 0.89 + 2.66 * j
      f.box(0, y - 0.13, side * d * 0.5, w, 1.93, 0.28, dark)
      for (let k = -1; k <= 1; k++)
        l.box(
          k * w * 0.29,
          y + 0.06,
          side * (d * 0.5 + 0.16),
          w * 0.196,
          1.29,
          0.094,
          (kind + j + k) % 3 === 0 ? 0x755038 : 0xe9a458
        )
    }
  }
  roof(f, null, h, w * 0.5 + 1.14, d * 0.5 + 1.22, 2.24, w * 0.33, 0, kind % 2 ? 0x54595f : 0x454e52)
  if (h > 5) roof(f, null, 3.21, w * 0.5 + 0.81, d * 0.5 + 0.81, 1.2, w * 0.35, 0)
}

export function town(scene, world) {
  const boards = plaques(scene, world),
    spots = [],
    plots = [],
    rng = random(726)
  const make = () => new Frame(new Batch())
  const main = make(),
    lamp = make()
  const add = (f, l, x, z, yaw, w, d, h, i, details = false) => {
    plots.push([x, z, (yaw ? d : w) * 0.5, (yaw ? w : d) * 0.5])
    const a = f.shift(x, Y + 0.02, z, yaw),
      b = l.shift(x, Y + 0.02, z, yaw)
    if (details) shop(a, b, w, d, h, i, boards, spots)
    else distant(a, b, w, d, h, i)
  }
  boards.add(main, 0, Y + 4.23, 4.968, 2.1, 0.714, 8)
  main.box(0, Y + 3.84, 4.86, 2.2, 0.79, 0.19, 0x562b19)
  for (let side of pair) {
    for (let i = 0; i < 10; i++) {
      const z = 19.5 + i * 10.55
      const x = side * (10.51 + rng() * 0.82)
      add(
        main,
        lamp,
        x,
        z,
        (-side * PI) / 2,
        9.21 + rng() * 0.9,
        7.1 + rng() * 0.62,
        i % 3 === 1 && side < 0 ? 3.39 : 6.04 + rng() * 0.46,
        2 * i + (side === 1 ? 0 : 1),
        i < 7
      )
    }
    for (let j = -1; j <= 1; j++)
      add(
        main,
        lamp,
        side * (20.9 + rng()),
        j * 10,
        (-side * PI) / 2,
        9.56,
        8.1,
        5.95 + rng() * 0.55,
        j + 3 + (side === 1 ? 2 : 0),
        true
      )
    for (let k = 0; k < 3; k++)
      add(main, lamp, side * (5.6 + k * 10.4), -20.8, 0, 9.3, 8.24, k === 0 ? 6.38 : 5.73, 3 + k, true)
    for (let j = 0; j < 9; j++) {
      const z = 15 + j * 8.6
      const x = side * (5.46 + 0.08 * (j % 2))
      const f = main.shift(x, Y + 0.04, z),
        l = lamp.shift(x, Y + 0.04, z)
      f.box(0, 0, 0, 0.56, 0.19, 0.56, 0x928372)
      f.box(0, 0.19, 0, 0.46, 0.64, 0.46, wood)
      l.box(0, 0.22, 0, 0.49, 0.51, 0.49, 0xffcc78)
      for (let a of pair) for (let b of pair) f.box(a * 0.237, 0.16, b * 0.237, 0.055, 0.69, 0.055, wood)
      f.box(0, 0.743, 0, 0.61, 0.084, 0.61, wood)
      f.box(0, 0.827, 0, 0.48, 0.056, 0.48, 0x564242)
      spots.push([x, Y + 0.54, z, 1, 0.52, 0.12, 2.4])
    }
  }
  // Rear courtyards and an avenue of short posts framing the path to the lake.
  for (let s of pair) {
    for (let i = 0; i < 7; i++) {
      const x = s * 4.14,
        z = -32 - i * 9.6
      main.post(x, Y, z, 0.3, 0.26, 0xbab39a)
      main.post(x, Y + 0.26, z, 0.102, 2.72, wood)
      main.box(x, Y + 2.88, z, 0.23, 0.13, 1.41, wood)
      for (let k of pair) {
        lantern(main, lamp, x, Y + 2.16, z + k * 0.57, 0.87, i % 3 === 0)
        spots.push([x, Y + 2.42, z + k * 0.66, 1, 0.46, 0.04, 3.37])
      }
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 3.4
    const f = main.shift(x, Y + 0.031, -14.6),
      l = lamp.shift(x, Y + 0.031, -14.6)
    f.post(0, 0, 0, 0.079, 3.8, wood)
    f.box(0, 3.6, 0, 3.53, 0.1, 0.12, wood)
    for (let t of [-0.77, 0.77]) lantern(f, l, t, 2.87, 0, 0.86, true)
  }
  flags(scene, world, main)
  main.b.add(world)
  lamp.b.add(world, 'LAMP', false)
  boards.draw()
  halos(scene, world, spots)

  // Small courtyards and independent guesthouse rows set back from the main street.
  for (let az = -390; az < 265; az += 90) {
    const a = make(),
      b = make()
    for (let z = az; z < az + 82; z += 17.6) {
      for (let x = -59; x < 206; x += 18.5) {
        if (
          (Math.abs(x) < 23 && z > -124 && z < 138) ||
          (x < -15 && z < -95) ||
          (x > 21 && x < 65 && z < -102 && z > -190)
        )
          continue
        if ((x > 125 && z > -35) || (x > 88 && z > 96) || (x < -28 && z > 100)) continue
        if ((Math.abs(z + 35) < 6 && x < 47) || (x > 48 && x < 70 && z > -70) || rng() < 0.24) continue
        const X = x + rng() * 3,
          Z = z + rng() * 3
        if (nearRoad(X, Z, 8.2) || wet(X, Z)) continue
        if ([-1, 0, 1].some((s) => [-1, 0, 1].some((t) => wet(X + s * 8, Z + t * 8)))) continue
        if (plots.some(([px, pz, w, d]) => Math.abs(px - X) < w + 7 && Math.abs(pz - Z) < d + 7)) continue
        add(
          a,
          b,
          X,
          Z,
          rng() < 0.5 ? PI / 2 : 0,
          10.3 + rng() * 4.4,
          7.8 + rng() * 3.6,
          rng() < 0.52 ? 3.5 : 5.9,
          Math.floor(rng() * 9)
        )
      }
    }
    a.b.add(world)
    b.b.add(world, 'LAMP', false)
  }
  return plots
}
