import * as T from 'three'
import { makeWorld } from '../render.js'
import { detailedLighting } from '../refined-pass.js'
import { icon } from '../icons.js'
import { createLanguageToggle } from '../i18n.js'
import { createLook } from './camera.js'
export function startScene(config, { buildDistrict, makeRiverSurface, makeLakeSurface }) {
  const { sceneId, views, notes, tour, labels, bearing, lights = '', stops } = config
  const speeds = tour.speeds ?? [1, 4, 12, 32]
  let speed = speeds[0]
  Object.assign(labels, {
    开始漫游: tour.focus ? 'Start flight' : 'Start walk',
    地图: 'Map',
    标注: 'Labels',
    游览地图: 'Tour map',
    暂停: 'Pause',
    继续: 'Resume',
    重播: 'Replay',
    播放速度: 'Playback speed',
    '当前设备显示静态预览，可切换下方视点。': 'Static preview. Choose a view below.',
    '拖动环顾，滚轮或双指缩放。点标注近观，按 Esc 返回。按 M 打开地图，点站名跳转。':
      'Drag to look around. Pinch or scroll to zoom. Select a label for a close-up and press Esc to return. Press M for the map and choose a stop.',
    '地形与路线参考公开地图，局部路段、建筑和植被为模拟，不用于导航或测量。':
      'Terrain and routes follow public maps. Some links, buildings and trees are simulated. Unsuitable for navigation or surveying.'
  })
  for (const n of notes) {
    labels[n.name] = n.en
    labels[n.text] = n.translation
  }
  for (const [, name, en] of stops) labels[name] = en
  const $ = (q) => document.querySelector(q),
    main = $('main'),
    canvas = $('#scene'),
    poster = $('#poster')
  const details = __DETAIL_PREVIEWS__
  const pictures = __PREVIEWS__,
    portraits = __PORTRAITS__
  const portrait = matchMedia('(max-aspect-ratio: 4/5)')
  function preview() {
    poster.src =
      previous && !ready && details[current]
        ? details[current]
        : (portrait.matches ? portraits : pictures)[current]
  }
  portrait.addEventListener('change', preview)
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
  const map = $('#map'),
    detail = $('#detail'),
    points = $('#points')
  let renderer,
    world,
    current = 0,
    mode = 0,
    playing = false,
    ride = null,
    previous = null
  let last = 0,
    clock = 0,
    dirty = true,
    ready = false
  const look = createLook(
    canvas,
    () => {
      dirty = true
    },
    bearing
  )
  const { camera, target } = look
  for (const el of document.querySelectorAll('[data-icon]'))
    el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon))
  for (const el of document.querySelectorAll('button[title]')) el.setAttribute('aria-label', el.title)

  const buttons = []
  const { project, features } = config.map
  $('#intro').textContent = config.intro
  $('#features').innerHTML = features
  $('#track').setAttribute('d', 'M' + tour.nodes.map(([x, z]) => project(x, z).join(' ')).join('L'))
  const pins = stops.map(([metres, name], i) => {
    const [x, y] = project(...tour.at(metres))
    $('#dots').insertAdjacentHTML(
      'beforeend',
      '<circle r="3.1" fill="#fceac2" stroke="#674625" cx="' + x + '" cy="' + y + '"/>'
    )
    const b = document.createElement('button')
    b.innerHTML = '<span>' + name + '</span><small data-i18n-skip>' + Math.round(metres) + ' m</small>'
    b.onclick = () => start(metres / tour.pace, false)
    $('#map-pins').append(b)
    return b
  })
  if (config.map.viewPins) {
    $('#plan').removeAttribute('aria-hidden')
    $('#cursor').style.pointerEvents = 'none'
    for (const [i, v] of views.entries()) {
      const [x, z] = project(...v.pin)
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      g.setAttribute('transform', 'translate(' + x + ' ' + z + ')')
      g.setAttribute('role', 'button')
      g.setAttribute('aria-label', v.name)
      g.setAttribute('tabindex', '0')
      g.style.cursor = 'pointer'
      g.onkeydown = (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          setView(i)
        }
      }
      g.innerHTML =
        '<circle r="8" fill="#173f37" stroke="#f9e9bc"/><text font-size="10" text-anchor="middle" y="3.5" fill="#fff">' +
        (i + 1) +
        '</text>'
      g.onclick = () => setView(i)
      $('#dots').append(g)
    }
  }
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
    const n = notes.find((n) => n.views.includes(i))
    $('#detail-button').hidden = !n || !details[i]
    if (n) $('#detail-button').textContent = n.name
  }
  function setView(i) {
    if (ride !== null) end(false)
    if (!map.hidden) showMap(false)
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
    if (ready) look.pose(note)
    else preview()
    $('#detail h2').textContent = note.name
    $('#detail p').textContent = note.text
    detail.hidden = false
    $('#return').focus({ preventScroll: true })
  }
  function dismiss(restore = true) {
    if (!previous) return
    if (restore) look.pose(previous)
    previous = null
    if (!ready) preview()
    detail.hidden = true
  }
  $('#detail-button').onclick = () => openDetail(notes.find((n) => n.views.includes(current)))
  $('#return').onclick = $('#detail .dismiss').onclick = () => dismiss()
  function showMap(show) {
    if (show) {
      dismiss()
      if (playing) {
        setPlaying(false)
        updateRide()
      }
    }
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
      const s = ride === null ? tour.nearest(x, z)[0] : ride * tour.pace
      const [u, v] = project(x, z)
      $('#cursor').style.display = u >= 0 && u <= 300 && v >= 0 && v <= 159 ? '' : 'none'
      $('#cursor').setAttribute('transform', 'translate(' + u + ' ' + v + ') rotate(' + angle + ')')
      const nearest = stops.reduce(
        (best, [d], i) => (Math.abs(s - d) < Math.abs(s - stops[best][0]) ? i : best),
        0
      )
      pins.forEach((b, i) => b.setAttribute('aria-pressed', nearest === i))
    }
    points.hidden =
      ride !== null || previous !== null || !map.hidden || $('#tags').getAttribute('aria-pressed') === 'false'
    main.classList.remove('detail-link')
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
      button.classList.toggle('above', compact && side !== note.side)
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
    main.classList.toggle('detail-link', !taken.length && compact)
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
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      e.target.close()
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
    const metres = Math.min(tour.length, ride * tour.pace)
    const eye = tour.eye(metres)
    const from = tour.eye(Math.min(metres, tour.length - 5)),
      to = tour.eye(Math.min(tour.length, metres + 5))
    const target = tour.focus?.(metres) ?? eye.map((v, i) => v + (to[i] - from[i]) * (i === 1 ? 0.77 : 1))
    if (!tour.focus && playing && !reduced && speed === 1) eye[1] += 0.018 * Math.sin(metres * 5)
    look.pose({ eye, target }, playing)
    const value = tour.readout(metres)
    if ($('#route').textContent !== value) $('#route').textContent = value
    $('#position').value = ride
    const elapsed = time(ride) + ' / ' + time(tour.duration)
    if ($('#elapsed').textContent !== elapsed) $('#elapsed').textContent = elapsed
    const distance = (metres / 1000).toFixed(2) + ' / ' + (tour.length / 1000).toFixed(2) + ' km'
    if ($('#distance').textContent !== distance) $('#distance').textContent = distance
    const idx = stops.reduce((last, [d, , , i]) => (metres >= d ? i : last), 0)
    if (idx !== current) ui(idx)
  }
  function start(seconds = 0, auto = true) {
    if (!ready) return
    dismiss(false)
    showMap(false)
    ride = tour.duration - seconds < 1e-6 ? tour.duration : seconds
    main.classList.add('riding')
    $('#voyage').hidden = false
    $('#position').max = tour.duration
    setPlaying(auto && ride < tour.duration)
    updateRide()
    $('#playing').focus({ preventScroll: true })
  }
  function end(reset = true) {
    ride = null
    setPlaying(false)
    main.classList.remove('riding')
    $('#voyage').hidden = true
    if (reset) setView(current)
  }
  $('#board').onclick = () => start()
  $('#speed').onclick = () => {
    speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length]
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
      if (makeRiverSurface && (current === 4 || ride !== null)) dirty = true
    }
    if (!dirty) return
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
    sceneId,
    config: { views },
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
        canal: !!makeRiverSurface,
        water: !!(makeRiverSurface || makeLakeSurface),
        waterGeometry: makeRiverSurface?.() ?? makeLakeSurface?.(),
        lighting: [[[0.58, 0.86, 0.5], ...detailedLighting[0].slice(1)], ...detailedLighting.slice(1)],
        lights:
          lights +
          `
        #ifdef SIGN
        c+=base*vec3(.24,.21,.18);
        #endif
      `,
        refined: true
      })
      world.uniforms.hazeDensity.value = makeRiverSurface ? 0.035 : 0.004
      await document.fonts.load('90px Shan', '惠山').catch(() => {})
      buildDistrict(scene, world)
      size()
      changeMode(mode)
      ready = true
      last = performance.now()
      frame(last)
      main.classList.add('ready')
      $('#board').disabled = false
      $('#state').textContent = '三维场景已就绪'
    } catch (e) {
      console.warn(sceneId + ' static preview', e)
      fallback()
    }
  }
  init()
}
