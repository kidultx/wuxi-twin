import * as T from 'three'
import { V, random, max, min, abs, PI, clamp } from './math.js'
import dawn from './assets/sky0.webp'
import day from './assets/sky1.webp'
import dusk from './assets/sky2.webp'
import atlas from './assets/foliage.webp'
import {createRefinedPass} from './refined-pass.js'

const common = `
uniform vec3 sun, keyTint, fillTint, fogColor;
uniform sampler2D grain, depthMap, panorama;
uniform mat4 lightMatrix;
uniform float lamps, hazeDensity, ripple, clockT, skyOffset, shadowStep, shadowRange, night, season, mirror;
uniform bool shadowPass;
float sat(float a){return clamp(a,0.,1.);}
float noise(vec2 p){return texture2D(grain,p/256.).r;}
float fbm(vec2 p){return noise(p)*.52+noise(p*2.18+50.)*.27+noise(p*4.51+24.)*.14+noise(p*9.22)*.07;}
float visibility(vec3 wp, float bias){
  vec4 sh = lightMatrix * vec4(wp,1.);
  vec3 c=sh.xyz*.5+.5;
  float boundary=max(abs(c.x-.5),abs(c.y-.5));
  if(boundary>=.5||c.z>1.||c.z<0.)return 1.;
  vec2 ij=c.xy/shadowStep-.5, f=fract(ij);
  vec2 b=(floor(ij)+.5)*shadowStep;
  vec2 h=vec2(shadowStep,0.);
  vec4 z=vec4(texture2D(depthMap,b).r, texture2D(depthMap,b+h.xy).r,
              texture2D(depthMap,b+h.yx).r,texture2D(depthMap,b+h.xx).r);
  float dz=.000025+shadowStep*shadowRange*.001;
  vec4 s=smoothstep(vec4(c.z-dz*bias),vec4(c.z-.12*dz),z);
  return mix(mix(mix(s.x,s.y,f.x),mix(s.z,s.w,f.x),f.y),1.,smoothstep(.43,.499,boundary));
}
vec3 skyColor(vec3 D) {
  vec2 st=vec2(atan(D.x,-D.z)*.159154943+skyOffset,.5+asin(clamp(D.y,-1.,1.))*.31830988);
  vec3 c=textureLod(panorama,st,0.).rgb;
  float a=pow(sat(dot(sun,D)),9.);
  c=mix(c,vec3(.25,.67,.95),.22*(1.-night));
  c*=mix(vec3(1.07,1.08,1.05),vec3(.19,.28,.48),night);
  c+=a*.17*keyTint;
  c=mix(fogColor,c,smoothstep(-.04,.135,D.y));
  if(night>.5){
    vec3 moon=normalize(vec3(-1.,.124,.061));
    float r=length(D-moon);
    float dust=noise(floor(st*vec2(2000.,900.)));
    c+=vec3(.93,.87,.68)*(.36*exp(-r*17.)+1.18*(1.-smoothstep(.016,.017,r)));
    c+=vec3(.49,.53,.62)*smoothstep(.986,1.,dust)*smoothstep(.02,.22,D.y);
  }
  return c;
}
vec3 aerial(vec3 col,vec3 P) {
  vec3 ray=P-cameraPosition;
  float d=length(ray);
  float glow=pow(sat(dot(normalize(ray),sun)),5.);
  float high=smoothstep(125.,880.,abs(cameraPosition.y));
  float valley=smoothstep(180.,1200.,d)*(1.-smoothstep(10.,140.,P.y));
  float mist=smoothstep(60.,960.,d)*.215+smoothstep(37.,182.,d)*.155;
  float k=(max(0.,d-25.)*.00039+mist+valley*.135)*(1.-high*.63);
  k+=max(0.,d-3200.)*.000045;
  k+=hazeDensity*(.13*smoothstep(16.,97.,d)+2.9*smoothstep(85.,286.,d));
  #ifdef REFINED
    // Reduce the synthetic green veil on long aerial views, retain soft
    // atmospheric perspective and warm forward scattering on distant ridges.
    k*=.79;
    k+=.09*smoothstep(180.,580.,d)*(1.-smoothstep(580.,1300.,d))*(1.-smoothstep(12.,118.,P.y));
  #endif
  vec3 haze=mix(fogColor*vec3(.72,.885,.995),fogColor,smoothstep(500.,5100.,d))+.24*glow*keyTint;
  return mix(col,haze,1.-exp(-k));
}
vec3 finish(vec3 c){
  vec3 base=max(c,vec3(0.));
  return mix(base,1.-.14*exp(-max(vec3(0.),c-.86)/.14),step(vec3(.86),base));
}
`
const vertex = `
varying vec3 P,N,C;
varying vec2 st;
void main(){
  vec4 pos = modelMatrix*vec4(position,1.);
  P=pos.xyz; st=uv;
  #ifdef USE_INSTANCING
    P=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    N=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
  #else
    N=normalize(mat3(modelMatrix)*normal);
  #endif
  #if defined(MODEL)
    C=pow(max(color,vec3(0.)),vec3(.454545));
  #else
    C=color;
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const surface =
  common +
  `
