import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { engine } from './engine.js'
import { views, journey } from './views.js'
import { icon } from '../../../shared/icons.js'
import { createLanguageToggle } from '../../../shared/i18n.js'
import { V, smooth } from '../../../shared/math.js'
import v0 from '../assets/view0.webp'
import v1 from '../assets/view1.webp'
import v2 from '../assets/view2.webp'
import v3 from '../assets/view3.webp'
import v4 from '../assets/view4.webp'

import v5 from '../assets/view5.webp'
const pictures = [v0, v1, v2, v3, v4, v5]
const $ = (q) => document.querySelector(q)
const canvas = $('canvas'),
  app = $('main'),
  panel = $('dialog'),
  poster = $('#poster')
createLanguageToggle({ sceneId: 'qingmingqiao' })
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
let api,
  controls,
  current = 0,
  transition,
  ride = null,
  paused = reduced,
  savedPaused = paused,
  time = 0,
  prev = 0,
  dirty = true
const label = (id, key, title) => {
  const el = $(id)
  el.innerHTML = icon(key)
  el.title = title
  el.setAttribute('aria-label', title)
}
for (const el of document.querySelectorAll('[data-icon]')) {
  el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon))
  if (el.title) el.setAttribute('aria-label', el.title)
}
const buttons = views.map(([name], i) => {
  let b = document.createElement('button')
  b.innerHTML = '<img alt="" src="' + pictures[i] + '"><span>' + name + '</span>'
  b.onclick = () => view(i)
  $('#views').append(b)
  return b
})
function view(i, instant = false) {
  if (ride != null) end(false)
  current = i
  const walk = i === 5
  $('#board').innerHTML = walk ? icon('go') + '沿街步行' : icon('boat') + '乘船穿桥'
  $('#route').textContent = walk ? '南长街步行' : '模拟游船'
  $('#exit').title = walk ? '结束步行' : '下船'
  $('#exit').setAttribute('aria-label', $('#exit').title)
  buttons.forEach((b, j) => b.setAttribute('aria-pressed', i === j))
  buttons[i].scrollIntoView({ block: 'nearest', inline: 'nearest' })
  poster.src = pictures[i]
  poster.alt = views[i][0] + '三维场景预览'
  if (!api) return
  const { camera, focus } = api,
    eye = camera.position.clone(),
    from = focus.clone()
  api.preset(i)
  // Close-range presets turn around a point just in front of the visitor.
  // Limit lateral travel so a drag cannot orbit through the opposite facade.
  const local = [1, 2, 3, 5].includes(i)
  controls.minDistance = local ? 0.35 : 4
  controls.maxDistance = local ? 1.84 : 142
  controls.enablePan = !local
  if (local) focus.sub(camera.position).setLength(1.1).add(camera.position)
  if (!reduced && !instant) {
    transition = { start: performance.now(), eye, from, to: focus.clone(), end: camera.position.clone() }
    const range = eye.distanceTo(transition.end)
    transition.lift = Math.min(range * 0.45, 18)
    camera.position.copy(eye)
    focus.copy(from)
  } else transition = null
  dirty = true
}
view(0)
function pause(value) {
  paused = value
  label('#pause', paused ? 'play' : 'pause', paused ? '播放动画' : '暂停动画')
  const activity = current === 5 ? '步行' : '航程'
  label(
    '#playing',
    paused ? 'play' : 'pause',
    (ride === journey ? '重播' : paused ? '继续' : '暂停') + activity
  )
  $('#position').setAttribute('aria-label', activity + '进度')
  dirty = true
}
function play() {
  if (ride === journey) ride = 0
  pause(!paused)
}
function board() {
  if (!api || ride !== null) return
  savedPaused = paused
  transition = null
  ride = 0
  controls.enabled = false
  app.classList.add('riding')
  $('#voyage').hidden = false
  $('#playing').focus()
  pause(false)
}
function end(reset = true) {
  if (ride == null) return
  ride = null
  app.classList.remove('riding')
  $('#voyage').hidden = true
  controls.enabled = true
  pause(savedPaused)
  if (reset) view(current, true)
}
function clean(value) {
  app.classList.toggle('clean', value)
  $('#reveal').hidden = !value
}
$('#hide').onclick = () => clean(true)
$('#reveal').onclick = () => clean(false)
$('#board').onclick = board
$('#exit').onclick = () => end()
$('#playing').onclick = $('#pause').onclick = play
$('#position').oninput = (e) => {
  ride = +e.target.value
  pause(true)
}
$('#about').onclick = $('#marker').onclick = () => panel.showModal()
$('#close').onclick = () => panel.close()
panel.onclick = (e) => {
  const r = panel.getBoundingClientRect()
  if (
    e.target === panel &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    panel.close()
}
$('#home').onclick = canvas.ondblclick = () => {
  if (ride == null) view(current)
}
$('#full').hidden = !document.fullscreenEnabled
$('#full').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
document.onfullscreenchange = () =>
  label(
    '#full',
    document.fullscreenElement ? 'shrink' : 'expand',
    document.fullscreenElement ? '退出全屏' : '全屏'
  )
const modes = [...$('#modes').children]
modes.forEach(
  (b, i) =>
    (b.onclick = () => {
      modes.forEach((c, j) => c.setAttribute('aria-pressed', j === i))
      api?.world.mode(i)
      dirty = true
    })
)
function zoom(scale) {
  if (!api || ride != null) return
  if (transition) view(current, true)
  api.camera.position.sub(api.focus).multiplyScalar(scale).add(api.focus)
  controls.update()
  dirty = true
}
$('#plus').onclick = () => zoom(0.78)
$('#minus').onclick = () => zoom(1.28)
document.addEventListener('keydown', (e) => {
  if (panel.open) return
  if (e.key === 'Escape') {
    if (app.classList.contains('clean')) clean(false)
    else end()
  }
  if (!api || e.target.matches('input')) return
  if (e.code === 'Space' && !e.target.matches('button,a')) {
    e.preventDefault()
    play()
  }
  if (ride != null) return
  if (e.key === 'Home') view(current)
  if ('=+'.includes(e.key)) zoom(0.78)
  if (e.key === '-') zoom(1.28)
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    view((current + (e.key === 'ArrowLeft' ? -1 : 1) + views.length) % views.length)
})
let pointer
canvas.onpointerdown = (e) => {
  pointer = [e.clientX, e.clientY]
}
canvas.onclick = (e) => {
  if (
    api &&
    ride == null &&
    pointer &&
    Math.hypot(pointer[0] - e.clientX, pointer[1] - e.clientY) < 4 &&
    api.hit(e.clientX, e.clientY)
  )
    panel.showModal()
}
function frame(now) {
  if (!api) return
  requestAnimationFrame(frame)
  const delta = Math.min(0.5, (now - prev) / 1000)
  prev = now
  if (document.hidden || panel.open || document.querySelector('#atlas-chooser[open]')) return
  const { camera, focus } = api
  if (transition) {
    const m = transition,
      k = smooth(0, 1200, now - m.start)
    focus.lerpVectors(m.from, m.to, k)
    camera.position.lerpVectors(m.eye, m.end, k)
    camera.position.y += Math.sin(k * Math.PI) * m.lift
    if (k >= 1) transition = null
    dirty = true
  }
  if (!dirty && paused) return
  if (!paused) time += delta
  if (ride != null) {
    if (!paused) {
      ride = Math.min(journey, ride + delta)
      if (ride === journey) pause(true)
    }
    $('#position').value = ride
    $('#elapsed').textContent =
      ride === journey ? '抵达 · 可重播' : '00:' + String(Math.floor(ride)).padStart(2, '0') + ' / 00:36'
  } else {
    focus.clamp(V(-32, 0.45, -118), V(35, 32, 120))
    camera.position.y = Math.max(1.15, camera.position.y)
    // Keep ordinary orbit views above the masonry and the waterfront roofs.
    const { x, z } = camera.position,
      bank = Math.abs(x + 0.089 * z)
    if (Math.abs(z) < 3.14 && Math.abs(x) < 21.8)
      camera.position.y = Math.max(camera.position.y, 9.19 - 0.284 * Math.max(0, Math.abs(x) - 1.55))
    if (Math.abs(z) > 7 && bank > 11.4 && (current === 0 || current === 4) && !transition) {
      camera.position.y = Math.max(camera.position.y, 1.2 + 14 * smooth(11.4, 16, bank))
    }
  }
  api.draw(time, ride, current === 5)
  const marker = $('#marker'),
    p = V(0, 8.62, 0).project(camera)
  const x = ((p.x + 1) * innerWidth) / 2,
    y = ((1 - p.y) * innerHeight) / 2 - 65
  marker.hidden =
    p.z >= 1 ||
    p.z < 0 ||
    x < 90 ||
    x > innerWidth - 90 ||
    y < 65 ||
    y > innerHeight - 167 ||
    current === 1 ||
    current === 5 ||
    !!transition
  marker.style.transform = 'translate(-50%,0) translate(' + x + 'px,' + y + 'px)'
  dirty = false
}
function fallback() {
  if (ride != null) end(false)
  clean(false)
  canvas.hidden = true
  poster.hidden = false
  app.classList.add('still')
  $('#state').hidden = false
  $('#state').textContent = '三维渲染不可用，已切换为静态导览'
  api = null
}
async function init() {
  try {
    if (!canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' }))
      return fallback()
    api = await engine(canvas)
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      fallback()
    })
    canvas.addEventListener('webglcontextrestored', () => location.reload())
    controls = new OrbitControls(api.camera, canvas)
    controls.target = api.focus
    controls.minPolarAngle = 0.085
    controls.maxPolarAngle = Math.PI * 0.585
    controls.addEventListener('start', () => {
      if (transition) view(current, true)
    })
    controls.addEventListener('change', () => (dirty = true))
    addEventListener('resize', () => {
      api?.size()
      dirty = true
    })
    pause(paused)
    view(0, true)
    frame(performance.now())
    poster.hidden = true
    $('#state').hidden = true
  } catch (e) {
    console.warn(e)
    fallback()
  }
}
init()
