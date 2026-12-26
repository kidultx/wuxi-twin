import assert from 'node:assert/strict'
import { sceneConfig } from '../shared/scene-bundle.mjs'
import { scenePath } from './scenes.mjs'
import { localFrame } from '../shared/geodesy.js'
import { existsSync, readFileSync } from 'node:fs'

async function slider(page, value) {
  await page.locator('#position').evaluate((node, v) => {
    node.value = String(v)
    node.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)
}

async function inside(page, container, child) {
  return page.evaluate(
    ([container, child]) => {
      const bounds = document.querySelector(container).getBoundingClientRect()
      const rect = document.querySelector(child).getBoundingClientRect()
      return rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1 && rect.width > 0
    },
    [container, child]
  )
}

export async function exerciseViewer(page, id, capture) {
  const { views, modes, route } = await sceneConfig(scenePath(id))
  const pressed = (selector) => page.locator(selector + ' button[aria-pressed="true"]')
  const thumbs = page.locator('#views button')
  assert.equal(await thumbs.count(), views.length)
  assert.equal(await page.locator('#modes button').count(), modes.length)
  assert.equal(await page.innerText('#board'), route.name)
  assert.equal(await page.getAttribute('#pause', 'data-icon'), 'play')
  for (let i = 0; i < modes.length; i++) {
    await page.locator('#modes button').nth(i).click()
    assert.equal(await pressed('#modes').getAttribute('title'), modes[i][0])
  }
  for (let i = 0; i < views.length; i++) {
    await thumbs.nth(i).click()
    assert.equal((await pressed('#views').innerText()).trim(), views[i].name)
    assert.equal(await page.textContent('#note'), views[i].note)
  }
  await page.keyboard.press('ArrowRight')
  assert.equal(await pressed('#views').innerText(), views[0].name)
  await page.click((await page.isVisible('#marker')) ? '#marker' : '#about')
  assert(await page.isVisible('#sheet'))
  assert.equal(await page.textContent('#note'), views[0].note)
  await page.keyboard.press('Escape')
  await page.click('#plus')
  await page.click('#minus')
  await page.click('#home')
  const hasPlan = existsSync(scenePath(id, 'src/plan.js'))
  if (hasPlan) {
    await page.click('#show-plan')
    const frame = localFrame(JSON.parse(readFileSync(scenePath(id, 'scene.json'), 'utf8')))
    const [x, y, z] = views[0].eye
    const [lon, lat] = frame.toWGS84(x, z)
    await page.waitForFunction(() => document.getElementById('plan-location').textContent)
    assert.equal(await page.textContent('#plan-location'), lon.toFixed(5) + '° E　' + lat.toFixed(5) + '° N')
    assert.equal(await page.textContent('#plan-height'), '视点高 ' + y.toFixed(1) + ' m')
    await capture(page, id + '-location')
  }
  await page.click('#hide')
  assert(await page.isHidden('#atlas-home'))
  assert(await page.isHidden('#plan'))
  await page.keyboard.press('Escape')
  await page.click('#board')
  await page.waitForFunction(() => Number(document.querySelector('#position').value) > 0)
  await page.click('#playing')
  assert.equal(await page.getAttribute('#playing', 'data-icon'), 'play')
  assert.equal(await page.locator('#steps button').count(), route.stops.length)
  for (const [i, [fraction, name]] of route.stops.entries()) {
    await page.locator('#steps button').nth(i).click()
    await page.waitForFunction(
      ([name, t]) =>
        document.querySelector('#steps [aria-current]')?.textContent === name &&
        Math.abs(Number(document.querySelector('#position').value) - t) < 0.011,
      [name, fraction * route.duration]
    )
    const value = Number(await page.inputValue('#position'))
    assert(Math.abs(value - fraction * route.duration) < 0.011, id + ' skipped ' + name)
  }
  await slider(page, route.duration / 2)
  if (hasPlan) {
    assert(await page.isVisible('#plan'))
    if (id === 'lihu-wheel') {
      await page.waitForFunction(
        () => document.getElementById('plan-height').textContent === '视点高 113.6 m'
      )
      assert.equal(await page.textContent('#plan-caption'), '座舱位置')
    }
  }
  await page.mouse.move(700, 410)
  await page.mouse.down()
  await page.mouse.move(840, 430, { steps: 3 })
  await page.mouse.up()
  if (await page.isVisible('#center')) await page.click('#center')
  await capture(page, id + '-tour')
  await slider(page, route.duration)
  assert.equal(await page.getAttribute('#playing', 'data-icon'), 'restart')
  await page.click('#playing')
  await page.waitForFunction(() => Number(document.querySelector('#position').value) < 5)
  await page.keyboard.press('Escape')
  assert(await page.isHidden('#voyage'))
  assert.equal(await page.getAttribute('#pause', 'data-icon'), 'play')
  if (hasPlan) {
    await page.keyboard.press('m')
    assert(await page.isHidden('#plan'))
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(230)
  await capture(page, id + '-phone')
  await thumbs.last().click()
  await page.waitForTimeout(280)
  assert(await inside(page, '#views', '#views button:last-child'), id + ' clipped active thumbnail')
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(280)
  assert(await inside(page, '#views', '#views button:first-child'), id + ' cannot return to first thumbnail')
  await page.click('#board')
  await page.click('#playing')
  if (hasPlan) await page.click('#show-plan')
  await page.locator('#steps button').last().click()
  await capture(page, id + '-tour-phone')
  if (hasPlan) {
    for (const [width, height] of [
      [390, 844],
      [320, 568],
      [844, 390],
      [568, 320]
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(120)
      const blocked = await page.evaluate(() => {
        const r = document.querySelector('#plan').getBoundingClientRect()
        return [...document.querySelectorAll('#voyage,aside,#atlas-nav')].some((el) => {
          const b = el.getBoundingClientRect()
          return !(b.top >= r.bottom || b.bottom <= r.top || b.left >= r.right || b.right <= r.left)
        })
      })
      assert(!blocked, id + ' plan obstructs controls at ' + width)
    }
    await page.click('#close-plan')
  }
  await page.click('#exit')
  await page.setViewportSize({ width: 1440, height: 900 })
}
