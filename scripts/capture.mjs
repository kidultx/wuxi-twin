// npm run capture -- jichang-garden
// CHECK=/tmp/preview node scripts/capture.mjs lihu-wheel --quick  (does not change assets)
import { chromium } from 'playwright'
import sharp from 'sharp'
import { resolve, join } from 'node:path'
import { mkdirSync, readdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { sceneBundle, sceneConfig } from '../shared/scene-bundle.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const args = process.argv.slice(2)
const quick = args.includes('--quick')
const portraitsOnly = args.includes('--portraits')
assert(!(portraitsOnly && quick), 'Use --quick for checks or --portraits to write phone previews')
const check = process.env.CHECK ? resolve(process.env.CHECK) : null
if (quick && !check) throw Error('Set CHECK to the preview folder when using --quick')
if (check) mkdirSync(check, { recursive: true })
const ids = args.filter((s) => !s.startsWith('-'))
if (!ids.length)
  ids.push(
    ...readdirSync(join(root, 'scenes')).filter(
      (s) =>
        existsSync(join(root, 'scenes', s, 'src/config.js')) ||
        (!portraitsOnly && !quick && s === 'qingmingqiao')
    )
  )
for (const id of ids) {
  assert(/^[a-z0-9-]+$/.test(id))
  const dir = join(root, 'scenes', id)
  if (!existsSync(join(dir, 'src/config.js'))) {
    assert(
      !quick && !portraitsOnly && existsSync(join(dir, 'tools/capture.mjs')),
      'No shared viewer or custom capture tool in ' + id
    )
    execFileSync(process.execPath, ['tools/capture.mjs'], { cwd: dir, stdio: 'inherit' })
    continue
  }
  const config = await sceneConfig(dir)
  const bundle = await sceneBundle(
    dir,
    `
  import {createStage} from '../../shared/viewer/stage.js'
  createStage(document.querySelector('canvas'),createScene,config).then(stage=>{window.stage=stage}).catch(e=>{window.fatal=e.stack;console.error(e.message)})
 `
  )
  const browser = await chromium.launch({
    channel: process.env.BROWSER || 'chrome',
    args: ['--enable-unsafe-swiftshader']
  })
  try {
    const width = quick ? Number(process.env.WIDTH) || 1104 : 1792
    const height = quick ? Number(process.env.HEIGHT) || 690 : 1120
    const page = await browser.newPage({ viewport: { width, height }, offline: true })
    const errors = []
    const error = (m) => {
      errors.push(String(m).slice(0, 1500))
      console.error(errors.at(-1))
    }
    page.on('pageerror', error)
    page.on('console', (m) => {
      if (m.type() === 'error') error(m.text())
    })
    await page.setContent('<style>*{margin:0}body{overflow:hidden}</style><canvas></canvas>')
    await page.addScriptTag({ content: bundle })
    await page.waitForFunction(() => window.stage || window.fatal, null, { timeout: 90000 })
    const fatal = await page.evaluate(() => window.fatal)
    if (fatal) throw new Error(fatal)
    async function draw(view, mode, time, progress = null) {
      const eye = await page.evaluate(
        (state) => {
          const s = window.stage
          s.preset(state.view)
          s.draw(state)
          return s.camera.position.toArray().concat(s.target.toArray())
        },
        { view, mode, time, progress }
      )
      assert(eye.every(Number.isFinite), 'Non-finite camera')
      assert(!errors.length, errors.join('\n'))
      return eye
    }
    async function capture(label) {
      const frame = await page.screenshot()
      if (check)
        await sharp(frame)
          .jpeg({ quality: 94 })
          .toFile(join(check, id + '-' + label + '.jpg'))
      return frame
    }
    const picked = process.env.VIEWS?.split(',').map(Number)
    if (!portraitsOnly)
      for (const [i, v] of config.views.entries()) {
        if (quick && picked && !picked.includes(i)) continue
        const mode =
          quick && process.env.MODE != null ? Number(process.env.MODE) : (v.previewMode ?? config.initial)
        await draw(i, mode, v.previewTime ?? config.startTime ?? 0)
        const image = await capture('view' + i)
        if (!quick) {
          mkdirSync(join(dir, 'assets'), { recursive: true })
          await sharp(image)
            .resize(i ? 1280 : 1792)
            .webp({ quality: i ? 83 : 91 })
            .toFile(join(dir, 'assets', 'view' + i + '.webp'))
        }
        console.log(id, i, v.name)
      }
    const steps =
      quick && process.env.ROUTE
        ? process.env.ROUTE.split(',').map(Number)
        : [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1]
    if (!portraitsOnly && (!quick || process.env.ROUTE !== 'false'))
      for (const p of steps) {
        const eye = await draw(
          0,
          quick && process.env.MODE != null ? Number(process.env.MODE) : config.initial,
          (config.startTime ?? 0) + p * config.route.duration,
          p
        )
        console.log(
          id,
          config.route.name,
          p,
          eye
            .slice(0, 3)
            .map((x) => x.toFixed(2))
            .join(' ')
        )
        if (check) await capture('route' + Math.round(p * 1000))
      }
    // Render the portrait cameras; a centre crop would cut off towers and bridges.
    if (!quick) {
      await page.setViewportSize({ width: 720, height: 1480 })
      await page.evaluate(() => window.stage.resize())
      for (const [i, v] of config.views.entries()) {
        await draw(i, v.previewMode ?? config.initial, v.previewTime ?? config.startTime ?? 0)
        const image = await capture('portrait' + i)
        await sharp(image)
          .webp({ quality: i ? 80 : 86 })
          .toFile(join(dir, 'assets', 'portrait' + i + '.webp'))
      }
      console.log(id, config.views.length, 'phone cameras')
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
