// Offline validation: DEM, model mesh attributes, scenic flight, metadata,
// and generated fallback views. Run from anywhere with Node.
import * as T from 'three'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { detailViews } from '../src/detail-views.js'
import { readFileSync } from 'node:fs'
import { buildDistrict, makeLakeSurface } from '../src/district.js'
import { terrainY, rawHeight } from '../src/terrain.js'
import { views, route, routeDuration, routeSections, tour, stops } from '../src/settings.js'

const plot = { xmin: -435, xmax: 770, zmin: -390, zmax: 430 }
const info = JSON.parse(readFileSync(new URL('../scene.json', import.meta.url), 'utf8'))
const ctx = new Proxy(
  { measureText: (t) => ({ width: String(t).length * 70 }) },
  { get: (o, k) => o[k] ?? (() => {}) }
)
globalThis.document = { createElement: () => ({ width: 1024, height: 1024, getContext: () => ctx }) }
const scene = new T.Scene()
const material = new T.MeshBasicMaterial({ side: T.DoubleSide })
const world = {
  mesh(g, k) {
    const m = new T.Mesh(g, material)
    m.userData.kind = k
    scene.add(m)
    return m
  },
  material() {
    return material
  },
  prep(group) {
    return group
  }
}
await buildDistrict(scene, world)
scene.updateMatrixWorld(true)

test('Local and regional elevations preserve the real hill/foothill contrast', () => {
  assert(terrainY(-35, -25) > 120, 'Summit terrace')
  assert(terrainY(570, 60) < 45, 'East-foot lavender garden')
  assert(rawHeight(30, -65) > 130, 'DEM peak')
  const sample = []
  for (let x = plot.xmin; x <= plot.xmax; x += 11)
    for (let z = plot.zmin; z <= plot.zmax; z += 11) sample.push(terrainY(x, z))
  assert(sample.every(Number.isFinite))
  assert(Math.max(...sample) - Math.min(...sample) > 100)
})

test('Indexed landscape and model geometry have valid coordinates and attributes', () => {
  let count = 0,
    triangles = 0,
    leaf = 0
  scene.traverse((o) => {
    if (!o.isMesh) return
    const g = o.geometry,
      position = g.getAttribute('position')
    count++
    assert(position?.count >= 3)
    assert(position.array.every(Number.isFinite))
    for (const name of ['normal', 'color', 'uv', 'root', 'shape', 'tint']) {
      const attr = g.getAttribute(name)
      if (attr) assert(attr.array.every(Number.isFinite), 'Invalid ' + name)
    }
    if (g.index) {
      assert(g.index.count > 0 && g.index.count % 3 === 0)
      assert(g.index.array.every((i) => i >= 0 && i < position.count))
      triangles += g.index.count / 3
    } else {
      assert.equal(position.count % 3, 0)
      triangles += position.count / 3
    }
    if (o.userData.kind === 'LEAF') leaf += g.getAttribute('root')?.count || 0
  })
  assert(count >= 8 && triangles >= 10000, 'Expected developed 3D landscape')
  assert(leaf >= 1000, 'Forest canopy instances present')
  console.log(count, 'meshes,', triangles, 'triangles,', leaf, 'foliage instances')
  const lake = makeLakeSurface()
  assert(lake.getAttribute('position').array.every(Number.isFinite))
})

test('Scenic viewpoints are clear of modeled ground and agree with atlas metadata', () => {
  assert.equal(views.length, 8)
  assert.equal(info.points.length, views.length)
  for (let i = 0; i < views.length; i++) {
    const { name, eye, target, pin } = views[i]
    assert(eye.every(Number.isFinite) && target.every(Number.isFinite) && pin.every(Number.isFinite))
    assert(eye[1] - terrainY(eye[0], eye[2]) >= 1.8, name + ' eye too low')
    assert(Math.hypot(...eye.map((x, j) => x - target[j])) > 1, name + ' empty look vector')
    assert.equal(info.points[i][0], name)
    assert(
      info.points[i][1].every((x, j) => Math.abs(x - eye[j]) < 0.05),
      name + ' metadata coordinate mismatch'
    )
  }
})

test('Scenic flight progress and clearances are continuous above terrain', () => {
  assert.equal(info.routeDuration, routeDuration)
  assert.deepEqual(
    info.route,
    routeSections.map(([, i]) => views[i].name)
  )
  assert.equal(route[0][0], 0)
  assert.equal(route.at(-1)[0], 1)
  for (let i = 1; i < route.length; i++) {
    const [a, x, z, h] = route[i - 1],
      [b, X, Z, H] = route[i]
    assert(b > a)
    const n = Math.max(3, Math.ceil(Math.hypot(X - x, Z - z) / 2))
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        xx = T.MathUtils.lerp(x, X, t),
        zz = T.MathUtils.lerp(z, Z, t)
      const ground = terrainY(xx, zz),
        clearance = T.MathUtils.lerp(h, H, t),
        alt = ground + clearance
      assert(Number.isFinite(alt) && clearance >= 2.0, 'Low flight segment ' + i)
      assert(alt < 300, 'Invalid flight altitude ' + i)
    }
  }
})

test('The rendered flight tracks the mountain and stops, including its last frame', () => {
  assert.equal(info.routeLength, tour.length)
  assert.equal(stops.at(-1)[0], tour.length)
  assert.equal(terrainY(30, -75) + 4, 146)
  let previous
  for (let i = 0; i <= routeDuration * 30; i++) {
    const s = (i / (routeDuration * 30)) * tour.length
    const p = new T.Vector3(...tour.eye(s))
    const target = new T.Vector3(...tour.focus(s))
    assert(p.y >= terrainY(p.x, p.z) + 3, 'Flight intersects terrain')
    assert(Math.abs(target.distanceTo(p) - 20) < 0.001, 'Invalid gaze')
    if (previous) assert(previous.distanceTo(p) < 2, 'Discontinuous shot')
    previous = p
  }
})

test('All eight phone previews match the portrait aspect ratio', async () => {
  for (const [i] of views.entries()) {
    const file = new URL('../assets/portrait' + i + '.webp', import.meta.url)
    const { width, height, format } = await sharp(readFileSync(file)).metadata()
    assert.equal(format, 'webp')
    assert(width >= 800 && height > width)
  }
})

test('Eight fallback assets are valid offline WebP previews', async () => {
  for (let i = 0; i < views.length; i++) {
    const buf = readFileSync(new URL('../assets/view' + i + '.webp', import.meta.url))
    const { width, height, format } = await sharp(buf).metadata()
    assert.equal(format, 'webp')
    assert.equal(width, 1200)
    assert.equal(height, 750)
    assert(buf.length > 10000, 'Unexpectedly small preview ' + i)
  }
})

test('Six inspection views have valid above-ground camera poses and offline images', async () => {
  assert.equal(Object.keys(detailViews).length, 6)
  for (const [i, d] of Object.entries(detailViews)) {
    assert([...d.eye, ...d.target].every(Number.isFinite))
    assert(d.eye[1] - terrainY(d.eye[0], d.eye[2]) >= 1.1, d.name + ' eye is below ground')
    const { width, height, format } = await sharp(
      readFileSync(new URL('../assets/detail' + i + '.webp', import.meta.url))
    ).metadata()
    assert.equal(format, 'webp')
    assert(width >= 800 && height >= 500)
  }
})
