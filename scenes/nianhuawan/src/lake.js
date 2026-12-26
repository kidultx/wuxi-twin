import * as T from 'three'
import { Frame, roof, railing } from './carpentry.js'
import { Y, wet } from './ground.js'
import { halos, lantern } from './town.js'
import { Batch } from '../../../shared/batch.js'
import { random, TAU, PI, sin, cos } from '../../../shared/math.js'

const wood = 0x71381e,
  red = 0x94421e,
  gold = 0xffc76a,
  stone = 0xc5b698
const pair = [-1, 1]
const make = () => new Frame(new Batch())
const center = [-83, 0, -149]

function pavilion(f, l, spots, large = false) {
  const n = large ? 6 : 4,
    w = n * 1.89,
    d = large ? 5 : 3
  f.box(0, -2, 0, w * 2 + 3, 1.92, d * 2 + 2.9, 0x877e6e)
  f.box(0, -0.16, 0, w * 2 + 3.2, 0.16, d * 2 + 3.1, stone)
  l.box(0, -0.29, d + 1.46, w * 2 + 2.9, 0.04, 0.066, gold)
  for (let j = 0; j <= (large ? 1 : 0); j++) {
    const y = j * 4.7,
      W = w - 2.4 * j,
      D = d - 1.7 * j
    for (let s of pair) {
      let a = f.shift(0, y, 0, s < 0 ? PI : 0),
        b = l.shift(0, y, 0, s < 0 ? PI : 0)
      for (let i = 0; i <= n; i++) {
        const x = W * ((i * 2) / n - 1)
        a.post(x, 0, D, 0.197, 4.05, red)
        a.post(x, 0, D, 0.263, 0.24, stone)
        for (let k = 0; k < 3; k++)
          a.box(
            x,
            3.23 + k * 0.21,
            D + 0.26 + k * 0.24,
            0.47 + k * 0.35,
            0.15,
            0.39 + k * 0.72,
            k === 1 ? 0xd89e4f : wood
          )
        if (i === n) continue
        const X = x + W / n
        lantern(a, b, X, 2.14, D + 0.12, 1.31, !!j || i % 2 === 0)
        spots.push([...a.p(X, 2.55, D + 0.34), 1, 0.46, 0.1, 4.4])
        b.box(X, 0.58, D - 1.27, (W * 2) / n - 0.24, 2.69, 0.08, 0xe49a50)
        a.box(X, 0.04, D - 1.44, (W * 2) / n, 3.7, 0.2, wood)
        for (let k = -3; k <= 3; k++) a.box(X + (W * k) / (n * 4), 0.49, D - 1.19, 0.064, 2.88, 0.08, wood)
        for (let k of [1, 2.85]) a.box(X, k, D - 1.15, (W * 2) / n, 0.066, 0.08, wood)
      }
      a.box(0, 3.47, D, W * 2 + 0.7, 0.21, 0.29, wood)
      a.box(0, 3.71, D + 0.27, W * 2 + 1.4, 0.23, 0.29, red)
      a.box(0, 3.94, D + 0.53, W * 2 + 1.7, 0.13, 0.29, wood)
      railing(a, 0, 0, D + 0.66, W * 2 + 2, n * 6, false, 0.87)
      a.box(-W, 0, 0, 0.27, 3.63, 2 * D - 2.3, 0xe3d3b7)
      railing(a.shift(0, 0, 0, PI / 2), 0, 0, W + 1, D * 2 + 1.3, 16, false, 0.87)
    }
    if (j) f.box(0, y - 0.93, 0, W * 2 + 2, 0.94, D * 2 + 1.4, wood)
    roof(f, l, y + 4, W + 2.1, D + 2.1, large && j ? 3.8 : 2.25, W * 0.63, 1)
  }
}

function causeway(f, l, spots, p, q) {
  const [x, z] = p,
    [u, v] = q
  const d = Math.hypot(x - u, z - v),
    angle = Math.atan2(z - v, u - x)
  const a = f.shift((x + u) * 0.5, Y + 0.13, (z + v) * 0.5, angle)
  const b = l.shift((x + u) * 0.5, Y + 0.13, (z + v) * 0.5, angle)
  const n = Math.round(d / 3.4)
  a.box(0, -0.38, 0, d, 0.38, 4.1, wood)
  for (let s of pair) {
    railing(a, 0, 0, s * 1.91, d, n * 5, false, 0.85)
    b.box(0, -0.17, 2.08 * s, d, 0.056, 0.066, gold)
    for (let i = 0; i <= n; i++) {
      const X = d * (i / n - 0.5)
      a.post(X, -2, s * 1.87, 0.167, 5.2, red)
      a.post(X, -1.89, s * 1.87, 0.222, 1.58, 0x77624f)
      a.box(X, 2.86, s * 1.85, 0.22, 0.16, 1.27, wood)
      lantern(a, b, X, 1.93, s * 2.21, 0.98, i % 2 === 0)
      spots.push([...a.p(X, 2.19, s * 2.36), 1, 0.41, 0.04, 3.88])
    }
    a.box(0, 2.93, 1.87 * s, d, 0.2, 0.28, red)
  }
  roof(a, b, 3.22, d * 0.5 + 0.11, 2.69, 1.52, d * 0.5 - 1.56, 1)
}

