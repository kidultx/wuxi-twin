import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createLanguageToggle } from './i18n.js'
export function startHeritageScene(config) {
  const $ = (q) => document.querySelector(q)
  const canvas = $('#scene'), main = document.querySelector('main')
  createLanguageToggle({ sceneId: config.id, info: config })
  const fallback = () => {
    main.classList.add('still')
    document.body.classList.add('still')
    $('#state').textContent = '当前设备显示静态预览'
  }
  let context
  try {
    context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  } catch {
    context = null
  }
  if (!context) {
    fallback()
    return
  }
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true })
  } catch {
    fallback()
    return
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight)
  renderer.shadowMap.enabled = true
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(config.sky[0])
  const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 500)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.target.set(0, 4, 0)
  controls.minDistance = 5
  controls.maxDistance = 140
  const world = new THREE.Group()
  scene.add(world)
  const sun = new THREE.DirectionalLight(config.sun[0], 3)
  sun.position.set(30, 60, 20)
  sun.castShadow = true
  scene.add(sun, new THREE.HemisphereLight(0xd8efff, 0x243a31, 1.5))
  const mat = (color, rough = 1) => new THREE.MeshStandardMaterial({ color, roughness: rough })
  const ground = mat(config.ground), roof = mat(config.roof), wall = mat(config.wall), accent = mat(config.accent)
  const box = (w, h, d, x, y, z, m = wall) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.castShadow = true; world.add(o); return o }
  const cyl = (r, h, x, y, z, m = accent) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), m); o.position.set(x, y + h / 2, z); o.castShadow = true; world.add(o); return o }
  const tree = (x, z, scale = 1) => { cyl(0.3 * scale, 2.6 * scale, x, 0, z, mat('#5b3926')); const o = new THREE.Mesh(new THREE.DodecahedronGeometry(2.3 * scale), mat('#315948')); o.position.set(x, 4 * scale, z); o.castShadow = true; world.add(o) }
  const roofedHouse = (x, z, w = 7, d = 5) => { box(w, 3, d, x, 0, z); const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, 2.2, 4), roof); r.rotation.y = Math.PI / 4; r.position.set(x, 4, z); r.castShadow = true; world.add(r); box(w * 0.75, 0.12, 0.1, x, 1.5, z - d / 2 - 0.05, accent) }
  const bridge = (x, z) => { const r = new THREE.Mesh(new THREE.TorusGeometry(7, 1.2, 8, 24, Math.PI), accent); r.rotation.z = Math.PI; r.scale.set(1, 0.6, 1); r.position.set(x, 1, z); world.add(r); box(15, 0.5, 2, x, 1.5, z, roof) }
  const water = (x, z, w, d) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: '#326775', transparent: true, opacity: 0.82, roughness: 0.25 })); o.rotation.x = -Math.PI / 2; o.position.set(x, 0.05, z); world.add(o) }
  const mountain = (x, z, w, h, color = '#2d5346') => { const o = new THREE.Mesh(new THREE.ConeGeometry(w, h, 5), mat(color)); o.position.set(x, h / 2 - 1, z); o.rotation.y = 0.4; world.add(o) }
  box(150, 0.8, 150, 0, -0.8, 0, ground)
  if (config.kind === 'town') { for (let x = -30; x <= 30; x += 10) { roofedHouse(x, -12, 7, 6); roofedHouse(x, 8, 7, 6) } water(0, 0, 10, 140); bridge(0, -22); for (let x = -28; x <= 28; x += 8) tree(x, -26 + (x % 16), 0.8); box(4, 8, 2, 0, 0, -42, accent); box(12, 0.7, 1.5, 0, 8, -42, roof) }
  if (config.kind === 'mountain') { mountain(-20, -20, 28, 30); mountain(18, -28, 34, 38); for (let i = -30; i <= 30; i += 7) tree(i, 18 - Math.abs(i) * 0.25, 1.1); for (let z = 25; z > -25; z -= 8) box(24, 0.28, 1.2, 0, 2 + (25 - z) * 0.18, z, accent); box(4, 3, 4, 8, 25, -15, roof) }
  if (config.kind === 'canal') { water(0, 0, 12, 145); for (let z = -52; z <= 52; z += 11) { roofedHouse(-12, z, 7, 8); roofedHouse(12, z, 7, 8) } bridge(0, -26); for (let z = -46; z <= 46; z += 9) cyl(0.18, 3, -7, 0, z, accent) }
  if (config.kind === 'hill') { mountain(-23, -20, 34, 24); mountain(25, -28, 42, 31); for (let r = 1; r < 6; r++) { const x = -25 + r * 10; box(42, 0.25, 1, x, 2 + r * 3, 14 - r * 7, accent) } for (let x = -28; x <= 28; x += 7) tree(x, 18, 0.9); box(8, 4, 6, 10, 18, -12, roof); box(10, 0.5, 3, 10, 22, -12, accent) }
  const buttons = config.points.map((p) => { const b = document.createElement('button'); b.textContent = p[0]; $('#views').append(b); return b })
  let current = 0, riding = false, ride = 0, paused = true
  function setView(i) { current = i; const p = config.points[i][1]; camera.position.set(...p); controls.target.set(0, 4, 0); controls.update(); buttons.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); $('#marker').textContent = config.points[i][0]; $('#marker').hidden = false; setTimeout(() => { $('#marker').hidden = true }, 2200) }
  buttons.forEach((b, i) => { b.onclick = () => setView(i) })
  setView(0)
  $('#board').onclick = () => { riding = true; paused = false; ride = 0; $('#voyage').hidden = false; $('#board').hidden = true; $('#views').hidden = true; $('#route').textContent = config.routeName }
  $('#playing').onclick = () => { paused = !paused; $('#playing').textContent = paused ? '▶' : '❚❚' }
  $('#exit').onclick = () => { riding = false; $('#voyage').hidden = true; $('#board').hidden = false; $('#views').hidden = false }
  $('#position').oninput = (e) => { ride = +e.target.value; paused = true; updateRide() }
  function updateRide() { const max = config.route.length - 1, t = ride * max, a = Math.floor(t), k = t - a, p = config.points[Math.min(a, config.points.length - 1)][1], q = config.points[Math.min(a + 1, config.points.length - 1)][1]; camera.position.set(...p).lerp(new THREE.Vector3(...q), k); controls.target.set(0, 4, 0); $('#elapsed').textContent = Math.round(ride * config.routeDuration) + 's / ' + config.routeDuration + 's'; $('#position').value = ride }
  $('#about').onclick = () => $('#record').showModal(); $('#close').onclick = () => $('#record').close(); $('#full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); $('#hide').onclick = () => main.classList.add('clean'); $('#reveal').onclick = () => main.classList.remove('clean'); $('#home').onclick = () => setView(0); $('#plus').onclick = () => { camera.position.sub(controls.target).multiplyScalar(0.8).add(controls.target) }; $('#minus').onclick = () => { camera.position.sub(controls.target).multiplyScalar(1.25).add(controls.target) }
  document.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { const mode = +b.dataset.mode; document.querySelectorAll('[data-mode]').forEach((x) => x.setAttribute('aria-pressed', x === b)); scene.background = new THREE.Color(config.sky[mode]); sun.color = new THREE.Color(config.sun[mode]); sun.intensity = [3, 2, 1][mode] })
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight) })
  let last = performance.now(); function animate(now) { requestAnimationFrame(animate); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (riding && !paused) { ride = Math.min(1, ride + dt / config.routeDuration); updateRide(); if (ride >= 1) paused = true } controls.update(); renderer.render(scene, camera) }
  try { animate(last); main.classList.add('ready'); $('#state').textContent = '三维场景已就绪' } catch { fallback() }
}
