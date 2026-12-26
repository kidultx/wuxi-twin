import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const {
  outputFiles: [app]
} = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  target: 'es2020',
  minify: true,
  loader: { '.webp': 'dataurl' }
})
const read = (p) => readFileSync(p, 'utf8')
const html = read('src/shell.html')
  .replace('/*STYLE*/', () => read('../../shared/viewer/base.css'))
  .replace('/*FONT*/', () => readFileSync('../../shared/assets/brush.woff2').toString('base64'))
  .replace('/*APP*/', () => app.text)
  .replace(
    '</head>',
    () =>
      '<!--\n' +
      read(new URL('../LICENSE', import.meta.resolve('three'))) +
      '\n' +
      read('../../shared/assets/OFL.txt') +
      '-->\n</head>'
  )
mkdirSync('dist', { recursive: true })
writeFileSync('dist/index.html', html)
