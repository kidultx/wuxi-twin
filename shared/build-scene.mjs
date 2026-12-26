// Run from the individual scene directory. All formats and data are embedded.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { sceneBundle, sceneConfig } from './scene-bundle.mjs'
const dir = process.cwd()
const read = (path) => readFileSync(path, 'utf8')
const local = (name) => new URL(name, import.meta.url)
const info = JSON.parse(read('scene.json'))
const config = await sceneConfig(dir)
const imports = config.views.map((_, i) => 'import p' + i + " from './assets/view" + i + ".webp'").join('\n')
const portraits = config.views
  .map((_, i) =>
    existsSync('assets/portrait' + i + '.webp')
      ? 'import m' + i + " from './assets/portrait" + i + ".webp'"
      : 'const m' + i + '=p' + i
  )
  .join('\n')
const plan = existsSync('src/plan.js') ? "import plan from './src/plan.js'" : 'const plan=null'
const app = await sceneBundle(
  dir,
  plan +
    '\n' +
    imports +
    '\n' +
    portraits +
    `
import info from './scene.json'
import {start} from '../../shared/viewer/main.js'
start({createScene,config,info,plan,pictures:[${config.views.map((_, i) => 'p' + i).join(',')}],portraits:[${config.views.map((_, i) => 'm' + i).join(',')}]})
`
)
const esc = (t) =>
  t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const html = read(local('viewer/index.html'))
  .replaceAll('__TITLE__', () => esc(info.name))
  .replace('__TEXT__', () => esc(info.intro))
  .replace('/*STYLE*/', () => read(local('viewer/base.css')) + read(local('viewer/style.css')))
  .replace('/*FONT*/', () => readFileSync(local('assets/brush.woff2')).toString('base64'))
  .replace('/*APP*/', () => app)
  .replace(
    '</head>',
    () =>
      '<!--\n' +
      read(new URL('../LICENSE', import.meta.resolve('three'))) +
      '\n' +
      read(local('assets/OFL.txt')) +
      '-->\n</head>'
  )
mkdirSync('dist', { recursive: true })
writeFileSync('dist/index.html', html)
