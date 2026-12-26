import { map, ground } from './terrain.js'
import { sin, cos, min, max, PI, TAU, clamp } from './math.js'
import { coords, views } from './views.js'
const $ = (s) => document.getElementById(s)
const dialog = $('mapWindow')
const large = $('large'),
  mini = $('mini')
const route = map.ferry
function line(c, p, closed = false) {
  c.beginPath()
  for (let i = 0; i < p.length; i++) c.lineTo(...p[i])
  if (closed) c.closePath()
}
function dot(c, x, z, r, fill, stroke, w) {
  c.beginPath()
  c.arc(x, z, r, 0, TAU)
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.lineWidth = w
    c.strokeStyle = stroke
    c.stroke()
  }
}
function base(canvas, expanded, view) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    scale = 2
  canvas.width = w * scale
  canvas.height = h * scale
  const sideways = expanded && h > w * 1.08
  const island = view === 3,
    broad = view === 8
  const x0 = expanded || broad ? -1235 : island ? -3015 : -474,
    z0 = expanded || broad ? -492 : island ? 24 : -829
  const k = expanded
    ? min((sideways ? h : w) / 4470, (sideways ? w : h) / 2120)
    : w / (broad ? 4470 : island ? 1370 : 1880)
  const project = (x, z) =>
    sideways
      ? [w * 0.5 + (z - z0) * k, h * 0.5 - (x - x0) * k]
      : [w * 0.5 + (x - x0) * k, h * 0.5 + (z - z0) * k]
  const image = document.createElement('canvas')
  image.width = w * scale
  image.height = h * scale
  const c = image.getContext('2d')
  c.scale(scale, scale)
  const bg = c.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#75b3c6')
  bg.addColorStop(1, '#acd6d9')
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  c.save()
  c.translate(w * 0.5, h * 0.5)
  if (sideways) c.rotate(-PI / 2)
  c.scale(k, k)
  c.translate(-x0, -z0)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const [polys, color] of [
    [map.land, '#afc7a5'],
    [map.water, '#97cbcf'],
    [map.islands, '#aac8a2']
  ]) {
    for (let p of polys) {
      line(c, p, true)
      c.fillStyle = color
      c.fill()
      c.strokeStyle = 'rgba(243,243,208,.86)'
      c.lineWidth = (expanded ? 1 : 0.65) / k
      c.stroke()
    }
  }
  // A hillshade in the same local frame as the 3D mesh.
  for (const [u, v, U, V] of [
    [-1190, -1720, 1570, 970],
    [-3340, -345, -2360, 391]
  ]) {
    const step = expanded ? 8 : 19
    if (!expanded && !broad && island !== u < -1000) continue
    for (let x = u; x < U; x += step)
      for (let z = v; z < V; z += step) {
        const y = ground(x, z)
        if (!(y > 1)) continue
        const q = clamp(
          0.21 + y * 0.006 + (ground(x - 14, z - 14) - ground(x + 14, z + 14)) * 0.018,
          0.12,
          0.83
        )
        c.fillStyle = 'rgba(30,106,78,' + q.toFixed(2) + ')'
        c.fillRect(x, z, step + 1, step + 1)
      }
  }
  line(c, map.cherry, true)
  c.fillStyle = '#f6bdbeac'
  c.fill()
  for (let p of [...map.paths, ...map.piers]) {
    line(c, p.pts)
    c.lineWidth = max(p.width, 1 / k) * (expanded ? 1.1 : 0.66)
    c.strokeStyle = '#fff3cfce'
    c.stroke()
  }
  for (let b of map.buildings) {
    line(c, b.pts, true)
    c.fillStyle = '#627d71ab'
    c.fill()
  }
  line(c, route)
  c.setLineDash([6 / k, 4 / k])
  c.lineWidth = (expanded ? 1.8 : 1.1) / k
  c.strokeStyle = '#196683'
  c.stroke()
  c.restore()
  if (expanded) {
    c.fillStyle = '#264f5e'
    c.font = '600 13px Georgia'
    c.textAlign = 'center'
    c.fillText('N', 24, 25)
    c.save()
    c.translate(24, 41)
    if (sideways) c.rotate(-PI / 2)
    line(
      c,
      [
        [0, -10],
        [6, 8],
        [0, 4],
        [-6, 8]
      ],
      true
    )
    c.fill()
    c.restore()
    const len = k * 500
    c.lineWidth = 1.5
    c.strokeStyle = '#285567'
    line(c, [
      [16, h - 19],
      [16, h - 14],
      [16 + len, h - 14],
      [16 + len, h - 19]
    ])
    c.stroke()
    c.font = '12px sans-serif'
    c.fillText('500 m', 16 + len / 2, h - 24)
    c.fillStyle = '#23677eac'
    c.font = '17px serif'
    const [uu, vv] = project(-2060, -217)
    c.fillText('太　湖', uu, vv)
  }
  return { canvas, w, h, scale, image, project, k, sideways, island, broad }
}
function overlay(tile, eye, boats, expanded) {
  const { canvas, w, h, scale, image, project, k, sideways } = tile
  const c = canvas.getContext('2d')
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.drawImage(image, 0, 0)
  c.scale(scale, scale)
  for (let p of boats) {
    const [x, z] = project(p.x, p.z)
    dot(c, x, z, expanded ? 4.5 : 2.5, '#ffb32d', 'white', 1.4)
  }
  let [x, z] = project(eye[0], eye[2])
  x = clamp(x, 9, w - 9)
  z = clamp(z, 9, h - 9)
  c.translate(x, z)
  c.rotate((-eye[3] * PI) / 180 - (sideways ? PI / 2 : 0))
  const r = expanded ? 48 : 33
  const fade = c.createRadialGradient(0, 0, 2, 0, 0, r)
  fade.addColorStop(0, '#ed5141cc')
  fade.addColorStop(1, '#f04a400a')
  c.fillStyle = fade
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, r, -2.16, -0.98)
  c.closePath()
  c.fill()
  dot(c, 0, 0, 10, '#fff5')
  dot(c, 0, 0, 5, '#e15049', 'white', 2)
}
export function makeChart(jump) {
  let overview,
    inset,
    tick = -1
  const pins = [0, 1, 2, 3, 4, 7].map((i) => {
    const btn = document.createElement('button')
    btn.textContent = views[i].name
    btn.onclick = () => {
      dialog.close()
      jump(i)
    }
    $('dots').append(btn)
    return [btn, i]
  })
  function drawLabels(view) {
    const { w, h, project, sideways } = overview
    const pos = sideways
      ? [
          [0, 47],
          [-53, -5],
          [44, 10],
          [0, -32],
          [0, -29],
          [-38, -28]
        ]
      : [
          [-44, -16],
          [0, 33],
          [-30, 33],
          [-5, -34],
          [0, -30],
          [12, -43]
        ]
    pins.forEach(([btn, i], j) => {
      const [a, , b] = views[i].eye,
        [x, z] = project(a, b)
      const u = clamp(x + pos[j][0], 40, w - 40),
        v = clamp(z + pos[j][1], 20, h - 20)
      btn.style.setProperty('--angle', Math.atan2(z - v, x - u) + 'rad')
      btn.style.setProperty('--line', Math.hypot(z - v, x - u) + 'px')
      btn.style.left = u + 'px'
      btn.style.top = v + 'px'
      btn.style.setProperty('--dx', x - u + 'px')
      btn.style.setProperty('--dy', z - v + 'px')
      btn.setAttribute('aria-pressed', i === view)
    })
  }
  function paint(eye, view, points = [], force = false) {
    const now = performance.now()
    if (!force && now - tick < 90) return
    tick = now
    const small = !dialog.open
    const boats = points
    if (small) {
      if (
        !inset ||
        inset.w !== mini.clientWidth ||
        inset.broad !== (view === 8) ||
        inset.island !== (view === 3)
      )
        inset = base(mini, false, view)
      overlay(inset, eye, boats, false)
    } else {
      if (!overview || overview.w !== large.clientWidth || overview.h !== large.clientHeight || force) {
        overview = base(large, true, view)
        drawLabels(view)
      }
      overlay(overview, eye, boats, true)
      $('coord').textContent = coords(eye[0], eye[2])
    }
  }
  return paint
}
