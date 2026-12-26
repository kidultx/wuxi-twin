import * as T from 'three'
import { random, TAU, cos, sin } from '../../../shared/math.js'

// Species 6 and 7 on the far-tree atlas become individually lobed sprays.
// The red and green channels store the projected normal. Blue stores
// ambient occlusion. Leaf colour comes from each instance in landscape.js.
export function mapleAtlas(source) {
  const rng = random(8135),
    cell = 384
  const canvas = document.createElement('canvas')
  canvas.width = cell * 4
  canvas.height = cell * 2
  const ctx = canvas.getContext('2d')
  ctx.drawImage(source.image, 0, 0, canvas.width, canvas.height)
  const blade = new Path2D()
  for (let i = -2; i <= 2; i++) {
    const a = 0.68 * i
    const l = 1 - Math.abs(i) * 0.179
    blade.lineTo(0.48 * sin(a - 0.34) * l, -0.48 * cos(a - 0.34) * l)
    blade.lineTo(0.73 * sin(a - 0.21) * l, -0.73 * cos(a - 0.21) * l)
    blade.lineTo(0.69 * sin(a - 0.084) * l, -0.69 * cos(a - 0.084) * l)
    blade.lineTo(sin(a) * l, -cos(a) * l)
    blade.lineTo(0.73 * sin(a + 0.23) * l, -0.73 * cos(a + 0.23) * l)
  }
  blade.lineTo(0.16, 0.11)
  blade.lineTo(-0.18, 0.14)
  blade.closePath()
  for (let i = 2; i <= 3; i++) {
    ctx.save()
    ctx.translate(i * cell, 0)
    ctx.clearRect(0, 0, cell, cell)
    ctx.beginPath()
    ctx.rect(0, 0, cell, cell)
    ctx.clip()
    const lobeCount = i === 2 ? 27 : 17
    for (let j = 0; j < lobeCount; j++) {
      const a = j * 2.4
      const edge = (1 - j / lobeCount) ** 0.47
      const x = 0.49 + sin(a) * 0.342 * edge,
        y = 0.51 + cos(a) * 0.312 * edge
      for (let k = 0; k < 21; k++) {
        const b = k * 2.4 + 0.72 * a,
          r = Math.sqrt(rng()) * 0.124
        const u = x + r * sin(b),
          v = y + r * cos(b),
          l = cell * (0.041 + 0.049 * rng())
        const R = 125 + (u - 0.5) * 152 + (rng() - 0.5) * 134
        const G = 137 + (0.5 - v) * 183 + (rng() - 0.5) * 139
        const B = 167 + (0.5 - v) * 99 + (0.5 - edge) * 57 + (rng() - 0.46) * 112
        ctx.save()
        ctx.translate(u * cell, v * cell)
        ctx.rotate(0.39 * a + TAU * rng())
        ctx.scale(l * (0.56 + rng() * 0.48), l)
        ctx.fillStyle = 'rgb(' + [R, G, B].map(Math.round).join(',') + ')'
        ctx.fill(blade)
        ctx.restore()
      }
    }
    ctx.restore()
  }
  const atlas = new T.CanvasTexture(canvas)
  atlas.wrapS = atlas.wrapT = T.ClampToEdgeWrapping
  return atlas
}