varying vec3 P,N,C;
varying vec2 st;
uniform sampler2D detail;
void main(){
  if(shadowPass){gl_FragColor=vec4(1.);return;}
  if(mirror>.5&&P.y<-.04)discard;
  vec3 n=normalize(N);
  #ifndef LAND
    n=gl_FrontFacing?n:-n;
  #endif
  float d=length(P-cameraPosition);
  float facing=dot(n,sun);
  float vis=visibility(P+n*min(.24,shadowRange*.0005),2.);
  float b=sat(facing)*vis;
  vec2 p=P.xz+P.y*vec2(.48,.77);
  vec3 base=C;
  #ifdef SIGN
    vec4 g=texture2D(detail,st);if(g.a<.4)discard;
    base=sRGBTransferOETF(g).rgb;
  #endif
  #ifdef LAND
    float tint=fbm(p*.04);
    float change=fbm(p*.53);
    base*=.74+.43*tint+.33*(change-.5)+.28*(noise(p*6.)-.5);
    base=mix(base,base*vec3(1.12,.84,.79),season*.47);
    base+=vec3(.07,.16,.09)*(change-.48);
  #else
    float detailNoise=fbm(p*5.);
    base*=.91+.17*detailNoise+.111*(noise(p*114.)-.5);
  #endif
  #if defined(REFINED) && !defined(SIGN) && !defined(GLOW)
    // Blend material families from original per-face colours and orientation.
    // Frequencies use metres; the detail stays fixed on the model as it moves.
    float luminance=dot(C,vec3(.2126,.7152,.0722));
    float chroma=max(C.r,max(C.g,C.b))-min(C.r,min(C.g,C.b));
    float vertical=1.-smoothstep(.22,.83,abs(n.y));
    float green=smoothstep(.014,.12,C.g-max(C.r,C.b));
    float purple=smoothstep(.012,.13,C.b-C.g)*smoothstep(.015,.14,C.r-C.g);
    float organic=sat(green+purple);
    float pale=smoothstep(.45,.68,luminance)*(1.-smoothstep(.08,.27,chroma))*(1.-organic);
    float timber=smoothstep(.025,.11,C.r-C.b)*(1.-smoothstep(.36,.64,luminance))*vertical*(1.-organic);
    float tile=(1.-smoothstep(.25,.55,luminance))*(1.-smoothstep(.07,.18,chroma))*(1.-organic)*(1.-vertical*.55);
    float stone=(1.-organic)*(1.-timber)*smoothstep(.26,.55,luminance)*(1.-pale*vertical*.82);
    vec2 wallUV=vec2(P.x*abs(n.z)+P.z*abs(n.x),P.y);
    vec2 planeUV=mix(P.xz,wallUV,vertical);
    float micro=noise(planeUV*140.)-.5;
    float aggregate=fbm(planeUV*17.)-.5;
    float stain=fbm(planeUV*vec2(1.2,.16)+31.)-.5;
    float weather=fbm(planeUV*.72+7.)-.5;
    float fleck=noise(planeUV*61.+11.);
    vec3 variation=vec3(1.);
    variation*=1.+stone*(.29*aggregate+.11*micro+.17*weather);
    variation*=1.+pale*vertical*(.17*aggregate+.13*stain+.14*weather);
    float grainLine=fbm(wallUV*vec2(31.,1.4)+3.)-.5;
    variation*=1.+timber*(.32*grainLine+.20*weather+.10*micro);
    variation*=1.+tile*(.27*aggregate+.13*micro+.19*weather);
    variation*=1.+organic*(.32*aggregate+.13*weather+.12*micro);
    base*=variation;
    base+=stone*vec3(.020,.023,.021)*smoothstep(.78,.99,fleck)*(1.-organic);
    // Very subtle mineral/wood roughness response. No shiny plastic walls.
    vec3 V=normalize(cameraPosition-P);
    vec3 H=normalize(V+sun);
    float sheen=(.017*stone+.038*tile+.025*timber)*pow(sat(dot(n,H)),19.)*vis;
    base+=keyTint*sheen;
  #endif
  if(season>2.5 && P.y>.2){
    float coat=smoothstep(.42,.81,n.y+(fbm(p*1.24)-.5)*.68);
    base=mix(base,vec3(.89,.925,.978),coat*.96);
  }
  vec3 lit=fillTint*(.50+.085*n.y)+keyTint*(b*.63+.025);
  #ifdef REFINED
    // Slightly cooler, deeper shadowed recesses and warm direct illumination.
    float skyView=.40+.15*max(0.,n.y);
    vec3 bounce=vec3(.080,.068,.048)*sat(1.-n.y);
    lit=fillTint*(skyView+bounce)+keyTint*(b*.76+.026);
  #endif
  vec3 c=base*lit;
  #ifdef PATH
    vec2 q=abs(fract(st)-.5);
    c*=.99-.15*smoothstep(.468,.50,max(q.x,q.y))+.078*(noise(floor(st))-.5);
  #endif
  #ifdef MODEL
    vec3 r=reflect(normalize(P-cameraPosition),n);
    c+=.11*vis*keyTint*pow(sat(dot(r,sun)),22.);
  #endif
  // Light fixtures in local scene coordinates.
  /*SCENE_LIGHTS*/
  c*=.59+.41*smoothstep(-.1,.68,P.y);
  gl_FragColor=vec4(finish(aerial(c,P)),1.);
}`

const leafVertex = `
attribute vec3 root,tint,shape;
varying vec3 P,C,lightDir;
varying vec2 st;
varying float cherry,cluster,dist;
uniform vec3 sun;
uniform float lamps, hazeDensity, ripple, clockT,season,mirror;
uniform bool shadowPass;
void main(){
  vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
  vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
  if(mirror>.5)up=-up;
  float species=shape.z;
  float flip=sign(shape.x);
  st=(vec2(mod(species,4.),floor(species*.25))+vec2(flip<0.?1.-uv.x:uv.x,uv.y))*vec2(.25,.5);
  cherry=step(2.,species)*step(species,2.)+step(4.,species)*step(species,5.);
  cluster=step(4.,species);
  C=tint;
  if(season>2.5){
    C=mix(vec3(.136,.231,.238),vec3(.47,.52,.543),max(cherry,.68));
    if(species==3.)C*=vec3(.45,.66,.66);
    cherry=0.;
  }else if(cherry>.5 && season>.5){
    float k=fract(root.x*.52+root.y*.44+root.z*.85);
    C=season<1.5?mix(vec3(.22,.42,.29),vec3(.66,.78,.32),k):mix(vec3(.76,.22,.10),vec3(1.,.74,.20),k);
    cherry=0.;
  }else if(season>1.5 && species!=3.){
    C=mix(C,vec3(.84,.47,.12),.7*smoothstep(.05,.85,fract(root.x+root.z)));
  }
  dist=distance(cameraPosition,root);
  P=root+right*position.x*abs(shape.x)+up*position.y*shape.y;
  if(!shadowPass&&cluster>.5&&dist<180.){
    P.x+=.035*sin(1.36*clockT+root.z+root.y*.41)*uv.y;
  }
  lightDir=vec3(dot(sun,right)*flip,dot(sun,up),dot(sun,normalize(cameraPosition-root)));
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const leafFragment =
  common +
  `
varying vec3 P,C,lightDir;
varying vec2 st;
varying float cherry,cluster,dist;
uniform sampler2D atlas;
void main(){
  vec4 t=texture2D(atlas,st);
  if(t.a<.39||dist<.65||(!shadowPass&&dist<1.7&&cluster>.5))discard;
  if(shadowPass){gl_FragColor=vec4(1.);return;}
  vec2 M=t.xy*2.-1.;
  vec3 n=vec3(M,sqrt(sat(1.-dot(M,M))));
  float dotL=dot(n,lightDir);
  float sunlit=sat(dotL*.79+.29);
  float vis=dist>520.?1.:visibility(P+sun*.19,4.);
  float k=sunlit*(.41+.59*vis);
  float occ=t.z;
  float back=pow(sat(-lightDir.z),2.);
  vec3 base=C;
  float up=sat(M.y*.47+.60);
  float ao=.23+.77*occ;
  vec3 col=base*(fillTint*vec3(.58,.68,.76)*(.36+ao*.64)+keyTint*(.27+.83*k)*ao);
  col+=vec3(.00,.035,.071)*fillTint;
  col+=back*keyTint*ao*base*.37;
  col*=.72+.28*vis;
  #ifdef REFINED
    // Leaf atlas stores the canopy's self-occlusion and approximate normals.
    // Preserve dark inner branches, add edge translucency and sunlit crowns.
    float fleck=fbm(P.xz*9.+P.y*vec2(.7,1.9))-.5;
    float tip=smoothstep(.64,.98,occ)*(.34+.66*sunlit);
    col*=.83+.22*occ+.15*fleck;
    col+=base*keyTint*(.18*tip*vis+.13*back*occ);
    col=mix(col,col*vec3(.90,.97,1.07),.24*(1.-vis));
  #endif
  if(cherry>.5){
    vec3 pink=base*mix(vec3(.63,.52,.62),vec3(1.04,1.,1.02),occ);
    col=pink*(fillTint*vec3(.735,.739,.772)+keyTint*(.19+.39*k))*(.85+.15*vis);
    col+=keyTint*(.09*back+.133*pow(occ,3.));
    col+=vec3(.52,.177,.193)*night*(.34+.87*occ);
  }
  if(season>2.5){
    float frost=smoothstep(.45,.81,occ*.81+M.y*.44+.16);
    col=mix(col,vec3(.84,.93,1.)*(.67*fillTint+.42*k*keyTint),frost*(.71+.29*vis));
  }
  if(occ<.16&&cluster<.5)col=vec3(.21,.15,.13)*fillTint;
  gl_FragColor=vec4(finish(aerial(col,P)),1.);
}`
const waterVertex = `
varying vec3 P;
varying vec4 ref;
uniform mat4 mirrorMatrix;
void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  ref=mirrorMatrix*vec4(P,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const waterPixel =
  common +
  `
varying vec3 P;
varying vec4 ref;
uniform sampler2D reflected;
uniform vec2 wakes[3],bows[3];
float wave(vec2 u,float t){
  return noise(u+vec2(t*.58,t*.22))*.46+noise(u*2.1-vec2(t*.28,t*.61))*.32+noise(u*4.6+vec2(t*.8,0.))*.22;
}
void main(){
  float d=length(cameraPosition-P);
  float t=clockT;
  vec3 D=normalize(P-cameraPosition);
  float height=sat(-D.y);
  float nearLake=1.-smoothstep(65.,260.,d);
  vec2 coord=P.xz;
  vec2 s=(coord*mat2(.87,-.50,.50,.87))*vec2(1.9,4.8);
  float a=wave(s,t)-.5;
  float b=wave(s*.78+vec2(5.,7.),-t*.86)-.5;
  float l=fbm(coord*vec2(.045,.085)+vec2(.06,-.095)*t);
  vec2 w=vec2(a,b)*nearLake+(vec2(noise(s*.129-t*.25),noise(s*.185+t*.25))-.5)*(.4-.24*nearLake);
  vec2 uv=ref.xy/ref.w*.5+.5;
  vec2 offset=ripple*w*vec2(.023,.053)*(.4+height*1.2);
  float vis=visibility(P,1.45);
  vec3 bounce=texture2D(reflected,clamp(uv+offset,.002,.998)).rgb;
  vec3 N=normalize(vec3(w.x*.38,1.,w.y*.51));
  float fresnel=.32+.60*pow(sat(1.-dot(-D,N)),2.6);
  vec3 lake=mix(vec3(.026,.401,.447),vec3(.266,.719,.70),sat(l*1.42-.14+w.y*.29));
  lake*=fillTint*(.29+.30*vis)+keyTint*(.46*vis);
  lake=mix(lake,lake*vec3(.67,.925,.89),.53*nearLake);
  #ifdef CANAL
    lake=mix(vec3(.045,.215,.197),vec3(.16,.37,.33),l)*fillTint*(.46+vis*.51);
    fresnel=.46+.41*pow(sat(1.-dot(-D,N)),1.7)+lamps*.105;
    bounce*=vec3(.96,.98,1.)+.24*lamps;
  #endif
  vec3 col=mix(lake,bounce,fresnel);
  col+=keyTint*(.046*vis)*(l-.24);
  float spec=dot(normalize(sun-D),N);
  float glitter=smoothstep(.17,.34,w.y+.29*w.x)*pow(1.-height,3.);
  col+=vec3(.87,.92,.97)*night*(.54*exp(-abs(D.z-.061+w.y*.21)*19.))*pow(1.-height,3.);
  col+=keyTint*(glitter*1.58+.82*pow(sat(spec),190.)+.24*pow(sat(spec),22.))*vis;
  for(int i=0;i<3;i++){
    vec2 v=coord-wakes[i];
    float z=dot(v,-bows[i]),x=abs(dot(v,vec2(-bows[i].y,bows[i].x)));
    float trail=(1.-smoothstep(2.,65.,z))*smoothstep(-1.,6.,z);
    float f=abs(x-z*.29-2.5+l*.86);
    col+=vec3(.6,.74,.79)*fillTint*trail*(.8+w.x)*(.36*(1.-smoothstep(.18,1.6,f))+.25*(1.-smoothstep(1.,5.,x)));
  }
  gl_FragColor=vec4(finish(aerial(col,P)),1.);
}`
const modes = [
  [[-0.43, 0.21, -0.87], [1.24, 0.8, 0.6], [1.03, 0.91, 1.06], [1, 0.857, 0.785], 0, 0.72, 0],
  [[0.73, 0.66, 0.26], [1.16, 1.035, 0.89], [0.97, 0.99, 1.115], [0.869, 0.935, 0.967], 1, 0.711, 0],
  [[-0.9, 0.29, 0.26], [1.31, 0.82, 0.47], [1.02, 0.885, 0.994], [1, 0.811, 0.647], 2, 0.855, 0],
  [[-0.8, 0.32, -0.5], [0.43, 0.53, 0.78], [0.26, 0.34, 0.51], [0.119, 0.219, 0.358], 1, 0.527, 1]
]
export async function makeWorld(renderer, scene, { lights = '', lighting = modes, canal = false, water: hasWater = true, waterGeometry, refined = false } = {}) {
  const rnd = random(),
    loader = new T.TextureLoader()
  const [trees, ...skies] = await Promise.all([atlas, dawn, day, dusk].map((url) => loader.loadAsync(url)))
  for (let s of skies) s.wrapS = T.RepeatWrapping
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 65536 }, () => rnd() * 256),
    256,
    256,
    T.RedFormat
  )
  noise.minFilter = T.LinearMipmapLinearFilter
  noise.magFilter = T.LinearFilter
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.generateMipmaps = true
  noise.needsUpdate = true
  const size = refined ? 3072 : 2048,
    shadow = new T.WebGLRenderTarget(size, size)
  shadow.depthTexture = new T.DepthTexture(size, size, T.UnsignedIntType)
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 1, 1250)
  ortho.layers.set(1)
  const mirrorCam = new T.PerspectiveCamera()
  const reflected = new T.WebGLRenderTarget(1024, 640)
  const u = {
    sun: V(),
    keyTint: V(),
    fillTint: V(),
    fogColor: V(),
    shadowPass: false,
    lamps: 0,
    hazeDensity: canal ? 1 : 0,
    ripple: canal ? 1.38 : 1,
    night: 0,
    clockT: 0,
    season: 0,
    atlas: trees,
    grain: noise,
    panorama: skies[1],
    depthMap: null,
    skyOffset: 0.5,
    shadowRange: 180,
    lightMatrix: new T.Matrix4(),
    shadowStep: 1 / size,
    mirrorMatrix: new T.Matrix4(),
    reflected: reflected.texture,
    mirror: 0,
    wakes: [0, 1, 2].map(() => new T.Vector2(99000, 99000)),
    bows: [0, 1, 2].map(() => new T.Vector2(1, 0))
  }
  const uniforms = Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }]))
  let dirty = true,
    prev = V(9000, 0, 0)
  function mode(i) {
    const [sun, key, fill, fog, texture, offset, night, lamps = night] = lighting[i]
    u.sun.set(...sun).normalize()
    u.keyTint.set(...key)
    u.fillTint.set(...fill)
    u.fogColor.set(...fog)
    uniforms.panorama.value = skies[texture]
    uniforms.skyOffset.value = offset
    uniforms.night.value = night
    uniforms.lamps.value = lamps
    dirty = true
  }
  mode(1)
  const sky = new T.Mesh(
    new T.SphereGeometry(15500, 40, 26),
    new T.ShaderMaterial({
      uniforms,
      defines: refined ? { REFINED: 1 } : {},
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 D;
      void main(){
        D=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
        gl_Position.z=gl_Position.w*.9999999;
      }`,
      fragmentShader:
        common +
        `
      varying vec3 D;void main(){gl_FragColor=vec4(finish(skyColor(normalize(D))),1.);}
    `
    })
  )
  sky.frustumCulled = false
  sky.renderOrder = -2
  scene.add(sky)
  const materials = {}
  function material(kind, detail) {
    if (materials[kind] && !detail) return materials[kind]
    const mat = new T.ShaderMaterial({
      uniforms: detail ? { ...uniforms, detail: { value: detail } } : uniforms,
      vertexShader: vertex,
      fragmentShader: surface.replace('/*SCENE_LIGHTS*/', () => lights),
      side: kind === 'LAND' ? T.FrontSide : T.DoubleSide,
      defines: { ...(kind === 'GLOW' ? { MODEL: 1, GLOW: 1 } : { [kind]: 1 }), ...(refined ? { REFINED: 1 } : {}) },
      vertexColors: true
    })
    if (!detail) materials[kind] = mat
    return mat
  }
  const leaves = new T.ShaderMaterial({
    uniforms,
    vertexShader: leafVertex,
    fragmentShader: leafFragment,
    defines: refined ? { REFINED: 1 } : {},
    side: T.DoubleSide
  })
  function mesh(geo, kind, casts = true) {
    const o = new T.Mesh(geo, kind === 'LEAF' ? leaves : material(kind))
    if (casts) o.layers.enable(1)
    if (kind === 'LEAF') o.renderOrder = 1
    scene.add(o)
    return o
  }
  function prep(group) {
    group.traverse((obj) => {
      if (!obj.isMesh) return
      obj.layers.enable(1)
      obj.material = obj.material.map
        ? material('SIGN', obj.material.map)
        : material(obj.userData.glow ? 'GLOW' : 'MODEL')
    })
    return group
  }
  const water = new T.Mesh(
    waterGeometry || new T.PlaneGeometry(29000, 29000),
    new T.ShaderMaterial({
      uniforms,
      defines: { ...(canal ? { CANAL: 1 } : {}), ...(refined ? { REFINED: 1 } : {}) },
      vertexShader: waterVertex,
      fragmentShader: waterPixel
    })
  )
  if (!waterGeometry) water.rotation.x = -PI / 2
  water.renderOrder = 2
  if (hasWater) scene.add(water)
  const finishPass = refined ? createRefinedPass(renderer) : null
  function draw(cam, target, radius, t, force = false) {
    uniforms.clockT.value = t
    const range = radius < 70 ? 104 : radius < 200 ? 295 : radius < 530 ? 752 : 1350
    if (force || dirty || range !== uniforms.shadowRange.value || target.distanceTo(prev) > range * 0.21) {
      dirty = false
      prev.copy(target)
      uniforms.shadowRange.value = range
      ortho.left = ortho.bottom = -range * 0.5
      ortho.right = ortho.top = range * 0.5
      ortho.position.copy(target).addScaledVector(u.sun, 600)
      ortho.lookAt(target)
      ortho.updateProjectionMatrix()
      ortho.updateMatrixWorld(true)
      u.lightMatrix.multiplyMatrices(ortho.projectionMatrix, ortho.matrixWorldInverse)
      uniforms.depthMap.value = null
      uniforms.shadowPass.value = true
      renderer.setRenderTarget(shadow)
      renderer.render(scene, ortho)
      uniforms.depthMap.value = shadow.depthTexture
      uniforms.shadowPass.value = false
    }
    if (hasWater) {
      const width = clamp(Math.round(renderer.domElement.width * 0.63), 320, 1280)
      reflected.setSize(width, Math.round(width / cam.aspect))
      mirrorCam.copy(cam)
      mirrorCam.position.y *= -1
      mirrorCam.up.set(0, -1, 0)
      mirrorCam.lookAt(target.x, -target.y, target.z)
      mirrorCam.updateMatrixWorld(true)
      u.mirrorMatrix.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse)
      water.visible = false
      uniforms.mirror.value = 1
      renderer.setRenderTarget(reflected)
      renderer.render(scene, mirrorCam)
      water.visible = true
      uniforms.mirror.value = 0
    }
    renderer.setRenderTarget(null)
    if (finishPass) finishPass.render(scene, cam)
    else renderer.render(scene, cam)
  }
  return { draw, mode, mesh, material, prep, uniforms, common }
}
