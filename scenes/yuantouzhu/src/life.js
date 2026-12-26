import * as T from 'three'
import { V, TAU, cos, sin, random, bridgeXY, bridgeAngle, PI, hypot, srgb } from './math.js'
import { Batch } from '../../../shared/batch.js'
import { shore, ground } from './terrain.js'

// Fine-scale features give the bridge a human reference and animate the lake.
function parasol(world) {
  const art = new Batch(),
    skin = 0xffd1ad,
    hair = 0x231921,
    red = 0xb6232a
  const part = (x, y, z, r, s, h, c, n = 10) => art.tube(V(x, y, z), V(x, y + h, z), r, s, c, n, true)
  const dress = 0xe44036
  part(0, 0, 0, 0.27, 0.158, 0.72, dress, 14)
  part(0, 0.035, 0, 0.276, 0.271, 0.033, 0xe7ad6c, 14)
  part(0, 0.72, 0, 0.155, 0.198, 0.59, dress)
  part(0, 0.9, 0, 0.176, 0.182, 0.11, red)
  part(0, 1.39, 0, 0.067, 0.077, 0.08, skin)
  part(0, 1.286, 0, 0.12, 0.079, 0.14, 0xfff4dc)
  part(0, 1.41, 0, 0.088, 0.123, 0.151, skin)
  part(0, 1.55, 0, 0.134, 0.101, 0.1, hair)
  part(-0.077, 1.49, -0.012, 0.104, 0.105, 0.132, hair)
  part(-0.068, 1.644, -0.01, 0.084, 0.054, 0.104, hair)
  part(-0.104, 1.08, -0.049, 0.093, 0.091, 0.46, hair)
  for (let i of [-1, 1]) {
    art.tube(V(0.01, 1.276, 0.155 * i), V(0.127, 1.056, 0.17 * i), 0.094, 0.114, dress)
    art.tube(V(0.127, 1.056, 0.17 * i), V(0.212, 1.194, 0.069 * i), 0.114, 0.059, 0xffe9cf)
    art.tube(V(0.212, 1.194, 0.069 * i), V(0.206, 1.22, 0.038 * i), 0.05, 0.039, skin)
  }
  const p = V(0.21, 1.04, 0),
    q = V(-0.056, 2.046, -0.14),
    stem = V().subVectors(q, p).normalize()
  art.tube(p, q, 0.016, 0.014, 0x603512)
  art.tube(q, q.clone().addScaledVector(stem, 0.072), 0.035, 0.022, 0xf0b15f, 8, true)
  const right = V()
      .crossVectors(stem, V(0, 0, 1))
      .normalize(),
    forward = V().crossVectors(right, stem)
  const at = (a, r, h) =>
    q
      .clone()
      .addScaledVector(right, r * cos(a))
      .addScaledVector(forward, r * sin(a))
      .addScaledVector(stem, -h)
  for (let j = 0; j < 30; j++) {
    let a = (j * TAU) / 30,
      b = ((j + 1) * TAU) / 30
    art.face(q, at(a, 0.618, 0.208), at(b, 0.618, 0.208), null, j % 2 ? 0xe72729 : 0xff4035)
    art.face(at(a, 0.618, 0.208), at(a, 0.706, 0.26), at(b, 0.706, 0.26), at(b, 0.618, 0.208), 0xdb202d)
    art.tube(q, at(a, 0.71, 0.263), 0.006, 0.005, 0xc33225, 4)
    art.tube(at(a, 0.7, 0.256), at(b, 0.7, 0.256), 0.006, 0.006, 0xfecc8a, 4)
  }
  const figure = art.add(world)
  const [x, z] = bridgeXY(-1.14, 0.36)
  figure.position.set(x, 3.47, z)
  figure.rotation.y = bridgeAngle - 0.21
  return figure
}

