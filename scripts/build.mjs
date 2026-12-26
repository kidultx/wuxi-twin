import { build } from 'esbuild'
import sharp from 'sharp'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, relative } from 'node:path'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const read = (path) => readFileSync(path, 'utf8')
const dir = (path) => mkdirSync(path, { recursive: true })
const images = (path) =>
  'data:image/' +
  (path.endsWith('svg') ? 'svg+xml' : 'webp') +
  ';base64,' +
  readFileSync(path).toString('base64')
const scenes = []
const notice =
  '<!--\n' +
  read('LICENSE') +
  '\nThird-party notices\n' +
  read('docs/ATTRIBUTION.md').replaceAll('--', '–') +
  '\n-->\n'
const home = read('shared/home.html')
const linkRule = read('shared/home.css')
const map = JSON.parse(read('portal/geo/map.json'))
const [west, south, east, north] = map.bounds
const entries = readdirSync('scenes', { withFileTypes: true }).filter(
  (e) => e.isDirectory() && !e.name.startsWith('.')
)
for (let { name: id } of entries) {
  const cwd = resolve('scenes', id)
  const file = (name) => {
    const path = resolve(cwd, name)
    assert(!relative(cwd, path).startsWith('..'), 'Path outside scene')
    return path
  }
  const info = JSON.parse(read(file('scene.json')))
  assert.equal(id, info.id)
  assert(!info.symbol || /\.(svg|webp)$/.test(info.symbol), 'Map symbol must be SVG or WebP')
  assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
  for (const key of ['name', 'en', 'district', 'theme', 'intro', 'entry', 'cover', 'status', 'datum'])
    assert(typeof info[key] === 'string' && info[key].trim(), id + ' missing ' + key)
  for (const key of ['features', 'sources'])
    assert(Array.isArray(info[key]) && info[key].length && info[key].every((v) => typeof v === 'string' && v))
  for (const key of ['anchor', 'origin']) {
    const [x, y] = info[key]
    assert(
      Number.isFinite(x) && Number.isFinite(y) && x >= west && x <= east && y >= south && y <= north,
      id + ' ' + key + ' is outside the map'
    )
  }
  assert(Number.isFinite(info.order) && Number.isFinite(info.zBearing))
  file(info.entry)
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
scenes.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
assert(scenes.length)
rmSync('dist/scenes', { recursive: true, force: true })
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
    .replace('</header>', () => home.replaceAll('__ID__', id) + '</header>')
    .replace('</head>', () => notice + '<style>' + linkRule + '</style></head>')
  dir('dist/scenes/' + id)
  writeFileSync('dist/scenes/' + id + '/index.html', html)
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
  .replace('</head>', () => notice + '<!--\n' + read('shared/assets/OFL.txt') + '-->\n</head>')
writeFileSync('dist/index.html', html)
console.log('Wuxi Twin ·', scenes.length, 'scenes · dist/index.html')
