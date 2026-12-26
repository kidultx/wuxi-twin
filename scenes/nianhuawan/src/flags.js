import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { Y } from './ground.js'

// Painted cloth standards mark the way to the tower. The panels turn toward
// the street, hanging from cedar spars on either side of the lane.
export function flags(scene, world, main) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 768
  const c = canvas.getContext('2d')
  const names = ['香月花街', '山中清茗', '拈花一笑', '花间小酌']
  const panels = new Batch()
  for (let i = 0; i < 4; i++) {
    const x = i * 256,
      text = names[i]
    c.fillStyle = ['#932e17', '#173e46', '#892616', '#304033'][i]
    c.fillRect(x, 0, 256, 768)
    c.strokeStyle = '#e3bb72'
    c.lineWidth = 8
    c.strokeRect(x + 9, 10, 238, 744)
    c.lineWidth = 2
    c.strokeRect(x + 19, 21, 218, 722)
    c.fillStyle = '#ffe3a2'
    c.font = '600 145px STKaiti,"Kaiti SC","Songti SC",serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let j = 0; j < text.length; j++) c.fillText(text[j], x + 128, 150 + j * 156, 171)
    c.beginPath()
    c.arc(x + 128, 687, 23, 0, Math.PI * 2)
    c.fill()
    const s = i % 2 ? 1 : -1
    const f = main.shift(4.16 * s, Y + 0.02, [56.36, 43.6, 31.6, 66.3][i], -s * 0.27)
    const w = 0.77,
      h = 2.34
    f.rod([-0.53, 3.53, 0], [0.53, 3.53, 0], 0.039, 0x7b452d)
    f.rod([0, 3.53, 0], [s * 2.51, 3.53, -s * 0.64], 0.052, 0x773d26)
    for (let side of [-1, 1]) {
      f.post(side * 0.479, 3.48, 0, 0.063, 0.12, 0xc29245)
      f.post(side * 0.314, 3.4, 0, 0.019, 0.12, 0xe3b86a)
    }
    for (let j = 0; j <= 16; j++) {
      let t = j / 16,
        k = panels.p.length / 3
      for (let dir of [-1, 1])
        panels.point(
          f.p(dir * w * 0.5, 3.41 - h * t, 0.08 * t),
          0xffffff,
          1,
          0.25 * (i + 0.5 + dir * 0.492),
          0.999 - 0.998 * t
        )
      if (j > 0) panels.idx.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  const cloth = world.material('SIGN', tex)
  cloth.vertexShader = cloth.vertexShader
    .replace('void main(){', 'uniform float clockT; void main(){')
    .replace(
      'P=pos.xyz;',
      `P=pos.xyz;float t=1.-uv.y;
    P.z+=.156*t*sin(2.31*clockT+t*8.+P.x*.32);
    P.x+=.058*t*t*cos(1.46*clockT+t*5.);`
    )
  scene.add(new T.Mesh(panels.build(), cloth))
}
