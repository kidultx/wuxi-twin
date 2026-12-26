import * as T from 'three'
import { engine } from './engine.js'
import { map, ground } from './terrain.js'
import { PI, V, sin, cos, max, min, clamp, abs, smooth, hypot, lerp } from './math.js'
import { views, coords } from './views.js'
import { icon } from '../../../shared/icons.js'
import { createLanguageToggle } from '../../../shared/i18n.js'
import { makeChart } from './chart.js'
import a from '../assets/scene0.webp'
import b from '../assets/scene1.webp'
import c from '../assets/scene2.webp'
import d from '../assets/scene3.webp'
import e from '../assets/scene4.webp'
import f from '../assets/scene5.webp'
import g from '../assets/scene6.webp'
import h from '../assets/scene7.webp'

const posters = [a, b, c, d, e, f, g, h]
const $ = (id) => document.getElementById(id),
  all = (s) => Array.from(document.querySelectorAll(s))
const canvas = $('lake'),
  root = $('explorer'),
  gallery = $('gallery')
createLanguageToggle({ sceneId: 'yuantouzhu' })
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
let api,
  view = 0,
  eye = views[0].eye.slice(),
  tween,
  tour = false,
  elapsed = 0,
  mode = 1,
  season = 0,
  clean = false,
  measuring = false
let tracked = 0,
  returnView = 0,
  showRouteBefore = false
let clock = 12,
  last = performance.now(),
  dirty = true,
  fallback = false,
  mark = null,
  toastTimer
