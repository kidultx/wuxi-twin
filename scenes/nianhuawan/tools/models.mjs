import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Box3, Vector3 } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import assert from 'node:assert/strict'
import { pagoda } from '../src/carpentry.js'
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}
const model = pagoda()
model.userData = { units: 'm', up: '+Y', datum: '须弥座底面', title: '拈花塔（近似重建）' }
const folder = new URL('../models/', import.meta.url)
mkdirSync(folder, { recursive: true })
const file = new URL('nianhua-pagoda.glb', folder)
writeFileSync(file, new Uint8Array(await new GLTFExporter().parseAsync(model, { binary: true })))
const { scene } = await new GLTFLoader().parseAsync(new Uint8Array(readFileSync(file)).buffer, '')
const bounds = new Box3().setFromObject(scene)
const size = bounds.getSize(new Vector3())
assert(Math.abs(size.y - 27.98) < 1e-4)
assert(Math.abs(bounds.min.y) < 1e-5)
let count = 0
scene.traverse((mesh) => {
  if (!mesh.isMesh) return
  count++
  const g = mesh.geometry
  assert(g.attributes.color.count === g.attributes.position.count)
  assert(g.index.array.every((i) => i < g.attributes.position.count))
  for (const a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite))
})
assert.equal(count, 2)
console.log(
  file.pathname,
  size
    .toArray()
    .map((x) => x.toFixed(2))
    .join(' × '),
  'm'
)
