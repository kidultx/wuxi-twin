import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { PI, TAU, cos, sin } from '../../../shared/math.js'
import {
  frame,
  span,
  seat,
  hall,
  yupan,
  wood,
  sill,
  plaster,
  dark,
  tile,
  stone,
  lacquer,
  pavilion,
  sevenStarBridge,
  pagoda
} from './architecture.js'
import map from '../assets/plan.json' with { type: 'json' }

const angle = Math.atan2(1.7, 8.16)
export const zhiyu = [10.187, -6.448, angle - PI / 2],
  hanbi = [-10.61, -33.245, -0.195]
export const walkway = [
  [3.82, -24.31],
  [7.85, -18.74],
  [11.36, -14.68],
  [12.56, -11.2],
  [14.26, -3.04],
  [16.6, 7.08],
  [18.67, 13.79],
  [17.81, 18.16],
  [13.63, 22.48],
  [8.3, 23.45]
]
export const bridge = [-13.28, -25.46, -0.067]
export const tower = map.pagoda.reduce(
  ([a, b], [x, z]) => [a + x / map.pagoda.length, b + z / map.pagoda.length],
  [0, 0]
)
export const oldPath = [
  [-33.55, -25.28],
  [-28.72, -26.36],
  [-24.65, -26.227],
  [-1.871, -24.695],
  [1.59, -24.57],
  walkway[0]
]
const sides = [-1, 1]
function path(b, line, width, y) {
  for (let i = 1; i < line.length; i++) {
    const [f, l] = span(b, line[i - 1], line[i])
    f.cub(0, y - 0.146, 0, l + 0.22, 0.139, width, stone)
    const n = Math.ceil(l / 0.56)
    for (let j = 0; j < n; j++) {
      f.cub(
        l * ((j + 0.5) / n - 0.5),
        y - 0.051,
        0,
        l / n - 0.01,
        0.056,
        width - 0.24,
        j % 4 === 0 ? 0xb5ac9d : 0xaaa799
      )
    }
  }
}

// Circular opening with a true void. Every panel is split into radial
// quadrilaterals so the camera sees through its reveals to the next court.
function aperture(f, x, y, z, r, half, depth, open = false, pattern = 0) {
  const n = pattern === 1 ? 8 : 32
  for (let i = 0; i < n; i++) {
    const radial = (j, t, d) => {
      const a = (TAU * j) / n,
        u = sin(a),
        v = cos(a),
        k = t || half / Math.max(Math.abs(u), Math.abs(v))
      return [x + u * k, y + v * k, z + d]
    }
    for (const s of sides) {
      const w = depth * 0.5 * s
      f.face(radial(i, 0, w), radial(i, r, w), radial(i + 1, r, w), radial(i + 1, 0, w), plaster)
      f.face(
        radial(i, r + 0.078, w * 1.12),
        radial(i, r, w * 1.12),
        radial(i + 1, r, w * 1.12),
        radial(i + 1, r + 0.078, w * 1.12),
        tile
      )
      f.face(radial(i, r, w * 1.12), radial(i, r, 0), radial(i + 1, r, 0), radial(i + 1, r, w * 1.12), dark)
    }
  }
  if (open) return
  if (pattern === 2) {
    for (let i = -2; i <= 2; i++) {
      const u = i * r * 0.36,
        v = Math.sqrt(r * r - u * u)
      for (const s of sides) {
        const p = (t) => [x + (t + u) * 0.7071, y + s * (t - u) * 0.7071, z]
        f.rod(p(-v), p(v), 0.024, wood, 0.024, 5, false)
      }
    }
  } else if (pattern === 1) {
    for (const s of sides)
      for (const a of sides) {
        f.rod([x + s * r, y, z], [x, y + a * r, z], 0.04, tile, 0.04, 6, false)
        f.rod([x + s * r * 0.63, y, z], [x, y + a * r * 0.63, z], 0.024, wood, 0.024, 6, false)
        f.rod([x + s * r * 0.36, y, z], [x, y + a * r * 0.36, z], 0.026, wood, 0.026, 6, false)
        f.rod(
          [x + s * r * 0.183, y + a * r * 0.183, z],
          [x + s * r * 0.63, y + a * r * 0.63, z],
          0.024,
          wood,
          0.024,
          6,
          false
        )
      }
  } else
    for (let i = -3; i <= 3; i++) {
      const u = i * r * 0.242,
        h = Math.sqrt(r * r - u * u)
      f.cub(x + u, y - h, z, 0.033, h * 2, 0.052, wood)
      if (i % 2 !== 0) f.cub(x - h * 0.5 + h * 0.5, y + u, z, h * 2, 0.035, 0.053, wood)
    }
}

