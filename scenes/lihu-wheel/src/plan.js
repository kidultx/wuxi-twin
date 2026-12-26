// North-up plan and south-side elevation of the Star of Taihu.
import shore from '../assets/shore.json' with { type: 'json' }
import { CABIN_DROP, HUB, R, COUNT } from './wheel.js'
import { TAU, PI, sin, cos, random } from '../../../shared/math.js'

const center = [300, 194],
  span = 1480
const paper = '#f6f2e4',
  lake = '#8ac9c3',
  ink = '#224e45',
  grey = '#786f5f',
  red = '#b4452e'
const serif = '"Songti SC","STSong","SimSun",serif'
const sans = '"PingFang SC","Microsoft YaHei",sans-serif'

function fill(ctx, color) {
  ctx.fillStyle = color
  ctx.fill()
}
function stroke(ctx, color, width) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}
function line(ctx, color, width, ...coords) {
  ctx.beginPath()
  ctx.moveTo(...coords[0])
  for (const p of coords.slice(1)) ctx.lineTo(...p)
  stroke(ctx, color, width)
}
function polygon(ctx, color, ...coords) {
  ctx.beginPath()
  ctx.moveTo(...coords[0])
  for (const p of coords.slice(1)) ctx.lineTo(...p)
  ctx.closePath()
  fill(ctx, color)
}
function circle(ctx, x, y, r, color, edge, width = 1) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  if (color) fill(ctx, color)
  if (edge) stroke(ctx, edge, width)
}
function text(ctx, word, x, y, size, color = ink, halo = null, font = serif) {
  ctx.font = '600 ' + size + 'px ' + font
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  if (halo) {
    ctx.lineWidth = 3.7
    ctx.strokeStyle = halo
    ctx.strokeText(word, x, y)
  }
  ctx.fillStyle = color
  ctx.fillText(word, x, y)
}
function water(ctx, top) {
  const grad = ctx.createLinearGradient(0, top, 0, 200)
  grad.addColorStop(0, '#a6d7c9')
  grad.addColorStop(0.71, lake)
  grad.addColorStop(1, '#82bdb5')
  ctx.fillStyle = grad
  ctx.fillRect(0, top, 320, 200 - top)
  const rand = random(249)
  for (let i = 0; i < 160; i++) {
    const x = rand() * 320,
      y = top + rand() * (200 - top)
    line(ctx, i % 4 ? '#fcfaf248' : '#49787529', 0.62, [x, y], [x + rand() * 10 + 1, y])
  }
}

function shorelines(ctx, xy) {
  const land = new Path2D()
  for (const block of shore.patches)
    for (const ring of block) {
      land.moveTo(...xy(...ring[0]))
      for (let i = 1; i < ring.length; i++) land.lineTo(...xy(...ring[i]))
      land.closePath()
    }
  for (const [tone, width] of [
    ['#a8d7ca88', 9],
    ['#e4ecceaa', 4],
    ['#739689', 1.6]
  ]) {
    ctx.lineWidth = width
    ctx.strokeStyle = tone
    ctx.stroke(land)
  }
  ctx.fillStyle = paper
  ctx.fill(land, 'evenodd')
  ctx.save()
  ctx.clip(land, 'evenodd')
  ctx.strokeStyle = '#c0d5ac'
  ctx.lineWidth = 14
  ctx.stroke(land)
  ctx.fillStyle = '#dde4c9'
  ctx.fillRect(0, 0, 320, 40)
  const rand = random(336)
  for (let i = 0; i < 155; i++) {
    const x = rand() * 320,
      y = rand() * (x < 46 ? 133 : 74)
    const r = 1.9 + rand() * 5
    circle(ctx, x, y, r, rand() > 0.44 ? '#a7bc8990' : '#92ae8391')
    circle(ctx, x + 0.64, y - 0.87, r * 0.74, '#cadba990')
  }
  for (const [wide, points] of shore.roads) {
    if (!points.some(([x, z]) => x > -500 && x < 1100 && z > -320 && z < 685)) continue
    const path = points.map((p) => xy(...p))
    line(ctx, '#baa987c0', Math.max(wide * 0.24, 1.14) + 0.7, ...path)
    line(ctx, '#fff9e8', Math.max(wide * 0.24, 1.14), ...path)
  }
  for (const [x, z, w, d, yaw] of shore.buildings) {
    if (x > 1080 || x < -480 || z < -317 || z > 678) continue
    ctx.save()
    ctx.translate(...xy(x, z))
    ctx.rotate(-yaw)
    ctx.fillStyle = '#978c78a0'
    ctx.fillRect((-w * 150) / span, (-d * 150) / span, (w * 300) / span, (d * 300) / span)
    ctx.restore()
  }
  ctx.restore()
}

