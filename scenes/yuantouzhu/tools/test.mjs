import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
const url = pathToFileURL(resolve('dist/index.html')).href
const capture = async (page, id) => page.screenshot({ path: '/tmp/ytz-ui-' + id + '.jpg', quality: 93 })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 1000))
    if (m.type() === 'error') errors.push(m.text())
  })
  const start = Date.now()
  await page.goto(url)
  await page.waitForSelector('main.ready', { timeout: 10000 })
  console.log('ready', Date.now() - start)
  await page.waitForTimeout(760)
  await capture(page, 'home')
  const fps = await page.evaluate(async () => {
    let arr = []
    for (let i = 0; i < 41; i++) arr.push(await new Promise(requestAnimationFrame))
    return Math.round(40000 / (arr[40] - arr[0]))
  })
  console.log('vSync FPS', fps)
  await page.click('#atlas')
  await capture(page, 'map')
  await page.keyboard.press('Escape')
  await page.click('#points .waypoint button:visible')
  await capture(page, 'card')
  await page.click('#card .x')
  await page.click('#light')
  await page.click('#times button:nth-child(3)')
  await page.waitForTimeout(180)
  await capture(page, 'dusk')
  await page.click('#season')
  await page.click('#seasons button:nth-child(3)')
  await page.click('[data-pop="layers"]')
  await capture(page, 'layers')
  await page.click('#visitor')
  await page.keyboard.press('Escape')
  await page.click('#measure')
  await page.mouse.click(633, 530)
  await page.mouse.click(920, 628)
  await page.waitForTimeout(100)
  console.log(await page.locator('#length').innerText())
  await capture(page, 'ruler')
  await page.keyboard.press('Escape')
  await page.click('#light')
  await page.click('#times button:nth-child(2)')
  await page.click('#season')
  await page.click('#seasons button:first-child')
  await page.click('[data-pop="layers"]')
  await page.click('#visitor')
  await page.keyboard.press('Escape')
  for (let [width, height] of [
    [390, 844],
    [720, 400],
    [1024, 768],
    [1280, 720]
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(260)
    await capture(page, String(width))
    if (width === 390) {
      await page.click('#atlas')
      await capture(page, 'smallmap')
      await page.keyboard.press('Escape')
    }
  }
  for (let index of [1, 5, 3]) {
    await page.click('[data-key="' + index + '"]')
    await page.waitForTimeout(index === 3 ? 3460 : 2420)
    await capture(page, 'index' + index)
  }
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
