import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
export function buildPage({ views, subtitle }, info) {
  const src = (p) => readFileSync(p, 'utf8')
  const files = (type) =>
    views.map((_, i) => {
      const file = 'assets/' + type + i + '.webp'
      return existsSync(file)
        ? 'data:image/webp;base64,' + readFileSync(file).toString('base64')
        : type === 'detail'
          ? ''
          : 'data:image/svg+xml;base64,' + readFileSync('assets/cover.svg').toString('base64')
    })
  const horizontal = files('view')
  const define = {
    __PREVIEWS__: JSON.stringify(horizontal),
    __PORTRAITS__: JSON.stringify(files('portrait')),
    __DETAIL_PREVIEWS__: JSON.stringify(files('detail'))
  }
  return build({
    entryPoints: ['src/main.js'],
    bundle: true,
    write: false,
    minify: true,
    target: 'es2020',
    loader: { '.webp': 'dataurl' },
    define
  }).then(({ outputFiles: [app] }) => {
    const shared = (p) => src(new URL(p, import.meta.url))
    const sources =
      '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL</a><br><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Mapzen · USGS SRTM / GMTED2010</a><br>Three.js · MIT<br>Ma Shan Zheng · SIL OFL 1.1<br>Poly Haven · CC0<br>' +
      info.sources
        .filter((url) => url.includes('wuxi.gov.cn') || url.includes('yywxc.com') || url.includes('wxbh.gov.cn'))
        .map(
          (url) => '<a href="' + url + '" target="_blank" rel="noopener">' + new URL(url).hostname + '</a>'
        )
        .join(' · ')
    const html = shared('shell.html')
      .replaceAll('__TITLE__', info.name)
      .replace('__SUBTITLE__', subtitle)
      .replace('__SOURCES__', sources)
      .replace('/*STYLE*/', () => src('../nanchang-street/src/style.css') + shared('style.css'))
      .replace('/*FONT*/', () => readFileSync('../../shared/assets/brush.woff2').toString('base64'))
      .replace('__COVER__', () => horizontal[0])
      .replace('/*APP*/', () => app.text)
      .replace(
        '</head>',
        () =>
          '<!--' +
          src(new URL('../LICENSE', import.meta.resolve('three'))) +
          '\n' +
          src('../../shared/assets/OFL.txt') +
          '--></head>'
      )
    mkdirSync('dist', { recursive: true })
    writeFileSync('dist/index.html', html)
  })
}
