import { build } from 'esbuild'
import sharp from 'sharp'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { discover, scenePath, read, root, validate } from './scenes.mjs'
import { writeDistribution } from './output.mjs'
import assert from 'node:assert/strict'
process.chdir(root)
const dir = (path) => mkdirSync(path, { recursive: true })
const images = (path) =>
  'data:image/' +
  (path.endsWith('svg') ? 'svg+xml' : 'webp') +
  ';base64,' +
  readFileSync(path).toString('base64')
const scenes = []
const previews = new Map()
const escapeText = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
function navigation(id) {
  const anchors = scenes
    .map((s) => {
      const current = s.id === id ? ' aria-current="page"' : ''
      return `<a href="../${s.id}/index.html"${current}><img src="${previews.get(s.id)}" alt=""><span>${escapeText(s.name)}</span></a>`
    })
    .join('')
  return home.replaceAll('__ID__', id).replace('__SCENE_LINKS__', () => anchors)
}
const notice =
  '<!--\n' +
  read('LICENSE') +
  '\nThird-party notices\n' +
  read('docs/ATTRIBUTION.md').replaceAll('--', '–') +
  '\n-->\n'
const home = read('shared/home.html')
const linkRule = read('shared/home.css')
const map = JSON.parse(read('portal/geo/map.json'))
for (const info of discover()) {
  const { id } = info
  validate(info, map.bounds)
  const file = (name) => scenePath(id, name)
  previews.set(
    id,
    'data:image/webp;base64,' +
      (await sharp(file(info.cover)).resize(320, 185).webp({ quality: 76 }).toBuffer()).toString('base64')
  )
  scenes.push({
    ...info,
    cover:
      'data:image/webp;base64,' +
      (await sharp(file(info.cover)).resize(900).webp({ quality: 87 }).toBuffer()).toString('base64'),
    symbol: info.symbol
      ? images(file(info.symbol))
      : 'data:image/webp;base64,' +
        (await sharp(file(info.cover)).resize(240).webp().toBuffer()).toString('base64')
  })
}
await writeDistribution('dist', async (out) => {
  for (let info of scenes) {
    const { id } = info,
      cwd = resolve('scenes', id)
    console.log('Building', info.name)
    execFileSync(process.execPath, ['build.mjs'], { cwd, stdio: 'inherit' })
    let html = read(resolve(cwd, info.entry))
    assert(html.includes('</header>') && html.includes('</head>'), 'Missing header or head in ' + id)
    const save = read('shared/file-download.js').replace('__NAME__', () =>
      JSON.stringify('无锡漫游-' + info.name + '.html')
    )
    // The scene bundle is the single inline script at the end of the document.
    assert(html.includes('<script>'), 'Missing scene entry script in ' + id)
    html = html
      .replace(
        '<script>',
        () => `<script>if (self!==top && location.protocol==='file:' && location.hash==='#save-standalone') {
${save}
} else {
`
      )
      .replace('</script>', '\n}</script>')
      .replace('</header>', () => navigation(id) + '</header>')
      .replace('</head>', () => notice + '<style>' + linkRule + '</style></head>')
    dir(join(out, 'scenes', id))
    writeFileSync(join(out, 'scenes', id, 'index.html'), html)
  }
  const {
    outputFiles: [script]
  } = await build({
    entryPoints: ['portal/main.js'],
    bundle: true,
    write: false,
    format: 'iife',
    minify: true,
    target: 'es2020',
    loader: { '.webp': 'dataurl' },
    plugins: [
      {
        name: 'offline-atlas',
        setup(b) {
          b.onResolve({ filter: /^atlas:/ }, ({ path }) => ({ path, namespace: 'atlas' }))
          b.onLoad({ filter: /^atlas:bounds/ }, () => ({
            contents: JSON.stringify(map.bounds),
            loader: 'json'
          }))
          b.onLoad({ filter: /^atlas:scenes/ }, () => ({ contents: JSON.stringify(scenes), loader: 'json' }))
          b.onLoad({ filter: /^atlas:geo/ }, () => ({
            contents: gzipSync(JSON.stringify(map), { level: 9 }),
            loader: 'binary'
          }))
        }
      }
    ]
  })
  const html = read('portal/index.html')
    .replace('/*STYLE*/', () => read('portal/style.css'))
    .replace('/*FONT*/', () => readFileSync('shared/assets/brush.woff2').toString('base64'))
    .replace('/*APP*/', () => script.text)
    .replace(
      '</head>',
      () =>
        notice +
        '<!--\n' +
        read('shared/assets/OFL.txt') +
        '\n' +
        read('shared/assets/fflate-LICENSE.txt') +
        '-->\n</head>'
    )
  writeFileSync(join(out, 'index.html'), html)
})
console.log('Wuxi Twin ·', scenes.length, 'scenes · dist/index.html')
