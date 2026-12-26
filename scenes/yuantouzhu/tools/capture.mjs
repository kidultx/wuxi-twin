import { build } from 'esbuild'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { views } from '../src/views.js'
const {
  outputFiles: [script]
} = await build({
  stdin: {
    contents: `import {engine} from './src/engine.js'
    engine(document.querySelector('canvas')).then(api=>{window.api=api})`,
    resolveDir: process.cwd()
  },
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2020',
  loader: { '.webp': 'dataurl' },
  plugins: [
    {
      name: 'terrain',
      setup(build) {
        build.onLoad({ filter: /\.bin$/ }, ({ path }) => ({
          contents: gzipSync(readFileSync(path), { level: 6 }),
          loader: 'binary'
        }))
      }
    }
  ]
})
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader']
})
try {
  const page = await browser.newPage({ viewport: { width: 1792, height: 1120 } })
  page.on('pageerror', console.error)
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  await page.setContent('<style>*{margin:0}body{overflow:hidden}</style><canvas></canvas>')
  await page.addScriptTag({ content: script.text })
  await page.waitForFunction(() => window.api)
  for (const [i, { eye, name }] of views.entries()) {
    await page.evaluate((eye) => api.render(eye, 12), eye)
    let capture = sharp(await page.screenshot())
    if (i > 0) capture = capture.resize(1280)
    await capture.webp({ quality: i > 0 ? 81 : 89 }).toFile('assets/scene' + i + '.webp')
    console.log('Captured', name)
  }
} finally {
  await browser.close()
}
