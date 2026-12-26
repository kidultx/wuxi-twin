import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Box3, Vector3, Color, BufferAttribute, Mesh, MeshStandardMaterial, DoubleSide } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { pavilion, sevenStarBridge, pagoda } from '../src/architecture.js'

globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}
const dir = new URL('../models/', import.meta.url)
mkdirSync(dir, { recursive: true })
const size = (object) => new Box3().setFromObject(object).getSize(new Vector3())
for (const [name, batch, datum] of [
  ['zhiyu-pavilion', pavilion(), '知鱼槛，Y=0 为水面，+Z 临水'],
  ['hanbi-pavilion', pavilion(true), '涵碧亭，Y=0 为水面，+Z 临水'],
  ['seven-star-bridge', sevenStarBridge(), '七星桥，Y=0 为水面，沿 X 轴'],
  ['longguang-pagoda', pagoda(), '龙光塔，Y=0 为塔基，八角形']
]) {
  const geometry = batch.build()
  const rgb = geometry.getAttribute('color')
  const rgba = new Uint8Array(rgb.count * 4)
  for (let i = 0; i < rgb.count; i++) {
    const c = new Color().fromBufferAttribute(rgb, i).convertSRGBToLinear()
    const byte = (v) => Math.round(Math.min(1, Math.max(v, 0)) * 255)
    rgba.set([byte(c.r), byte(c.g), byte(c.b), 255], i * 4)
  }
  geometry.deleteAttribute('uv')
  geometry.setAttribute('color', new BufferAttribute(rgba, 4, true))
  const model = new Mesh(
    geometry,
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: DoubleSide })
  )
  model.name = name
  model.userData = { units: 'm', up: '+Y', datum }
  const file = new URL(name + '.glb', dir)
  const data = await new GLTFExporter().parseAsync(model, { binary: true })
  writeFileSync(file, new Uint8Array(data))
  const bytes = new Uint8Array(readFileSync(file))
  const { scene } = await new GLTFLoader().parseAsync(bytes.buffer, '')
  assert.equal(scene.children.length, 1)
  assert(size(model).distanceTo(size(scene)) < 0.0001)
  const mesh = scene.children[0],
    g = mesh.geometry
  assert.equal(mesh.userData.datum, datum)
  assert(mesh.material.vertexColors)
  assert.equal(g.attributes.color.count, g.attributes.position.count)
  assert.equal(g.index.count, batch.idx.length)
  assert(g.index.array.every((idx) => idx < g.attributes.position.count))
  for (const a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite))
  console.log(
    name,
    size(scene)
      .toArray()
      .map((v) => v.toFixed(2))
      .join(' × '),
    'm',
    g.index.count / 3,
    'triangles'
  )
}
