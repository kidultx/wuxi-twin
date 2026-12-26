import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, relative, sep, isAbsolute } from 'node:path'
import assert from 'node:assert/strict'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const read = (name) => readFileSync(name, 'utf8')

export function scenePath(id, name = '.') {
  assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id), 'Invalid scene ID: ' + id)
  const dir = resolve(root, 'scenes', id),
    path = resolve(dir, name)
  const rel = relative(dir, path)
  assert(rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel), 'Path outside ' + id)
  return path
}
export function discover() {
  const dirs = readdirSync(resolve(root, 'scenes'), { withFileTypes: true }).filter(
    (e) => e.isDirectory() && !e.name.startsWith('.')
  )
  const scenes = dirs.map(({ name: id }) => {
    const info = JSON.parse(read(scenePath(id, 'scene.json')))
    assert.equal(info.id, id, 'Directory and scene ID must match')
    assert(Number.isFinite(info.order) && Number.isFinite(info.zBearing), id + ' needs order and zBearing')
    return info
  })
  assert(scenes.length, 'Add a scene in scenes/')
  return scenes.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
}

export function validate(info, [west, south, east, north]) {
  const { id } = info
  for (const key of ['name', 'en', 'district', 'theme', 'intro', 'entry', 'cover', 'status', 'datum']) {
    assert(typeof info[key] === 'string' && info[key].trim(), id + ' missing ' + key)
  }
  for (const key of ['features', 'sources']) {
    assert(
      Array.isArray(info[key]) &&
        info[key].length &&
        info[key].every((s) => typeof s === 'string' && s.trim()),
      id + ' missing ' + key
    )
  }
  for (const key of ['anchor', 'origin']) {
    const [x, y] = info[key] || []
    assert(
      Number.isFinite(x) && Number.isFinite(y) && x >= west && x <= east && y >= south && y <= north,
      id + ' ' + key + ' is outside the map'
    )
  }
  assert(!info.symbol || /\.(svg|webp)$/.test(info.symbol), 'Map symbol must be SVG or WebP')
  if (info.metresPerDegree) {
    assert(
      info.metresPerDegree.length === 2 && info.metresPerDegree.every((v) => Number.isFinite(v) && v > 0),
      id + ' invalid metresPerDegree'
    )
  }
  scenePath(id, info.entry)
  for (const name of [info.cover, info.symbol, 'build.mjs'].filter(Boolean)) {
    assert(existsSync(scenePath(id, name)), id + ' needs ' + name)
  }
}
