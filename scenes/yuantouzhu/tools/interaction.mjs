import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
const errors = []
try {
  const url = pathToFileURL(resolve('dist/index.html')).href
  const page = await browser.newPage({ viewport: { width: 1200, height: 750 } })
  page.setDefaultTimeout(9000)
  const click = (s) => page.locator(s).first().click()
  const capture = (id) => page.screenshot({ path: '/tmp/ytz-ui-' + id + '.jpg', quality: 92 })
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 1000))
      errors.push(m.text())
    }
  })
  await page.goto(url)
  await page.waitForSelector('main.ready')
  await click('#atlas')
  await capture('map2')
  await click('#board')
  await page.waitForTimeout(2400)
  await capture('boat')
  await click('#nextBoat')
  await page.waitForTimeout(3400)
  assert.match(await page.locator('#sailing').innerText(), /02 号船/)
  await capture('boat2')
  await click('#leaveBoat')
  await page.waitForTimeout(3450)
  await click('[data-pop=layers]')
  await click('#routes')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(100)
  await capture('route')
  await click('#light')
  await click('#times button:last-child')
  await page.waitForTimeout(220)
  await capture('night')
  await click('#hide')
  await page.waitForTimeout(400)
  assert.equal(await page.locator('#restore').isVisible(), true)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(370)
  await click('#tour')
  assert.equal(await page.locator('#tour').getAttribute('aria-pressed'), 'true')
  await page.mouse.move(400, 450)
  await page.mouse.down()
  await page.mouse.move(600, 500, { steps: 8 })
  await page.mouse.up()
  assert.equal(await page.locator('#tour').getAttribute('aria-pressed'), 'false')
  await click('#home')
  await click('#in')
  await click('#out')
  await click('#north')
  await page.waitForTimeout(950)
  await capture('north')
  await click('#full')
  await page.waitForTimeout(300)
  console.log('fullscreen', await page.evaluate(() => !!document.fullscreenElement))
  await click('#full')
  await page.close()
  const fallback = await browser.newPage()
  fallback.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type.startsWith('webgl')) return null
      return get.call(this, type, ...args)
    }
  })
  await fallback.goto(url)
  await fallback.waitForSelector('.fallback')
  await fallback.click('.tile:nth-child(3)')
  await fallback.click('#atlas')
  await fallback.click('#dots button:last-child')
  await fallback.waitForTimeout(300)
  await fallback.screenshot({ path: '/tmp/ytz-ui-fallback.jpg' })
  assert.equal(errors.length, 0)
  console.log('OK')
} finally {
  await browser.close()
}
