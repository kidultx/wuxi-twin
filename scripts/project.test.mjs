import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { localFrame } from '../shared/geodesy.js'
import { previewServer } from './preview.mjs'
import { discover, scenePath, read, validate } from './scenes.mjs'
import { writeDistribution } from './output.mjs'

const scenes = discover()
const map = JSON.parse(read('portal/geo/map.json'))
const near = (a, b) => assert(Math.abs(a - b) < 1e-6, a + ' vs ' + b)

test('All anchors fall on the atlas and use valid local frames', () => {
  for (const scene of scenes) {
    validate(scene, map.bounds)
    const { id, origin, zBearing } = scene
    const f = localFrame(scene)
    assert.deepEqual(f.toWGS84(0, 0), origin)
    near(f.heading(0, 1), zBearing)
    near(f.heading(1, 0), (zBearing + 270) % 360)
    for (const [x, z] of [
      [11.2, -15.84],
      [531, 104],
      [0, -217]
    ]) {
      const [a, b] = f.fromWGS84(...f.toWGS84(x, z))
      near(a, x)
      near(b, z)
    }
    const html = read('dist/scenes/' + id + '/index.html')
    assert(html.includes('href="../../index.html#' + id + '"'), id)
    for (const other of scenes) assert(html.includes('href="../' + other.id + '/index.html"'))
    assert(!html.includes('__SCENE_LINKS__'))
    assert(!html.includes('src="http'))
  }
})

test('Scene metadata cannot move a file or marker outside its scope', () => {
  const s = scenes[0]
  assert.throws(() => scenePath(s.id, '../../LICENSE'))
  assert.throws(() => validate({ ...s, anchor: [0, 0] }, map.bounds))
  assert.throws(() => validate({ ...s, metresPerDegree: [0, 1] }, map.bounds))
})

test('A rotated street grid reports geographic north and east', () => {
  const scene = { origin: [120.06906, 31.41956], zBearing: 200, metresPerDegree: [95085, 110875] }
  const f = localFrame(scene)
  near(f.heading(0, -1), 20)
  const [x, z] = f.fromWGS84(scene.origin[0] + 0.001, scene.origin[1])
  near(x, 95.085 * Math.cos(Math.PI / 9))
  near(z, -95.085 * Math.sin(Math.PI / 9))
  near(f.heading(x, z), 90)
})

test('A failed build leaves the preceding distribution intact', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wuxi-twin-test-'))
  try {
    const dest = join(dir, 'dist')
    await writeDistribution(dest, (p) => writeFileSync(join(p, 'index.html'), 'first'))
    await assert.rejects(
      writeDistribution(dest, (p) => {
        writeFileSync(join(p, 'index.html'), 'partial')
        throw Error('example failure')
      }),
      /example failure/
    )
    assert.equal(read(join(dest, 'index.html')), 'first')
    await writeDistribution(dest, (p) => writeFileSync(join(p, 'index.html'), 'second'))
    assert.equal(read(join(dest, 'index.html')), 'second')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('HTTP preview serves the same self-contained files as file://', async () => {
  const app = previewServer()
  app.listen(0, '127.0.0.1')
  try {
    await once(app, 'listening')
    const base = 'http://127.0.0.1:' + app.address().port
    for (const path of ['/', ...scenes.map((s) => '/scenes/' + s.id + '/')]) {
      const expected = 'dist' + path + 'index.html'
      assert(existsSync(expected))
      const res = await fetch(base + path)
      assert.equal(res.status, 200)
      assert.match(res.headers.get('content-type'), /^text\/html/)
      assert(Buffer.from(await res.arrayBuffer()).equals(readFileSync(expected)), path)
    }
    assert.equal((await fetch(base + '/missing.html')).status, 404)
    assert.equal((await fetch(base + '/package.json')).status, 404)
  } finally {
    await new Promise((done) => app.close(done))
  }
})