function arcade(b, line, lakeside = true) {
  for (let i = 1; i < line.length; i++) {
    const [g, length] = span(b, line[i - 1], line[i])
    const bays = i === 4 ? 3 : Math.max(1, Math.round(length / 2.69))
    const l = length / bays
    const over = i === 1 ? 0.09 : 0.27
    g.cub(0, -0.145, 0, length + 0.431, 1.016, 2.377, 0x82847b)
    g.cub(0, 0.716, 0, length + 0.41, 0.169, 2.446, sill)
    for (let j = 0; j < bays; j++) {
      const x = -length / 2 + l * (j + 0.5)
      const u = x - l / 2
      for (let k = 0; k < 5; k++) {
        const v = u + ((k + 0.5) * l) / 5
        g.cub(v, 0.886, 0, l / 5 - 0.009, 0.039, 2.201, (j + k) % 2 ? 0x9e968a : 0xa39f96)
        g.cub(v, 3.652, 0, 0.071, 0.109, 2.779, wood)
      }
      for (const side of sides) {
        g.rod([u, 0.921, side * 1.011], [u, 3.72, side * 1.011], 0.091, wood, 0.087, 8)
        g.cub(u, 0.914, side * 1.011, 0.203, 0.18, 0.204, stone)
        g.cub(u, 3.42, side * 1.011, 0.35, 0.145, 0.264, wood)
        for (const s of sides)
          g.rod([u, 3.14, side * 1.01], [u + 0.463 * s, 3.579, side * 1.01], 0.034, lacquer, 0.063, 5, false)
      }
      const access = lakeside ? i === 4 && j === 1 : (i === 3 && j === bays - 1) || (i === 4 && j === 0)
      if (!access) {
        if (lakeside) {
          if ((i + j) % 3 === 0) seat(g.turn(0, x), l - 0.166, 0.926, 1.01)
          else {
            g.cub(x, 1.232, 0.867, l - 0.121, 0.105, 0.367, wood)
            g.cub(x, 1.533, 1.013, l, 0.062, 0.071, lacquer)
            for (const s of sides) g.cub(x + l * 0.27 * s, 0.92, 0.941, 0.11, 0.414, 0.197, wood)
          }
        } else {
          for (const h of [1.076, 1.388, 1.677]) g.cub(x, h, 1.018, l, 0.067, 0.082, wood)
          for (const a of [-0.4, -0.2, 0, 0.2, 0.4]) g.cub(x + a * l, 0.905, 1.018, 0.075, 0.851, 0.079, wood)
        }
      } else if (lakeside) g.cub(x, 0.176, 1.36, l - 0.01, 0.762, 1.25, stone)
      if (l > 0.985) {
        const side = -1
        const w = Math.min(l * 0.92, 1.323),
          t = side * 1.071
        g.cub(x, 0.91, t, l + 0.02, 0.642, 0.236, plaster)
        g.cub(x, 1.535 + w, t, l + 0.02, 2.104 - w, 0.236, plaster)
        for (const s of sides)
          g.cub(x + s * (l + w) * 0.25, 1.542, t, (l - w) * 0.5 + 0.014, w, 0.236, plaster)
        aperture(g, x, 1.544 + w * 0.5, t, w * 0.404, w * 0.5, 0.236, false, (i * 2 + j) % 3)
        g.cub(x, 1.467, t, w + 0.14, 0.089, 0.311, stone)
        g.cub(x, 3.13, t, l, 0.074, 0.337, wood)
        g.cub(u, 1, t - side * 0.128, 0.125, 2.631, 0.137, wood)
        g.cub(x, 0.943, t, l, 0.21, 0.285, stone)
      }
    }
    for (const side of sides) {
      g.cub(0, 3.52, side * 1.012, length + over * 2, 0.18, 0.19, wood)
      g.cub(0, 3.58, side * 1.019, length + over * 2, 0.053, 0.205, lacquer)
      const tiles = Math.ceil((length + 2 * over) / 0.092)
      for (let j = 0; j < tiles; j++) {
        const x = (length + 2 * over) * (j / tiles - 0.5),
          p = x + (length + 2 * over) / tiles
        const y = 3.873,
          z = side * 1.488
        const a = (j % 2) * 0.041,
          c = 0.041 - a
        g.face(
          [x, y + a, z],
          [p, y + c, z],
          [p, 4.426 + c, 0],
          [x, 4.426 + a, 0],
          j % 2 ? 0x464a4e : 0x343a40
        )
      }
      g.cub(0, 3.727, side * 1.453, length + 2 * over, 0.166, 0.102, tile)
    }
    g.cub(0, 4.387, 0, length + 2 * over, 0.145, 0.227, tile)
  }
}

