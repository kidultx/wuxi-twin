import { walkCurve } from './route.js'
import { random, TAU, cos, sin } from '../../../shared/math.js'
import { oldPath, walkway, hanbi, zhiyu } from './garden.js'
import { pond } from './landscape.js'
import plan from '../assets/plan.json' with { type: 'json' }

// Background is static. The shared panel paints the route, live pose and compass.
const center = [-5, -5]
const span = 132

const trail = walkCurve.getSpacedPoints(120).map((p) => [p.x, p.z])

function paint(ctx, xy) {
  const rng = random(7643)
  const k = 320 / span
  const paper = '#f6f2e4',
    ink = '#25423b'
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'

  function trace(points, closed = false) {
    ctx.beginPath()
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    if (closed) ctx.closePath()
  }
  const pixels = (coords) => coords.map(([x, z]) => xy(x, z))
  function stroke(color, w) {
    ctx.strokeStyle = color
    ctx.lineWidth = w
    ctx.stroke()
  }
  function fill(color) {
    ctx.fillStyle = color
    ctx.fill()
  }
  function line(points, color, width) {
    trace(points)
    stroke(color, width)
  }
  function disk(x, y, r, color) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    fill(color)
  }
  function wash(x, z, w, h, tint) {
    const [u, v] = xy(x, z)
    ctx.save()
    ctx.translate(u, v)
    ctx.scale(w * k, h * k)
    const gradient = ctx.createRadialGradient(0, 0, 0.03, 0, 0, 1)
    gradient.addColorStop(0, tint)
    gradient.addColorStop(1, tint.slice(0, 7) + '00')
    disk(0, 0, 1, gradient)
    ctx.restore()
  }

  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 320, 200)
  trace(pixels(plan.boundary), true)
  fill('#eee9d7')
  wash(-25, 1, 29, 37, '#a9b88db8')
  wash(26, 2, 20, 30, '#d0c99988')
  wash(-60, -32, 26, 49, '#c6d1b2aa')
  wash(-52, 34, 36, 32, '#c6d1b2a7')
  wash(58, 32, 27, 40, '#c0cdb5bc')
  wash(4, -30, 14, 25, '#c0cc95b0')

  // Low contours mark the ridge on the west side of the pond.
  for (const [x, z, rx, rz] of [
    [-25, -4, 16, 16],
    [-15, 11, 8, 11],
    [-59, 23, 11, 16]
  ]) {
    for (const t of [1, 0.76, 0.52, 0.29]) {
      const loop = Array.from({ length: 67 }, (_, i) => {
        const a = (i * TAU) / 67
        const r = t * (1 + 0.085 * sin(5 * a) + 0.041 * sin(9 * a) + 0.16 * cos(3 * a))
        return xy(x + rx * r * cos(a), z + rz * r * sin(a))
      })
      trace(loop, true)
      fill('#8c987412')
      stroke('#817e535c', 0.59)
    }
  }
  for (let j = 0; j < 1350; j++) disk(320 * rng(), 200 * rng(), 0.12 + 0.38 * rng(), '#98753b19')

  // A light margin outside the garden walls keeps the compass clear.
  for (const wall of [
    [...plan.boundary, plan.boundary[0]],
    [
      [38, 16],
      [39, 58]
    ],
    [
      [-28, 28],
      [-8, 26]
    ]
  ]) {
    trace(pixels(wall))
    stroke('#e0d8bf', 3.2)
    stroke('#777965', 1.72)
    stroke('#f3eedf', 0.57)
  }
  const paths = [
    plan.path.slice(1, 11),
    [[14.92, 22.23], ...plan.path.slice(21, 37)],
    [
      [-33.25, -23],
      [-31.18, -26.8],
      [-30.57, -32.4]
    ],
    oldPath.slice(0, 3),
    oldPath.slice(3),
    [
      [3.68, -25.07],
      [10.4, -20.97],
      [15.55, -17.67],
      [18.264, -8.21],
      [18.61, 5.26],
      [19.31, 11.12],
      [22.2, 21.23]
    ],
    [
      [17.03, 6.51],
      [23.22, 5.47],
      [26.83, 7.844],
      [27.451, 11.827]
    ]
  ]
  for (const [color, width] of [
    ['#c5b89c', 5.4],
    ['#fff9e9', 4.3]
  ])
    for (const p of paths) line(pixels(p), color, width)

  // Pencil bank, pale shallows and ripples clipped to the mapped pool.
  trace(pixels(pond), true)
  stroke('#b0ac8a', 4.5)
  fill('#8ac9c3')
  stroke('#4c8a80', 1.45)
  ctx.save()
  ctx.clip()
  wash(3, 7, 13, 18, '#b6e0d3cb')
  wash(-11, -25, 21, 12, '#559e9a9b')
  trace(pixels(pond), true)
  stroke('#f7f4d96b', 5.3)
  for (let j = 0; j < 54; j++) {
    const [u, v] = xy(-28 + 44 * rng(), -37 + 58 * rng())
    const w = 3 + 9 * rng()
    line(
      [
        [u, v],
        [u + w, v]
      ],
      '#ffffeed4',
      0.6
    )
    line(
      [
        [u + w * 0.38, v + 1.65],
        [u + w * 0.79, v + 1.65]
      ],
      '#ffffff9c',
      0.45
    )
  }
  ctx.restore()

  function rocks(x, z, n, r) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.399
      const [u, v] = xy(x + r * cos(a) * rng(), z + r * sin(a) * rng())
      const w = 2.6 + rng() * 4.9
      const hull = Array.from({ length: 6 }, (_, j) => {
        const b = a + (j * TAU) / 6,
          d = w * (0.66 + 0.32 * rng())
        return [u + d * cos(b), v + d * sin(b) * 0.84]
      })
      trace(hull, true)
      fill('#b3a98d')
      stroke('#766e59', 0.58)
      trace(
        hull.map(([p, q]) => [u + (p - u) * 0.76 - 1, v + (q - v) * 0.72 - 0.97]),
        true
      )
      fill('#e1d8bf')
      line(
        [
          [u - w * 0.26, v + w * 0.15],
          [u, v - w * 0.19],
          [u + w * 0.32, v - w * 0.25]
        ],
        '#776f5373',
        0.68
      )
    }
  }
  for (const spec of [
    [-19, -3, 12, 9],
    [-29, -9, 10, 7],
    [-10, 10, 9, 6],
    [-7, -8, 4, 2.8],
    [1, -28, 3, 1.5],
    [11, 19, 3, 1.8]
  ])
    rocks(...spec)

  const greens = ['#84a28a', '#69917a', '#56856f', '#90a779', '#9fb894']
  function crown(x, z, r, color) {
    const [u, v] = xy(x, z)
    const w = k * r
    const lobes = 7 + Math.floor(rng() * 4)
    const cluster = Array.from({ length: lobes }, (_, j) => {
      const a = (j * TAU) / lobes,
        d = w * (0.63 + rng() * 0.32)
      return [cos(a) * d, sin(a) * d]
    })
    const outline = (a, b, s) => {
      ctx.beginPath()
      cluster.forEach(([dx, dy], i) => {
        const [p, q] = cluster[(i + 1) % lobes]
        if (!i) ctx.moveTo(a + s * dx, b + s * dy)
        ctx.quadraticCurveTo(a + (dx + p) * s * 0.71, b + (dy + q) * s * 0.71, a + p * s, b + q * s)
      })
      ctx.closePath()
    }
    outline(u + 0.65, v + 1.52, 1.06)
    fill('#45593936')
    outline(u, v, 1)
    fill(color)
    stroke('#455c4387', 0.5)
    outline(u - w * 0.16, v - w * 0.15, 0.72)
    fill('#ffffcf29')
    for (const [ix, iy] of [
      [-0.3, -0.29],
      [-0.13, 0.17],
      [0.22, -0.3]
    ]) {
      outline(u + w * ix, v + w * iy, 0.31)
      fill('#e4efaa27')
    }
    for (let j = 0; j < 6; j++) {
      const [dx, dy] = cluster[j]
      disk(u + dx * 0.69, v + dy * 0.69, 0.13 + w * 0.048, j < 4 ? '#233f355c' : '#fbfce181')
    }
  }
  function grove(x, z, r, n) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.399
      const d = r * Math.sqrt(1 - i / n)
      crown(x + d * cos(a), z + 0.85 * d * sin(a), 1.87 + 2.18 * rng(), greens[Math.floor(5 * rng())])
    }
  }
  for (const group of [
    [-54, -31, 10, 9],
    [-51, -4, 7, 7],
    [-47, 15, 11, 9],
    [-28, 20, 9, 6],
    [-8, 25, 6, 5],
    [-25, -13, 7, 6],
    [-32, 4, 7, 7],
    [-15, 6, 5, 4],
    [-28, -42, 6, 6],
    [-25, -24, 4.2, 4],
    [13, -18, 5, 4],
    [23, 2, 6, 5],
    [33, 24, 6, 5],
    [45, 21, 8, 6],
    [52, 10, 5, 3]
  ])
    grove(...group)
  for (const [x, z, r, c] of [
    [4, -20, 3.7, '#c76443'],
    [8, -15, 3.5, '#d57942'],
    [13, 1, 3.8, '#dbac4a'],
    [16, 11, 3.9, '#c46342'],
    [12, 20, 3.6, '#c65d3f'],
    [-1, 20, 4.5, '#dcaa49'],
    [-10, 8, 3.7, '#d5a451'],
    [-24, -23, 3.9, '#b66142'],
    [-18, -36, 3.4, '#dcb753'],
    [-7, -11, 3.8, '#507b63'],
    [-17, -14, 4, '#477862']
  ])
    crown(x, z, r, c)

  // The roof ridges follow the same local rotations as the 3D models.
  const dark = '#434b49'
  function roof([x, z, yaw], w, d, sides = 4) {
    ctx.save()
    ctx.translate(...xy(x, z))
    ctx.rotate(-yaw)
    const a = w * k * 0.5,
      b = d * k * 0.5
    const corners =
      sides === 4
        ? [
            [-a, -b],
            [a, -b],
            [a, b],
            [-a, b]
          ]
        : Array.from({ length: 6 }, (_, i) => [a * cos((i * TAU) / 6), b * sin((i * TAU) / 6)])
    const ridge = sides === 4 ? Math.max(0, a - b * 0.82) : 0
    trace(
      corners.map(([u, v]) => [u + 1, v + 1.62]),
      true
    )
    fill('#2e413855')
    trace(corners, true)
    stroke('#fff5db', 2.75)
    for (let i = 0; i < sides; i++) {
      const p = corners[i],
        q = corners[(i + 1) % sides]
      trace([p, q, [Math.sign(q[0]) * ridge, 0], [Math.sign(p[0]) * ridge, 0]], true)
      fill(['#697473', '#394340', '#485451', '#87908b'][i % 4])
      stroke(dark, 0.61)
      line([p, [Math.sign(p[0]) * ridge, 0]], '#efe8cc94', 0.57)
    }
    // Roll-tile highlights and ridge caps stay visible when downsampled.
    ctx.save()
    trace(corners, true)
    ctx.clip()
    if (sides === 4) {
      for (let i = -a + 1; i < a; i += 1.37) {
        line(
          [
            [i, -b],
            [i, 0],
            [i, b]
          ],
          '#e5e8d623',
          0.32
        )
      }
    }
    ctx.restore()
    line(
      [
        [-ridge, 0],
        [ridge, 0]
      ],
      '#efe8cc',
      0.96
    )
    if (sides === 6) disk(0, 0, 1.33, '#f4ead7')
    for (const [u, v] of corners) disk(u, v, 0.68, '#363e39')
    ctx.restore()
  }
  const north = [
    [-30.7, -32.69],
    [-26.1, -36.13],
    [-16, -38.7],
    [-10.81, -37.44],
    [-5.1, -36.46],
    [1.58, -31.49],
    [3.41, -27.48]
  ]
  for (const arcade of [north, walkway]) {
    trace(pixels(arcade))
    stroke('#fff7df', 9.1)
    stroke(dark, 7.1)
    stroke('#8a938b', 5.1)
    stroke('#545a56', 3.86)
    stroke('#dedac2', 0.73)
  }
  for (const spec of [
    [[...plan.jiashu, 1.034], 13.3, 8.76],
    [[6.65, 24.26, Math.PI], 13.8, 8.9],
    [[-36.78, -37.51, 0.637], 10.35, 7.31],
    [[-32.91, 19.467, -1.924], 11.6, 7.19],
    [[26.12, 17.827, -1.76], 10.41, 8.39],
    [[23.53, 33.26, -1.83], 13.8, 7.61],
    [hanbi, 6.44, 5.93],
    [zhiyu, 7.09, 6.51],
    [[15.02, 6.95, 0.274], 7.13, 7.13, 6]
  ])
    roof(...spec)
  const bridge = pixels(oldPath.slice(2, 4))
  trace(bridge)
  stroke('#705f48', 6.7)
  stroke('#f3e4bd', 4.62)
  for (let i = 0; i <= 7; i++) {
    const [x, y] = bridge[0].map((p, j) => p + ((bridge[1][j] - p) * i) / 7)
    line(
      [
        [x, y - 3.1],
        [x, y + 3.1]
      ],
      '#a38f6e',
      0.62
    )
    for (const s of [-1, 1]) disk(x, y + s * 3, 1.02, '#6d5542')
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  function label(title, x, z, leader, size = 12.5) {
    const [u, v] = xy(x, z)
    if (leader) {
      const [a, b] = xy(...leader)
      const e = u + Math.sign(a - u) * (title.length * size * 0.5 + 1)
      trace([
        [a, b],
        [(a + e) / 2, v],
        [e, v]
      ])
      stroke('#fff8e6', 2.64)
      stroke('#88765a', 0.9)
      disk(a, b, 1.99, '#fff5df')
      disk(a, b, 1.37, '#8f513a')
    }
    ctx.font = 'bold ' + size + 'px "Songti SC", STSong, "Noto Serif SC", serif'
    ctx.strokeStyle = paper
    ctx.lineWidth = 3.78
    ctx.strokeText(title, u, v)
    ctx.fillStyle = ink
    ctx.fillText(title, u, v)
  }
  label('嘉树堂', -55, -23, [-40.2, -23.1])
  label('七星桥', -23, -33.5, [-15.66, -27])
  label('涵碧亭', 11.8, -37.82, [-7.5, -34.32])
  label('知鱼槛', 32, -7.7, [13.42, -6.63])
  label('郁盘亭', 33.8, 5.6, [18.2, 7])
  label('先月榭', -11, 29, [0.58, 25.9])
  label('假山', -26, -1)
  ctx.font = 'bold 13px "Songti SC",STSong,"Noto Serif SC",serif'
  ctx.fillStyle = '#124e51'
  for (const [i, ch] of Array.from('锦汇漪').entries()) ctx.fillText(ch, ...xy(0.87, -3.56 + 6.19 * i))
  ctx.restore()
}

export default { center, span, paint, trail }
