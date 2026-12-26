import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import assert from 'node:assert/strict'
import { wheelModel, HUB, R, COUNT } from '../src/wheel.js'

globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}
const { root, rotor, cabins } = wheelModel()
root.userData = { units: 'm', up: '+Y', datum: 'Y=0 lake, +X east, +Z south' }
const duration = 57
function revolution(obj, sign) {
  const times = [],
    values = []
  for (let i = 0; i <= 8; i++) {
    const angle = (sign * Math.PI * i) / 8
    times.push((duration * i) / 8)
    values.push(0, 0, Math.sin(angle), Math.cos(angle))
  }
  return new T.QuaternionKeyframeTrack(obj.name + '.quaternion', times, values)
}
const clip = new T.AnimationClip('OneTurn', duration, [
  revolution(rotor, 1),
  ...cabins.map((c) => revolution(c, -1))
])
const dir = new URL('../models/', import.meta.url)
mkdirSync(dir, { recursive: true })
const target = new URL('star-of-taihu.glb', dir)
const data = await new GLTFExporter().parseAsync(root, { binary: true, animations: [clip] })
writeFileSync(target, new Uint8Array(data))
const saved = new Uint8Array(readFileSync(target))
const { scene, animations } = await new GLTFLoader().parseAsync(saved.buffer, '')
const cabs = []
scene.traverse((o) => {
  if (o.name.startsWith('Cabin')) cabs.push(o)
  if (!o.isMesh) return
  const g = o.geometry
  assert.equal(g.attributes.position.count, g.attributes.color.count)
  assert(g.index.array.every((i) => i < g.attributes.position.count))
  for (const attr of Object.values(g.attributes)) assert(attr.array.every(Number.isFinite))
})
assert.equal(cabs.length, COUNT)
assert.equal(animations.length, 1)
assert.equal(animations[0].tracks.length, COUNT + 1)
const mixer = new T.AnimationMixer(scene)
mixer.clipAction(animations[0]).play()
const axis = new T.Vector3(0, HUB, 0)
for (let i = 0; i <= 32; i++) {
  mixer.setTime((duration * i) / 32)
  scene.updateMatrixWorld(true)
  for (const obj of cabs) {
    const d = obj.getWorldPosition(new T.Vector3()).distanceTo(axis)
    assert(Math.abs(d - R) < 1e-4)
    assert(Math.abs(obj.matrixWorld.elements[5] - 1) < 1e-5)
  }
  const h = cabs[0].getWorldPosition(new T.Vector3()).y
  assert(Math.abs(h - HUB + Math.cos((i * Math.PI) / 16) * R) < 1e-4)
}
const bounds = new T.Box3().setFromObject(scene, true)
assert(Math.abs(bounds.max.y - 115) < 0.05)
console.log(
  'star-of-taihu.glb',
  saved.length,
  'bytes,',
  cabs.length,
  'upright cabins, Ymax',
  bounds.max.y.toFixed(2),
  'm'
)