function gate(b) {
  const f = frame(b, 2.3, 0, -24.5, 1.39)
  aperture(f, 0, 2.167, 0, 1.401, 1.595, 0.498, true)
  for (const s of sides) {
    f.cub(s * 2.451, 0.685, 0, 1.73, 3.174, 0.408, plaster)
    f.cub(s * 2.441, 0.657, 0, 1.765, 0.296, 0.483, stone)
  }
  f.cub(0, 3.742, 0, 6.663, 0.651, 0.409, plaster)
  f.cub(0, 4.356, 0, 6.929, 0.157, 0.732, tile)
  f.cub(0, 4.494, 0, 6.87, 0.12, 0.346, 0x555b60)
  f.cub(0, 3.824, -0.232, 1.423, 0.453, 0.113, 0x908678)
  f.cub(0, 3.812, 0.232, 1.416, 0.463, 0.121, 0x908678)
  f.cub(0, 0.693, 0, 3.242, 0.152, 1.015, sill)
  f.cub(0, 0.685, -1.53, 3.246, 0.148, 2.147, 0xa29988)
}

// Lettering remains an overlay in the browser; the individual GLBs do not
// depend on system fonts or a texture server.
function plaques(scene, world) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 2048
  const ctx = canvas.getContext('2d')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const atlas = new T.CanvasTexture(canvas)
  atlas.anisotropy = 4
  atlas.colorSpace = T.SRGBColorSpace
  const b = new Batch()
  function title(name, [x, z, yaw], y, w, h, d, i, bright = false) {
    const f = frame(b, x, y, z, yaw)
    ctx.fillStyle = bright ? '#d5bf94' : '#33251e'
    ctx.fillRect(0, i * 256, 1024, 256)
    ctx.fillStyle = bright ? '#392719' : '#efcb80'
    ctx.font = 'bold 194px STKaiti, KaiTi, "Noto Serif SC", serif'
    Array.from(name).forEach((ch, k) =>
      ctx.fillText(ch, 512 + 258 * ((name.length - 1) * 0.5 - k), i * 256 + 133)
    )
    const j = b.p.length / 3
    for (const [a, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1]
    ])
      b.point(
        f.p((a - 0.5) * w, (v - 0.5) * h, d),
        0xffffff,
        1,
        0.005 + a * 0.99,
        1 - (i + 0.99 - v * 0.98) * 0.125
      )
    b.idx.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  title('知魚檻', zhiyu, 3.759, 1.526, 0.345, 2.109, 0, true)
  title('涵碧亭', hanbi, 3.481, 1.526, 0.345, 1.819, 1, true)
  title('先月榭', [6.65, 24.26, PI], 4.384, 2.03, 0.49, 3.76, 2)
  title('嘉樹堂', [-35.46, -22.8, 1.034], 4.442, 2.1, 0.492, 3.66, 3)
  title('清響', [2.3, -24.5, 1.39 - PI], 4.049, 1.234, 0.38, 0.294, 4, true)
  title('寄暢園', [2.3, -24.5, 1.39], 4.049, 1.236, 0.38, 0.302, 5, true)
  title('郁盤', [15.02, 6.95, 0.274 - PI / 3], 3.781, 1.109, 0.328, 2.253, 6)
  const o = new T.Mesh(b.build(), world.material('SIGN', atlas))
  scene.add(o)
}