function bridge(ctx, xy) {
  const [x, z] = xy(642, -56),
    [u, v] = xy(879, 656)
  const length = Math.hypot(u - x, v - z)
  ctx.save()
  ctx.translate(x, z)
  ctx.rotate(Math.atan2(v - z, u - x))
  line(ctx, '#53767566', 9, [2, -0.7], [length + 1, -0.7])
  line(ctx, '#776d56', 7.6, [0, 0], [length, 0])
  line(ctx, '#f8f0d8', 6.1, [0, 0], [length, 0])
  for (const sign of [-1, 1]) {
    line(ctx, '#bf9050', 0.66, [0, sign * 1.92], [length, sign * 1.92])
    for (let t = 0.11; t < 0.9; t += 0.06)
      line(ctx, '#665b4d', 1.12, [t * length, sign * 2.73], [t * length, sign * 3.7])
    const y = sign * 3.3
    line(
      ctx,
      ink,
      1,
      [length * 0.378, y],
      [length * 0.433, sign * 6],
      [length * 0.567, sign * 6],
      [length * 0.622, y]
    )
    for (let t = 0.435; t < 0.59; t += 0.13) circle(ctx, t * length, sign * 5.67, 1.46, ink)
  }
  ctx.setLineDash([3.5, 2.8])
  line(ctx, '#aa9978', 0.56, [0, 0], [length, 0])
  ctx.setLineDash([])
  text(ctx, '蠡湖大桥', length * 0.49, 16, 13, ink, '#b6ded0')
  ctx.restore()
}

function miniWheel(ctx, x, y) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-0.14)
  circle(ctx, 0, -16, 14.6, '#f8f1daed', paper, 3.2)
  for (let i = 0; i < 20; i++) {
    const a = (TAU * i) / 20
    line(ctx, '#638579', 0.63, [0, -16], [13.73 * sin(a), -16 + 13.73 * cos(a)])
    circle(ctx, 14.48 * sin(a), -16 + 14.48 * cos(a), 1.12, i % 4 === 0 ? '#b7753e' : ink)
  }
  circle(ctx, 0, -16, 12.87, null, ink, 0.8)
  circle(ctx, 0, -16, 8.27, null, '#73958b', 0.67)
  ctx.restore()
  line(ctx, ink, 1.75, [x - 6.8, y], [x - 2.18, y - 15.96], [x + 4.2, y])
  line(ctx, ink, 1.48, [x - 8, y], [x + 7, y])
  circle(ctx, x - 2.18, y - 15.96, 2.2, ink, paper, 0.71)
}

function sail(ctx, x, y, k) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k, k)
  polygon(ctx, '#4f8d8475', [-6, 4], [7, 4], [1, 7])
  polygon(ctx, ink, [-7.5, 1.4], [7, 1.4], [4, 4.4], [-4, 4.4])
  line(ctx, grey, 0.77, [0, -11], [0, 1])
  polygon(ctx, '#fff9e7', [-0.6, -10], [-6.5, 0.3], [-0.6, 0.3])
  polygon(ctx, '#e9d3a3', [0.8, -8], [5, 0.3], [0.8, 0.3])
  line(ctx, '#ffffffad', 0.65, [-9, 5.7], [3, 5.7])
  ctx.restore()
}

