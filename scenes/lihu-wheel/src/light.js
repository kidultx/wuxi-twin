import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { V, srgb, TAU } from '../../../shared/math.js'

export const lighting = [
  [[0.58, 0.71, 0.62], [1.15, 1.028, 0.92], [0.964, 1.021, 1.138], [0.81, 0.894, 0.951], 1, 0.76, 0, 0],
  [[-0.73, 0.217, 0.62], [1.43, 0.825, 0.42], [1.031, 0.925, 1.145], [1, 0.76, 0.638], 2, 0.63, 0.19, 0.52],
  [[-0.59, 0.26, -0.71], [0.31, 0.412, 0.72], [0.296, 0.388, 0.648], [0.137, 0.184, 0.318], 2, 0.72, 1, 1]
]
const rainbow = `
  vec2 loc=vec2(dot(P.xz,vec2(.939693,.342020)),P.y-61.34);
  float theta=atan(loc.y,loc.x), r=length(loc);
  float t=clockT*.53;
  float phase=theta-t+.017*r+.38*sin(t*.58-1.7*theta);
  vec3 neon=vec3(.52)+.53*cos(phase+vec3(.7,2.87,4.91));
  neon=pow(clamp(neon,vec3(.0),vec3(1.)),vec3(1.42));
  neon+=.064;
  float sweep=pow(max(0.,cos(t*3.2-r*.28)),17.);
`
export const lights = `
  #if defined(LED) || defined(Spokes) || defined(Tower)
    ${rainbow}
    #ifdef LED
      c=mix(c,neon*(2.35+sweep*.95)+.285,lamps);
    #endif
    #ifdef Spokes
      c+=lamps*(.31*neon+.046);
    #endif
    #ifdef Tower
      c+=lamps*(.11+neon*.21+.43*exp(-r*.21))*base;
    #endif
    vec3 refl=reflect(normalize(P-cameraPosition),n);
    c+=.4*keyTint*vis*pow(sat(dot(refl,sun)),27.);
  #endif
  #ifdef CITY
    vec2 q=fract(st);
    vec2 id=floor(st);
    float frame=smoothstep(.0,.062,min(q.x,1.-q.x))*smoothstep(.18,.28,q.y)*smoothstep(.0,.065,1.-q.y);
    float light=noise(id*3.+floor(P.xz*.014)*17.);
    vec3 windows=mix(vec3(.92,.92,1.02),vec3(1.2,.76,.32),smoothstep(.19,.88,noise(id*7.)));
    float office=step(.46,noise(floor(P.xz*.028)));
    float k=smoothstep(.688-.164*office,.73-.164*office,light);
    c*=.83+.22*light;
    c=mix(vec3(1.16,1.07,.92)*lit*.91,c,frame);
    c+=frame*windows*k*lamps*(.69+.31*office)*(.43+.8*light);
    c+=lamps*frame*windows*smoothstep(420.,1540.,d)*(.17+.43*office);
  #endif
  #ifdef Glass
    if(d<2.8){
      float graze=1.-abs(dot(normalize(P-cameraPosition),n));
      float haze=.018+.13*graze+.017*smoothstep(.22,.27,abs(P.y-cameraPosition.y));
      gl_FragColor=vec4(mix(vec3(.77,.89,.95),vec3(.36,.45,.64),night),haze);
      return;
    }
    vec3 look=normalize(P-cameraPosition);
    vec3 col=skyColor(reflect(look,n));
    float facingG=abs(dot(look,n));
    c=mix(c,col*.84,.33+.29*(1.-facingG));
    c+=lamps*vec3(.22,.136,.056);
    gl_FragColor=vec4(finish(aerial(c,P)),.76-.22*facingG);
    return;
  #endif
  #if defined(Paint) || defined(Frame)
    c+=vis*keyTint*.39*pow(sat(dot(reflect(normalize(P-cameraPosition),n),sun)),24.);
    c+=base*lamps*(d<2.6?vec3(.58,.42,.28):vec3(.33,.25,.22));
  #endif
  #ifdef SIGN
    c=mix(c,base*1.25,lamps);
  #endif
  #ifdef Lamp
    c=mix(c,(1.81+.88*smoothstep(250.,1250.,d))*base*base+.16*base,lamps);
  #endif
  #ifdef SOLID
    float carousel=exp(-abs(length(P.xz-vec2(-24.,-49.))-8.)*.18);
    float station=exp(-abs(P.x)*.044-abs(P.z)*.073);
    c+=lamps*base*(carousel*vec3(.88,.47,.21)+station*vec3(.32,.52,.41));
  #endif`

// Glow is rendered in mirror space too. Keep depth testing so that foreground
// metalwork occludes the luminous spokes on the far side of the wheel.
export function luminous(world, scene, rotor) {
  const pos = [],
    col = [],
    sizes = [],
    bulbs = new Batch()
  function lamp(p, size, color = 0xffc78a, spread = size * 5) {
    bulbs.block(p.x, p.y - size * 0.5, p.z, size, size, size, 0, color)
    pos.push(...p)
    col.push(...srgb(color))
    sizes.push(spread)
  }
  function add() {
    bulbs.add(world, 'Lamp', false)
    const settings = {
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: world.uniforms
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('tone', new T.Float32BufferAttribute(col, 3))
    geo.setAttribute('diameter', new T.Float32BufferAttribute(sizes, 1))
    const points = new T.Points(
      geo,
      new T.ShaderMaterial({
        ...settings,
        vertexShader: `
      attribute float diameter;
      attribute vec3 tone;
      varying vec3 tint;
      uniform float lamps;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(projectionMatrix[1][1]*diameter*540./max(.1,-p.z),2.,172.);
        tint=lamps*tone*tone*1.34*exp(-length(p.xyz)*.00086);
      }`,
        fragmentShader: `
      varying vec3 tint;
      void main(){
        vec2 uv=2.*gl_PointCoord-1.;
        float r=length(uv);
        gl_FragColor=vec4(tint,(1.-smoothstep(.0,1.,r))*(.075+.48*exp(-r*6.65)));
      }`
      })
    )
    points.renderOrder = 5
    scene.add(points)
    const geometry = new T.PlaneGeometry(3.57, 47.6)
    const glow = new T.InstancedMesh(
      geometry,
      new T.ShaderMaterial({
        ...settings,
        side: T.DoubleSide,
        vertexShader: `
      varying vec3 P;
      varying vec2 st;
      void main(){
        P=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
        fragmentShader: `
      varying vec3 P;
      varying vec2 st;
      uniform float lamps,clockT;
      void main(){
        ${rainbow}
        float s=abs(st.x*2.-1.);
        float alpha=.47*exp(-s*7.)+.086*(1.-smoothstep(.0,1.,s));
        gl_FragColor=vec4(neon*(1.+sweep*.48),alpha*lamps);
      }`
      }),
      64
    )
    glow.material.forceSinglePass = true
    glow.frustumCulled = false
    glow.renderOrder = 4
    for (let i = 0; i < 64; i++) {
      const local = new T.Matrix4().makeTranslation(0.446, -26.85, i % 2 ? 2.53 : -2.53)
      glow.setMatrixAt(i, new T.Matrix4().makeRotationZ((TAU * Math.floor(i / 2)) / 32).multiply(local))
    }
    rotor.add(glow)
  }
  return { lamp, bulbs, add }
}
