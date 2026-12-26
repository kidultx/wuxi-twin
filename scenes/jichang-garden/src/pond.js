import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { sin, cos, TAU, random, inside } from '../../../shared/math.js'
import { pond } from './landscape.js'

// The fish swim beneath the reflected image. Their visibility falls towards
// the horizon. All individual paths, fins and tail strokes use one draw call.
export function carp(scene, world, drop) {
  const rng = random(6748)
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1))
  const school = [],
    kind = []
  for (let i = 0; i < 18; i++) {
    const radius = 0.62 + 2.01 * Math.sqrt(rng())
    school.push(4.14 + (rng() - 0.5) * 0.714, -5.03 + (rng() - 0.5) * 1.38, radius, (i + rng() * 0.74) * 2.4)
    kind.push(0.47 + rng() * 0.53, (0.091 + 0.054 * rng()) * (i % 3 === 1 ? -1 : 1), i % 5, rng() * TAU)
  }
  geo.instanceCount = school.length / 4
  geo.setAttribute('school', new T.InstancedBufferAttribute(new Float32Array(school), 4))
  geo.setAttribute('kind', new T.InstancedBufferAttribute(new Float32Array(kind), 4))
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...world.uniforms, drop: { value: drop } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 school,kind;
      varying vec2 st;
      varying vec3 P;
      varying vec4 param;
      uniform float clockT;
      uniform vec3 drop;
      void main(){
        float t=clockT*kind.y+school.w;
        float r=school.z*(.94+.125*cos(t*2.+kind.w));
        vec2 center=school.xy+r*vec2(cos(t),1.19*sin(t));
        vec2 dir=normalize(vec2(-sin(t),1.19*cos(t))*sign(kind.y));
        vec2 offset=center-drop.xy;
        float distanceToDrop=length(offset);
        float dt=clockT-drop.z-.09*distanceToDrop;
        float surge=smoothstep(0.,.41,dt)*(1.-smoothstep(.65,2.67,dt))*(1.-smoothstep(.34,3.87,distanceToDrop));
        vec2 avoid=offset/max(.028,distanceToDrop);
        dir=normalize(dir+avoid*surge*1.44);
        center+=avoid*surge*(.86+.43*kind.x);
        st=position.xy*vec2(1.13,.61);
        vec2 p=center+(dir*st.x+vec2(-dir.y,dir.x)*st.y)*kind.x;
        P=vec3(p.x,.012,p.y);
        param=kind;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 P;
      varying vec4 param;
      uniform float clockT,mirror;
      uniform vec3 fillTint,keyTint;
      float sat(float a){return clamp(a,0.,1.);}
      float edge(float d,float w){return 1.-smoothstep(-w,w,d);}
      void main(){
        float depth=normalize(cameraPosition-P).y;
        if(mirror>.5 || depth<.08)discard;
        float t=clockT*(4.1+param.w*.25)+param.w;
        float q=param.z, x=st.x+.008*sin(31.*st.y+t*.5);
        float y=st.y-.009*sin(t*.66+16.*x)-sin(t+x*7.)*(.006+.193*pow(max(0.,.47-x),3.));
        float width=.118*pow(max(0.,1.-pow(abs((x-.081)/.373),2.)),.428)*(.78+.94*x);
        float w=.009+min(.023,fwidth(st.y)*.57);
        float body=edge(abs(y)-width,w)*edge(abs(x-.081)-.374,w);
        float l=sat((-.207-x)*3.82);
        float fin=edge(abs(y)-(.024+l*l*.087),w)*edge(x+.184,w)*edge(-x-.421-abs(y)*.92,w);
        float side=length(vec2((x-.202+abs(y)*.554)/.044,(abs(y)-.131)/.077));
        float rear=length(vec2((x+.063+abs(y)*.54)/.033,(abs(y)-.061)/.05));
        fin=max(fin,edge(min(side,rear)-1.,w*11.));
        float alpha=max(body,.786*fin);
        if(alpha<.01)discard;
        vec3 cream=vec3(.987,.943,.806),ginger=vec3(1.,.258,.033);
        vec3 color=q<.5?vec3(1.,.664,.047):ginger;
        float mask=sin(x*(19.+param.w*2.6)+3.*param.w)+cos(x*13.-y*26.+param.w)+.34*sin(x*76.+y*53.);
        if(q>1.5) color=mix(cream,ginger,smoothstep(-.14,.13,mask));
        if(q>3.5) color=mix(color,vec3(.096,.134,.14),smoothstep(.74,1.02,sin(x*34.+.88)-y*4.));
        color=mix(color,cream,.32*(1.-body));
        color*=.68+.38*sqrt(sat(1.-pow(abs(y)/max(.001,width),2.)));
        color+=vec3(.173,.16,.148)*edge(abs(y)-.012,w)*edge(abs(x-.05)-.21,w);
        color=mix(color,vec3(.055,.078,.081),edge(length(vec2(x-.368,abs(y)-.067))-.014,.006));
        float glint=(.95+.06*sin(122.*x+32.*y+1.62*t));
        float a=.677+.147*sin(t*.15);
        gl_FragColor=vec4(color*glint*(.71*fillTint+.27*keyTint),alpha*a*smoothstep(.08,.466,depth));
      }`
  })
  const mesh = new T.Mesh(geo, material)
  mesh.renderOrder = 4
  mesh.frustumCulled = false
  scene.add(mesh)
}

// Small clusters of fallen leaves near the banks, scattered much more
// sparsely on the open pond. A different phase drives each expanding ring.
export function fall(scene, world, drop) {
  const b = new Batch(),
    rng = random(9331)
  const palette = [0xc96624, 0xb94621, 0xf6b539, 0xe79223, 0xbd8535]
  for (let i = 0; i < 920; i++) {
    const [u, v] = pond[Math.floor(pond.length * rng())]
    const d = i % 5 === 1 ? 8.14 : 1.8
    const x = u + (rng() - 0.5) * d * 2,
      z = v + (rng() - 0.5) * d * 2
    if (!inside(x, z, pond)) continue
    const a = TAU * rng(),
      s = 0.027 + 0.048 * rng()
    const p = (j, k) => [x + s * (j * cos(a) - k * sin(a)), 0.024, z + s * (j * sin(a) + k * cos(a))]
    const c = palette[i % palette.length]
    b.face(p(-0.9, 0), p(0, 0.45), p(0.9, 0), null, c)
    b.face(p(-0.9, 0), p(0, -0.47), p(0.9, 0), null, c, 0.69)
  }
  b.add(world, 'SOLID', false)
  const rings = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1))
  const data = []
  for (let i = 0; i < 12; i++) {
    const x = 2 + rng() * 4.2,
      z = -8.24 + 6.41 * rng()
    data.push(x, z, 0.51 + rng() * 0.73, i * 0.379)
  }
  for (let j = 0; j < 3; j++) data.push(0, 0, -3.58, j * 0.207)
  rings.setAttribute('pool', new T.InstancedBufferAttribute(Float32Array.from(data), 4))
  rings.instanceCount = data.length / 4
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...world.uniforms, drop: { value: drop } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 pool;
      varying vec2 st;
      varying float age;
      uniform float clockT;
      uniform vec3 drop;
      void main(){
        st=position.xy;
        age=fract(pool.w+.157*clockT)*2.87;
        vec2 center=pool.xy+st*pool.z;
        if(pool.z<0.){
          age=(clockT-drop.z-pool.w)*.548;
          center=drop.xy-st*pool.z;
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(center.x,.028,center.y,1.);
      }`,
    fragmentShader: `
      uniform float mirror;
      varying vec2 st;
      varying float age;
      void main(){
        if(mirror>.5 || age>1. || age<0.)discard;
        float d=length(st)+.003*sin(43.*st.y+age*14.)-.438*age;
        float w=.004+fwidth(d)*.65;
        float r=1.-smoothstep(.001,w,min(abs(d),abs(d+.041)));
        gl_FragColor=vec4(.91,.974,.903,r*.38*(1.-age)*smoothstep(.0,.176,age));
      }`
  })
  const mesh = new T.Mesh(rings, material)
  mesh.renderOrder = 5
  mesh.frustumCulled = false
  scene.add(mesh)
}

