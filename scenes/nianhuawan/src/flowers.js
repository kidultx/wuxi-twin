import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { random, TAU, sin, cos } from '../../../shared/math.js'
import { Y } from './ground.js'

// A small share of the petals collect in the gutters. The rest travel down
// in a breeze. Their phases depend only on scene time, so seeking stays smooth.
export function petals(scene, world) {
  const rng = random(42871),
    position = [],
    phase = [],
    fallen = new Batch()
  for (let i = 0; i < 1170; i++) {
    const side = i % 2 ? 1 : -1
    const z = rng() * 68 + 9,
      x = side * (2.38 + 3.69 * rng())
    const r = 0.021 + 0.027 * rng(),
      a = rng() * TAU,
      dx = cos(a) * r,
      dz = sin(a) * r
    const point = (u, v) => [x + dx * u - dz * v, Y + 0.041, z + dz * u + dx * v]
    fallen.face(point(0, 0.66), point(1, 0), point(0, -0.66), point(-1, 0), i % 3 === 2 ? 0xffb5c8 : 0xffdfd4)
  }
  fallen.add(world, 'BLUSH', false)
  for (let i = 0; i < 720; i++) {
    const side = i % 2 ? 1 : -1
    const z = 9 + rng() * 66
    position.push(side * (4.97 + rng() * 1.98), Y, z)
    phase.push(rng(), rng(), rng())
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('phase', new T.Float32BufferAttribute(phase, 3))
  g.computeBoundingSphere()
  g.boundingSphere.radius += 10
  const mat = new T.ShaderMaterial({
    uniforms: { ...world.uniforms, px: { value: 900 } },
    vertexShader: `
   uniform float clockT,px;
   varying float angle,alpha;
   attribute vec3 phase;
   void main(){
    float h=fract(phase.x-clockT*(.071+.045*phase.z));
    float fall=(1.-h)*3.9;
    float wind=clockT*1.28+position.z+phase.y*6.28;
    vec3 P=position+vec3(.83*cos(wind)-sign(position.x)*fall,
          h*(5.4+phase.y*3.4)+.03,1.5*sin(wind*.57)-.31*fall);
    vec4 v=modelViewMatrix*vec4(P,1.);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp((.04+.071*phase.y)*.5*px*projectionMatrix[1][1]/max(-v.z,.1),.74,34.);
    angle=wind*1.75;
    alpha=(.48+.22*cos(angle))*smoothstep(1.37,2.55,-v.z)*(1.-smoothstep(13.,36.,-v.z))*smoothstep(.0,.074,min(h,1.-h));
   }`,
    fragmentShader: `
   varying float angle,alpha;
   void main(){
    float a=sin(angle),b=cos(angle);
    vec2 k=mat2(b,a,-a,b)*(gl_PointCoord-.5)*vec2(2.36,3.44);
    float stamp=1.-smoothstep(.68,1.,length(k));
    gl_FragColor=vec4(1.,.81,.84,alpha*stamp);
   }`,
    transparent: true,
    depthWrite: false
  })
  const petals = new T.Points(g, mat)
  petals.onBeforeRender = (renderer) => {
    mat.uniforms.px.value = renderer.getRenderTarget()?.height || renderer.domElement.height
  }
  scene.add(petals)
}