function paint(ctx, xy) {
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  water(ctx, 0)
  shorelines(ctx, xy)
  bridge(ctx, xy)
  const track = [
    [-77, -48],
    [-86, -14],
    [-119, 26],
    [-151, 77],
    [-188, 81]
  ].map((p) => xy(...p))
  line(ctx, '#806e59', 2.62, ...track)
  line(ctx, '#f5e4b8', 1.4, ...track)
  const [x, y] = xy(0, 0)
  line(ctx, '#8c8068', 3.7, xy(4, -34), [x, y])
  line(ctx, paper, 2.45, xy(4, -34), [x, y])
  ctx.beginPath()
  ctx.ellipse(x, y, 7.8, 3.49, 0.35, 0, TAU)
  fill(ctx, '#f3e6c4')
  stroke(ctx, ink, 1.07)
  miniWheel(ctx, x, y)
  text(ctx, '太湖之星', x + 37, y - 43, 13, ink, paper)
  text(ctx, '蠡 园', 26, 35, 13, ink, paper)
  text(ctx, '蠡湖公园', 195, 29, 13, ink, paper)
  text(ctx, '蠡　湖', 155, 127, 14, '#316e6c')
  sail(ctx, 199, 146, 0.79)
  sail(ctx, 213, 137, 1.04)
  ctx.restore()
}

function landscape(ctx, base) {
  ctx.beginPath()
  ctx.moveTo(0, 129)
  ctx.bezierCurveTo(21, 123, 24, 136, 39, 136)
  ctx.bezierCurveTo(58, 136, 79, 151, 99, 150)
  ctx.bezierCurveTo(122, 150, 132, 144, 154, 146)
  ctx.bezierCurveTo(173, 144, 184, 137, 210, 144)
  ctx.bezierCurveTo(251, 156, 293, 149, 320, 137)
  ctx.lineTo(320, base)
  ctx.lineTo(0, base)
  fill(ctx, '#e1e5cd')
  const rand = random(842)
  for (let i = 0; i < 39; i++) {
    const x = i * 8.64,
      h = 7 + rand() * 12 + (x < 38 || x > 270 ? rand() * 24 : 0)
    ctx.fillStyle = i % 2 ? '#afc4b5' : '#c4cebb'
    ctx.fillRect(x, base - h, 5 + rand() * 4, h)
    ctx.fillRect(x + 1.38, base - h - 1.33, 3.17, 3.8)
  }
  for (let i = 0; i < 97; i++)
    circle(ctx, rand() * 320, base - 3 - rand() * 4, 3.2 + rand() * 4, i % 3 ? '#92aa88' : '#749788')
  water(ctx, base)
  line(ctx, '#719889', 0.91, [0, base], [320, base])
}

function cabin(ctx, x, y) {
  ctx.save()
  ctx.translate(x, y)
  circle(ctx, 0, 0, 10.85, red, paper, 1.68)
  polygon(ctx, paper, [-6, -2], [-4.5, -4.5], [-2, -4.5], [0, -6.74], [2, -4.5], [4.5, -4.5], [6, -2])
  polygon(ctx, paper, [-5.46, -1.23], [5.46, -1.23], [5.08, 3.44], [3.84, 5.44], [-3.84, 5.44], [-5.08, 3.44])
  ctx.fillStyle = red
  ctx.fillRect(-4.08, -0.34, 3.47, 3.19)
  ctx.fillRect(0.61, -0.34, 3.47, 3.19)
  ctx.restore()
}

