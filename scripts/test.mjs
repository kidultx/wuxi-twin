import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync, readFileSync, readdirSync } from 'node:fs'

const url = pathToFileURL('dist/index.html').href
const scenes = readdirSync('scenes', { withFileTypes: true })
  .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
  .map((e) => JSON.parse(readFileSync('scenes/' + e.name + '/scene.json', 'utf8')))
  .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-unsafe-swiftshader']
})
const errors = [],
  dir = process.env.CHECK
if (dir) mkdirSync(dir, { recursive: true })
const capture = async (page, name) => {
  if (dir) await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
}
async function tab(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', offline: true })
  page.setDefaultTimeout(22000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 240))
  })
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push('network ' + r.url())
  })
  return page
}
async function route(page, walk) {
  if (walk) await page.locator('#views button').last().click()
  const active = walk ? '沿街步行' : '乘船穿桥'
  assert.equal(await page.innerText('#board'), active)
  await page.click('#board')
  assert(await page.isVisible('#voyage'))
  await page.click('#playing')
  for (let v of [0, 12, 18, 25, 36]) {
    await page.locator('#position').evaluate((input, v) => {
      input.value = v
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }, v)
    await page.waitForFunction(
      (v) =>
        document
          .querySelector('#elapsed')
          .innerText.includes(v === 36 ? '抵达' : '00:' + String(v).padStart(2, '0')),
      v
    )
    if (v === 18 || v === 12) await capture(page, (walk ? 'walk' : 'boat') + v)
  }
  await page.click('#playing')
  await page.waitForFunction(() => Number(document.querySelector('#position').value) < 5)
  await page.keyboard.press('Escape')
  assert(await page.isHidden('#voyage'))
}
try {
  const page = await tab(1440, 900)
  await page.goto(url)
  await page.waitForSelector('#date:not(:empty)', { state: 'attached' })
  await page.waitForTimeout(550)
  await capture(page, 'home')
  assert.equal(await page.locator('.pin').count(), scenes.length)
  await page.click('#in')
  await page.waitForSelector('#out:enabled')
  await page.click('#reset')
  await page.click('#next')
  await page.click('#locate')
  await page.click('#prev')
  await page.click('#catalog')
  assert.equal(await page.locator('#items button').count(), scenes.length)
  await page.keyboard.press('Escape')
  const launch = {
    yuantouzhu: 'main.ready',
    lingshan: 'main.loaded',
    qingmingqiao: 'main:not(.still) #poster[hidden]'
  }
  for (let [i, s] of scenes.entries()) {
    if (i) await page.locator('.pin span').nth(i).click()
    assert.equal(await page.textContent('h2'), s.name)
    assert((await page.locator('#download').getAttribute('href')).includes(s.id))
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#download')])
    assert.equal(download.suggestedFilename(), '无锡漫游-' + s.name + '.html')
    const offline = readFileSync(await download.path(), 'utf8')
    assert(offline.startsWith('<!doctype html>') && !offline.includes('<a id="atlas-home"'))
    await page.click('#enter')
    await page.waitForSelector(launch[s.id] || 'canvas', { state: 'attached' })
    await page.waitForTimeout(600)
    await capture(page, s.id)
    assert(await page.isVisible('#atlas-home'))
    if (s.id === 'yuantouzhu') {
      await page.click('#season')
      await page.click('#seasons button:nth-child(2)')
      await page.click('#gallery button:nth-child(2)')
    } else if (s.id === 'lingshan') {
      await page.click('#times button:nth-child(2)')
      await page.click('#gallery button:nth-child(2)')
    } else if (s.id === 'qingmingqiao') {
      await page.click('#marker')
      assert(await page.isVisible('dialog'))
      await page.keyboard.press('Escape')
      await route(page, false)
      await route(page, true)
      await page.click('#modes button:first-child')
      await page.click('#hide')
      assert(await page.isHidden('#atlas-home'))
      await page.keyboard.press('Escape')
      await page.setViewportSize({ width: 390, height: 844 })
      await page.locator('#views button').first().click()
      await capture(page, 'canal-phone')
      await page.setViewportSize({ width: 1440, height: 900 })
    }
    await page.click('#atlas-home')
    await page.waitForURL(url + '#' + s.id)
    assert.equal(await page.textContent('h2'), s.name)
    console.log(s.id, 'open • interact • return ✓')
  }
  await page.goto(url + '#yuantouzhu')
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [844, 390],
    [320, 568],
    [1280, 720]
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(390)
    await capture(page, 'map-' + width)
    const visible = await page.evaluate(() =>
      [...document.querySelectorAll('.pin span,#enter,#download,#catalog,h1')].every((el) => {
        const r = el.getBoundingClientRect()
        return r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight
      })
    )
    assert(visible, 'Off-screen controls at ' + width)
  }
  await page.close()
  const small = await tab(375, 812)
  await small.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (name, ...rest) {
      return name.startsWith('webgl') ? null : get.call(this, name, ...rest)
    }
  })
  for (const [id, selector] of Object.entries({
    yuantouzhu: '.fallback',
    lingshan: '.static',
    qingmingqiao: '.still'
  })) {
    await small.goto(new URL('./scenes/' + id + '/index.html', url).href)
    await small.waitForSelector('main' + selector)
    await small.click('#atlas-home')
    await small.waitForURL(url + '#' + id)
  }
  await small.close()
  assert.deepEqual(errors, [])
  console.log('Offline map, responsive layouts and WebGL fallback ✓')
} finally {
  await browser.close()
}
