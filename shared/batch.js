import * as T from 'three'
import { V, TAU, sin, cos, srgb } from './math.js'
// A single indexed buffer per spatial cluster. Input colors are sRGB.
export class Batch {
  p = []
  c = []
  idx = []
  uv = []
  point(p, c, f = 1, u = 0, v = 0) {
    this.p.push(...p)
    this.c.push(...srgb(c, f))
    this.uv.push(u, v)
    return this.p.length / 3 - 1
  }
  face(a, b, c, d, color, f = 1) {
    let i = this.point(a, color, f)
    this.point(b, color, f)
    this.point(c, color, f)
    this.idx.push(i, i + 1, i + 2)
    if (d) {
      this.point(d, color, f)
      this.idx.push(i, i + 2, i + 3)
    }
  }
  block(x, y, z, w, h, d, yaw, col) {
    let a = cos(yaw),
      b = sin(yaw)
    const rect = (k) =>
      [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1]
      ].map(([u, v]) => [x + (u * w * a + v * d * b) * 0.5, y + k * h, z + (v * d * a - u * w * b) * 0.5])
    let lower = rect(0),
      upper = rect(1)
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4
      this.face(lower[i], lower[j], upper[j], upper[i], col)
    }
    this.face(...upper, col)
    this.face(...lower.reverse(), col, 0.76)
  }
  tube(p, q, r1, r2, col, n = 7, cap = false) {
    let v = V().subVectors(q, p).normalize(),
      a = V()
        .crossVectors(v, absY(v) > 0.94 ? V(1, 0, 0) : V(0, 1, 0))
        .normalize(),
      b = V().crossVectors(v, a)
    let i = this.p.length / 3
    for (let j = 0; j < n; j++) {
      let t = (j * TAU) / n,
        d = a.clone().multiplyScalar(cos(t)).addScaledVector(b, sin(t))
      this.point(p.clone().addScaledVector(d, r1), col, 0.88)
      this.point(q.clone().addScaledVector(d, r2), col)
      let k = i + 2 * j,
        l = i + 2 * ((j + 1) % n)
      this.idx.push(k, l, k + 1, k + 1, l, l + 1)
    }
    if (cap) for (let j = 1; j < n - 1; j++) this.idx.push(i + 1, i + j * 2 + 1, i + j * 2 + 3)
  }
  build() {
    const g = new T.BufferGeometry()
    for (const [attr, a, size] of [
      ['position', this.p, 3],
      ['color', this.c, 3],
      ['uv', this.uv, 2]
    ])
      g.setAttribute(attr, new T.Float32BufferAttribute(a, size))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    return g
  }
  add(world, kind = 'SOLID', cast = true) {
    if (this.idx.length) return world.mesh(this.build(), kind, cast)
  }
}
function absY(v) {
  return Math.abs(v.y)
}