// Curved petals. A large illuminated centre and rafts of miniature lotus lamps
// have separate draw calls so the small floats can drift with the water.
function blossom(f, x, z, scale, full = false) {
  const petals = full ? 10 : 6
  for (let j = 0; j < (full ? 3 : 1); j++) {
    const N = j === 2 ? 5 : petals
    const h = [2.5, 4.19, 5.9][j],
      R = [8.3, 6.41, 3.77][j]
    const rows = full ? 9 : 3,
      cols = full ? 6 : 2
    for (let i = 0; i < N; i++) {
      const a = f.shift(x, 0.052, z, (TAU * (i + j * 0.5)) / N)
      const p = (u, v) => {
        let mid = sin(v * PI) ** 0.73
        let radius = R * (0.089 + 0.4 * v + 0.51 * v * v)
        let w = mid * R * 0.48 * (0.6 + 0.8 * v)
        return [
          u * w * scale,
          scale * (0.08 + h * (0.85 * v + 0.15 * v * v) - 0.81 * mid + 0.45 * mid * u * u),
          radius * scale
        ]
      }
      const from = [0xf66873, 0xffb87f, 0xffba5f][j],
        to = [0xffb2da, 0xfe699e, 0xfff8b8][j]
      for (let r = 0; r < rows; r++) {
        let v = r / rows,
          t = (r + 1) / rows
        for (let c = 0; c < cols; c++) {
          let u = (c / cols) * 2 - 1,
            k = ((c + 1) / cols) * 2 - 1
          let color = new T.Color(from).lerp(new T.Color(to), v).getHex()
          a.quad(p(u, v), p(k, v), p(k, t), p(u, t), color, 0.96 - 0.31 * Math.abs((u + k) * 0.5))
        }
        if (full)
          for (let k of [-1, 0, 1]) a.rod(p(k, v), p(k, t), k ? 0.047 : 0.027, k ? 0xffd595 : 0xfcb087, 5)
      }
    }
  }
  f.lathe(
    x,
    0.08,
    z,
    [
      [0.07 * scale, 1.3 * scale, 0xffc647],
      [3.51 * scale, 1.21 * scale, 0xffc567],
      [5.2 * scale, 0.48 * scale, 0xffefa6],
      [5.8 * scale, 0.02 * scale, 0xfff6be]
    ],
    full ? 15 : 6
  )
}

