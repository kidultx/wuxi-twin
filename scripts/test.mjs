import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync, readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { discover, scenePath } from './scenes.mjs'
import { exerciseViewer } from './test-viewer.mjs'
import { checkModels } from './verify-models.mjs'

const url = pathToFileURL('dist/index.html').href
const scenes = discover()
const shared = (id) => existsSync(scenePath(id, 'src/config.js'))
console.log((await checkModels(scenes)).length, 'GLB files validated')
const temp = mkdtempSync(join(tmpdir(), 'wuxi-twin-downloads-'))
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
  page.setDefaultTimeout(40000)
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
  assert.equal(await page.getAttribute('#film video', 'src'), null)
  await page.click('#in')
  await page.waitForSelector('#out:enabled')
  await page.click('#reset')
  await page.click('#next')
  await page.click('#locate')
  await page.click('#prev')
  await page.click('#catalog')
  assert.equal(await page.locator('#items button').count(), scenes.length)
  await capture(page, 'catalog')
  await page.locator('#items button').last().click()
  assert.equal(await page.textContent('h2'), scenes.at(-1).name)
  await page.keyboard.press('ArrowRight')
  await page.click('#reset')
  await page.waitForTimeout(150)
  // Drag from the active landmark. It must not navigate when released.
  const pin = await page.locator('.pin span').first().boundingBox()
  await page.mouse.move(pin.x + pin.width / 2, pin.y + pin.height / 2)
  await page.mouse.down()
  await page.mouse.move(pin.x + pin.width / 2 - 30, pin.y + pin.height / 2 + 10, { steps: 5 })
  await page.mouse.up()
  assert.equal(await page.textContent('h2'), scenes[0].name)
  await page.click('#reset')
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
    const path = join(temp, s.id + '.html')
    await download.saveAs(path)
    const offline = readFileSync(path, 'utf8')
    assert(
      offline.startsWith('<!doctype html>') &&
        !offline.includes('<a id="atlas-home"') &&
        !offline.includes('id="atlas-switch"')
    )
    await page.click('#enter')
    await page.waitForSelector(launch[s.id] || (shared(s.id) ? 'main.ready' : 'canvas'), {
      state: 'attached'
    })
    await page.waitForTimeout(600)
    await capture(page, s.id)
    assert(await page.isVisible('#atlas-home'))
    await page.click('#atlas-switch')
    await page.waitForSelector('#atlas-chooser[open]')
    assert.equal(await page.locator('#atlas-grid a').count(), scenes.length)
    const here = page.locator('#atlas-grid [aria-current]')
    assert.equal(await here.textContent(), s.name)
    await here.click()
    assert(await page.isHidden('#atlas-chooser'))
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
    } else if (shared(s.id)) await exerciseViewer(page, s.id, capture)
    await page.click('#atlas-home')
    await page.waitForURL(url + '#' + s.id)
    assert.equal(await page.textContent('h2'), s.name)
    console.log(s.id, 'open • interact • return ✓')
  }
  await page.goto(url + '#yuantouzhu')
  for (const [width, height] of [
    [390, 844],
    [375, 667],
    [360, 640],
    [768, 1024],
    [1024, 768],
    [844, 390],
    [667, 375],
    [568, 320],
    [320, 568],
    [1280, 720]
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(390)
    await capture(page, 'map-' + width)
    const visible = await page.evaluate(() =>
      [...document.querySelectorAll('.pin span,#enter,#download,nav button,h1,h2')].every((el) => {
        const r = el.getBoundingClientRect()
        if (
          el.matches('.pin span') &&
          !el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
        )
          return false
        return r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight
      })
    )
    assert(visible, 'Off-screen controls at ' + width)
    for (const s of scenes) {
      const clear = await page.evaluate(() => {
        const r = document.querySelector('h2').getBoundingClientRect()
        return [...document.querySelectorAll('.browse>div,#district')].every((el) => {
          const b = el.getBoundingClientRect()
          return !b.width || b.top >= r.bottom || b.bottom <= r.top || b.left >= r.right
        })
      })
      assert(clear, 'Title collides with controls at ' + width + ' for ' + s.name)
      await page.keyboard.press('ArrowRight')
    }
  }
  await page.close()
  const small = await tab(375, 812)
  await small.addInitScript(() => {
    window.DecompressionStream = undefined
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (name, ...rest) {
      return name.startsWith('webgl') ? null : get.call(this, name, ...rest)
    }
  })
  const fallback = { yuantouzhu: '.fallback', lingshan: '.static', qingmingqiao: '.still' }
  await small.goto(url)
  await small.waitForSelector('#date:not(:empty)', { state: 'attached' })
  await small.click('#enter')
  for (const [i, { id }] of scenes.entries()) {
    const selector = shared(id) ? '.still' : fallback[id]
    await small.waitForURL(new URL('./scenes/' + id + '/index.html', url).href)
    if (selector) await small.waitForSelector('main' + selector)
    if (shared(id)) {
      await small.locator('#views button').last().click()
      assert(await small.isVisible('#poster'))
      assert(await small.isHidden('#board'))
      await small.waitForFunction(() => document.querySelector('#poster').naturalWidth > 0)
      if (existsSync(scenePath(id, 'assets/portrait0.webp'))) {
        assert(await small.locator('#poster').evaluate((img) => img.naturalWidth < img.naturalHeight))
      }
      await small.click('#about')
      assert((await small.textContent('#guide')).includes('静态预览'))
      await small.click('#close')
    }
    await small.click('#atlas-switch')
    await small
      .locator('#atlas-grid a')
      .nth((i + 1) % scenes.length)
      .click()
  }
  await small.click('#atlas-home')
  await small.waitForURL(url + '#' + scenes[0].id)
  for (const { id } of scenes) {
    await small.goto(pathToFileURL(join(temp, id + '.html')).href)
    const selector = shared(id) ? '.still' : fallback[id]
    if (selector) await small.waitForSelector('main' + selector)
    assert.equal(await small.locator('#atlas-nav').count(), 0)
    if (shared(id)) await small.locator('#views button').nth(1).click()
  }
  await small.close()
  assert.deepEqual(errors, [])

  // A tour is the only network feature. Exercise its offline state separately.
  const tour = await browser.newPage({ offline: true, viewport: { width: 390, height: 844 } })
  await tour.goto(url + '#tour')
  await tour.waitForSelector('#film[open]')
  assert.match(await tour.getAttribute('#film video', 'src'), /Wuxi-Twin-Mobile\.mp4$/)
  await tour.click('#film [data-version=PC]')
  const download = await tour.getAttribute('#film a', 'href')
  assert.match(download, /Wuxi-Twin-PC\.mp4$/)
  assert.equal(await tour.getAttribute('#film video', 'src'), download)
  await tour.waitForSelector('#film [role=status]:visible')
  await tour.keyboard.press('Escape')
  await tour.waitForSelector('#film video[src]', { state: 'detached' })
  await tour.setViewportSize({ width: 1280, height: 800 })
  await tour.click('#language')
  await tour.click('#watch')
  assert.equal(await tour.innerText('#film-title'), 'Video tour')
  assert.equal(await tour.getAttribute('#film video', 'src'), download)
  await tour.click('#film .close')
  await tour.close()
  console.log('Offline map, responsive layouts, scene switching, standalone files and WebGL fallback ✓')
} finally {
  rmSync(temp, { recursive: true, force: true })
  await browser.close()
}
