// Run from the scene directory. Tests use the same bundle as the offline viewer.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { sceneBundle } from '../../../shared/scene-bundle.mjs'

const bundle = await sceneBundle(
  fileURLToPath(new URL('../', import.meta.url)),
  `
  import * as T from 'three'
  import {createStage} from '../../shared/viewer/stage.js'
  async function garden(context){
    const api=await createScene(context)
    window.garden={api,T,config}
    return api
  }
  createStage(document.querySelector('canvas'),garden,config)
    .then(stage=>{window.stage=stage})
    .catch(error=>{window.failed=error.message})
`
)

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-unsafe-swiftshader']
})
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 }, offline: true })
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setContent('<style>*{margin:0}body{overflow:hidden}</style><canvas></canvas>')
  await page.addScriptTag({ content: bundle })
  await page.waitForFunction(() => window.stage || window.failed)
  assert.equal(await page.evaluate(() => window.failed), undefined)

  const track = await page.evaluate(() => {
    const { api, T, config } = window.garden
    const { scene, camera, target } = window.stage
    scene.updateMatrixWorld()
    let length = 0,
      minimum = 1,
      turn = 0,
      previous,
      heading
    // Put the route samples in metre-wide cells. Only compare a triangle
    // with the samples in neighbouring cells, up to one metre away.
    const bounds = new T.Box3(),
      cells = new Map()
    for (let i = 0; i <= 1200; i++) {
      api.ride(i / 1200, (i / 1200) * config.route.duration)
      const p = camera.position.clone()
      if (previous) length += previous.distanceTo(p)
      previous = p
      const forward = target.clone().sub(p).normalize()
      if (heading) turn = Math.max(turn, heading.angleTo(forward))
      heading = forward
      bounds.expandByPoint(p)
      const key = Math.floor(p.x) * 65536 + Math.floor(p.z)
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key).push(p)
    }
    const tri = new T.Triangle(),
      box = new T.Box3(),
      point = new T.Vector3()
    for (const mesh of scene.children) {
      const g = mesh.geometry
      if (!mesh.isMesh || !g.index || g.isInstancedBufferGeometry || !mesh.material.defines) continue
      const {
        index,
        attributes: { position }
      } = g
      for (let i = 0; i < index.count; i += 3) {
        tri.a.fromBufferAttribute(position, index.getX(i)).applyMatrix4(mesh.matrixWorld)
        tri.b.fromBufferAttribute(position, index.getX(i + 1)).applyMatrix4(mesh.matrixWorld)
        tri.c.fromBufferAttribute(position, index.getX(i + 2)).applyMatrix4(mesh.matrixWorld)
        box.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
        box.expandByScalar(minimum).intersect(bounds)
        if (box.isEmpty()) continue
        for (let x = Math.floor(box.min.x); x <= box.max.x; x++)
          for (let z = Math.floor(box.min.z); z <= box.max.z; z++) {
            for (const p of cells.get(x * 65536 + z) || []) {
              if (!box.containsPoint(p)) continue
              tri.closestPointToPoint(p, point)
              minimum = Math.min(minimum, p.distanceTo(point))
            }
          }
      }
    }
    return { length, minimum, turn: (turn * 180) / Math.PI }
  })
  assert(Number.isFinite(track.length) && track.length > 0)
  assert(track.minimum > 0.18, 'Camera approaches a solid surface')
  assert(track.turn < 3, 'Abrupt camera turn')
  console.log('Route samples', track)

  function draw(time, progress = null) {
    return page.evaluate(
      ({ time, progress }) => {
        const s = window.stage
        s.preset(2)
        s.draw({ time, progress, view: 2, mode: 0 })
        return s.scene.children.find((o) => o.material.uniforms?.drop).material.uniforms.drop.value.toArray()
      },
      { time, progress }
    )
  }
  const idle = await draw(1)
  await page.mouse.move(440, 277)
  await page.mouse.down()
  await page.mouse.move(501, 299)
  await page.mouse.up()
  await page.waitForTimeout(300)
  assert.deepEqual(await draw(1.1), idle)
  await page.mouse.dblclick(480, 300)
  await page.waitForTimeout(300)
  assert.deepEqual(await draw(1.2), idle)
  await page.mouse.click(480, 300)
  await page.waitForTimeout(300)
  assert.deepEqual(await draw(1.2), idle)
  const [x, z, t] = await draw(1.3)
  assert(Math.abs(x - 4.54) < 0.04 && Math.abs(z + 5.13) < 0.04 && t === 1.3)
  await draw(1.9)
  await draw(2, 1)
  await page.mouse.click(480, 300)
  await page.waitForTimeout(300)
  assert.equal((await draw(2.5, 1))[2], idle[2])
  assert.deepEqual(errors, [])
  console.log('Pond gestures passed')
} finally {
  await browser.close()
}
