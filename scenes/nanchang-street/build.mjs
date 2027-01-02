import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { views } from './src/settings.js'
const read = (path) => readFileSync(path, 'utf8')
const data = (path) => 'data:image/webp;base64,' + readFileSync(path).toString('base64')
const previews = views.map((_, i) =>
  data(existsSync('assets/view' + i + '.webp') ? 'assets/view' + i + '.webp' : 'assets/view0.webp')
)
const portraits = views.map((_, i) =>
  existsSync('assets/portrait' + i + '.webp') ? data('assets/portrait' + i + '.webp') : previews[i]
)
const {
  outputFiles: [app]
} = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
  loader: { '.webp': 'dataurl' },
  define: { __PREVIEWS__: JSON.stringify(previews), __PORTRAITS__: JSON.stringify(portraits) }
})
const html = read('src/shell.html')
  .replace('/*STYLE*/', () => read('src/style.css'))
  .replace('/*FONT*/', () => readFileSync('../../shared/assets/brush.woff2').toString('base64'))
  .replace('__COVER__', () => previews[0])
  .replace('/*APP*/', () => app.text)
  .replace(
    '</head>',
    () =>
      '<!--' +
      read(new URL('../LICENSE', import.meta.resolve('three'))) +
      '\n' +
      read('../../shared/assets/OFL.txt') +
      '--></head>'
  )
mkdirSync('dist', { recursive: true })
writeFileSync('dist/index.html', html)
