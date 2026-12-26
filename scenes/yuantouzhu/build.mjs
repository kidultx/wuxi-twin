import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
const text = (file) => readFileSync(file, 'utf8')
const entry = 'src/main.js'
const {
  outputFiles: [app]
} = await build({
  entryPoints: [entry],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2020',
  loader: { '.webp': 'dataurl', '.woff2': 'dataurl' },
  plugins: [
    {
      name: 'terrain',
      setup(build) {
        build.onLoad({ filter: /\.bin$/ }, ({ path }) => ({
          contents: gzipSync(readFileSync(path), { level: 9 }),
          loader: 'binary'
        }))
      }
    }
  ]
})
const shell = text('src/shell.html')
const out = shell
  .replace('/*STYLE*/', () => text('src/ui.css'))
  .replace('/*FONT*/', () => readFileSync('assets/title.woff2').toString('base64'))
  .replace('/*APP*/', () => app.text)
  .replace(
    '</head>',
    () =>
      '<!--\n' +
      text(new URL('../LICENSE', import.meta.resolve('three'))) +
      '\n' +
      text('assets/OFL.txt') +
      '\n' +
      text('../../shared/assets/fflate-LICENSE.txt') +
      '-->\n</head>'
  )
mkdirSync('dist', { recursive: true })
writeFileSync('dist/index.html', out)
console.log('Built dist/index.html', (Buffer.byteLength(out) / 1048576).toFixed(2), 'MB')
