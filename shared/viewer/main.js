import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { icon } from '../icons.js'
import { V, clamp, lerp, smooth } from '../math.js'
import { createStage } from './stage.js'
import { planPanel } from './plan.js'
import { createLanguageToggle } from '../i18n.js'

const $ = (query) => document.querySelector(query)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const stamp = (sec) =>
  String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(Math.floor(sec % 60)).padStart(2, '0')
function label(element, title) {
  element.title = title
  element.setAttribute('aria-label', title)
}
function iconButton(button, symbol, title) {
  label(button, title)
  if (button.dataset.icon !== symbol || !button.firstElementChild) {
    button.dataset.icon = symbol
    button.innerHTML = icon(symbol)
  }
}
function add(parent, tag, text) {
  const node = document.createElement(tag)
  node.textContent = text
  parent.append(node)
  return node
}
function expose(node) {
  const row = node.parentElement
  if (
    node.offsetLeft < row.scrollLeft ||
    node.offsetLeft + node.offsetWidth > row.scrollLeft + row.clientWidth
  ) {
    row.scrollLeft = node.offsetLeft + node.offsetWidth * 0.5 - row.clientWidth * 0.5
  }
}

export function start({ createScene, config, info, pictures, portraits, plan }) {
  const { views, route } = config
  const main = $('main'),
    canvas = $('canvas'),
    poster = $('#poster'),
    sheet = $('#sheet')
  const marker = $('#marker'),
    status = $('#state'),
    slider = $('#position'),
    voyage = $('#voyage')
  const point = V()
  const look = route.look ?? [62, 22]
  let api,
    controls,
    flight,
    drag,
    dirty = true,
    cameraMoved = false,
    last = 0,
    light = config.initial
  let view = 0,
    time = config.startTime ?? 0,
    elapsed = null,
    paused = reduced,
    savedPaused = paused,
    turn = 0,
    tilt = 0
  document.body.dataset.scene = info.id
  const languageScene = info.id === 'jichang-garden' ? 'jichang' : info.id === 'lihu-wheel' ? 'lihu' : info.id
  createLanguageToggle({ sceneId: languageScene, info, config })
  for (const el of document.querySelectorAll('[data-icon]')) iconButton(el, el.dataset.icon, el.title)
  const panel = plan
    ? planPanel(plan, info, () => {
        dirty = true
      })
    : null
  $('.brand small').textContent = config.subtitle
  $('#category').textContent = info.district + '　·　' + info.theme
  $('#description').textContent = config.description
  $('#basis').textContent = config.basis
  $('#guide').textContent =
    '拖动环顾，捏合或滚轮缩放，双击画面复位。选择「' +
    route.name +
    '」进入模拟游线，点击节点或拖动进度条可跳转。' +
    (look[0] ? '途中可拖动环顾，点准星回正。' : '') +
    '按 Esc 返回。'
  if (config.guide) $('#guide').textContent += ' ' + config.guide
  if (panel)
    $('#guide').textContent +=
      ' 点击右侧地图按钮或按 M 查看模拟视点。经纬度按模型局部坐标估算，视点高度相对模型水面。'
  for (const [key, value] of config.facts) {
    const box = add($('dl'), 'div', '')
    add(box, 'dt', key)
    add(box, 'dd', value)
  }
  const source = info.sources[0]
  if (/^https?:/.test(source)) {
    $('#credit').href = source
    $('#credit').textContent = config.credit || '景区资料'
  } else $('#credit').hidden = true
  $('#osm').hidden = !info.sources.some((link) => link.includes('openstreetmap.org'))
  $('#board').innerHTML = icon(route.icon || 'walk')
  $('#board').append(route.name)
  $('#center').hidden = !look[0] && !look[1]
  $('#route').textContent = route.name
  label(slider, route.name + '进度')
  label($('#exit'), '结束' + route.name)
  slider.max = route.duration
  const modes = config.modes.map(([title, symbol], i) => {
    const b = add($('#modes'), 'button', '')
    iconButton(b, symbol, title)
    b.append(title)
    b.setAttribute('aria-pressed', i === light)
    b.onclick = () => {
      light = i
      modes.forEach((node, j) => node.setAttribute('aria-pressed', i === j))
      dirty = true
    }
    return b
  })
  const stops = route.stops.map(([value, name]) => {
    const b = add($('#steps'), 'button', name)
    b.title = stamp(value * route.duration) + ' · ' + name
    b.onclick = () => seek(value * route.duration, paused && elapsed !== route.duration)
    return b
  })
  const thumbs = views.map(({ name }, i) => {
    const button = add($('#views'), 'button', '')
    const photo = add(button, 'img', '')
    photo.src = pictures[i]
    photo.alt = ''
    photo.draggable = false
    add(button, 'span', name)
    button.onclick = () => choose(i)
    return button
  })
  function updatePoster() {
    poster.src = (innerWidth / innerHeight < 0.8 ? portraits : pictures)[view]
    poster.alt = info.name + ' · ' + views[view].name
  }
  function choose(index, instant = false) {
    if (elapsed !== null) exit(false)
    view = index
    const preset = views[index]
    cameraMoved = false
    thumbs.forEach((node, i) => node.setAttribute('aria-pressed', i === index))
    expose(thumbs[index])
    if (!poster.hidden) updatePoster()
    $('#spot').textContent = '当前视点　' + preset.name
    $('#note').textContent = preset.note
    marker.hidden = true
    if (preset.pin) {
      point.fromArray(preset.pin)
      marker.innerHTML = icon(preset.icon ?? 'pin')
      marker.append(preset.label || preset.name)
      label(marker, '查看' + preset.name + '介绍')
    }
    if (!api) return
    const dest = api.pose(view)
    const { camera, target } = api
    const { eye, aim, fov } = dest
    const distance = eye.distanceTo(aim)
    const close = preset.close
    if (close)
      aim
        .sub(eye)
        .setLength(preset.radius ?? 1.05)
        .add(eye)
    controls.minDistance = preset.min ?? (close ? 0.32 : Math.max(0.4, distance * 0.22))
    controls.maxDistance = preset.max ?? (close ? 1.75 : Math.max(32, distance * 2.6))
    controls.enablePan = !close
    controls.maxPolarAngle = preset.maxPolar ?? (close ? Math.PI * 0.76 : Math.PI * 0.56)
    const travel = eye.distanceTo(camera.position)
    if (reduced || instant || travel < 0.12) {
      flight = null
      target.copy(aim)
      camera.position.copy(eye)
      camera.fov = fov
    } else {
      const height = Math.min(travel * 0.33, Math.max(10, Math.abs(camera.position.y - eye.y) * 0.45 + 22))
      flight = {
        start: performance.now(),
        duration: clamp(650 + travel * 4, 720, 1450),
        from: camera.position.clone(),
        was: target.clone(),
        prev: camera.fov,
        height,
        dest
      }
    }
    dirty = true
  }
  function setPaused(flag) {
    paused = flag
    iconButton($('#pause'), paused ? 'play' : 'pause', paused ? '继续动画' : '暂停动画')
    const done = elapsed === route.duration
    iconButton(
      $('#playing'),
      done ? 'restart' : paused ? 'play' : 'pause',
      done ? '重新游览' : paused ? '继续游览' : '暂停游览'
    )
    dirty = true
  }
  function toggle() {
    if (elapsed === route.duration) seek(0, false)
    else setPaused(!paused)
  }
  function clean(hide) {
    main.classList.toggle('clean', hide)
    $('#reveal').hidden = !hide
    dirty = true
  }
  function zoom(factor) {
    if (!api || elapsed !== null) return
    if (flight) choose(view, true)
    cameraMoved = true
    api.camera.position.sub(api.target).multiplyScalar(factor).add(api.target)
    controls.update()
    dirty = true
  }
  function center() {
    turn = tilt = 0
    drag = null
    dirty = true
  }
  function seek(next, pause) {
    center()
    elapsed = clamp(next, 0, route.duration)
    setPaused(pause || elapsed === route.duration)
    updateJourney(0)
  }
  function enter() {
    if (!api || elapsed !== null) return
    flight = null
    savedPaused = paused
    controls.enabled = false
    main.classList.add('riding')
    voyage.hidden = false
    $('#playing').focus({ preventScroll: true })
    seek(0, false)
  }
  function exit(reset = true) {
    if (elapsed === null) return
    elapsed = null
    center()
    controls.enabled = true
    main.classList.remove('riding')
    voyage.hidden = true
    setPaused(savedPaused)
    if (reset) {
      choose(view, true)
      $('#board').focus({ preventScroll: true })
    }
  }
  function updateJourney(dt) {
    if (!paused) {
      elapsed = Math.min(route.duration, elapsed + dt)
      if (elapsed === route.duration) setPaused(true)
    }
    const progress = elapsed / route.duration
    let index = 0
    for (let i = 1; i < route.stops.length; i++) if (progress + 1e-6 >= route.stops[i][0]) index = i
    if (!stops[index].hasAttribute('aria-current')) {
      stops.forEach((b) => b.removeAttribute('aria-current'))
      stops[index].setAttribute('aria-current', 'step')
      expose(stops[index])
    }
    const readout = stamp(elapsed) + ' / ' + stamp(route.duration)
    slider.value = String(elapsed)
    if ($('#elapsed').textContent !== readout) {
      $('#elapsed').textContent = readout
      slider.setAttribute('aria-valuetext', readout)
    }
    return progress
  }
  function positionMarker() {
    if (!views[view].pin || flight || elapsed !== null || cameraMoved || main.classList.contains('clean')) {
      marker.hidden = true
      return
    }
    const p = point.clone().project(api.camera)
    const x = (p.x + 1) * innerWidth * 0.5,
      y = (1 - p.y) * innerHeight * 0.5 - 62
    marker.hidden =
      p.z < -1 ||
      p.z > 1 ||
      x < 78 ||
      x > innerWidth - 84 ||
      y < 68 ||
      y > innerHeight - 178 ||
      (y < 165 && x < 260)
    marker.style.transform = 'translate(-50%,0) translate(' + x + 'px,' + y + 'px)'
  }
  function tick(now) {
    if (!api) return
    const dt = last ? clamp((now - last) * 0.001, 0, 0.5) : 0
    last = now
    if (
      !document.hidden &&
      !sheet.open &&
      !document.querySelector('#atlas-chooser[open]') &&
      (dirty || !paused || flight)
    ) {
      if (flight) {
        const { start, duration, from, was, prev, height, dest } = flight
        const t = smooth(0, duration, now - start)
        const rise = Math.sin(t * Math.PI) * height
        api.camera.position.lerpVectors(from, dest.eye, t)
        api.camera.position.y += rise
        api.target.lerpVectors(was, dest.aim, t)
        api.target.y += rise * 0.32
        api.camera.fov = lerp(prev, dest.fov, t)
        if (t >= 1) flight = null
      }
      if (!paused) time += dt
      if (elapsed === null && !flight && cameraMoved) {
        api.camera.position.y = Math.max(api.camera.position.y, config.minY ?? 0.75)
        api.constrain?.(view)
      }
      const progress = elapsed === null ? null : updateJourney(dt)
      api.draw({ time, progress, view, mode: light, yaw: turn, pitch: tilt })
      panel?.draw(api, progress)
      positionMarker()
      dirty = false
    }
    requestAnimationFrame(tick)
  }
  $('#board').onclick = enter
  $('#exit').onclick = () => exit()
  $('#center').onclick = center
  $('#pause').onclick = $('#playing').onclick = toggle
  slider.oninput = () => seek(Number(slider.value), true)
  $('#home').onclick = () => choose(view)
  $('#plus').onclick = () => zoom(0.77)
  $('#minus').onclick = () => zoom(1.29)
  $('#hide').onclick = () => clean(true)
  $('#reveal').onclick = () => clean(false)
  $('#about').onclick = marker.onclick = () => sheet.showModal()
  $('#close').onclick = () => sheet.close()
  sheet.addEventListener('close', () => {
    last = 0
    dirty = true
  })
  sheet.onclick = (e) => {
    if (e.target !== sheet) return
    const r = sheet.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) sheet.close()
  }
  $('#full').hidden = !document.fullscreenEnabled
  $('#full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      clean(true)
    }
  }
  document.onfullscreenchange = () =>
    iconButton(
      $('#full'),
      document.fullscreenElement ? 'shrink' : 'expand',
      document.fullscreenElement ? '退出全屏' : '全屏'
    )
  canvas.ondblclick = () => (elapsed === null ? choose(view) : center())
  canvas.onpointerdown = (e) => {
    if (elapsed === null || !e.isPrimary) return
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, turn, tilt }
  }
  canvas.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return
    const k = Math.PI / 180
    turn = clamp(drag.turn + ((e.clientX - drag.x) * 1.8) / innerWidth, -k * look[0], k * look[0])
    tilt = clamp(drag.tilt - ((e.clientY - drag.y) * 1.35) / innerHeight, -k * look[1], k * look[1])
    dirty = true
  }
  canvas.onlostpointercapture =
    canvas.onpointerup =
    canvas.onpointercancel =
      () => {
        drag = null
      }
  addEventListener('keydown', (e) => {
    if (
      sheet.open ||
      document.querySelector('#atlas-chooser[open]') ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.defaultPrevented
    )
      return
    if (e.key === 'Escape') {
      if (main.classList.contains('clean')) clean(false)
      else if (elapsed !== null) exit()
      else if (panel?.isOpen()) panel.show(false)
      return
    }
    if (e.code === 'KeyM' && !e.repeat && panel && api && !main.classList.contains('clean'))
      panel.show(!panel.isOpen())
    if (e.code === 'Space' && api && !e.target.matches('button,a')) {
      e.preventDefault()
      toggle()
    }
    if (e.target.matches('input')) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home') e.preventDefault()
    if (elapsed !== null) {
      if (e.key === 'Home') center()
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
        seek(elapsed + (e.key === 'ArrowRight' ? 3 : -3), paused)
      return
    }
    if (e.key === 'Home') choose(view)
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      choose((view + views.length + (e.key === 'ArrowRight' ? 1 : -1)) % views.length)
      if (e.target.closest('#views')) thumbs[view].focus({ preventScroll: true })
    }
    if (e.key === '=' || e.key === '+') zoom(0.77)
    if (e.key === '-') zoom(1.29)
  })
  addEventListener('resize', () => {
    if (!poster.hidden) updatePoster()
    if (!api) return
    api.resize()
    if (!cameraMoved && elapsed === null) choose(view, true)
    else api.camera.fov = api.fieldOfView(view, elapsed !== null)
    dirty = true
  })
  document.addEventListener('visibilitychange', () => {
    last = 0
    dirty = true
  })
  function fallback() {
    if (elapsed !== null) exit(false)
    panel?.show(false)
    controls?.dispose()
    api = null
    marker.hidden = true
    clean(false)
    main.classList.remove('ready', 'loading')
    main.classList.add('still')
    canvas.hidden = true
    updatePoster()
    poster.hidden = false
    status.textContent = '当前设备使用静态导览，可切换下方视点'
    $('#guide').textContent =
      '当前设备显示静态预览。点击底部的缩略图或按左右方向键切换视点。在支持 WebGL 2 的浏览器中可以拖动视角、体验游线和场景互动。'
    status.hidden = false
  }
  async function init() {
    choose(0, true)
    try {
      api = await createStage(canvas, createScene, config)
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault()
        fallback()
      })
      canvas.addEventListener('webglcontextrestored', () => location.reload())
      controls = new OrbitControls(api.camera, canvas)
      controls.target = api.target
      controls.minPolarAngle = 0.065
      controls.addEventListener('start', () => {
        if (flight) choose(view, true)
        cameraMoved = true
      })
      controls.addEventListener('change', () => (dirty = true))
      setPaused(paused)
      choose(view, true)
      tick(performance.now())
      main.classList.remove('loading')
      main.classList.add('ready')
      poster.hidden = true
      status.hidden = true
    } catch (e) {
      console.warn('三维加载失败', e)
      fallback()
    }
  }
  init()
}
