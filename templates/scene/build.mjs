import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const {
  outputFiles: [bundle]
} = await build({
  entryPoints: ['main.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
  loader: { '.svg': 'dataurl' }
})
const license = readFileSync(new URL('../LICENSE', import.meta.resolve('three')), 'utf8')
mkdirSync('dist', { recursive: true })
writeFileSync(
  'dist/index.html',
  readFileSync('shell.html', 'utf8')
    .replace('/*APP*/', () => bundle.text)
    .replace('</head>', () => '<!--' + license + '--></head>')
)
