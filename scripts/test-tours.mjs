// Optional real-time regression. Let each new scene play to the end without
// seeking or virtual clocks. Also verify the live position card at each stop.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { discover, scenePath } from './scenes.mjs'
import { sceneConfig } from '../shared/scene-bundle.mjs'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-unsafe-swiftshader']
})

async function run({ id }) {
  const { route } = await sceneConfig(scenePath(id))
  const page = await browser.newPage({ offline: true, viewport: { width: 1152, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 250))
  })
  try {
    await page.goto(pathToFileURL('dist/scenes/' + id + '/index.html').href)
    await page.waitForSelector('main.ready')
    const plan = await page.isVisible('#show-plan')
    if (plan) await page.click('#show-plan')
    await page.click('#board')
    await page.evaluate(() => {
      const trace = (window.trace = { seconds: [], stops: [], height: [] })
      const slider = document.getElementById('position')
      function update() {
        const value = slider.valueAsNumber
        const name = document.querySelector('#steps [aria-current]')?.textContent
        if (name && trace.stops.at(-1) !== name) trace.stops.push(name)
        trace.seconds.push(value)
        const y = Number(document.getElementById('plan-height').textContent.split(' ')[1])
        if (Number.isFinite(y)) trace.height.push(y)
        if (value < Number(slider.max)) requestAnimationFrame(update)
      }
      update()
    })
    await page.waitForFunction((max) => window.trace.seconds.at(-1) === max, route.duration, {
      timeout: (route.duration * 2 + 20) * 1000
    })
    const { seconds, stops, height } = await page.evaluate(() => window.trace)
    assert(
      seconds.every((v, i) => i === 0 || v >= seconds[i - 1]),
      id + ' moved backwards'
    )
    assert.deepEqual(
      stops,
      route.stops.map((s) => s[1])
    )
    assert.equal(await page.getAttribute('#playing', 'data-icon'), 'restart')
    if (plan) assert(height.length > 0)
    if (id === 'lihu-wheel') {
      assert(Math.abs(Math.min(...height) - 6.6) < 0.2)
      assert(Math.abs(Math.max(...height) - 113.6) < 0.2)
    }
    await page.click('#playing')
    await page.waitForFunction(() => document.getElementById('position').valueAsNumber < 2)
    await page.click('#exit')
    assert.deepEqual(errors, [])
    console.log(id, route.duration + 's', stops.join(' → '), '✓')
  } finally {
    await page.close()
  }
}
try {
  const tours = discover().filter((s) => existsSync(scenePath(s.id, 'src/config.js')))
  const results = await Promise.allSettled(tours.map(run))
  const failures = results.filter((r) => r.status === 'rejected')
  if (failures.length)
    throw new AggregateError(
      failures.map((r) => r.reason),
      'Tour verification failed'
    )
} finally {
  await browser.close()
}
