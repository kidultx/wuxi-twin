import { chromium } from 'playwright'
import sharp from 'sharp'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

export async function capture({ views, notes, previewWidth = 1440 }) {
  const build = () => execFileSync(process.execPath, ['build.mjs'])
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
    await page.goto(pathToFileURL(resolve('dist/index.html')).href)
    await page.waitForSelector('main.ready')
    await page.addStyleTag({ content: 'main > :not(canvas){visibility:hidden!important}' })
    const snap = async (name, i) => {
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
      )
      const frame = await page.screenshot()
      assert.deepEqual(errors, [])
      await sharp(frame)
        .webp({ quality: i === 0 ? 90 : 85 })
        .toFile(resolve('assets/' + name + i + '.webp'))
      console.log(name, i, views[i].name)
    }
    for (const [type, width, height] of [
      ['view', previewWidth, previewWidth * 5 / 8],
      ['portrait', 828, 1792]
    ]) {
      await page.setViewportSize({ width, height })
      for (const [i] of views.entries()) {
        await page
          .locator('#views button')
          .nth(i)
          .evaluate((b) => b.click())
        await snap(type, i)
        if (type === 'view') {
          const k = notes.findIndex((n) => n.views.includes(i))
          if (k < 0) continue
          await page
            .locator('.point')
            .nth(k)
            .evaluate((b) => b.click())
          await snap('detail', i)
        }
      }
    }
  } finally {
    await browser.close()
  }
  build()
}
