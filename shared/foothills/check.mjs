import * as T from 'three'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import { test } from 'node:test'

export function check(config, buildDistrict) {
  const { sceneId, views, stops, notes, tour } = config
  const path = new URL('../../scenes/' + sceneId + '/', import.meta.url)
  const meta = JSON.parse(readFileSync(new URL('scene.json', path)))
  test('Route, stops, viewpoints and metadata agree', () => {
    assert.deepEqual(
      meta.points,
      views.map((v) => [v.name, v.eye])
    )
    assert.deepEqual(
      meta.route,
      stops.map(([, name]) => name)
    )
    assert.equal(meta.routeDuration, tour.duration)
    assert.equal(meta.routeLength, tour.length)
    assert.equal(tour.length / tour.pace, tour.duration)
    assert.equal(stops[0][0], 0)
    assert.equal(stops.at(-1)[0], tour.length)
    assert(stops.every(([d, , , index], i) => views[index] && (!i || d > stops[i - 1][0])))
    assert.equal(Math.round(tour.length), sceneId === 'huishan' ? 2753 : 1023)
  })
  test('Geometry is finite and the entire moving eye path is unobstructed', () => {
    globalThis.document = {
      createElement: () => ({ getContext: () => ({ fillRect() {}, strokeRect() {}, fillText() {} }) })
    }
    const scene = new T.Scene(),
      mat = new T.MeshBasicMaterial()
    const world = {
      mesh(g, k) {
        const m = new T.Mesh(g, mat)
        m.userData.kind = k
        scene.add(m)
        return m
      },
      material() {
        return mat
      }
    }
    buildDistrict(scene, world)
    scene.updateMatrixWorld()
    const cells = new Map(),
      cell = (x, z) => x * 100000 + z
    const times = [
      ...new Set([
        ...tour.nodes.map((n) => n[2]),
        ...Array.from({ length: Math.ceil(tour.length) }, (_, i) => i)
      ])
    ].sort((a, b) => a - b)
    let last
    for (const s of times) {
      const p = new T.Vector3(...tour.eye(s))
      assert(p.toArray().every(Number.isFinite))
      if (last) {
        const dir = p.clone().sub(last)
        assert(dir.length() < 2)
        const seg = { ray: new T.Ray(last, dir.clone().normalize()), length: dir.length(), s }
        for (let x = Math.floor(Math.min(p.x, last.x) / 4); x <= Math.floor(Math.max(p.x, last.x) / 4); x++)
          for (
            let z = Math.floor(Math.min(p.z, last.z) / 4);
            z <= Math.floor(Math.max(p.z, last.z) / 4);
            z++
          ) {
            const key = cell(x, z)
            if (!cells.has(key)) cells.set(key, [])
            cells.get(key).push(seg)
          }
      }
      last = p
    }
    const a = new T.Vector3(),
      b = a.clone(),
      c = a.clone(),
      pt = a.clone(),
      hits = new Set()
    scene.traverse((o) => {
      if (!o.isMesh) return
      const g = o.geometry,
        idx = g.index.array,
        pos = g.attributes.position
      assert(pos.array.every(Number.isFinite))
      assert(idx.every((i) => i < pos.count))
      if (g.isInstancedBufferGeometry) return
      for (let i = 0; i < idx.length; i += 3) {
        a.fromBufferAttribute(pos, idx[i]).applyMatrix4(o.matrixWorld)
        b.fromBufferAttribute(pos, idx[i + 1]).applyMatrix4(o.matrixWorld)
        c.fromBufferAttribute(pos, idx[i + 2]).applyMatrix4(o.matrixWorld)
        const lo = Math.min(a.y, b.y, c.y),
          hi = Math.max(a.y, b.y, c.y)
        for (
          let x = Math.floor(Math.min(a.x, b.x, c.x) / 4);
          x <= Math.floor(Math.max(a.x, b.x, c.x) / 4);
          x++
        )
          for (
            let z = Math.floor(Math.min(a.z, b.z, c.z) / 4);
            z <= Math.floor(Math.max(a.z, b.z, c.z) / 4);
            z++
          ) {
            const segments = cells.get(cell(x, z))
            if (!segments) continue
            for (const { ray, length, s } of segments) {
              if (lo > ray.origin.y + length || hi < ray.origin.y - length) continue
              if (ray.intersectTriangle(a, b, c, false, pt) && pt.distanceTo(ray.origin) <= length)
                hits.add(s)
            }
          }
      }
    })
    assert.deepEqual([...hits], [])
  })
  test('Offline images match the presets', async () => {
    for (const [i, v] of views.entries()) {
      const types = ['view', 'portrait']
      if (notes.some((n) => n.views.includes(i))) types.push('detail')
      for (const type of types) {
        const { width, height } = await sharp(
          readFileSync(new URL('assets/' + type + i + '.webp', path))
        ).metadata()
        assert(width >= 800 && height >= 500)
        assert.equal(width < height, type === 'portrait', v.name)
      }
    }
  })
}
