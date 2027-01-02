import * as T from 'three'
import { makeWorld } from '../../../shared/render.js'
import { detailedLighting } from '../../../shared/refined-pass.js'
import { icon } from '../../../shared/icons.js'
import { createLanguageToggle } from '../../../shared/i18n.js'
import { buildDistrict } from './district.js'
import { createLook } from './camera.js'
import { lights } from './light.js'
import { views, tours, stops, labels, notes } from './settings.js'

import {
  bearing,
  walkSpeed,
  streetX,
  point,
  walk,
  full,
  pedestrianStart,
  pedestrianEnd
} from './alignment.js'

let tour = walk,
  speed = 1,
  updateDistrict
const $ = (q) => document.querySelector(q),
  main = $('main'),
  canvas = $('#scene'),
  poster = $('#poster')
const pictures = __PREVIEWS__,
  portraits = __PORTRAITS__
const portrait = matchMedia('(max-aspect-ratio: 4/5)')
function preview() {
  poster.src = (portrait.matches ? portraits : pictures)[current]
}
portrait.addEventListener('change', preview)
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const map = $('#map'),
  detail = $('#detail'),
  points = $('#points')
let renderer,
  world,
  boat,
  current = 0,
  mode = 2,
  playing = false,
  ride = null,
  previous = null
let last = 0,
  clock = 0,
  dirty = true,
  ready = false
const look = createLook(canvas, () => {
  dirty = true
})
const { camera, target } = look
for (const el of document.querySelectorAll('[data-icon]'))
  el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon))
for (const el of document.querySelectorAll('button[title]')) el.setAttribute('aria-label', el.title)

