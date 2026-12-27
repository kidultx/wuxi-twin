import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createLanguageToggle } from './i18n.js'

// The four heritage scenes share a renderer, but each one gets a distinct
// procedural kit. This keeps the offline bundle small while making the places
// read as streets, mountains, canals, and terraces instead of four blank demos.
export function startHeritageScene(config) {
  const $ = (q) => document.querySelector(q)
  const canvas = $('#scene')
  const main = document.querySelector('main')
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
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(config.sky[0])
  scene.fog = new THREE.Fog(config.sky[0], 82, 235)
  const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 650)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.075
  controls.target.set(0, 4, 0)
  controls.minDistance = 2.5
  controls.maxDistance = 180

  const world = new THREE.Group()
  scene.add(world)
  const sun = new THREE.DirectionalLight(config.sun[0], 3.2)
  sun.position.set(45, 75, 25)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.left = -100
  sun.shadow.camera.right = 100
  sun.shadow.camera.top = 100
  sun.shadow.camera.bottom = -100
  scene.add(sun)
  scene.add(new THREE.HemisphereLight(0xd8efff, 0x243a31, 1.65))

  const materialCache = new Map()
  const material = (color, roughness = 0.9, metalness = 0, emissive = null) => {
    const key = [color, roughness, metalness, emissive].join('|')
    if (!materialCache.has(key)) {
      materialCache.set(
        key,
        new THREE.MeshStandardMaterial({
          color,
          roughness,
          metalness,
          emissive: emissive || '#000000',
          emissiveIntensity: emissive ? 1.1 : 0
        })
      )
    }
    return materialCache.get(key)
  }
  const ground = material(config.ground)
  const wall = material(config.wall)
  const roofMaterial = material(config.roof, 0.88)
  const wood = material('#5b3926')
  const darkWood = material('#36231d')
  const stone = material('#8b9388', 0.98)
  const paleStone = material('#b8b19a', 0.96)
  const foliage = material('#315948')
  const bambooLeaf = material('#567d51')
  const flowerPink = material('#e8899d', 0.75)
  const flowerGold = material('#f4c957', 0.75)
  const flowerLavender = material('#a889cf', 0.75)
  const lanternMaterial = material('#ffd26f', 0.6, 0, '#ff8a2a')
  const whiteLantern = material('#ffe1a5', 0.6, 0, '#ffb54a')

  const waterSurfaces = []
  const animatedBoats = []
  const lanterns = []
  const swayTrees = []

  const add = (object, parent = world) => {
    parent.add(object)
    return object
  }
  const box = (w, h, d, x, y, z, mat = wall, cast = true, receive = true) => {
    const object = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    object.position.set(x, y + h / 2, z)
    object.castShadow = cast
    object.receiveShadow = receive
    return add(object)
  }
  const cylinder = (radius, height, x, y, z, mat = stone, radial = 12) => {
    const object = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, radial), mat)
    object.position.set(x, y + height / 2, z)
    object.castShadow = true
    return add(object)
  }
  const cone = (radius, height, x, y, z, mat = foliage, radial = 8) => {
    const object = new THREE.Mesh(new THREE.ConeGeometry(radius, height, radial), mat)
    object.position.set(x, y + height / 2, z)
    object.castShadow = true
    return add(object)
  }
  const sphere = (radius, x, y, z, mat = foliage) => {
    const object = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8), mat)
    object.position.set(x, y, z)
    object.castShadow = true
    return add(object)
  }
  const slab = (w, d, x, y, z, mat = stone) => box(w, 0.18, d, x, y, z, mat, false, true)
  const water = (x, z, w, d, mat = new THREE.MeshStandardMaterial({ color: '#3c8791', roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.82 })) => {
    const object = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 18, 36), mat)
    object.rotation.x = -Math.PI / 2
    object.position.set(x, 0.08, z)
    object.receiveShadow = true
    add(object)
    waterSurfaces.push({ object, base: 0.08, phase: waterSurfaces.length * 0.73 })
    for (let i = -Math.floor(d / 12); i <= Math.floor(d / 12); i++) {
      const ripple = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.55, 0.035),
        new THREE.MeshBasicMaterial({ color: '#b9e4dd', transparent: true, opacity: 0.18 })
      )
      ripple.rotation.x = -Math.PI / 2
      ripple.position.set(x + ((i * 17) % Math.max(2, w / 2)), 0.12, z + i * 10.5)
      add(ripple)
    }
    return object
  }
  const roof = (w, d, x, y, z, mat = roofMaterial) => {
    const object = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.5, 4), mat)
    object.rotation.y = Math.PI / 4
    object.position.set(x, y + 1.25, z)
    object.castShadow = true
    return add(object)
  }
  const traditionalHouse = (x, z, w = 8, d = 6, height = 3.5, variant = 0) => {
    const base = box(w, height, d, x, 0, z, variant % 3 === 0 ? wall : material('#d8b983'), true, true)
    roof(w, d, x, height, z, variant % 2 ? material('#55302b') : roofMaterial)
    box(w + 0.55, 0.16, d + 0.55, x, height + 0.1, z, darkWood, true, false)
    const front = z - d / 2 - 0.08
    box(1.05, 1.8, 0.12, x, 0.2, front, darkWood)
    box(0.16, 2.15, 0.16, x - w * 0.34, 0.1, front, wood)
    box(0.16, 2.15, 0.16, x + w * 0.34, 0.1, front, wood)
    for (const side of [-1, 1]) box(1.05, 0.9, 0.1, x + side * w * 0.27, 1.25, front - 0.01, variant % 2 ? paleStone : material('#b9d0c6'))
    box(w * 0.55, 0.14, 0.12, x, height * 0.58, front - 0.04, wood)
    if (variant % 2 === 0) {
      box(w * 0.62, height * 0.7, d * 0.34, x + w * 0.55, 0, z + d * 0.28, wall)
      roof(w * 0.68, d * 0.42, x + w * 0.55, height * 0.7, z + d * 0.28, roofMaterial)
    }
    return base
  }
  const canalShop = (x, z, side, variant = 0) => {
    const width = 8 + (variant % 3)
    const depth = 7.4
    const height = 3.5 + (variant % 2) * 0.45
    traditionalHouse(x, z, width, depth, height, variant)
    const face = x + side * (width / 2 + 0.08)
    box(0.14, 1.85, 1.15, face, 0.2, z, darkWood)
    for (const dz of [-2.25, 2.25]) box(0.12, 0.92, 1.15, face, 1.28, z + dz, variant % 2 ? paleStone : material('#b9d0c6'))
    box(1.15, 0.14, depth * 0.9, x + side * (width / 2 + 0.55), height * 0.68, z, roofMaterial)
    box(0.22, 0.12, depth * 0.96, x + side * (width / 2 + 1.05), height * 0.6, z, wood)
    box(0.13, 0.5, 1.25, x + side * (width / 2 + 0.2), height * 0.75, z, material(config.accent))
    lantern(x + side * (width / 2 + 0.9), height * 0.58, z, 0.42)
  }
  const canalPier = (x, z, side) => {
    const center = x + side * 6.5
    box(10, 0.22, 2.7, center, 0.12, z, paleStone, true, true)
    for (const dx of [-3.8, 3.8]) cylinder(0.15, 0.85, center + dx, 0.12, z - 1.02, wood, 8)
    lantern(center + side * 3.5, 1.8, z, 0.55)
  }
  const screenWall = (x, z, w = 9, h = 3.4) => {
    box(w, h, 0.35, x, 0, z, paleStone)
    box(w * 0.76, 0.28, 0.2, x, h * 0.67, z - 0.22, darkWood)
    box(0.22, h * 0.72, 0.28, x - w * 0.38, 0.1, z - 0.22, wood)
    box(0.22, h * 0.72, 0.28, x + w * 0.38, 0.1, z - 0.22, wood)
  }
  const paifang = (x, z, scale = 1, mat = wood) => {
    const post = 0.55 * scale
    cylinder(post, 6 * scale, x - 4 * scale, 0, z, mat, 10)
    cylinder(post, 6 * scale, x + 4 * scale, 0, z, mat, 10)
    box(10 * scale, 0.7 * scale, 0.65 * scale, x, 5.7 * scale, z, mat)
    box(12 * scale, 0.3 * scale, 0.85 * scale, x, 6.4 * scale, z, roofMaterial)
    for (const side of [-1, 1]) box(0.25 * scale, 1.1 * scale, 0.3 * scale, x + side * 3.5 * scale, 6.55 * scale, z, material(config.accent))
  }
  const gate = (x, z, w = 7, h = 7, mat = roofMaterial) => {
    box(1.2, h, 1.2, x - w / 2, 0, z, wall)
    box(1.2, h, 1.2, x + w / 2, 0, z, wall)
    box(w + 1.5, 1.1, 1.5, x, h - 1, z, mat)
    roof(w + 2.2, 2.6, x, h, z, mat)
    box(w * 0.45, h * 0.63, 0.18, x, 0.1, z - 0.64, darkWood)
  }
  const pavilion = (x, z, scale = 1, mat = roofMaterial) => {
    const w = 6.4 * scale
    for (const dx of [-w / 2 + 0.4 * scale, w / 2 - 0.4 * scale])
      for (const dz of [-w / 2 + 0.4 * scale, w / 2 - 0.4 * scale]) cylinder(0.18 * scale, 3.4 * scale, x + dx, 0, z + dz, wood, 10)
    box(w, 0.25 * scale, w, x, 3.25 * scale, z, darkWood)
    roof(w + 1.3 * scale, w + 1.3 * scale, x, 3.45 * scale, z, mat)
  }
  const tree = (x, z, scale = 1, color = foliage) => {
    cylinder(0.24 * scale, 2.5 * scale, x, 0, z, wood, 9)
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1 * scale, 1), color)
    crown.position.set(x, 3.6 * scale, z)
    crown.castShadow = true
    add(crown)
    swayTrees.push({ object: crown, phase: swayTrees.length * 0.5 })
  }
  const bamboo = (x, z, scale = 1) => {
    for (let i = 0; i < 7; i++) {
      const dx = (i % 3 - 1) * 0.8 * scale + ((i * 13) % 5) * 0.08
      const dz = (i % 2 ? 1 : -1) * 0.65 * scale
      const h = (4.5 + (i % 3) * 0.7) * scale
      cylinder(0.11 * scale, h, x + dx, 0, z + dz, material('#6e8a43'), 8)
      for (let j = 1; j < 4; j++) box(0.35 * scale, 0.08, 0.08, x + dx + 0.18 * ((i + j) % 2 ? 1 : -1), j * h / 4, z + dz, bambooLeaf)
    }
  }
  const lantern = (x, y, z, scale = 1, mat = lanternMaterial) => {
    cylinder(0.18 * scale, 0.46 * scale, x, y, z, mat, 10)
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24 * scale, 10, 6), mat)
    cap.position.set(x, y + 0.52 * scale, z)
    add(cap)
    lanterns.push({ object: cap, phase: lanterns.length * 0.8 })
  }
  const streetLamp = (x, z, warm = true) => {
    cylinder(0.08, 2.6, x, 0, z, darkWood, 8)
    lantern(x, 2.55, z, 0.62, warm ? lanternMaterial : material('#d7eef0', 0.6, 0, '#87d0db'))
  }
  const stoneSteps = (x, z, count, width, rise, run, direction = 1) => {
    for (let i = 0; i < count; i++) box(width, 0.24 + i * rise, run, x, i * rise, z + i * run * direction, paleStone, true, true)
  }
  const mountain = (x, z, radius, height, color = '#2d5346', scaleX = 1) => {
    const object = cone(radius, height, x, -1, z, material(color), 7)
    object.scale.x = scaleX
    object.rotation.y = 0.35
    return object
  }
  const pagoda = (x, z, scale = 1) => {
    for (let i = 0; i < 5; i++) {
      const size = (3.8 - i * 0.55) * scale
      box(size, 1.05 * scale, size, x, i * 1.15 * scale, z, i % 2 ? wall : paleStone)
      box(size * 1.18, 0.18 * scale, size * 1.18, x, i * 1.15 * scale + 1.0 * scale, z, roofMaterial)
      cylinder(0.14 * scale, 0.8 * scale, x, i * 1.15 * scale + 1.2 * scale, z, darkWood, 8)
    }
    cone(0.7 * scale, 2.4 * scale, x, 6 * scale, z, roofMaterial, 6)
  }
  const bridge = (x, z, width = 15, mat = paleStone) => {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(width * 0.42, 0.78, 12, 32, Math.PI), mat)
    arch.rotation.z = Math.PI
    arch.scale.y = 0.62
    arch.position.set(x, 1.1, z)
    arch.castShadow = true
    add(arch)
    box(width, 0.48, 2.2, x, 1.45, z, mat)
    for (let i = -5; i <= 5; i++) cylinder(0.13, 0.55, x + i * 1.25, 1.95, z, wood, 8)
  }
  const boat = (x, z, scale = 1, rotation = 0, light = false) => {
    const group = new THREE.Group()
    group.position.set(x, 0.18, z)
    group.rotation.y = rotation
    const hull = new THREE.Mesh(new THREE.BoxGeometry(5.2 * scale, 0.55 * scale, 1.45 * scale), darkWood)
    hull.position.y = 0.35 * scale
    group.add(hull)
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.7 * scale, 1.25 * scale, 1.2 * scale), wall)
    cabin.position.set(-0.1 * scale, 1.05 * scale, 0)
    group.add(cabin)
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.75 * scale, 0.65 * scale, 4), roofMaterial)
    top.rotation.y = Math.PI / 4
    top.position.set(-0.1 * scale, 1.9 * scale, 0)
    group.add(top)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * scale, 0.07 * scale, 2.7 * scale, 8), wood)
    pole.position.set(1.45 * scale, 1.35 * scale, 0)
    group.add(pole)
    if (light) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2 * scale, 8, 6), lanternMaterial)
      lamp.position.set(0.9 * scale, 1.65 * scale, 0)
      group.add(lamp)
    }
    group.traverse((child) => {
      if (child.isMesh) child.castShadow = true
    })
    add(group)
    animatedBoats.push({ object: group, baseX: x, baseZ: z, phase: animatedBoats.length * 1.4, speed: 0.42 + animatedBoats.length * 0.04 })
    return group
  }
  const flowerField = (x, z, w, d, colors = [flowerPink, flowerGold, flowerLavender]) => {
    slab(w, d, x, 0.05, z, material('#4c7848'))
    const count = Math.max(18, Math.floor((w * d) / 9))
    for (let i = 0; i < count; i++) {
      const dx = ((i * 37) % 100) / 100 - 0.5
      const dz = ((i * 61) % 100) / 100 - 0.5
      const c = colors[i % colors.length]
      cylinder(0.035, 0.35 + (i % 3) * 0.06, x + dx * w, 0.15, z + dz * d, bambooLeaf, 6)
      sphere(0.13 + (i % 2) * 0.04, x + dx * w, 0.55 + (i % 3) * 0.06, z + dz * d, c)
    }
  }
  const teaRows = (x, z, rows, length, spacing = 2.4, direction = 1) => {
    for (let r = 0; r < rows; r++) {
      const rowZ = z + r * spacing * direction
      for (let i = 0; i < length; i++) {
        const rowX = x + i * 1.6 - length * 0.8
        cone(0.42, 0.85, rowX, 0.18, rowZ, material('#477b45'), 7)
      }
    }
  }

  const buildTown = () => {
    slab(78, 142, 0, -0.95, 0, ground)
    slab(18, 134, -1, 0, 0, material('#8d816e'))
    water(23, 0, 14, 142)
    slab(9, 142, 14, 0.1, 0, paleStone)
    for (let z = -56, i = 0; z <= 56; z += 11, i++) {
      traditionalHouse(-12 + (i % 2) * 2, z, 8 + (i % 3), 7, 3.6 + (i % 2) * 0.5, i)
      traditionalHouse(2 + (i % 2), z + 2, 7.5, 6.5, 3.2 + (i % 3) * 0.35, i + 1)
      traditionalHouse(34 + (i % 2), z + 4, 8, 7, 3.4 + (i % 2) * 0.4, i + 2)
      if (i % 2 === 0) streetLamp(11, z - 3)
      if (i % 3 === 0) lantern(17, 4.6, z, 0.7)
    }
    screenWall(-1, -8, 11, 3.8)
    traditionalHouse(-8, -16, 10, 8, 4.6, 4)
    traditionalHouse(7, -16, 9, 8, 4.6, 5)
    box(0.45, 4.5, 0.45, -1, 0, -8, darkWood)
    box(0.45, 4.5, 0.45, 1, 0, -8, darkWood)
    bridge(23, -29, 17)
    paifang(-1, 55, 1.05)
    gate(0, -59, 8, 7, roofMaterial)
    pagoda(-34, -55, 1.45)
    for (let x = -35; x <= 38; x += 9) tree(x, 64 + (x % 3) * 2, 0.8)
    for (let x = -34; x <= 35; x += 8) tree(x, -66 - (x % 2) * 2, 0.7)
    for (let i = -4; i <= 4; i++) bamboo(-26 + i * 1.5, -36 + (i % 2) * 3, 0.9)
    boat(23, 28, 0.9, Math.PI / 2, true)
    boat(23, -4, 0.72, -Math.PI / 2, true)
    boat(23, -48, 0.8, Math.PI / 2, false)
  }

  const buildMountain = () => {
    slab(150, 150, 0, -0.95, 0, ground)
    mountain(-27, -45, 20, 28, '#294d3f', 1.15)
    mountain(25, -54, 26, 34, '#315c48', 1.05)
    mountain(0, -30, 32, 18, '#3e6b51', 1.45)
    mountain(-60, -10, 24, 20, '#507b5d', 1.2)
    slab(82, 22, 0, 0.2, 34, material('#496f4b'))
    stoneSteps(-2, 28, 18, 10, 0.35, 2.6, -1)
    for (let i = 0; i < 8; i++) bamboo(-27 + (i % 4) * 2.2, 8 + Math.floor(i / 4) * 6, 1.05)
    for (let i = 0; i < 10; i++) bamboo(23 + (i % 5) * 2.1, 8 + Math.floor(i / 5) * 7, 0.9)
    gate(0, 31, 8, 6.4, roofMaterial)
    pavilion(10, -6, 1.05)
    pavilion(-14, -27, 0.8, material('#5d3428'))
    water(-8, 8, 9, 17)
    bridge(-8, 8, 10, paleStone)
    for (let i = 0; i < 12; i++) tree(-38 + (i % 6) * 12, 19 + Math.floor(i / 6) * 18, 0.75 + (i % 3) * 0.12)
    for (let i = 0; i < 11; i++) {
      const x = -53 + i * 10
      box(5 + (i % 3), 3 + (i % 4), 4, x, 0, 59 - (i % 2) * 3, material('#687875'), false)
    }
    box(120, 0.12, 38, 0, 0.12, 76, material('#4c8790'), false)
    for (let x = -47; x <= 47; x += 9) box(2.8, 5 + (Math.abs(x) % 4) * 1.4, 3, x, 0, 58, material('#73847c'), false)
  }

  const buildCanal = () => {
    slab(85, 150, 0, -0.95, 0, ground)
    water(0, 0, 21, 150)
    slab(27, 150, -24, 0, 0, material('#796f64'))
    slab(27, 150, 24, 0, 0, material('#857765'))
    for (let z = -58, i = 0; z <= 58; z += 10.5, i++) {
      canalShop(-25 + (i % 2), z, 1, i)
      canalShop(25 - (i % 2), z + 2, -1, i + 1)
      streetLamp(-12, z - 2, i % 2 === 0)
      streetLamp(12, z + 2, i % 2 !== 0)
      if (i % 2 === 0) lantern(-18, 4.7, z, 0.7)
    }
    bridge(0, -28, 22, paleStone)
    box(21, 0.22, 0.28, 0, 2.28, -29.15, darkWood)
    box(21, 0.22, 0.28, 0, 2.28, -26.85, darkWood)
    for (let x = -9; x <= 9; x += 3) {
      cylinder(0.11, 0.8, x, 1.95, -29.15, wood, 8)
      cylinder(0.11, 0.8, x, 1.95, -26.85, wood, 8)
    }
    paifang(0, 57, 1.15)
    gate(0, -61, 10, 7.5, roofMaterial)
    screenWall(-28, 20, 9, 3.2)
    screenWall(28, -7, 9, 3.2)
    canalPier(-24, 12, 1)
    canalPier(24, -4, -1)
    canalPier(-24, -42, 1)
    for (let z = -52; z <= 52; z += 13) {
      cylinder(0.12, 2.9, -10.8, 0, z, wood, 8)
      cylinder(0.12, 2.9, -13.0, 0, z, wood, 8)
      box(2.8, 0.18, 3.8, -11.9, 2.8, z, roofMaterial)
    }
    boat(-1, 31, 0.9, 0, true)
    boat(2, -2, 0.72, Math.PI, true)
    boat(-2, -48, 0.82, 0, true)
    for (let i = -4; i <= 4; i++) tree(-39 + i * 9, -67, 0.72)
    for (let i = -3; i <= 3; i++) tree(40 + i * 8, 66, 0.7)
    for (let z = -48; z <= 48; z += 12) {
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 15, 6), whiteLantern)
      line.rotation.z = Math.PI / 2
      line.position.set(0, 7.5, z)
      add(line)
      for (let x = -6; x <= 6; x += 3) lantern(x, 6.8, z, 0.42, whiteLantern)
    }
  }

  const buildHill = () => {
    slab(150, 150, 0, -0.95, 0, ground)
    mountain(-32, -35, 24, 17, '#315744', 1.2)
    mountain(30, -45, 28, 22, '#3d6a4c', 1.1)
    mountain(0, -18, 32, 14, '#5a7a51', 1.35)
    flowerField(-18, 55, 38, 23, [flowerPink, flowerGold, flowerLavender])
    flowerField(25, 39, 29, 20, [flowerGold, flowerPink])
    teaRows(-3, 34, 7, 20, 2.25, -1)
    teaRows(-28, 17, 5, 14, 2.4, -1)
    teaRows(28, 8, 5, 13, 2.5, -1)
    for (let r = 0; r < 7; r++) {
      const x = -34 + r * 10
      box(48 - r * 2.4, 0.28, 1.2, x, 1.5 + r * 2.5, 4 - r * 6, paleStone)
    }
    stoneSteps(0, 32, 16, 8, 0.25, 2.7, -1)
    pavilion(13, -13, 1.2)
    pavilion(-8, -35, 0.82, material('#5d3428'))
    pagoda(-17, -30, 1.05)
    gate(0, 49, 8, 6.5, roofMaterial)
    for (let i = 0; i < 18; i++) tree(-47 + (i % 9) * 11, 48 + Math.floor(i / 9) * 14, 0.65 + (i % 3) * 0.12)
    box(130, 0.12, 45, 0, 0.08, 78, material('#4d8b98'), false)
    for (let x = -55; x <= 55; x += 10) box(3.2, 4 + (x % 4) * 1.5, 3.2, x, 0, 57, material('#7a877c'), false)
  }

  if (config.kind === 'town') buildTown()
  if (config.kind === 'mountain') buildMountain()
  if (config.kind === 'canal') buildCanal()
  if (config.kind === 'hill') buildHill()

  const buttons = config.points.map((point) => {
    const button = document.createElement('button')
    button.textContent = point[0]
    $('#views').append(button)
    return button
  })
  let current = 0
  let riding = false
  let ride = 0
  let paused = true
  const targetFor = (index) => config.targets?.[index] || [0, 4, 0]
  const setView = (index) => {
    current = (index + config.points.length) % config.points.length
    const point = config.points[current][1]
    camera.position.set(...point)
    controls.target.set(...targetFor(current))
    controls.update()
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', current === i))
    $('#marker').textContent = config.points[current][0]
    $('#marker').hidden = false
    setTimeout(() => { $('#marker').hidden = true }, 2200)
  }
  buttons.forEach((button, index) => { button.onclick = () => setView(index) })
  setView(0)

  const updateRide = () => {
    const max = config.route.length - 1
    const t = ride * max
    const a = Math.floor(t)
    const k = t - a
    const p = config.points[Math.min(a, config.points.length - 1)][1]
    const q = config.points[Math.min(a + 1, config.points.length - 1)][1]
    const from = new THREE.Vector3(...p)
    const to = new THREE.Vector3(...q)
    camera.position.copy(from.lerp(to, k))
    const target = new THREE.Vector3(...targetFor(Math.min(a, config.points.length - 1)))
    const nextTarget = new THREE.Vector3(...targetFor(Math.min(a + 1, config.points.length - 1)))
    controls.target.copy(target.lerp(nextTarget, k))
    $('#elapsed').textContent = Math.round(ride * config.routeDuration) + 's / ' + config.routeDuration + 's'
    $('#position').value = ride
  }
  $('#board').onclick = () => {
    riding = true
    paused = false
    ride = 0
    $('#voyage').hidden = false
    $('#board').hidden = true
    $('#views').hidden = true
    $('#route').textContent = config.routeName
    updateRide()
  }
  $('#playing').onclick = () => {
    paused = !paused
    $('#playing').textContent = paused ? '▶' : '❚❚'
  }
  $('#exit').onclick = () => {
    riding = false
    paused = true
    $('#voyage').hidden = true
    $('#board').hidden = false
    $('#views').hidden = false
  }
  $('#position').oninput = (event) => {
    ride = +event.target.value
    paused = true
    updateRide()
  }
  $('#about').onclick = () => $('#record').showModal()
  $('#close').onclick = () => $('#record').close()
  $('#full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
  $('#hide').onclick = () => main.classList.add('clean')
  $('#reveal').onclick = () => main.classList.remove('clean')
  $('#home').onclick = () => setView(0)
  $('#plus').onclick = () => { camera.position.sub(controls.target).multiplyScalar(0.8).add(controls.target) }
  $('#minus').onclick = () => { camera.position.sub(controls.target).multiplyScalar(1.25).add(controls.target) }

  document.querySelectorAll('[data-mode]').forEach((button) => {
    button.onclick = () => {
      const mode = +button.dataset.mode
      document.querySelectorAll('[data-mode]').forEach((item) => item.setAttribute('aria-pressed', item === button))
      scene.background = new THREE.Color(config.sky[mode])
      scene.fog.color = new THREE.Color(config.sky[mode])
      sun.color = new THREE.Color(config.sun[mode])
      sun.intensity = [3.2, 2.1, 1.05][mode]
      lanterns.forEach(({ object }) => { object.material.emissiveIntensity = mode === 2 ? 2.2 : 0.75 })
    }
  })
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setSize(innerWidth, innerHeight)
  })

  let last = performance.now()
  function animate(now) {
    requestAnimationFrame(animate)
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    const t = now * 0.001
    if (riding && !paused) {
      ride = Math.min(1, ride + dt / config.routeDuration)
      updateRide()
      if (ride >= 1) paused = true
    }
    waterSurfaces.forEach(({ object, base, phase }) => { object.position.y = base + Math.sin(t * 0.7 + phase) * 0.025 })
    animatedBoats.forEach(({ object, baseX, baseZ, phase, speed }) => {
      object.position.y = 0.18 + Math.sin(t * 0.8 + phase) * 0.06
      object.position.x = baseX + Math.sin(t * speed + phase) * 0.9
      object.position.z = baseZ + Math.cos(t * speed * 0.76 + phase) * 0.7
    })
    lanterns.forEach(({ object, phase }) => { object.material.emissiveIntensity = 0.8 + Math.max(0, Math.sin(t * 2 + phase)) * 0.9 })
    swayTrees.forEach(({ object, phase }) => { object.rotation.z = Math.sin(t * 0.55 + phase) * 0.018 })
    controls.update()
    renderer.render(scene, camera)
  }
  try {
    animate(last)
    main.classList.add('ready')
    $('#state').textContent = '三维场景已就绪'
  } catch {
    fallback()
  }
}
