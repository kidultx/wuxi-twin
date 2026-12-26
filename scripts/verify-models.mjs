import { existsSync, readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { scenePath } from './scenes.mjs'

// Load each distributable independently of the source geometry builder.
async function check(file) {
  const data = readFileSync(file)
  assert.equal(data.toString('utf8', 0, 4), 'glTF', file)
  assert.equal(data.readUInt32LE(4), 2, file)
  assert.equal(data.readUInt32LE(8), data.length, file)
  assert.equal(data.toString('utf8', 16, 20), 'JSON', file)
  const json = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
  for (const item of [...(json.buffers || []), ...(json.images || [])]) {
    assert(!item.uri || item.uri.startsWith('data:'), 'External dependency in ' + file)
  }
  const { scene, animations } = await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
    ''
  )
  scene.updateMatrixWorld(true)
  const checked = new Set()
  let triangles = 0
  scene.traverse((node) => {
    assert(node.matrixWorld.elements.every(Number.isFinite), 'Transform in ' + file)
    if (!node.isMesh) return
    const geometry = node.geometry
    const count = geometry.getAttribute('position').count
    triangles += ((geometry.index?.count ?? count) / 3) * (node.count ?? 1)
    if (checked.has(geometry)) return
    checked.add(geometry)
    for (const attribute of Object.values(geometry.attributes)) {
      assert.equal(attribute.count, count, file)
      assert(attribute.array.every(Number.isFinite), 'Attributes in ' + file)
    }
    if (geometry.index)
      assert(
        geometry.index.array.every((i) => i >= 0 && i < count),
        'Index in ' + file
      )
  })
  const extent = new Box3().setFromObject(scene, true).getSize(new Vector3()).toArray()
  assert(
    Number.isInteger(triangles) && triangles > 0 && extent.every((v) => Number.isFinite(v) && v > 0),
    'No volume in ' + file
  )
  for (const clip of animations) assert(clip.duration > 0 && clip.validate(), 'Animation in ' + file)
  return {
    size: extent.map((x) => Number(x.toFixed(3))),
    triangles,
    animations: animations.map((clip) => ({ name: clip.name, seconds: clip.duration }))
  }
}
export async function checkModels(scenes) {
  const records = []
  for (const { id, name } of scenes) {
    const dir = scenePath(id, 'models')
    const files = existsSync(dir)
      ? readdirSync(dir)
          .filter((file) => file.endsWith('.glb'))
          .sort()
      : []
    if (existsSync(scenePath(id, 'tools/models.mjs')) || id === 'lingshan')
      assert(files.length, 'No models for ' + id)
    for (const file of files)
      records.push({ id, name, file, ...(await check(scenePath(id, 'models/' + file))) })
  }
  return records
}
