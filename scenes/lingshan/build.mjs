import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf-8')
const {
  outputFiles: [app]
} = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  loader: { '.bin': 'binary', '.webp': 'dataurl', '.woff2': 'dataurl' },
  write: false,
  format: 'iife',
  target: 'es2020'
})
let html = read('src/shell.html')
  .replace('/*STYLE*/', () => read('src/ui.css'))
  .replace('/*APP*/', () => app.text)
html = html.replace(
  '</head>',
  () => '<' + '!--\n' + read(new URL('../LICENSE', import.meta.resolve('three'))) + '-->\n</head>'
)
html = html
  .replace('/*FONT*/', 'data:font/woff2;base64,' + readFileSync('assets/serif.woff2').toString('base64'))
  .replace('</head>', () => '<!--\n' + read('assets/OFL.txt') + '-->\n</head>')
mkdirSync('dist', { recursive: true })
writeFileSync('dist/index.html', html)