// Each jet emits a train of droplets. Travel time is measured from the nozzle
// and the launch velocity is retained for the entire parabolic flight.
function fountain(scene, world) {
  const rng = random(431)
  const geometry = new T.BufferGeometry(),
    position = [],
    variation = []
  for (let k = 0; k < 4; k++) {
    const count = [15, 40, 65, 25][k]
    for (let i = 0; i < count; i++) {
      const a = (TAU * (i + 0.46 * k)) / count
      for (let j = 0; j < 224; j++) {
        position.push(a, k, (j + rng()) / 224)
        variation.push(rng() - 0.5, rng() - 0.5, rng() - 0.5, rng())
      }
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('variation', new T.Float32BufferAttribute(variation, 4))
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 40)
  const mat = new T.ShaderMaterial({
    uniforms: { ...world.uniforms, px: { value: 800 } },
    vertexShader: `
  attribute vec4 variation;
  uniform float lamps,clockT,px,mirror;
  varying vec3 tint;
  void main(){
   float a=position.x,k=position.y;
   float maxTime=k<1.?4.35:(k<2.?3.31:2.52);
   float age=fract(clockT/maxTime+position.z)*maxTime;
   float born=clockT-age;
   float pulse=.5+.5*sin(born*1.14+.8*k+1.21*sin(a*5.));
   float fan=.5+.5*cos(5.*a+born*.73);
   vec3 cool=vec3(.21,.67,1.);
   vec3 warm=vec3(1.,.38,.54);
   vec3 color=mix(cool,warm,.5+.5*sin(5.*a+born*.93+k));
   float r,velocity,tangent;
   if(k<1.){
     r=1.9;velocity=13.2+6.1*pulse+1.14*fan;tangent=.54;
     color=mix(vec3(.99,.47,.31),vec3(1.,.89,.59),fan);
   }else if(k<2.){
     r=4.47;velocity=9.+5.07*pulse+1.84*fan;tangent=3.2;
     color=mix(vec3(1.,.46,.66),vec3(1.,.88,.63),pulse);
   }else if(k<3.){
     r=10.3;velocity=4.+2.72*pulse+4.24*fan;tangent=1.56+3.07*fan;
   }else{
     r=22.;velocity=3.6+7.26*pulse;tangent=-1.66-1.04*fan;
     color=mix(vec3(.21,.68,.98),vec3(.43,.98,1.),pulse);
   }
   float radius=r+age*tangent;
   float angle=a+age*.06*(k==2.?2.:-1.);
   vec3 p=vec3(sin(angle)*radius,.16+age*(velocity-4.905*age),cos(angle)*radius);
   p+=variation.xyz*(.069+.046*age+.064*age*age);
   vec4 v=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*v;
   float size=(.103+.042*age)*px*projectionMatrix[1][1]/max(-v.z,.01);
   gl_PointSize=clamp(size*(.7+.76*variation.w),1.4,56.);
   float visible=smoothstep(-.09,.16,p.y)*(1.-smoothstep(maxTime-.2,maxTime,age));
   float fade=1.-smoothstep(56.,235.,-v.z);
   tint=mix(vec3(.57,.88,.99),color,lamps)*(.059+.23*variation.w)*visible*(.57+.43*lamps)*fade*(1.-.34*mirror);
  }`,
    fragmentShader: `varying vec3 tint;
  void main(){
    float radius=length(gl_PointCoord-.5)*2.;
    float energy=exp(-6.7*radius*radius)+.085*exp(-1.9*radius*radius);
    gl_FragColor=vec4(tint*energy,1.);
  }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending
  })
  const drops = new T.Points(geometry, mat)
  drops.onBeforeRender = (renderer) => {
    mat.uniforms.px.value = renderer.getRenderTarget()?.height || renderer.domElement.height
  }
  drops.position.fromArray(center)
  drops.renderOrder = 5
  scene.add(drops)
}

export function lake(scene, world) {
  const f = make(),
    l = make(),
    spots = []
  for (let [x, z, yaw, large] of [
    [-137, -138, 1.69, true],
    [-121, -182, 1.02, false],
    [-122, -104, 2.3, false]
  ]) {
    pavilion(f.shift(x, Y + 0.16, z, yaw), l.shift(x, Y + 0.16, z, yaw), spots, large)
  }
  causeway(f, l, spots, [-122, -177], [-135, -147])
  causeway(f, l, spots, [-135, -128], [-123, -109])
  // Viewing platform on the east bank.
  f.box(-39, -0.3, -148, 12, 1.64, 26, 0x766453)
  for (let i = 0; i < 48; i++) f.box(-39, 1.34, -160.96 + i * 0.548, 12, 0.09, 0.528, 0x987349)
  for (let i = 0; i < 9; i++) {
    const z = -160 + 3 * i
    f.box(-44.8, 0, z, 0.38, 2.26, 0.38, wood)
    l.box(-44.8, 2.26, z, 0.4, 0.44, 0.4, 0xffc672)
    f.box(-44.8, 2.7, z, 0.47, 0.08, 0.47, wood)
    spots.push([-44.8, 2.45, z, 1, 0.5, 0.14, 2.63])
  }
  for (let y of [1.63, 2.11]) f.box(-44.8, y, -148, 0.182, 0.118, 24, red)
  f.b.add(world)
  l.b.add(world, 'LAMP', false)

  const lotus = make(),
    rafts = make(),
    rng = random(9283)
  blossom(lotus, center[0], center[2], 1, true)
  for (let i = 0; i < 10; i++) {
    const a = i * PI * 0.2
    spots.push([center[0] + sin(a) * 7.26, 1.5, center[2] + cos(a) * 7.26, 1, 0.21, 0.22, 6])
  }
  for (let i = 0; i < 295; i++) {
    const x = -48 - rng() * 77,
      z = -103 - rng() * 100
    if (!wet(x, z) || Math.hypot(x - center[0], z - center[2]) < 24) continue
    const s = 0.031 + 0.077 * rng() ** 2
    blossom(rafts, x, z, s)
    spots.push([x, s * 3.71, z, 1, 0.5, 0.12, s * 32])
  }
  lotus.b.add(world, 'BLOOM', false)
  const drift = rafts.b.add(world, 'BLOOM', false)
  fountain(scene, world)
  halos(scene, world, spots)
  return (t) => {
    drift.position.set(0.127 * sin(t * 0.63), 0.037 * sin(t * 1.57), 0.105 * cos(t * 0.36))
  }
}