const buttons = []
const mapXY = (x, z) => [62 + x * 0.19, 12 + (full.metresAt(z) / full.length) * 328]
for (const [id, line] of [
  ['track', full.line],
  ['core', walk.line]
]) {
  $('#' + id).setAttribute('d', 'M' + line.map(([x, z]) => mapXY(x, z).join(' ')).join('L'))
}
const pins = stops.map(([z, name], i) => {
  const pin = document.createElement('button')
  const distance = full.metresAt(z)
  pin.innerHTML =
    '<span>' + name + '</span><small data-i18n-skip>' + (distance / 1000).toFixed(2) + ' km</small>'
  pin.onclick = () => {
    if (ride === null || z < pedestrianStart || z > pedestrianEnd) tour = full
    start(tour.metresAt(z) / walkSpeed, false)
  }
  $('#map-pins').append(pin)
  return pin
})
views.forEach((v, i) => {
  const b = document.createElement('button')
  b.className = 'view'
  b.innerHTML = '<img alt="" src="' + pictures[i] + '"><span>' + v.name + '</span>'
  b.onclick = () => setView(i)
  b.setAttribute('aria-label', v.name)
  $('#views').append(b)
  buttons.push(b)
})
const markers = notes.map((note) => {
  const button = document.createElement('button')
  button.className = 'point'
  button.innerHTML = '<i></i><span>' + note.name + '</span>'
  button.hidden = true
  button.onclick = () => openDetail(note)
  points.append(button)
  return { note, button, position: new T.Vector3(...note.at) }
})
function ui(i) {
  current = i
  buttons.forEach((b, j) => {
    b.setAttribute('aria-current', i === j)
    b.setAttribute('aria-pressed', i === j)
  })
  if (ride === null) buttons[i].scrollIntoView({ block: 'nearest', inline: 'nearest' })
  preview()
  poster.alt = views[i].name
}
function setView(i) {
  if (ride !== null) end(false)
  dismiss(false)
  ui(i)
  look.pose(views[i])
  if (ready && !reduced)
    canvas.animate([{ filter: 'brightness(.58)' }, { filter: 'brightness(1)' }], {
      duration: 380,
      easing: 'ease-out'
    })
}
function openDetail(note) {
  previous = look.snapshot()
  const [x, , z] = boat.position.toArray()
  look.pose(note.boat ? { eye: [x - 7.6, 2.25, z + 6], target: [x, 1.4, z] } : note)
  $('#detail h2').textContent = note.name
  $('#detail p').textContent = note.text
  detail.hidden = false
  $('#return').focus({ preventScroll: true })
}
function dismiss(restore = true) {
  if (!previous) return
  if (restore) look.pose(previous)
  previous = null
  detail.hidden = true
}
$('#return').onclick = $('#detail .dismiss').onclick = () => dismiss()
function showMap(show) {
  if (show) dismiss()
  map.hidden = !show
  $('#map-toggle').setAttribute('aria-expanded', show)
  dirty = true
}
$('#map-toggle').onclick = () => showMap(map.hidden)
$('#map-close').onclick = () => showMap(false)
$('#tags').onclick = () => {
  const active = $('#tags').getAttribute('aria-pressed') !== 'true'
  $('#tags').setAttribute('aria-pressed', active)
  dirty = true
}
function updateOverlay() {
  const angle = (look.heading * 180) / Math.PI
  $('#dial').style.transform = 'rotate(' + (180 - bearing - angle) + 'deg)'
  if (!map.hidden) {
    const { x, z } = camera.position
    const [u, v] = mapXY(x, z)
    $('#cursor').setAttribute('transform', 'translate(' + u + ' ' + v + ') rotate(' + angle + ')')
    const nearest = stops.reduce(
      (best, [at], i) => (Math.abs(z - at) < Math.abs(z - stops[best][0]) ? i : best),
      0
    )
    pins.forEach((pin, i) => pin.setAttribute('aria-pressed', i === nearest))
    $('#map-name').textContent =
      (full.metresAt(z) / 1000).toFixed(2) + ' / ' + (full.length / 1000).toFixed(2) + ' km'
  }
  points.hidden =
    ride !== null || previous !== null || !map.hidden || $('#tags').getAttribute('aria-pressed') === 'false'
  if (points.hidden || main.classList.contains('clean')) return
  const compact = innerWidth < 740,
    short = innerHeight < 620
  const gap = compact ? 22 : Math.min(88, Math.max(35, innerWidth * 0.042))
  const taken = []
  for (const { note, button, position } of markers) {
    if (!note.views.includes(current)) {
      button.hidden = true
      continue
    }
    const p = position.clone()
    if (note.boat) {
      if (
        (boat.position.z > 3 && current === 4) ||
        (current === 3 && Math.abs(boat.position.z - camera.position.z) > 85)
      ) {
        button.hidden = true
        continue
      }
      p.add(boat.position)
    }
    if (note.anchors?.[current]) p.fromArray(note.anchors[current])
    p.project(camera)
    const x = ((p.x + 1) * innerWidth) / 2,
      y = ((1 - p.y) * innerHeight) / 2
    const top = short ? 76 : compact ? 165 : 126
    const bottom = innerHeight - (short ? 76 : compact ? 151 : 124)
    if (Math.abs(p.z) > 1 || x < 18 || x > innerWidth - 78 || y < top || y > bottom) {
      button.hidden = true
      continue
    }
    button.hidden = false
    const length = button.lastElementChild.offsetWidth + gap
    const side = x - length < 10 ? 1 : x + length > innerWidth - 78 ? -1 : note.side
    // Raise a label over a narrow screen rather than covering the inscription.
    button.classList.toggle('above', compact && current === 0 && side !== note.side)
    const left = Math.min(x - 12, x + side * length),
      right = Math.max(x + 12, x + side * length)
    if (
      left < 5 ||
      right > innerWidth - 62 ||
      taken.some((b) => Math.abs(b.y - y) < 42 && b.right + 8 > left && b.left - 8 < right)
    ) {
      button.hidden = true
      continue
    }
    taken.push({ left, right, y })
    button.classList.toggle('left', side < 0)
    button.style.left = x + 'px'
    button.style.top = y + 'px'
  }
}
function clean(value) {
  main.classList.toggle('clean', value)
  for (const el of main.querySelectorAll('header,footer,#tools,#points,#map,#detail')) el.inert = value
  $('#reveal').hidden = !value
  dirty = true
}
$('#hide').onclick = () => clean(true)
$('#reveal').onclick = () => clean(false)
$('#about').onclick = () => $('#record').showModal()
$('#close').onclick = () => $('#record').close()
$('#record').onclick = (e) => {
  if (e.target !== e.currentTarget) return
  const r = e.target.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close()
}
$('#full').hidden = !document.fullscreenEnabled
$('#full').onclick = () => {
  const p = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
  p?.catch(() => {})
}
function action(b, glyph, label) {
  b.innerHTML = icon(glyph)
  b.title = label
  b.setAttribute('aria-label', label)
}
document.addEventListener('fullscreenchange', () =>
  action(
    $('#full'),
    document.fullscreenElement ? 'shrink' : 'expand',
    document.fullscreenElement ? '退出全屏' : '全屏'
  )
)
function changeMode(m) {
  mode = m
  document
    .querySelectorAll('[data-mode]')
    .forEach((b) => b.setAttribute('aria-pressed', +b.dataset.mode === mode))
  world?.mode(m)
  dirty = true
}
document.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => changeMode(+b.dataset.mode)))
$('#plus').onclick = () => look.magnify(1.25)
$('#minus').onclick = () => look.magnify(0.8)
$('#compass').onclick = look.north
$('#home').onclick = canvas.ondblclick = () => setView(0)

