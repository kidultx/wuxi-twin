import { build } from 'esbuild'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { views, journey, path } from '../src/views.js'
import assert from 'node:assert/strict'
import { Box3 } from 'three'
import { buildBoat } from '../src/landmarks.js'

// Conservative swept hull test over the full thickness of the arch.
const hull = new Box3().setFromObject(buildBoat())
const width = Math.max(-hull.min.x, hull.max.x),
  len = Math.max(-hull.min.z, hull.max.z)
let clearance = Infinity
for (let z = -len - 4; z <= len + 4; z += 0.05) {
  const p = path(z)
  for (let end of [-1, 1]) {
    const x = Math.abs(p.x + end * len * Math.sin(p.yaw)) + width
    clearance = Math.min(clearance, Math.sqrt(6.55 ** 2 - x ** 2) - hull.max.y - 0.1)
  }
}
console.log('Arch clearance for swept bounding box (m)', clearance)
assert(clearance > 1)
const {
  outputFiles: [app]
} = await build({
  stdin: {
    contents:
      "import {engine} from './src/engine.js';engine(document.querySelector('canvas')).then(api=>window.api=api)",
    resolveDir: process.cwd()
  },
  bundle: true,
  write: false,
  loader: { '.webp': 'dataurl' }
})
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-unsafe-swiftshader']
})
try {
  const page = await browser.newPage({ viewport: { width: 1792, height: 1120 } })
  const errors = []
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text())
      errors.push(m.text())
    }
  })
  await page.setContent('<style>*{margin:0}</style><canvas></canvas>')
  await page.addScriptTag({ content: app.text })
  await page.waitForFunction(() => window.api)
  for (const [i, v] of views.entries()) {
    await page.evaluate((i) => {
      api.preset(i)
      api.world.mode([2, 1, 1, 2, 1, 2][i])
      api.draw(0)
    }, i)
    await sharp(await page.screenshot())
      .resize(i ? 1280 : 1792)
      .webp({ quality: i ? 80 : 91 })
      .toFile('assets/view' + i + '.webp')
    console.log(v[0])
  }
  for (const t of [0, 12, 18, 27, journey]) {
    const pos = await page.evaluate((t) => {
      api.world.mode(2)
      api.draw(t, t)
      return api.camera.position.toArray()
    }, t)
    assert(pos[1] > 1.9 && pos[1] < 3)
    console.log('Time', t, 'Eye', pos)
    if (process.env.CHECK) await page.screenshot({ path: process.env.CHECK + '/boat-' + t + '.jpg' })
  }
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
