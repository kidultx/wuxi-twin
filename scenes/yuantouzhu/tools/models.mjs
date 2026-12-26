// Regenerate eight independent, embedded glTF 2.0 assets with node tools/models.mjs.
// Only Three.js is needed. No DOM or external textures are used in these models.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {
  buildTower,
  buildIslandPalace,
  buildLudingTower,
  buildPavilion,
  buildHall
} from '../src/architecture.js'
import { buildBridge, buildSailboat, buildFerry } from '../src/lake.js'

// GLTFExporter only uses FileReader for binary Blobs in this texture-free path.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}

const building = '基座底部 Y=0，正面朝 +Z'
const boat = '水面 Y=0，船首朝 +Z'
const assets = [
  ['cherry-tower', buildTower, building],
  ['island-palace', buildIslandPalace, building],
  ['luding-tower', buildLudingTower, building],
  ['pavilion', buildPavilion, building],
  ['hall', buildHall, building],
  ['changchun-bridge', buildBridge, '水面 Y=0，桥面沿 X 轴跨越水道'],
  ['sailboat', buildSailboat, boat],
  ['ferry', buildFerry, boat]
]

function prepare(model, orientation) {
  // In the browser, calligraphy is drawn from the user's fonts. The standalone
  // model retains the framed plaque itself and its title in the node name.
  const mesh = model.isMesh ? model : model.children.find((m) => m.isMesh && m.material.vertexColors)
  assert(mesh, 'Missing model geometry')
  mesh.name = model.name
  mesh.userData = {
    units: 'm',
    up: '+Y',
    orientation,
    description: '无锡太湖鼋头渚景观模型。按公开资料进行艺术重建，尺寸为近似值。'
  }
  mesh.material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
    metalness: 0,
    side: mesh.material.side
  })
  mesh.material.name = model.name + ' · 顶点色'
  const g = mesh.geometry
  const src = g.getAttribute('color')
  assert(src.array.every((x) => Number.isFinite(x) && x >= 0 && x <= 1))
  // RGBA8 keeps vertex data 4-byte aligned. Input already uses linear colour.
  const color = new THREE.Uint8BufferAttribute(new Uint8Array(src.count * 4), 4, true)
  for (let i = 0; i < src.count; i++) color.setXYZW(i, src.getX(i), src.getY(i), src.getZ(i), 1)
  g.setAttribute('color', color)
  return mesh
}

async function validate(bytes, original) {
  const glb = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  const { scene } = await new GLTFLoader().parseAsync(glb, '')
  const [mesh] = scene.children
  assert.equal(scene.children.length, 1)
  assert(mesh.isMesh && mesh.material.vertexColors)
  assert.equal(mesh.material.side, original.material.side)
  assert.equal(mesh.name, original.name)
  const g = mesh.geometry
  const { position, normal, color } = g.attributes
  const idx = g.index.array
  assert.equal(idx.length % 3, 0)
  assert(idx.length && idx.every((i) => i < position.count))
  assert.deepEqual(idx, original.geometry.index.array)
  for (const attr of ['position', 'normal', 'color']) {
    assert.equal(g.attributes[attr].count, position.count)
    assert.deepEqual(g.attributes[attr].array, original.geometry.attributes[attr].array)
  }
  assert(color.normalized && color.itemSize === 4)
  const a = new THREE.Vector3(),
    b = a.clone(),
    c = a.clone()
  for (let i = 0; i < normal.count; i++) {
    assert(Math.abs(a.fromBufferAttribute(normal, i).length() - 1) < 1e-5, 'Invalid normal')
  }
  for (let j = 0; j < idx.length; j += 3) {
    a.fromBufferAttribute(position, idx[j])
    b.fromBufferAttribute(position, idx[j + 1])
    c.fromBufferAttribute(position, idx[j + 2])
    assert(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-16, 'Degenerate triangle')
  }
  const bounds = new THREE.Box3().setFromObject(mesh)
  assert(bounds.equals(new THREE.Box3().setFromObject(original)))
  return bounds
    .getSize(a)
    .toArray()
    .map((x) => x.toFixed(2))
    .join(' × ')
}

const dir = new URL('../models/', import.meta.url)
await mkdir(dir, { recursive: true })
for (const [name, build, orientation] of assets) {
  const mesh = prepare(build(), orientation)
  const file = new URL(name + '.glb', dir)
  const data = await new GLTFExporter().parseAsync(mesh, { binary: true })
  await writeFile(file, new Uint8Array(data))
  const size = await validate(await readFile(file), mesh)
  console.log(
    name + '.glb',
    mesh.name,
    size + ' m (XYZ)',
    mesh.geometry.index.count / 3 + ' triangles',
    data.byteLength + ' bytes'
  )
}