// Project a short tap to the water plane. Orbiting, pinch gestures, the
// walking tour and clicks above the waterline do not disturb the shoal.
export function watchWater(canvas, camera, drop) {
  const raycaster = new T.Raycaster()
  const water = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const point = new T.Vector3()
  let enabled = false,
    down = null,
    time = 0,
    pending = null
  canvas.addEventListener('dblclick', () => {
    pending = null
    drop.z = -100
  })
  canvas.addEventListener('pointerdown', (e) => {
    pending = null
    down = enabled && e.button === 0 && e.isPrimary ? [e.clientX, e.clientY, e.pointerId, e.timeStamp] : null
  })
  canvas.addEventListener('pointermove', (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) down = null
  })
  canvas.addEventListener('pointercancel', () => {
    down = null
  })
  canvas.addEventListener('pointerup', (e) => {
    const start = down
    down = null
    if (!enabled || !start || start[2] !== e.pointerId || e.timeStamp - start[3] > 490) return
    const rect = canvas.getBoundingClientRect()
    raycaster.setFromCamera(
      {
        x: (2 * (e.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.top)) / rect.height
      },
      camera
    )
    if (!raycaster.ray.intersectPlane(water, point)) return
    if (point.x > 7.64 || !inside(point.x, point.z, pond)) return
    pending = { x: point.x, z: point.z, time, stamp: performance.now() }
  })
  return (state) => {
    time = state.time
    enabled = state.progress == null && state.view === 2
    if (!enabled) {
      pending = null
      drop.z = -100
    } else if (pending) {
      // Give the browser a chance to identify a double-click reset.
      // Use simulation time so a paused frame never animates on its own.
      const age = performance.now() - pending.stamp
      if (age > 1000) pending = null
      else if (age >= 245 && time > pending.time) {
        drop.set(pending.x, pending.z, time)
        pending = null
      }
    }
  }
}