function ridePaint(ctx, t) {
  const scale = 1.432,
    base = 179.36,
    x = 97,
    y = base - HUB * scale,
    r = R * scale
  const angle = TAU * t
  // Match the web camera, 1.246 metres below cabin 01's suspension pin.
  const eye = HUB - R * cos(angle) - CABIN_DROP
  const px = x + r * sin(angle),
    py = base - scale * eye
  ctx.save()
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 320, 200)
  landscape(ctx, base)
  for (const distance of [15, 30, 45, 60, 72.5, 75.25])
    circle(ctx, x, y, distance, null, distance > 70 ? ink : '#95aa9a', distance > 70 ? 1 : 0.55)
  const pos = (theta, radius) => [x + radius * sin(theta), y + radius * cos(theta)]
  const colors = ['#977d4e', '#568781', '#a08a69', '#6188a0']
  for (let i = 0; i < COUNT; i++) {
    const a = angle + (TAU * i) / COUNT
    if (i % 2 === 0) {
      for (const side of [-1, 1]) line(ctx, '#75928b', 0.47, [x, y], pos(a + side * 0.015, 72.5))
    }
    line(ctx, '#607b75', 0.57, pos(a - 0.048, 72.48), pos(a, 75.14), pos(a + 0.048, 72.48))
    const [u, v] = pos(a, r)
    ctx.fillStyle = colors[Math.floor(i / 8) % 4]
    ctx.fillRect(u - 1.68, v - 0.16, 3.36, 3.24)
  }
  line(ctx, ink, 2.33, [x - 24, base - 3], [x, y], [x + 24, base - 3])
  line(ctx, ink, 1.96, [x, y], [x, base - 5])
  for (const h of [16, 32, 48, 64]) {
    const w = h * 0.282
    line(ctx, ink, 1.02, [x - w, y + h], [x + w, y + h])
    line(
      ctx,
      '#59776a',
      0.82,
      [x - w, y + h],
      [x + w + 4.2, y + h + 15],
      [x - w - 4.2, y + h + 15],
      [x + w, y + h]
    )
  }
  circle(ctx, x, y, 5.5, paper, ink, 1.42)
  circle(ctx, x, y, 2.97, ink)
  ctx.fillStyle = '#376b64'
  ctx.fillRect(x - 33, base - 3.48, 66, 3.51)
  ctx.fillRect(x - 13, base - 10.2, 26, 7.15)
  line(ctx, '#779d8c', 2, [x - 16, base - 10.53], [x + 16, base - 10.53])
  text(ctx, '站台', x, 190, 12, ink, '#bde0cf')
  text(ctx, '蠡湖', 268, 190, 12, ink, '#bde0cf')
  ctx.beginPath()
  ctx.arc(x, y, r + 5.45, PI * 0.5, PI * 0.5 - angle, true)
  stroke(ctx, red, 1.48)
  ctx.setLineDash([2.6, 3])
  line(ctx, '#bb7158', 0.87, [px, py], [197, py])
  ctx.setLineDash([])
  cabin(ctx, px, py)
  // Relative-height ruler and the travelling pointer.
  line(ctx, '#887c65', 0.8, [197, base], [197, base - 115 * scale])
  for (let level = 0; level <= 115; level += 5) {
    const z = base - level * scale
    line(ctx, '#897d66', 0.7, [197, z], [197 + (level % 25 === 0 ? 5.1 : 2.6), z])
  }
  polygon(ctx, red, [202, py], [210, py - 4], [210, py + 4])
  text(ctx, '全高 115 米', 249, 15, 12, grey, null, sans)
  text(ctx, '01 号舱', 262, 46, 14, ink)
  line(ctx, '#bdab8d', 0.72, [225, 60], [299, 60])
  text(ctx, '视点距湖面', 262, 76, 12, grey)
  text(ctx, eye.toFixed(1) + ' 米', 262, 98, 18, red, null, sans)
  const status =
    t < 0.005
      ? '出发'
      : t > 0.995
        ? '到站'
        : Math.abs(t - 0.5) < 0.006
          ? '最高点'
          : t < 0.5
            ? '上升中'
            : '下降中'
  text(ctx, status, 262, 123, 13, ink)
  ctx.restore()
}

export default { center, span, paint, ridePaint }
