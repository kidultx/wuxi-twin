import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Box3, Vector3 } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import assert from 'node:assert/strict'
import { buildBridge, buildBoat } from '../src/landmarks.js'
import { buildHouse } from '../src/houses.js'
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}
const dir = new URL('../models/', import.meta.url)
mkdirSync(dir, { recursive: true })
for (const [file, model, datum] of [
  ['qingming-bridge', buildBridge(), '河面 Y=0，桥向沿 X 轴'],
  ['canal-boat', buildBoat(), '河面 Y=0，船头朝 +Z'],
  ['waterfront-house', buildHouse(9.3, 10, 2, 951), '街面 Y=0，正面朝 +Z']
]) {
  model.userData = { units: 'm', up: '+Y', datum }
  const size = (obj) => new Box3().setFromObject(obj).getSize(new Vector3())
  const target = new URL(file + '.glb', dir)
  const data = await new GLTFExporter().parseAsync(model, { binary: true })
  writeFileSync(target, new Uint8Array(data))
  const saved = new Uint8Array(readFileSync(target))
  const { scene } = await new GLTFLoader().parseAsync(saved.buffer, '')
  assert(size(scene).distanceTo(size(model)) < 0.0001)
  let meshes = 0
  scene.traverse((o) => {
    if (!o.isMesh) return
    meshes++
    const g = o.geometry
    assert(g.attributes.color.count === g.attributes.position.count)
    assert(g.index.array.every((v) => v < g.attributes.position.count))
    for (const a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite))
  })
  assert.equal(meshes, 2)
  console.log(
    file,
    size(scene)
      .toArray()
      .map((v) => v.toFixed(2))
      .join(' × '),
    'm'
  )
}