export function details(world, scene) {
  const figure = parasol(world),
    r = random(303)
  const herbs = new Batch()
  for (let i = 0; i < 1250; i++) {
    let u = (r() > 0.5 ? 1 : -1) * (5.8 + r() * 27),
      v = 3.38 + r() * 3.14
    const [x, z] = bridgeXY(u, v),
      d = shore(x, z)
    if (d < -0.2 || d > 2.42) continue
    const y = ground(x, z) + r() * 0.09
    for (let j = 0; j < 9; j++) {
      let a = r() * TAU,
        h = 0.09 + r() ** 2 * 0.396,
        b = 0.019 + r() * 0.026,
        k = 0.045 + r() * 0.284
      const f = V(x + sin(a) * k * 0.54, y - 0.047, z + cos(a) * k * 0.54)
      const g = f.clone().add(V(sin(a) * k, h, cos(a) * k))
      herbs.face(
        f.clone().add(V(-cos(a) * b, 0, sin(a) * b)),
        g,
        f.clone().add(V(cos(a) * b, 0, -sin(a) * b)),
        null,
        [0x91ae44, 0x678834, 0x9fa735, 0x41783c, 0xd7d759][(r() * 5) | 0],
        0.74 + r() * 0.31
      )
    }
  }
  herbs.add(world, 'SOLID', false)
  const flowers = [],
    seeds = []
  for (let i = 0; i < 6450; i++) {
    const wind = i < 1150
    let x, z, y
    if (i > 5550) {
      x = -42 + r() * 92 - 46
      z = -868 + r() * 74 - 37
      y = 13 + r() * 15
    } else {
      const [a, b] = bridgeXY((r() > 0.5 ? 1 : -1) * (r() ** 0.66 * 29), r() * 29 - 5)
      x = a
      z = b
      y = wind ? r() * 13 : 0.027
      if (!wind && shore(x, z) > -0.08) continue
    }
    flowers.push(x, y, z)
    seeds.push(r(), r(), wind || i > 5550 ? 1 : 0)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(flowers, 3))
  geo.setAttribute('seed', new T.Float32BufferAttribute(seeds, 3))
  const petals = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: { ...world.uniforms, px: { value: 1 } },
      vertexShader: `
    attribute vec3 seed;
    uniform float clockT,px;
    varying vec3 tone;
    varying float opacity,angle;
    void main(){
      float t=clockT;
      vec3 p=position;
      if(seed.z>.5){
        float y0=position.x>-300.?13.:0.;
        float phase=mod(p.y-y0-t*(.43+seed.y*.54),13.);
        p.y=y0+phase+.15*sin(t*2.+seed.x*109.);
        p.x+=sin(t*.72+seed.y*30.)+phase*.36;
        p.z+=cos(t*.96+seed.y*30.)*.54;
        opacity=smoothstep(0.,1.,phase)*smoothstep(0.,1.,13.-phase);
      }else{
        p.x+=.081*sin(t*.42+p.z);p.z+=.05*cos(t*.87+p.x);
        opacity=.83;
      }
      vec4 v=viewMatrix*vec4(p,1.);
      opacity*=smoothstep(0.,3.,-v.z)*(1.-smoothstep(45.,115.,-v.z));
      tone=mix(vec3(1.,.53,.67),vec3(1.,.95,.96),seed.x);
      angle=t*.98*seed.z+seed.y*50.;
      gl_PointSize=clamp(px*(.029+.069*seed.x)/max(1.,-v.z),1.,13.);
      gl_Position=projectionMatrix*v;
    }`,
      fragmentShader: `
    varying float opacity,angle;varying vec3 tone;
    uniform float night;
    void main(){
      vec2 q=gl_PointCoord-.5;
      q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q;
      q.x*=1.62;
      if(length(q)>.475)discard;
      gl_FragColor=vec4(tone*(1.-.48*night),opacity);
    }`,
      transparent: true,
      depthWrite: false
    })
  )
  scene.add(petals)
  // At night the bridge lanterns and the beacon are also drawn in the planar reflection.
  const lamps = []
  for (let side of [-1, 1])
    for (let i = -6; i <= 6; i++) {
      const u = 1.46 * i,
        [x, z] = bridgeXY(u, side * 1.555)
      lamps.push(x, 4.635 - 2.6 * (Math.abs(u) / 9) ** 1.55, z)
    }
  for (let s of [-1, 1])
    for (let i = 0; i < 14; i++) {
      const [x, z] = bridgeXY(s * (9.28 + i * 1.85), 1.98)
      lamps.push(x, 1.98, z)
    }
  lamps.push(-914.23, 11.62, -860.88)
  const lampGeo = new T.BufferGeometry()
  lampGeo.setAttribute('position', new T.Float32BufferAttribute(lamps, 3))
  const lights = new T.Points(
    lampGeo,
    new T.ShaderMaterial({
      uniforms: petals.material.uniforms,
      vertexShader: `
      uniform float px;
      void main(){
        vec4 p=viewMatrix*vec4(position,1.);
        gl_PointSize=clamp(px*1.72/max(-p.z,.05),2.,112.);
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.675+.33*exp(-r*18.),.28+.58*exp(-r*18.),min(1.,exp(-r*13.)*.83+.82*(1.-smoothstep(.03,.064,r))));
      }`,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false
    })
  )
  scene.add(lights)
  // A camera-centred volume keeps the flurries local even at distant viewpoints.
  const flakes = new T.BufferGeometry()
  flakes.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Float32Array.from({ length: 17500 * 3 }, () => r() * 56),
      3
    )
  )
  const snow = new T.Points(
    flakes,
    new T.ShaderMaterial({
      uniforms: petals.material.uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      uniform float clockT,px;
      varying float opacity;
      void main(){
        vec3 q=position+vec3(.45*clockT+sin(clockT*.7+position.x),-1.25*clockT,.3*clockT);
        vec3 p=mod(q-cameraPosition,56.)-28.;
        float d=length(p);
        opacity=smoothstep(1.,3.,d)*(1.-smoothstep(18.,28.,d))*.84;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
        gl_PointSize=clamp(px*.034/max(1.,d),1.,8.);
      }`,
      fragmentShader: `
      varying float opacity;
      void main(){
        float a=1.-smoothstep(.24,.50,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.976,.99,1.,a*opacity);
      }`
    })
  )
  snow.frustumCulled = false
  scene.add(snow)
  const colony = []
  const gull = new T.Group()
  const body = new Batch()
  body.tube(V(0, 0, -0.33), V(0, 0, 0.14), 0.05, 0.098, 0xfaffff, 7, true)
  body.tube(V(0, 0, 0.14), V(0, 0.04, 0.26), 0.097, 0.046, 0xfffdf0, 7, true)
  body.tube(V(0, 0.04, 0.26), V(0, 0.015, 0.36), 0.036, 0.003, 0xe7973e, 5, true)
  body.face([-0.11, 0.04, -0.21], [0.11, 0.04, -0.21], [0.13, 0.075, -0.43], [-0.13, 0.075, -0.43], 0xe3ecf0)
  const plumage = new Batch()
  plumage.face([0, 0.01, -0.15], [0, 0.01, 0.12], [0.43, 0.16, 0.106], [0.37, 0.12, -0.135], 0xf2f7ff)
  plumage.face(
    [0.37, 0.12, -0.135],
    [0.43, 0.16, 0.106],
    [0.661, 0.135, -0.055],
    [0.608, 0.106, -0.22],
    0xd6e0e3
  )
  plumage.face([0.608, 0.106, -0.22], [0.661, 0.135, -0.055], [0.86, 0.06, -0.31], null, 0x394653)
  const wing = new T.Mesh(plumage.build(), world.material('SOLID')),
    opposite = wing.clone()
  opposite.scale.x = -1
  gull.add(new T.Mesh(body.build(), wing.material), wing, opposite)
  for (let i = 0; i < 31; i++) {
    const a = gull.clone()
    scene.add(a)
    colony.push(a)
  }
  return {
    figure,
    petals,
    update(t, h) {
      snow.visible = world.uniforms.season.value === 3
      lights.visible = world.uniforms.night.value > 0
      petals.visible = world.uniforms.season.value === 0
      petals.material.uniforms.px.value = h * 1.3
      colony.forEach((b, i) => {
        const l = i % 8,
          s = i >> 3,
          a = t * 0.075 + l * 0.082 + s * 1.6
        const [x, z] = bridgeXY(48 * sin(a) + 7 * cos(i * 481), -69 + 21 * cos(a) + l * 2.1)
        b.position.set(x, 13 + s * 5 + 1.7 * sin(i * 84) + sin(t * 0.71 + l * 1.25), z)
        b.rotation.y = bridgeAngle + Math.atan2(48 * cos(a), -21 * sin(a))
        b.rotation.z = 0.18 * sin(a)
        b.children[1].rotation.z = 0.46 * sin(t * 5 + i * 333) * (0.62 + 0.38 * cos(i + t * 1.13))
        b.children[2].rotation.z = -b.children[1].rotation.z
      })
    }
  }
}
