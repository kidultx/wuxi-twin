import { build } from 'esbuild'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { icons } from './icons.js'

export async function sceneConfig(dir) {
  const { default: config } = await import(pathToFileURL(resolve(dir, 'src/config.js')).href)
  const text = (s) => typeof s === 'string' && s.trim().length > 0
  const hasIcon = (s) => text(s) && Object.hasOwn(icons, s)
  for (const key of ['subtitle', 'description', 'basis']) assert(text(config[key]), 'Missing ' + key)
  assert(
    Array.isArray(config.facts) && config.facts.every(([k, v]) => text(k) && text(v)),
    'Facts need a label and a value'
  )
  assert(Array.isArray(config.views) && config.views.length >= 2, 'Provide at least two views')
  assert(
    Array.isArray(config.modes) && config.modes.every(([k, v]) => text(k) && hasIcon(v)),
    'Invalid lighting label or icon'
  )
  assert(Number.isInteger(config.initial) && config.modes[config.initial], 'Unknown initial lighting')
  const { route } = config
  assert(text(route?.name) && hasIcon(route.icon ?? 'walk'), 'Invalid route name or icon')
  assert(Number.isFinite(route.duration) && route.duration > 0, 'Invalid route duration')
  assert(Array.isArray(route.stops) && route.stops[0]?.[0] === 0, 'A route starts at progress 0')
  if (route.look)
    assert(
      route.look.length === 2 && route.look.every((v) => Number.isFinite(v) && v >= 0),
      'Invalid viewing limits'
    )
  config.route.stops.forEach(([x, title], i, all) => {
    assert(
      Number.isFinite(x) && x >= 0 && x <= 1 && (!i || all[i - 1][0] < x) && text(title),
      'Invalid route stop'
    )
  })
  for (const view of config.views) {
    assert(text(view.name) && text(view.note), 'Each view requires a name and note')
    if (view.icon) assert(hasIcon(view.icon), 'Invalid icon in ' + view.name)
    if (view.previewMode != null)
      assert(config.modes[view.previewMode], 'Unknown preview mode in ' + view.name)
    if (view.min != null && view.max != null)
      assert(view.max > view.min && view.min > 0, 'Invalid camera range in ' + view.name)
    for (const fov of [view.fov, view.mobileFov])
      if (fov != null)
        assert(Number.isFinite(fov) && fov > 0 && fov < 180, 'Invalid field of view in ' + view.name)
    for (const v of [
      view.eye,
      view.target,
      view.mobileEye || view.eye,
      view.mobileTarget || view.target,
      view.pin || view.target
    ]) {
      assert(Array.isArray(v) && v.length === 3 && v.every(Number.isFinite), 'Invalid vector in ' + view.name)
    }
  }
  return config
}

export async function sceneBundle(dir, entry) {
  const {
    outputFiles: [app]
  } = await build({
    stdin: {
      resolveDir: dir,
      contents: "import {createScene} from './src/scene.js'\nimport config from './src/config.js'\n" + entry,
      sourcefile: 'viewer.js'
    },
    write: false,
    bundle: true,
    minify: true,
    target: 'es2020',
    format: 'iife',
    loader: {
      '.webp': 'dataurl',
      '.jpg': 'dataurl',
      '.png': 'dataurl',
      '.woff2': 'dataurl',
      '.svg': 'dataurl',
      '.bin': 'binary',
      '.glsl': 'text'
    }
  })
  return app.text
}
