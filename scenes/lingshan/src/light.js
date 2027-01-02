import * as T from 'three'
import {V,rand} from './mesh.js'
import sky0 from '../../../shared/assets/sky0.webp'
import sky1 from '../../../shared/assets/sky1.webp'
import sky2 from '../../../shared/assets/sky2.webp'
const vertex=`
attribute vec3 color;
varying vec3 P,N,C;
#ifdef COPPER
attribute float occlusion;
varying float O;
#endif
void main(){
  P=position;
  N=normal;
  C=color;
  #ifdef COPPER
  O=occlusion;
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const common=`
uniform vec3 sun, sunTint, ambient, mist, daylight;
uniform float density, clockT;
uniform sampler2D noiseMap, sunDepth;
uniform mat4 sunMat;
uniform vec3 horizonGlow;
float sat(float a){return clamp(a,0.,1.);}
float noise(vec2 p){return texture2D(noiseMap,p/256.).r;}
float fbm(vec2 p){
  return noise(p)*.52+noise(p*2.15+12.)*.26+noise(p*4.3+4.)*.14+noise(p*9.3)*.08;
}
float shadow(vec3 wp,vec3 normal){
  vec4 sc=sunMat*vec4(wp+normal*.065,1.);
  vec3 p=sc.xyz*.5+.5;
  if(max(abs(p.x-.5),abs(p.y-.5))>.499 || p.z<0. || p.z>1.)return 1.;
  float d=p.z-.00012;
  vec2 t=p.xy*2048.-.5,f=fract(t);
  vec2 uv=(floor(t)+.5)/2048.;
  vec2 h=vec2(.00048828125,0.);
  vec4 s=vec4(texture2D(sunDepth,uv).x,texture2D(sunDepth,uv+h.xy).x,
              texture2D(sunDepth,uv+h.yx).x,texture2D(sunDepth,uv+h.xx).x);
  s=smoothstep(vec4(d-.00019),vec4(d+.00008),s);
  return mix(mix(s.x,s.y,f.x),mix(s.z,s.w,f.x),f.y);
}
vec3 fog(vec3 rgb,vec3 p){
  vec3 ray=p-cameraPosition;
  float dist=length(ray);
  float k=max(0.,dist-72.);
  float a=sat(dot(normalize(ray),horizonGlow));
  float height=sat((p.y+38.)/170.);
  float aerial=smoothstep(107.,282.,cameraPosition.y);
  float depth=density*(k*.00046+max(0.,k-150.)*.00032+
      smoothstep(130.,550.,k)*(.51-.39*height));
  vec3 haze=mist+sunTint*(.33*pow(a,6.)+.19*pow(a,38.));
  depth+=smoothstep(185.,345.,dist)*(.08+.20*pow(a,4.));
  float valley=smoothstep(265.,465.,dist)*(1.-smoothstep(450.,775.,dist));
  depth+=valley*(.29+.53*fbm(p.xz*.015+vec2(p.y*.012,p.y*.035)))*exp(-.00054*(p.y-57.)*(p.y-57.));
  haze=mix(haze,vec3(.925,.877,.81),smoothstep(2120.,7500.,dist)*.64);
  depth*=mix(1.,.23,aerial*(1.-smoothstep(520.,1730.,dist)));
  float across=smoothstep(340.,1180.,ray.z);
  depth*=1.-across*.49;
  depth=min(depth,1.44+max(0.,dist-3900.)*.00061);
  vec3 result=mix(rgb,haze,1.-exp(-depth));
  return mix(result,mist+.19*sunTint,smoothstep(3900.,9600.,dist));
}
vec3 finish(vec3 c){
  return mix(c,1.-.16*exp(-max(vec3(0.),c-.84)*6.25),step(vec3(.84),c));
}
`
const fragment=common+`
varying vec3 P,N,C;
#ifdef COPPER
varying float O;
#endif
void main(){
  vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.),v=normalize(cameraPosition-P);
  vec2 uv=P.xz+vec2(.35,.69)*P.y;
  float grain=noise(uv*150.)-.5;
  vec3 col;
  float facing=dot(n,sun);
  #ifdef COPPER
    // Diffuse the bronze highlights across the small folds of the face.
    float head=smoothstep(84.,88.,P.y)*(1.-smoothstep(7.,9.,abs(P.x)));
    float shadowing=shadow(P,n);
    if(head>0.){
      vec3 d=vec3(.068,.041,0.);
      float soft=shadow(P+d.xyz,n)+shadow(P-d.xyz,n)+shadow(P+d.yzx,n)+shadow(P-d.yzx,n);
      shadowing=mix(shadowing,soft*.25,.8*head);
    }
    float patina=fbm(uv*2.2)-.5;
    float micro=noise(uv*26.)-.5;
    n=normalize(n+vec3(patina*.045,grain*.024,micro*.043));
    vec3 R=reflect(-v,n);
    vec3 h=normalize(v+sun);
    float F=pow(sat(1.-dot(n,v)),3.);
    float nh=sat(dot(h,n));
    float lit=sat(facing*.88+.12)*shadowing;
    float ao=.16+.84*smoothstep(.0,.97,O);
    float sky=smoothstep(-.52,.66,R.y);
    float reflection=sky*.31+.15*exp(-abs(R.y-.15)*6.)+.07*noise(uv*.2);
    vec3 metal=vec3(1.,.795,.57)*C;
    vec3 indirect=vec3(.16,.154,.148)+ambient*(.14+.08*n.y)+vec3(.75,.81,.89)*reflection;
    vec3 warm=vec3(1.,.87,.72)*(.58*lit+.06*sat(facing));
    vec3 spec=vec3(1.,.914,.68)*(.27*pow(nh,13.)+.86*pow(nh,64.)+1.52*pow(nh,270.))*shadowing;
    spec=mix(spec,vec3(1.,.92,.74)*(.22*pow(nh,12.)+.35*pow(nh,54.)+.24*pow(nh,146.))*shadowing,head);
    col=metal*(indirect*ao+sunTint*warm*sqrt(ao));
    col+=(spec*sunTint*ao+F*(.19+.34*sky)*vec3(1.,.92,.78)*ao)*C;
    col*=1.+patina*.14+grain*.05+micro*.058;
  #elif defined(GROUND)
    vec2 s=P.xz*.039;
    float dist=length(cameraPosition-P);
    float m=fbm(s)+.35*(fbm(s*9.)-.5);
    float bright=sat(dot(n,sun));
    float lit=(.43+.57*bright);
    vec3 forest=mix(vec3(.073,.148,.128),vec3(.37,.416,.184),m);
    forest*=.6+.55*noise(P.xz*.59)+.31*noise(P.xz*1.8);
    col=forest*(ambient*.67+sunTint*(lit*.9));
    if(P.y< -65.37){
      float ripple=fbm(P.xz*vec2(.046,.64));
      col=mix(vec3(.22,.435,.57),vec3(.9,.94,1.),ripple*1.2);
    }
    col*=C;
  #else
    float lit=sat(facing)*shadow(P,n);
    float diffuse=.56+.17*n.y;
    col=C*(ambient*diffuse+sunTint*(lit*.66+.093));
    col*=1.-.22*exp(-abs(P.y-.1))*(1.-smoothstep(35.,46.,length(P.xz)));
    if(C.r>.57&&C.b>.40&&P.y>-42.){
      vec2 xy=abs(n.y)>.5?P.xz:vec2(uv.x+P.z*.8,P.y);
      xy*=vec2(.87,1.48);
      xy.x+=step(0.,.5-abs(n.y))*floor(xy.y)*.5;
      vec2 f=abs(fract(xy)-.5);
      float gap=smoothstep(.46,.499,max(f.x,f.y));
      col*=.995+.051*grain+.09*(fbm(uv*1.3)-.5)+.068*(noise(floor(xy))-.5)-.12*gap;
    }
  #endif
  gl_FragColor=vec4(finish(fog(col,P)),1.);
}`
const schemes=[
  [[.86,.40,.34],[1.12,.78,.59],[.86,.87,1.02],[.83,.743,.732],1.48,[.66,.09,-.77],.505],
  [[.36,.86,.36],[1.02,.98,.915],[.86,.97,1.07],[.733,.82,.89],.85,[.78,.68,-.15],.64],
  [[-.86,.46,.32],[1.19,.922,.657],[.90,.94,1.01],[.618,.716,.774],1.14,[-.63,.125,-.77],.69]
]
export function lighting(scene,renderer){
  const random=rand(65),arr=Uint8Array.from({length:256**2},()=>random()*256)
  const noise=new T.DataTexture(arr,256,256,T.RedFormat)
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.generateMipmaps=true;noise.needsUpdate=true
  const skies=[sky0,sky1,sky2].map(url=>{
    let t=new T.TextureLoader().load(url);t.wrapS=T.RepeatWrapping;return t
  })
  const target=new T.WebGLRenderTarget(2048,2048,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  target.depthTexture=new T.DepthTexture(2048,2048,T.UnsignedIntType)
  const lightCam=new T.OrthographicCamera(-110,110,110,-110,1,590)
  const depth=new T.MeshDepthMaterial({side:T.DoubleSide})
  const uniforms={sun:{value:V()},sunTint:{value:V()},ambient:{value:V()},mist:{value:V()},horizonGlow:{value:V()},
    skyMap:{value:skies[2]},offset:{value:0},noiseMap:{value:noise},sunDepth:{value:target.depthTexture},sunMat:{value:new T.Matrix4()},density:{value:1},clockT:{value:0}}
  const sky=new T.Mesh(new T.SphereGeometry(13200,52,32),new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec3 D;
    void main(){D=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.9999999;}`,
    fragmentShader:common+`
      varying vec3 D;uniform sampler2D skyMap;uniform float offset;
      void main(){
        vec3 d=normalize(D);
        vec2 uv=vec2(atan(d.x,-d.z)*.15915494+offset, .5+asin(clamp(d.y,-1.,1.))*.31830988);
        vec3 c=textureLod(skyMap,uv,1.).rgb;
        float warmth=pow(sat(dot(d,horizonGlow)),5.);
        c=mix(mist+sunTint*.19,c,smoothstep(-.042,.17,d.y));
        c+=warmth*sunTint*.16;
        gl_FragColor=vec4(finish(c),1.);
      }`,side:T.BackSide,depthWrite:false}))
  sky.renderOrder=-2;sky.frustumCulled=false
  scene.add(sky)
  function material(type){
    return new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,defines:{[type]:1},side:T.DoubleSide})
  }
  function set(i){
    const [s,t,a,m,d,g,off]=schemes[i],u=uniforms
    u.sun.value.set(...s).normalize()
    u.sunTint.value.set(...t);u.ambient.value.set(...a);u.mist.value.set(...m)
    u.horizonGlow.value.set(...g).normalize();u.density.value=d
    u.skyMap.value=skies[i];u.offset.value=off
    const center=V(0,29,23)
    lightCam.position.copy(center).addScaledVector(u.sun.value,285)
    lightCam.lookAt(center);lightCam.updateMatrixWorld(true)
    lightCam.layers.set(2)
    u.sunMat.value.multiplyMatrices(lightCam.projectionMatrix,lightCam.matrixWorldInverse)
    const old=scene.overrideMaterial
    scene.overrideMaterial=depth
    renderer.setRenderTarget(target)
    renderer.render(scene,lightCam)
    renderer.setRenderTarget(null)
    scene.overrideMaterial=old
  }
  function mesh(geo,type,cast=true){
    const obj=new T.Mesh(geo,material(type));if(cast)obj.layers.enable(2)
    scene.add(obj);return obj
  }
  return {uniforms,mesh,common,set,skies}
}
