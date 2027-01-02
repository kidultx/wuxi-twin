// Render the same six cameras, with the actual reflection, lighting and material passes.
import { chromium } from 'playwright'
import sharp from 'sharp'
import { views } from '../src/settings.js'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = new URL('../', import.meta.url)
const build = () => execFileSync(process.execPath, ['build.mjs'], { cwd: root })
build()
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-unsafe-swiftshader']
})
try {
  const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(new URL('dist/index.html', root).href)
  await page.waitForSelector('main.ready')
  await page.addStyleTag({ content: 'main > :not(canvas){visibility:hidden!important}' })
  for (const [name, width, height] of [
    ['view', 1792, 1120],
    ['portrait', 828, 1792]
  ]) {
    await page.setViewportSize({ width, height })
    for (const [i, view] of views.entries()) {
      await page
        .locator('#views button')
        .nth(i)
        .evaluate((b) => b.click())
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
      )
      const frame = await page.screenshot()
      assert.deepEqual(errors, [])
      await sharp(frame)
        .resize(i ? Math.min(1344, width) : width)
        .webp({ quality: i ? 85 : 91 })
        .toFile(fileURLToPath(new URL('assets/' + name + i + '.webp', root)))
      console.log(name, i, view.name)
    }
  }
} finally {
  await browser.close()
}
build()
