// Regenerate the WebGL fallback images and gallery from the live camera poses.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { views, pose } from '../src/views.js'

const { outputFiles: [app] } = await build({
  stdin: {
    contents: "import {createWorld} from './src/scene.js';window.world=createWorld(document.querySelector('canvas'))",
    resolveDir: process.cwd()
  },
  bundle: true,
  write: false,
  loader: { '.webp': 'dataurl', '.bin': 'binary' }
})
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-unsafe-swiftshader']
})
try {
  const page = await browser.newPage({ viewport: { width: 1984, height: 1240 }, offline: true })
  await page.setContent('<style>*{margin:0}</style><canvas></canvas>')
  await page.addScriptTag({ content: app.text })
  await page.waitForFunction(() => window.world?.atlas.image && world.light.skies[2].image)
  for (const [i, view] of views.entries()) {
    await page.evaluate((camera) => world.draw(camera), pose(view))
    await sharp(await page.screenshot())
      .resize(i === 0 || i === 3 ? 1592 : 1184)
      .webp({ quality: i === 0 || i === 3 ? 90 : 84 })
      .toFile('assets/view' + i + '.webp')
    console.log(view[0])
  }
} finally {
  await browser.close()
}
