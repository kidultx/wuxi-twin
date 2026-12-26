import scenes from 'atlas:scenes'
import { atlas } from './atlas.js'
import { icon } from '../shared/icons.js'
import { createLanguageToggle } from '../shared/i18n.js'
const $ = (q) => document.querySelector(q)
const count = scenes.length
const pad = (n) => String(n).padStart(2, '0')
let current = -1
for (const b of document.querySelectorAll('[data-icon]')) {
  b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon))
  b.setAttribute('aria-label', b.title)
}
const pins = scenes.map(({ name, symbol, theme, cover, district }, i) => {
  const b = document.createElement('button')
  b.className = 'pin'
  b.innerHTML = '<i></i><div class="art"><img draggable="false" alt=""><span></span></div>'
  b.querySelector('span').textContent = name
  b.querySelector('img').src = symbol
  b.setAttribute('aria-label', name)
  b.onclick = () => {
    if (current === i) $('#enter').click()
    else choose(i)
  }
  $('#markers').append(b)
  const item = document.createElement('button')
  item.innerHTML = '<img alt=""><span><strong></strong><small></small></span>' + icon('go')
  item.querySelector('img').src = cover
  item.querySelector('strong').textContent = name
  item.querySelector('small').textContent = district + ' · ' + theme
  item.onclick = () => {
    $('#list').close()
    choose(i)
  }
  $('#items').append(item)
  return b
})
const map = atlas(scenes, pins, () => current)
$('.number span').textContent = pad(count)
function choose(i, hash = true) {
  current = (i + count) % count
  const s = scenes[current]
  $('h2').textContent = s.name
  $('h2').style.setProperty('--letters', Array.from(s.name).length)
  $('.english').textContent = s.en
  $('#copy').textContent = s.intro
  $('#district').textContent = s.district + ' · ' + s.theme
  $('#picture img').src = s.cover
  $('#picture img').alt = '进入' + s.name + '三维景区'
  $('.number strong').textContent = pad(current + 1)
  $('#meta').textContent =
    s.name +
    ' · ' +
    s.status +
    '\n' +
    s.features.join('　') +
    '\n' +
    s.anchor[1].toFixed(5) +
    '° N　' +
    s.anchor[0].toFixed(5) +
    '° E'
  $('#meta').style.whiteSpace = 'pre-line'
  for (const id of ['#enter', '#picture', '#download']) $(id).href = './scenes/' + s.id + '/index.html'
  $('#download').download = '无锡漫游-' + s.name + '.html'
  pins.forEach((p, j) => {
    p.setAttribute('aria-pressed', j === current)
    $('#items').children[j].setAttribute('aria-pressed', j === current)
    p.title = j === current ? '进入' + s.name : '选择' + scenes[j].name
  })
  map.reveal(current)
  if (hash && location.hash.slice(1) !== s.id) {
    try {
      history.replaceState(null, '', '#' + s.id)
    } catch {
      location.hash = s.id
    }
  }
}
function sync() {
  choose(
    Math.max(
      0,
      scenes.findIndex((s) => s.id === location.hash.slice(1))
    ),
    false
  )
}
sync()
createLanguageToggle({ sceneId: 'portal', scenes })
addEventListener('hashchange', sync)
$('#next').onclick = () => choose(current + 1)
$('#prev').onclick = () => choose(current - 1)
$('#catalog').onclick = () => {
  $('#list').showModal()
  $('#items').children[current].focus()
}
$('#about').onclick = () => $('#info').showModal()
for (const d of document.querySelectorAll('dialog')) {
  d.querySelector('.close').onclick = () => d.close()
  d.onclick = (e) => {
    if (e.target !== d) return
    const r = d.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close()
  }
}
addEventListener('keydown', (e) => {
  if ($('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home') e.preventDefault()
  if (e.key === 'ArrowRight') choose(current + 1)
  if (e.key === 'ArrowLeft') choose(current - 1)
  if (e.key === 'Home') $('#reset').click()
  if (e.key === '+' || e.key === '=') $('#in').click()
  if (e.key === '-') $('#out').click()
})

// Use the native download link on HTTP(S). Local file origins require an in-page Blob.
if (location.protocol === 'file:') {
  $('#download').onclick = (event) => {
    event.preventDefault()
    const frame = document.createElement('iframe')
    frame.hidden = true
    frame.src = $('#download').href + '#save-standalone'
    document.body.append(frame)
    setTimeout(() => frame.remove(), 20000)
  }
}