function setPlaying(on) {
  playing = on
  main.classList.toggle('playing', on)
  action($('#playing'), on ? 'pause' : 'play', on ? '暂停' : ride === tour.duration ? '重播' : '继续')
}
function time(seconds) {
  const n = Math.floor(seconds)
  return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
}
function updateRide() {
  const metres = Math.min(tour.length, ride * walkSpeed)
  const z = tour.zAt(metres),
    x = streetX(z)
  // Look along the next metres of the line, including the bend across the
  // northern intersection. Keep a horizontal tangent at either terminus.
  const ahead = tour.zAt(metres + 8),
    behind = tour.zAt(Math.min(metres, tour.length - 8))
  const eye = [x, 3.23 + (playing && !reduced ? 0.017 * Math.sin(metres * 5) : 0), z]
  const target = [x + streetX(ahead) - streetX(behind), 3.23 + 0.416, z + ahead - behind]
  look.pose({ eye, target }, playing)
  $('#position').value = ride
  const elapsed = time(ride) + ' / ' + time(tour.duration)
  if ($('#elapsed').textContent !== elapsed) $('#elapsed').textContent = elapsed
  const distance = (metres / 1000).toFixed(2) + ' / ' + (tour.length / 1000).toFixed(2) + ' km'
  if ($('#distance').textContent !== distance) $('#distance').textContent = distance
  const idx = z < -760 ? 0 : z < -300 ? 1 : z < -145 ? 2 : z < -70 ? 3 : z < 140 ? 4 : 5
  if (current !== idx) ui(idx)
}
function start(seconds = 0, auto = true) {
  if (!ready) return
  dismiss(false)
  showMap(false)
  ride = Math.min(seconds, tour.duration)
  main.classList.add('riding')
  $('#voyage').hidden = false
  $('#position').max = tour.duration
  $('#scope').value = String(tours.indexOf(tour))
  setPlaying(auto && ride < tour.duration)
  updateRide()
  $('#playing').focus({ preventScroll: true })
}
function end(reset = true) {
  ride = null
  setPlaying(false)
  main.classList.remove('riding')
  $('#voyage').hidden = true
  tour = walk
  if (reset) setView(current)
}
$('#board').onclick = () => start()
$('#scope').onchange = (e) => {
  tour = tours[+e.target.value]
  start(0, playing)
}
$('#speed').onclick = () => {
  speed = { 1: 4, 4: 12, 12: 32, 32: 1 }[speed]
  $('#speed').textContent = speed + '×'
}
$('#playing').onclick = () => {
  if (ride === tour.duration) {
    ride = 0
    setPlaying(true)
  } else setPlaying(!playing)
  updateRide()
}
$('#exit').onclick = () => end()
$('#position').oninput = (e) => {
  // Range controls can round a nonintegral maximum down by a few ulps.
  ride = tour.duration - Number(e.target.value) < 1e-6 ? tour.duration : Number(e.target.value)
  setPlaying(false)
  updateRide()
}
const dialogOpen = () => $('#record').open || document.querySelector('#atlas-chooser[open]')
document.addEventListener('keydown', (e) => {
  if (dialogOpen() || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Escape') {
    if (main.classList.contains('clean')) clean(false)
    else if (previous) dismiss()
    else if (!map.hidden) showMap(false)
    else if (ride !== null) end()
    return
  }
  if (e.target.matches('input,select')) return
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    setView((current + (e.key === 'ArrowRight' ? 1 : -1) + views.length) % views.length)
  else if (e.key === 'Home') setView(0)
  else if (ready && e.key.toLowerCase() === 'm') showMap(map.hidden)
})
function size() {
  if (!renderer) return
  const w = innerWidth,
    h = innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75, Math.sqrt(2200000 / (w * h))))
  renderer.setSize(w, h, false)
  look.resize()
}
addEventListener('resize', size)
function frame(now) {
  if (!ready) return
  requestAnimationFrame(frame)
  const dt = Math.max(0, Math.min(0.25, (now - last) / 1000))
  last = now
  if (document.hidden || dialogOpen()) return
  if (ride !== null && playing) {
    ride = Math.min(tour.duration, ride + dt * speed)
    if (ride === tour.duration) setPlaying(false)
    updateRide()
  }
  if (!reduced && !previous) {
    clock += dt
    // No water or boats are visible from within the enclosed shopping street.
    if (current >= 2 || ride !== null) dirty = true
  }
  if (!dirty) return
  updateDistrict(camera.position.z, camera.position.y)
  const z = ((clock * 0.65 + 98) % 245) - 120
  const [x, y] = point(1.35, 0.04 * Math.sin(clock * 1.5), z)
  boat.position.set(x, y, z)
  const yaw = Math.atan((point(1.35, 0, z + 3)[0] - point(1.35, 0, z - 3)[0]) / 6)
  boat.rotation.y = yaw
  world.uniforms.wakes.value[0].set(x - 5 * Math.sin(yaw), z - 5 * Math.cos(yaw))
  world.uniforms.bows.value[0].set(Math.sin(yaw), Math.cos(yaw))
  world.uniforms.hazeDensity.value = 1 - 0.66 * T.MathUtils.smoothstep(camera.position.y, 15, 62)
  world.draw(camera, target, camera.position.distanceTo(target), clock)
  updateOverlay()
  dirty = false
}
function fallback() {
  ready = false
  main.classList.remove('ready')
  main.classList.add('still')
  if (ride !== null) end()
  dismiss(false)
  showMap(false)
  clean(false)
  points.hidden = true
  $('#state').textContent = '当前设备显示静态预览'
}
setView(0)
createLanguageToggle({
  sceneId: 'nanchang-street',
  info: { features: Object.keys(labels), featuresEn: Object.values(labels) },
  root: main
})
$('#language').addEventListener('click', () => {
  dirty = true
})
async function init() {
  try {
    const context = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance'
    })
    if (!context) {
      fallback()
      return
    }
    canvas.addEventListener('webglcontextlost', fallback)
    renderer = new T.WebGLRenderer({ canvas, context })
    const scene = new T.Scene()
    world = await makeWorld(renderer, scene, {
      canal: true,
      lighting: detailedLighting,
      lights,
      refined: true
    })
    await document.fonts.load('90px Shan', '南长街').catch(() => {})
    ;({ boat, update: updateDistrict } = buildDistrict(scene, world))
    size()
    changeMode(mode)
    ready = true
    last = performance.now()
    frame(last)
    main.classList.add('ready')
    $('#board').disabled = false
    $('#state').textContent = '三维场景已就绪'
  } catch (e) {
    console.warn('Nanchang Street: static preview', e)
    fallback()
  }
}
init()
