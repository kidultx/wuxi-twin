import geo from 'atlas:geo'
import relief from './geo/relief.webp'

// Local kilometre coordinates, centred between the old town and Mashan.
const project = ([x, y]) => [(x - 120.202) * 94.975, (31.495 - y) * 110.878]
function path(lines, closed = false) {
  const p = new Path2D()
  for (const line of lines) {
    line.forEach((point, i) => (i ? p.lineTo(...project(point)) : p.moveTo(...project(point))))
    if (closed) p.closePath()
  }
  return p
}
const cap = (x, a, b) => Math.max(a, Math.min(b, x))
async function basemap() {
  const stream = new Blob([geo]).stream().pipeThrough(new DecompressionStream('gzip'))
  const g = await new Response(stream).json()
  const paths = {}
  // Clip the soft shoreline bands only on broad lakes. Narrow rivers already have a bank colour.
  const wide = new Set(g.water.flatMap((rings, i) => (rings[0].length > 150 ? [i] : [])))
  for (const k of ['local', 'major', 'minor', 'tunnels', 'rail', 'waterways', 'canals']) paths[k] = path(g[k])
  for (const k of ['urban', 'forest', 'parks', 'water']) paths[k] = g[k].map((p) => path(p, true))
  paths.ancient = path([g.ancient])
  const img = new Image()
  img.src = relief
  await img.decode()
  const [w, s, e, n] = g.bounds,
    [x, y] = project([w, n]),
    [right, bottom] = project([e, s])
  document.querySelector('#date').textContent = ' 数据快照 ' + g.timestamp.slice(0, 10) + '。'
  return function draw(ctx, scale, zoom) {
    ctx.fillStyle = '#f3f0df'
    ctx.fillRect(x, y, right - x, bottom - y)
    const fill = (id, color) => {
      ctx.fillStyle = color
      for (const area of paths[id]) ctx.fill(area, 'evenodd')
    }
    const line = (id, color, width, dash = []) => {
      ctx.lineWidth = width / scale
      ctx.strokeStyle = color
      ctx.setLineDash(dash.map((v) => v / scale))
      ctx.stroke(paths[id])
    }
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    fill('urban', '#e7e5d6')
    fill('parks', '#d4dfbd')
    fill('forest', '#bfd4af')
    ctx.drawImage(img, x, y, right - x, bottom - y)
    // Shoreline bands are clipped to the lake, preserving peninsulas and islands.
    const lake = ctx.createLinearGradient(0, -5, -3, 15)
    lake.addColorStop(0, '#acd7cd')
    lake.addColorStop(0.45, '#86c6c3')
    lake.addColorStop(1, '#69afb8')
    fill('water', lake)
    for (const i of wide) {
      const area = paths.water[i]
      ctx.save()
      ctx.clip(area, 'evenodd')
      for (const [w, c] of [
        [0.74, '#ebf9df27'],
        [0.32, '#fafbe93c'],
        [0.12, '#fff9e85c'],
        [0.024, '#689f91a0']
      ]) {
        ctx.lineWidth = w
        ctx.strokeStyle = c
        ctx.stroke(area)
      }
      if (i === 0) {
        ctx.lineWidth = 0.014
        ctx.strokeStyle = '#efffef56'
        ctx.beginPath()
        for (let j = 0; j < 4200; j++) {
          const a = (0.0001 * Math.sin(1531 * j) * j) % 1,
            px = x + ((j * 71.1991) % 54.87),
            py = y + ((j * 93.531) % 39.92)
          ctx.moveTo(px, py)
          ctx.quadraticCurveTo(px + 0.12, py - 0.016, px + 0.22 + a, py)
        }
        ctx.stroke()
      }
      ctx.restore()
    }
    line('waterways', '#a8d3c9', 0.66 + scale * 0.006)
    line('canals', '#84bab8', 1 + scale * 0.009)
    line('ancient', '#428f90', 1.45 + scale * 0.024)
    line('tunnels', '#f9fded75', 1.35, [4, 4])
    line('local', '#fffcf0b3', 0.58 + 0.22 * zoom)
    line('minor', '#d2cdbb88', 1.42 + 0.37 * zoom)
    line('minor', '#fffef6', 0.9 + 0.18 * zoom)
    line('major', '#c3b8a58f', 2.52 + 0.48 * zoom)
    line('major', '#fffbee', 1.7 + 0.37 * zoom)
    line('rail', '#8b867877', 1.15, [4, 3])
    ctx.setLineDash([])
  }
}
export function atlas(scenes, pins, select) {
  const $ = (q) => document.querySelector(q),
    canvas = $('#land'),
    ctx = canvas.getContext('2d', { alpha: false })
  const coords = scenes.map((s) => project(s.anchor))
  const touches = new Map()
  const minX = Math.min(-10.55, ...coords.map((p) => p[0]))
  const maxX = Math.max(10.55, ...coords.map((p) => p[0]))
  const minY = Math.min(-7, ...coords.map((p) => p[1]))
  const maxY = Math.max(7, ...coords.map((p) => p[1]))
  let width,
    height,
    pixel,
    scale,
    base,
    zoom = 1,
    cx = 0,
    cy = 0,
    ox,
    oy,
    draw,
    next,
    small
  const toScreen = ([x, y]) => [ox + (x - cx) * scale, oy + (y - cy) * scale]
  function label(name, lon, lat, size, color, rotation = 0, water = false) {
    const [x, y] = toScreen(project([lon, lat]))
    if (
      x < 41 ||
      x > width - 43 ||
      y < 40 ||
      y > height - 42 ||
      (x > width - 170 && y < 84) ||
      (x > width - 75 && y > height - 310)
    )
      return
    if (
      coords.some((p) => {
        const [a, b] = toScreen(p)
        return (
          Math.abs(x - a) < (small ? 66 : 106) && y - b > -(small ? 93 : 157) && y - b < (small ? 50 : 67)
        )
      })
    )
      return
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rotation)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = (water ? '400 ' : '600 ') + size + 'px ' + (water ? 'Shan,' : '') + '"Songti SC",serif'
    ctx.lineWidth = water ? 2.1 : 3.3
    ctx.strokeStyle = water ? '#def3e771' : '#f6f3e2cc'
    ctx.strokeText(name, 0, 0)
    ctx.fillStyle = color
    ctx.fillText(name, 0, 0)
    ctx.restore()
  }
  function boat(lon, lat, size) {
    const [x, y] = toScreen(project([lon, lat]))
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    ctx.fillStyle = '#487c79'
    ctx.fill(new Path2D('M-17 1H16L10 5H-9Z M-1 1V-31H0V1Z'))
    ctx.fillStyle = '#fffbea'
    ctx.fill(new Path2D('M-2-28 Q-10-22-11-2 H-2Z M2-23Q11-16 11-2H2Z'))
    ctx.fillStyle = '#c65f44'
    ctx.fill(new Path2D('M0-30L8-28L0-26Z'))
    ctx.fillStyle = '#dbf5ecaa'
    for (let i = 0; i < 3; i++) ctx.fillRect(-13 - (i % 2) * 6, 7 + i * 3, 18 + (i % 2) * 17, 1.2)
    ctx.restore()
  }
  function paint() {
    next = null
    ctx.setTransform(pixel, 0, 0, pixel, 0, 0)
    ctx.fillStyle = '#f3f0df'
    ctx.fillRect(0, 0, width, height)
    ctx.save()
    ctx.translate(ox - cx * scale, oy - cy * scale)
    ctx.scale(scale, scale)
    if (draw) draw(ctx, scale, zoom)
    ctx.restore()
    // Feather map edges on tall screens or ultrawide monitors.
    const [l, t] = toScreen(project([119.91, 31.69])),
      [r, b] = toScreen(project([120.49, 31.33]))
    const fade = (x, y, w, h, dx, dy) => {
      const g = ctx.createLinearGradient(x, y, x + dx, y + dy)
      g.addColorStop(0, '#f3f0df')
      g.addColorStop(1, '#f3f0df00')
      ctx.fillStyle = g
      ctx.fillRect(x, y, w, h)
    }
    if (t > -1) fade(0, t - 2, width, 63, 0, 62)
    if (b < height + 1) fade(0, b + 2, width, -63, 0, -62)
    if (l > -1) fade(l - 2, 0, 63, height, 62, 0)
    if (r < width + 1) fade(r + 2, 0, -63, height, -62, 0)
    const f = cap(width / 920, 0.71, 1.08) * cap(Math.sqrt(zoom), 0.92, 1.24)
    const green = '#597261',
      blue = '#256e70',
      slate = '#686858'
    label('太 湖', 120.178, 31.437, 34 * f, blue, 0, true)
    label('蠡 湖', 120.256, 31.5145, 20 * f, blue, -0.16, true)
    label('惠  山', 120.2431, 31.581, 18 * f, green)
    label('马  山', 120.1179, 31.4655, 16 * f, green)
    label('无 锡 市', 120.286, 31.591, 25 * f, '#475652')
    label('雪 浪 山', 120.2562, 31.4589, 16 * f, green)
    label('梅 园', 120.2192, 31.5564, 16 * f, green)
    label('滨 湖 区', 120.269, 31.543, 16 * f, slate)

    label('钱桥', 120.2266, 31.6004, 14 * f, slate)
    label('新 吴 区', 120.381, 31.51, 17 * f, slate)
    label('古 运 河', 120.3369, 31.535, 15 * f, blue, 0.84)
    if (zoom > 1) label('贡 湖 湾', 120.366, 31.421, 18 * f, blue, -0.4)
    if (zoom > 1.4) {
      label('三 国 城', 120.2268, 31.4797, 15 * f, green)
      label('南 禅 寺', 120.304, 31.5686, 14 * f, slate)
      label('太 湖 仙 岛', 120.1882, 31.5185, 15 * f, green)
    }
    if (draw) {
      boat(120.206, 31.484, 0.84 * f)
      boat(120.193, 31.477, 0.53 * f)
    }
    for (let i = 0; i < pins.length; i++) {
      const [x, y] = toScreen(coords[i])
      pins[i].style.left = x + 'px'
      pins[i].style.top = y + 'px'
      pins[i].hidden = x < 0 || x > width || y < 0 || y > height
    }
    const km = [0.1, 0.2, 0.5, 1, 2, 5, 10].filter((k) => k * scale < (small ? 50 : 90)).pop() || 0.1
    $('#scale span').textContent = km >= 1 ? km + ' km' : Math.round(km * 1000) + ' m'
    $('#scale i').style.width = km * scale + 'px'
    $('#out').disabled = zoom <= 1
    $('#in').disabled = zoom >= 5
  }
  function redraw() {
    scale = base * zoom
    const left = project([119.91, 31.69]),
      right = project([120.49, 31.33])
    cx = cap(cx, Math.min(0, left[0] + ox / scale), Math.max(0, right[0] - (width - ox) / scale))
    cy = cap(cy, Math.min(0, left[1] + oy / scale), Math.max(0, right[1] - (height - oy) / scale))
    if (!next) next = requestAnimationFrame(paint)
  }
  function reset() {
    cx = (minX + maxX) * 0.5
    cy = (minY + maxY) * 0.5
    zoom = 1
    redraw()
  }
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    small = width < 600 || height < 540
    pixel = Math.min(devicePixelRatio, 2)
    canvas.width = Math.floor(width * pixel)
    canvas.height = Math.floor(height * pixel)
    const portrait = innerWidth <= 1024 && innerHeight >= innerWidth
    ox = width * 0.493
    oy = height * (portrait ? 0.58 : 0.55)
    base = Math.min(
      (width * (portrait ? 0.684 : 0.673)) / (maxX - minX),
      (height * (portrait ? 0.44 : 0.519)) / (maxY - minY)
    )
    reset()
  }
  function zoomAt(factor, x = ox, y = oy) {
    const old = scale
    zoom = cap(zoom * factor, 1, 5)
    scale = base * zoom
    cx += (x - ox) * (1 / old - 1 / scale)
    cy += (y - oy) * (1 / old - 1 / scale)
    redraw()
  }
  function focus(i) {
    zoom = 2
    ;[cx, cy] = coords[i]
    redraw()
  }
  const local = (e) => {
    const r = canvas.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const dist = ([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1])
  canvas.onpointerdown = (e) => {
    touches.set(e.pointerId, local(e))
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    const p = touches.get(e.pointerId)
    if (!p) return
    const q = local(e),
      last = [...touches.values()]
    touches.set(e.pointerId, q)
    const all = [...touches.values()]
    cx -= (q[0] - p[0]) / (scale * all.length)
    cy -= (q[1] - p[1]) / (scale * all.length)
    if (all.length === 2 && dist(last) > 1)
      zoomAt(dist(all) / dist(last), (all[0][0] + all[1][0]) / 2, (all[0][1] + all[1][1]) / 2)
    redraw()
  }
  canvas.onlostpointercapture =
    canvas.onpointercancel =
    canvas.onpointerup =
      (e) => touches.delete(e.pointerId)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoomAt(Math.exp(-e.deltaY * 0.0025), ...local(e))
    },
    { passive: false }
  )
  canvas.ondblclick = (e) => zoomAt(1.6, ...local(e))
  $('#in').onclick = () => zoomAt(1.45)
  $('#out').onclick = () => zoomAt(1 / 1.45)
  $('#reset').onclick = reset
  $('#locate').onclick = () => focus(select())
  new ResizeObserver(resize).observe(canvas)
  resize()
  basemap()
    .then((fn) => {
      draw = fn
      redraw()
    })
    .catch((e) => console.warn(e))
  document.fonts.ready.then(redraw)
  return {
    reveal(i) {
      const [x, y] = toScreen(coords[i])
      if (x < 50 || x > width - 50 || y < 110 || y > height - 60) reset()
    }
  }
}