export function buildCourts(scene, world) {
  const b = new Batch(),
    pathing = new Batch()
  function place(batch, [x, z, a], y = 0) {
    const model = batch.add(world)
    model.position.set(x, y, z)
    model.rotation.y = a
  }
  place(pavilion(), zhiyu)
  place(pavilion(true), hanbi)
  place(sevenStarBridge(), bridge)
  place(pagoda(), [tower[0], tower[1], -0.31], 72.3)
  path(pathing, oldPath.slice(0, 3), 2.72, 0.779)
  path(pathing, oldPath.slice(3), 2.62, 0.817)
  for (const [x, z] of [oldPath[2], oldPath[3]]) {
    const f = frame(b, x, 0, z, bridge[2])
    f.cub(0, -0.116, 0, 0.434, 0.871, 2.119, stone)
  }
  path(pathing, map.path.slice(1, 11), 2.36, 0.747)
  path(pathing, [[14.92, 22.23], ...map.path.slice(21, 37)], 2.463, 0.749)
  path(
    pathing,
    [
      [-33.25, -23.0],
      [-31.18, -26.8],
      [-30.57, -32.4]
    ],
    3.86,
    0.779
  )
  pathing.block(3.19, 0.217, -24.833, 5.341, 0.621, 4.199, -0.25, sill)
  arcade(b, [...walkway.slice(0, 5), [14.43, 4.89]])
  arcade(b, [[15.61, 9.01], ...walkway.slice(6)])
  arcade(b, [
    [-30.7, -32.69],
    [-26.1, -36.13],
    [-16, -38.7],
    [-10.81, -37.44],
    [-5.1, -36.46],
    [1.58, -31.49],
    [3.41, -27.48]
  ])
  // Short landing to the north portal of Hanbi Pavilion.
  const pier = frame(b, hanbi[0], 0, hanbi[1], hanbi[2])
  pier.cub(0, 0.619, -2.931, 2.053, 0.3, 2.577, sill)
  for (const s of sides) {
    pier.cub(s * 0.952, 0.918, -2.765, 0.104, 0.848, 0.113, wood)
    for (const h of [1.076, 1.385, 1.677]) pier.cub(s * 0.951, h, -2.641, 0.084, 0.068, 2.04, wood)
  }
  gate(b)
  // Fragments of paving visible through the floral screen wall.
  path(
    pathing,
    [
      [3.68, -25.07],
      [10.4, -20.97],
      [15.55, -17.67],
      [18.264, -8.21],
      [18.61, 5.26],
      [19.313, 11.12],
      [22.1, 15.83],
      [22.2, 21.23]
    ],
    2.2,
    0.718
  )
  path(
    pathing,
    [
      [17.03, 6.51],
      [23.22, 5.47],
      [26.83, 7.844],
      [27.451, 11.827]
    ],
    1.97,
    0.714
  )
  yupan(frame(b, 15.02, 0, 6.95, 0.274))
  hall(frame(b, map.jiashu[0], 0, map.jiashu[1], 1.034), 11.4, 6.93, 0.91, 3.86)
  hall(frame(b, 6.65, 0, 24.26, PI), 11.8, 7.04, 0.926, 3.817)
  hall(frame(b, 26.12, 0, 17.827, -1.76), 8.43, 6.54, 0.923, 3.31, true)
  hall(frame(b, -36.78, 0, -37.51, 0.637), 8.36, 5.465, 0.841, 3.613)
  hall(frame(b, 23.533, 0, 33.266, -1.83), 11.81, 5.77, 0.98, 3.843)
  hall(frame(b, -19.015, 0, 45.324, -0.05), 13.16, 6.674, 0.937, 3.993)
  hall(frame(b, -32.91, 0, 19.467, -1.924), 9.64, 5.37, 0.965, 3.651)
  for (const [x, z] of [
    [-35.46, -22.8],
    [6.65, 24.26],
    [26.12, 17.827]
  ]) {
    b.block(x, 0.2, z, 9.2, 0.51, 9.43, 0, 0x948875)
  }
  // Enclosure and whitewashed courtyard partitions.
  for (const line of [
    [...map.boundary, map.boundary[0]],
    [
      [38, 16],
      [39, 58],
      [-38, 60]
    ],
    [
      [-28, 28],
      [-8, 26]
    ],
    [
      [15, 35],
      [13, 48],
      [39, 51]
    ]
  ]) {
    for (let i = 1; i < line.length; i++) {
      const [f, l] = span(b, line[i - 1], line[i])
      f.cub(0, 0.49, 0, l + 0.04, 3.579, 0.392, plaster)
      f.cub(0, 4, 0, l + 0.27, 0.24, 0.654, tile)
      f.cub(0, 0.37, 0, l + 0.09, 0.73, 0.458, stone)
    }
  }
  pathing.add(world)
  b.add(world)
  plaques(scene, world)
}