const samples = []
const worldPos = (x, z) => V(x, max(0, ground(x, z)), z)
const galleryKeys = [0, 1, 2, 3, 4, 5]
const pressed = (button, on) => button.setAttribute('aria-pressed', String(on))
const trigger = (id, fn) => $(id).addEventListener('click', fn)
const dialogOpen = () => !!document.querySelector('dialog[open]')
const paintMap = makeChart(jump)
const boats = () => (api ? api.world.ferries.map((f) => f.position) : [])
const changed = () => {
  dirty = true
}
const pins = []
$('poster').src = a
$('motions').checked = !reduced
function toast(content, duration = 2500) {
  clearTimeout(toastTimer)
  $('status').textContent = content
  $('status').hidden = false
  if (duration) toastTimer = setTimeout(() => ($('status').hidden = true), duration)
}
for (let el of all('[data-icon]')) {
  el.innerHTML = icon(el.dataset.icon)
  if (el.hasAttribute('aria-label')) el.title = el.getAttribute('aria-label')
}
for (let i of galleryKeys) {
  const btn = document.createElement('button')
  btn.className = 'tile'
  btn.dataset.key = i
  btn.innerHTML = '<img alt="" draggable="false" src="' + posters[i] + '"><span>' + views[i].name + '</span>'
  pressed(btn, i === 0)
  btn.onclick = () => jump(i)
  gallery.append(btn)
}
for (let [i, place] of views.entries()) {
  if (i === 5) continue
  const pin = document.createElement('div')
  pin.className = 'waypoint'
  pin.innerHTML =
    '<button aria-label="查看' + place.pin + '">' + icon(place.icon) + place.pin + icon('go') + '</button>'
  pin.firstChild.onclick = () => showCard(i)
  pin.hidden = true
  $('points').append(pin)
  pins.push({ pin, i })
}
function showCard(i) {
  setTour(false)
  closePop()
  const place = views[i],
    panel = $('card')
  if (mark === i && !panel.hidden) {
    hideCard()
    return
  }
  mark = i
  panel.innerHTML =
    '<button class="x" aria-label="关闭景点介绍">' +
    icon('x') +
    '</button><h2>' +
    place.pin +
    '</h2><small>' +
    coords(place.eye[0], place.eye[2]) +
    '</small><p>' +
    place.note +
    '</p><button class="jump">' +
    (i === view ? '恢复推荐视角' : '飞往' + place.name) +
    icon('go') +
    '</button>'
  panel.querySelector('.x').onclick = hideCard
  panel.querySelector('.jump').onclick = () => jump(i)
  panel.hidden = false
}
function hideCard() {
  $('card').hidden = true
  mark = null
}
function closePop() {
  for (const trigger of all('[data-pop]')) {
    trigger.setAttribute('aria-expanded', 'false')
    $(trigger.dataset.pop).hidden = true
  }
}
for (const trigger of all('[data-pop]')) {
  trigger.onclick = () => {
    const panel = $(trigger.dataset.pop),
      open = panel.hidden
    closePop()
    hideCard()
    panel.hidden = !open
    trigger.setAttribute('aria-expanded', String(open))
  }
}
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.filters,.rel')) closePop()
  if (!e.target.closest('#card,.waypoint')) hideCard()
})
function filter(id, options, index, choose) {
  const trigger = $(id),
    panel = $(trigger.dataset.pop)
  function select(i) {
    trigger.innerHTML = icon(options[i][0]) + '<span>' + options[i][1] + '</span>' + icon('arrow')
    trigger.title = trigger.getAttribute('aria-label') + ' · ' + options[i][1]
    Array.from(panel.children).forEach((button, k) => {
      button.innerHTML = icon(options[k][0]) + options[k][1] + (k === i ? icon('check') : '')
      pressed(button, i === k)
    })
  }
  options.forEach((a, i) => {
    const button = document.createElement('button')
    button.onclick = () => {
      select(i)
      choose(i)
      closePop()
      changed()
      trigger.focus()
    }
    panel.append(button)
  })
  select(index)
}
filter(
  'season',
  [
    ['cherry', '春樱'],
    ['leaf', '夏绿'],
    ['autumn', '秋色'],
    ['snow', '冬雪']
  ],
  0,
  (i) => {
    season = i
    if (api) api.world.uniforms.season.value = i
  }
)
filter(
  'light',
  [
    ['rise', '晨曦'],
    ['sun', '晴昼'],
    ['set', '夕照'],
    ['moon', '夜色']
  ],
  1,
  (i) => {
    mode = i
    api?.world.mode(mode)
  }
)
$('layers').onchange = () => {
  if (api) {
    api.life.figure.visible = $('visitor').checked
    api.world.mode(mode)
  }
  if (!$('labels').checked) hideCard()
  changed()
}
function follow(i = 0) {
  if (!api) return
  if ($('mapWindow').open) $('mapWindow').close()
  if (view !== 8) {
    returnView = view
    showRouteBefore = $('routes').checked
  }
  tracked = i
  const boat = api.world.ferries[i]
  views[8] = { name: '航线跟随', eye: [boat.position.x, 4, boat.position.z, -30, 14, 62], min: 21 }
  $('routes').checked = true
  jump(8)
}
trigger('board', () => follow())
trigger('follow', () => follow())
trigger('nextBoat', () => follow((tracked + 1) % 3))
trigger('leaveBoat', () => jump(returnView))
function track() {
  const boat = api.world.ferries[tracked],
    { outbound, progress } = boat.userData
  let pos = boat.position
  const target = tween ? tween.dest : eye
  target[0] = pos.x
  target[2] = pos.z
  const caption =
    '模拟 0' +
    (tracked + 1) +
    ' 号船　驶向' +
    (outbound ? '太湖仙岛' : '鼋头渚') +
    '　' +
    Math.floor(progress * 100) +
    '%'
  if ($('sailing').textContent !== caption) $('sailing').textContent = caption
}
function setTour(on) {
  tour = on
  elapsed = 0
  pressed($('tour'), tour)
  $('tour').innerHTML =
    '<b>' + icon(on ? 'pause' : 'play') + '</b><span>' + (on ? '暂停巡游' : '自动巡游') + '</span>'
  $('tour').setAttribute('aria-label', on ? '暂停巡游' : '自动巡游')
}
function toggleTour() {
  if (measuring) stopMeasure()
  hideCard()
  closePop()
  if (tour) {
    setTour(false)
    tween = null
  } else {
    if (view >= 6) jump(0)
    setTour(true)
    move(views[view].eye, 1)
  }
}
trigger('tour', toggleTour)
setTour(false)
function interrupt() {
  tween = null
  setTour(false)
  changed()
}
function move(target, duration = 1.24) {
  const dest = target.slice(),
    start = eye.slice()
  dest[3] = start[3] + ((((dest[3] - start[3]) % 360) + 540) % 360) - 180
  const d = hypot(dest[0] - start[0], dest[2] - start[2])
  if (reduced || fallback) {
    eye = dest
    tween = null
    changed()
    return
  }
  tween = { start, dest, d, time: 0, duration: duration + min(1.75, d / 960) }
  changed()
}
function jump(i, fromTour = false) {
  if (!fromTour) setTour(false)
  hideCard()
  closePop()
  stopMeasure()
  if (view === 8 && i !== 8) $('routes').checked = showRouteBefore
  $('tracking').hidden = i !== 8
  view = i
  elapsed = 0
  for (let btn of gallery.children) {
    const active = +btn.dataset.key === i
    pressed(btn, active)
    if (active && gallery.scrollWidth > gallery.clientWidth + 2) {
      const dx = btn.getBoundingClientRect().left - gallery.getBoundingClientRect().left
      if (dx < 4 || dx + btn.clientWidth > gallery.clientWidth - 4)
        gallery.scrollTo({
          left: gallery.scrollLeft + dx - gallery.clientWidth * 0.5 + btn.clientWidth * 0.5,
          behavior: reduced ? 'instant' : 'smooth'
        })
    }
  }
  if (!api) $('poster').src = posters[i]
  move(views[i].eye)
  changed()
}
function tick(dt) {
  if (tween) {
    const { start, dest, d, duration } = tween
    const k = clamp((tween.time += dt) / duration)
    const s = smooth(0, 1, k),
      q = sin(PI * s)
    eye = start.map((v, i) => lerp(v, dest[i], s))
    if (d > 15) {
      eye[1] += q * min(76, d * 0.19)
      eye[4] += q * min(23, d * 0.06)
      eye[5] += q * min(740, d * 0.48)
    }
    if (k === 1) {
      tween = null
      eye = dest
    }
    changed()
  } else if (tour) {
    elapsed += dt
    if (!reduced) {
      eye[3] += dt * (view === 0 ? 1.04 : 2.15)
      eye[4] += dt * 0.23 * cos(elapsed * 0.54)
    }
    if (elapsed > 7.7) jump((view + 1) % 6, true)
    changed()
  }
}
function project(p) {
  const v = V(...p).project(api.camera)
  return [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2, v.z >= -1 && v.z <= 1]
}
function labels() {
  const show = view !== 8 && $('labels').checked && !measuring && !tween && !clean
  let placed = []
  for (const { i, pin } of pins) {
    let selected = i === view
    let visible =
      show &&
      (selected || eye[5] > 380 || view === 6 || view === 7 || view === 2 || (i === 6 && $('routes').checked))
    if (!visible || (!selected && i === 6 && !$('routes').checked)) {
      pin.hidden = true
      continue
    }
    const [x, y, ok] = project(views[i].p)
    const leader = selected && i === 0 && innerWidth > 580 && x < innerWidth - 258
    const u = x + (leader ? 106 : 0)
    visible = ok && u > 65 && u < innerWidth - 79 && y > 99 && y < innerHeight - 122
    if ((u < 245 && y < 195) || (u > innerWidth - 326 && y < 171)) visible = false
    if (!selected && placed.some(([a, b]) => abs(u - a) < 120 && abs(y - b) < 88)) visible = false
    if (!selected && view === 2 && i !== 0 && i !== 7 && eye[5] < 380) visible = false
    pin.hidden = !visible
    if (visible) {
      pin.classList.toggle('leader', leader)
      pin.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'
      placed.push([u, y])
    }
  }
}
function strokeRoute() {
  let content = ''
  if ($('routes').checked && !measuring && view !== 8) {
    const route = []
    for (const p of api.world.route) route.push(project([p.x, 0.16, p.z]))
    let points = '',
      prev = false
    for (let [x, y, ok] of route) {
      if (ok) points += (prev ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)
      prev = ok
    }
    if (points)
      content +=
        '<path fill="none" stroke="#227980" stroke-width="4" opacity=".66" d="' +
        points +
        '"/><path fill="none" stroke="white" stroke-dasharray="8 5" stroke-width="2" d="' +
        points +
        '"/>'
    boats().forEach((p, i) => {
      if (view === 8 && i === tracked) return
      const [x, y, ok] = project([p.x, 8.5, p.z])
      if (ok)
        content +=
          '<circle cx="' + x + '" cy="' + y + '" r="5" fill="#ffbb37" stroke="white" stroke-width="2"/>'
    })
  }
  if (measuring) {
    const projected = samples.map((p) => project(p))
    for (let i = 0; i < projected.length; i++) {
      const [x, y, ok] = projected[i]
      if (!ok) continue
      if (i && projected[i - 1][2]) {
        let [a, b] = projected[i - 1]
        content +=
          '<line x1="' +
          a +
          '" x2="' +
          x +
          '" y1="' +
          b +
          '" y2="' +
          y +
          '" stroke="#174749" stroke-width="4"/><line x1="' +
          a +
          '" x2="' +
          x +
          '" y1="' +
          b +
          '" y2="' +
          y +
          '" stroke="#fff3a6" stroke-width="2"/>'
      }
      content +=
        '<circle cx="' + x + '" cy="' + y + '" r="5" fill="#ff9559" stroke="white" stroke-width="2"/>'
    }
  }
  if (content || $('trace').firstChild) $('trace').innerHTML = content
}
function measureAt(x, y) {
  if (!api) return
  const ray = new T.Raycaster()
  ray.setFromCamera({ x: (2 * x) / innerWidth - 1, y: 1 - (2 * y) / innerHeight }, api.camera)
  let p = V(),
    prev = 0
  function above(t) {
    ray.ray.at(t, p)
    return p.y - max(0, ground(p.x, p.z))
  }
  for (let t = 0.15; t <= 6800; t += clamp(t * 0.012, 0.125, 8)) {
    if (above(t) <= 0) {
      let l = prev,
        r = t
      for (let i = 0; i < 15; i++) {
        const m = (l + r) / 2
        if (above(m) > 0) l = m
        else r = m
      }
      if (abs(p.x) > 5900 || abs(p.z) > 3800) break
      samples.push(worldPos(p.x, p.z).toArray())
      updateRuler()
      return
    }
    prev = t
  }
  toast('请在景区地面或水面上选点')
}
function updateRuler() {
  let distance = 0
  samples.forEach(([x, y, z], i) => {
    if (i) distance += hypot(samples[i - 1][0] - x, samples[i - 1][2] - z)
  })
  const last = samples.at(-1)
  $('length').innerHTML = !last
    ? '在场景中点击起点和终点'
    : (samples.length === 1
        ? '已选起点，点击下一点'
        : '<b>' + distance.toFixed(1) + ' 米</b>　共 ' + samples.length + ' 点') +
      '<br><small>' +
      coords(last[0], last[2]) +
      '</small>'
  changed()
}
function stopMeasure() {
  measuring = false
  samples.length = 0
  pressed($('measure'), false)
  $('rule').hidden = true
  root.classList.remove('measuring')
  changed()
}
trigger('measure', () => {
  if (measuring) return stopMeasure()
  if (view === 8) {
    // Detach from the ferry and retain the camera above the chosen stretch of water.
    const saved = eye.slice()
    jump(returnView)
    eye = saved
  }
  interrupt()
  measuring = true
  pressed($('measure'), true)
  $('rule').hidden = false
  root.classList.add('measuring')
  updateRuler()
})
trigger('clear', () => {
  samples.length = 0
  updateRuler()
})
trigger('undo', () => {
  samples.pop()
  updateRuler()
})
trigger('stop', stopMeasure)
function zoom(mult) {
  if (fallback) return
  interrupt()
  const near =
    view === 8
      ? 21
      : hypot(eye[0] - views[view].eye[0], eye[2] - views[view].eye[2]) < 15
        ? views[view].min
        : 4
  eye[5] = clamp(eye[5] * mult, near, 4200)
}
trigger('in', () => zoom(0.77))
trigger('out', () => zoom(1.3))
trigger('home', () => jump(view))
trigger('north', () => {
  interrupt()
  const dest = eye.slice()
  dest[3] = 0
  move(dest, 0.72)
})
function setClean(on) {
  clean = on
  hideCard()
  closePop()
  stopMeasure()
  root.classList.toggle('clean', clean)
  $('restore').hidden = !clean
  if (clean) canvas.focus()
  changed()
}
trigger('hide', () => setClean(true))
trigger('restore', () => setClean(false))
trigger('about', () => {
  $('guide').showModal()
})
trigger('atlas', () => {
  setTour(false)
  $('mapWindow').showModal()
  paintMap(eye, view, boats(), true)
})
for (const b of all('[data-close]')) b.onclick = () => b.closest('dialog').close()
for (const dialog of all('dialog')) {
  dialog.addEventListener('click', (e) => {
    const r = dialog.getBoundingClientRect()
    if (
      e.target === dialog &&
      (e.clientX < r.x || e.clientX > r.right || e.clientY < r.y || e.clientY > r.bottom)
    )
      dialog.close()
  })
  dialog.addEventListener('close', changed)
}
trigger('full', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
    else if (document.documentElement.webkitRequestFullscreen)
      document.documentElement.webkitRequestFullscreen()
    else setClean(true)
  } catch {
    setClean(true)
  }
})
document.addEventListener('fullscreenchange', () => {
  $('full').innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand')
  $('full').title = document.fullscreenElement ? '退出全屏' : '全屏浏览'
  $('full').setAttribute('aria-label', $('full').title)
})
function orbit(dx, dy) {
  eye[3] -= (dx / innerHeight) * 168
  eye[4] = clamp(eye[4] + (dy / innerHeight) * 97, 1, 86)
}
function pan(dx, dy) {
  if (view === 8) return
  const a = (eye[3] * PI) / 180,
    k = (eye[5] * 0.77) / innerHeight
  const before = max(0, ground(eye[0], eye[2]))
  eye[0] = clamp(eye[0] - k * (dx * cos(a) + dy * sin(a)), -3650, 1380)
  eye[2] = clamp(eye[2] + k * (dx * sin(a) - dy * cos(a)), -1730, 700)
  eye[1] = clamp(eye[1] + max(0, ground(eye[0], eye[2])) - before, 1, 198)
}
const pointers = new Map()
let drag = 0
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onpointerdown = (e) => {
  if (!api) return
  interrupt()
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, [e.clientX, e.clientY])
  drag = pointers.size > 1 ? 99 : 0
}
canvas.onpointermove = (e) => {
  const pointer = pointers.get(e.pointerId)
  if (!pointer) return
  const [x, y] = pointer,
    dx = e.clientX - x,
    dy = e.clientY - y
  drag += abs(dx) + abs(dy)
  if (pointers.size === 2) {
    let [a, b] = [...pointers.values()].find((v) => v !== pointer)
    const before = hypot(a - x, b - y),
      after = hypot(a - e.clientX, b - e.clientY)
    if (before > 1 && after > 1) zoom(before / after)
    pan(dx * 0.5, dy * 0.5)
  } else if (e.shiftKey || e.buttons === 2 || e.buttons === 4) pan(dx, dy)
  else if (!measuring || drag > 5) orbit(dx, dy)
  pointer[0] = e.clientX
  pointer[1] = e.clientY
  changed()
}
canvas.onpointerup = (e) => {
  pointers.delete(e.pointerId)
  if (drag < 6 && measuring && e.button === 0) measureAt(e.clientX, e.clientY)
}
canvas.onlostpointercapture = canvas.onpointercancel = (e) => pointers.delete(e.pointerId)
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 0.044 : 0.00155), -0.42, 0.42)))
  },
  { passive: false }
)
canvas.ondblclick = () => {
  if (!measuring) jump(view)
}
window.addEventListener('keydown', (e) => {
  if (dialogOpen() || e.ctrlKey || e.altKey || e.metaKey) return
  if (e.key === 'Escape') {
    if (clean) setClean(false)
    else if (measuring) stopMeasure()
    else if (view === 8) jump(returnView)
    else {
      hideCard()
      closePop()
      interrupt()
    }
    return
  }
  if (e.target.tagName === 'INPUT' || (e.target.tagName === 'BUTTON' && e.key === ' ')) return
  if (e.key === ' ') {
    e.preventDefault()
    toggleTour()
  }
  if (!api) return
  if (e.key === 'Home') jump(view)
  if (e.key === '+' || e.key === '=') zoom(0.8)
  if (e.key === '-') zoom(1.25)
  if (e.key.startsWith('Arrow')) {
    e.preventDefault()
    interrupt()
    const x = e.key === 'ArrowLeft' ? -25 : e.key === 'ArrowRight' ? 25 : 0
    const y = e.key === 'ArrowUp' ? 19 : e.key === 'ArrowDown' ? -19 : 0
    if (e.shiftKey) pan(x, y)
    else orbit(x, y)
  }
})
window.addEventListener('resize', () => {
  api?.size()
  if (api) paintMap(eye, view, boats(), true)
  changed()
})
function frame(now) {
  const dt = min(0.095, max(0, (now - last) / 1000))
  if ($('mapWindow').open && api && $('motions').checked) {
    if (now - last >= 80) {
      clock += (now - last) / 1000
      last = now
      api.animate(clock)
      if (view === 8) track()
      paintMap(eye, view, boats())
    }
    requestAnimationFrame(frame)
    return
  }
  if (dialogOpen() || (!dirty && !tween && !tour && (!$('motions').checked || now - last < 32))) {
    last = dialogOpen() || !$('motions').checked ? now : last
    requestAnimationFrame(frame)
    return
  }
  last = now
  tick(dt)
  if ($('motions').checked) clock += dt
  if (api) {
    if (view === 8) {
      api.animate(clock)
      track()
    }
    api.render(eye, clock)
    if (!clean) {
      const a = (eye[3] * PI) / 180
      $('needle').setAttribute('transform', 'rotate(' + eye[3] + ')')
      $('letter').setAttribute('x', sin(a) * 30)
      $('letter').setAttribute('y', -cos(a) * 30 + 4.3)
      labels()
      strokeRoute()
      paintMap(eye, view, boats())
    }
  } else if (fallback) paintMap(eye, view, [], true)
  dirty = false
  requestAnimationFrame(frame)
}
function useFallback(err) {
  console.warn('三维视图不可用', err)
  fallback = true
  api = null
  if (view === 8) view = returnView
  hideCard()
  stopMeasure()
  setTour(false)
  setClean(false)
  $('tracking').hidden = true
  $('board').hidden = true
  $('mini').hidden = false
  $('lake').hidden = true
  root.classList.remove('ready')
  root.classList.add('fallback')
  $('poster').src = posters[view]
  $('tools').hidden = true
  $('points').hidden = true
  $('trace').innerHTML = ''
  $('motions').checked = false
  document.querySelector('.filters').hidden = true
  document.querySelector('.rel').hidden = true
  toast('当前设备无法启用 WebGL 2，已切换为静态视图', 0)
  changed()
}
async function start() {
  try {
    if (!canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })) {
      throw new Error('WebGL 2 unavailable')
    }
    const instance = await engine(canvas)
    api = instance
    api.world.mode(mode)
    api.world.uniforms.season.value = season
    api.life.figure.visible = $('visitor').checked
    api.render(eye, clock)
    root.classList.add('ready')
    $('board').disabled = $('follow').disabled = false
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      useFallback('WebGL context lost')
    })
    canvas.addEventListener('webglcontextrestored', () => location.reload())
  } catch (err) {
    useFallback(err)
  }
  last = performance.now()
  paintMap(eye, view, boats(), true)
  requestAnimationFrame(frame)
}
start()
