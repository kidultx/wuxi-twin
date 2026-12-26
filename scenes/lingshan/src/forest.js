import * as T from 'three'
import {PI,TAU,abs,sin,cos,smooth,clamp,lerp,rand,V,color,max,min,hypot} from './mesh.js'
import {hill} from './grounds.js'
import atlas from '../assets/trees.webp'
export function plant(scene,light){
  const rng=rand(2785)
  const tint=[],origin=[],size=[]
  function tree(x,y,z,w,h,type,c,f=1){
    origin.push(x,y,z)
    size.push(w*(rng()>.5?1:-1),h,type)
    tint.push(...color(c,f))
  }
  const colors=[0x4a6433,0x6b7839,0x6c783e,0x899046,0x405e3d,0x325443,0x576839,0x64723e,0x977435,0xaf9238,0xb85924]
  for(let j=0;j<48300;j++){
    const t=rng(),r=61+Math.pow(t,1.57)*1350
    const a=rng()*TAU,x=r*sin(a),z=r*cos(a)
    if((z>0&&abs(x)<24&&z<175)||(z>165&&abs(x)<73&&z<458)||(z>=457&&abs(x)<(z>630?60:28)&&z<810))continue
    const y=hill(x,z)
    if(y< -62)continue
    const far=smooth(280,1200,r)
    const h=5.9+4.7*rng()+far*8
    const group=sin(x*.047+cos(z*.028)*4)+sin(z*.07)*cos(x*.037)
    const b=clamp(.45+group*.146+(rng()-.55)*.62)
    const c=colors[Math.floor(b*(colors.length-.05))]
    const k=rng()<.14?3:rng()*3|0
    const dx=(hill(x-8,z)-hill(x+8,z))/16,dz=(hill(x,z-8)-hill(x,z+8))/16
    const f=(.70+rng()*.30)*clamp(.95-.29*dx+.09*dz,.58,1.16)
    tree(x,y-1,z,h*(k===3?.68:.89+rng()*.43),h*(k===3?1.34:1),k,c,f)
  }
  for(let side of [-1,1]){
    for(let j=0;j<4;j++){
      const y=[-37.2,-39.2,-41,-44.4][j],z=[212,268,324,376][j]
      for(let k=-2;k<=2;k++)for(let x of [31,63]){
        tree(side*x,y-.25,z+11*k,7,8.45+2*rng(),x===31?3:j%3,colors[(k+7)%6])
      }
      for(let k of [-1,1])tree(side*15,y,z+20*k,7.1,8.9,1,colors[4])
    }
    for(let i=0;i<18;i++){
      let z=60+i*6.06,y=-(z-58)*.333
      tree(side*22,y-1,z,9.4,11.4,i%3,colors[i%3+1])
      tree(side*28,y-2,z+2,11,13.6,3,colors[5])
      for(let k=0;k<3;k++)tree(side*19.2,y-2.1-.65*k,z+k*2,4.25,4.37,(i+k)%2,colors[6])
    }
    for(let k=0;k<69;k++){
      let z=170+8.7*k
      tree(22*side,hill(0,z),z,10,12,k%3,colors[2])
      if(z>391)tree(35*side,hill(0,z),z,9,15,3,colors[4])
    }
    for(let k=0;k<11;k++){
      let angle=.445+k*.108
      let x=54.85*sin(angle)*side,z=54.85*cos(angle)
      tree(x,-.7,z,7.7,8+rng()*1.5,k%3,colors[k%4])
    }
  }
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  for(const [name,a] of Object.entries({origin,tint,dimension:size}))geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(a),3))
  geo.instanceCount=origin.length/3
  const map=new T.TextureLoader().load(atlas)
  const mat=new T.ShaderMaterial({
    uniforms:{...light.uniforms,atlas:{value:map}},vertexShader:`
    attribute vec3 origin,tint,dimension;
    varying vec2 st,L;
    varying vec3 P,C;
    varying float side,dist;
    uniform vec3 sun;
    void main(){
      vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
      vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
      side=sign(dimension.x);
      st=vec2((dimension.z+(side>0.?uv.x:1.-uv.x))*.25,uv.y);
      C=tint;
      P=origin+vec3(0.,dimension.y*.5,0.);
      dist=length(cameraPosition-P);
      P+=right*position.x*abs(dimension.x)+up*position.y*dimension.y;
      L=vec2(dot(sun,right)*side,dot(sun,up));
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,fragmentShader:light.common+`
    varying vec2 st,L;
    varying vec3 P,C;
    varying float side,dist;
    uniform sampler2D atlas;
    void main(){
      vec4 tex=texture2D(atlas,st);
      if(tex.a<.39||dist<1.2)discard;
      vec2 n=tex.xy*2.-1.;
      float lum=sat(dot(n,L)*.74+.28);
      float ao=.25+.75*tex.z;
      vec3 sunlit=C*(.71+.43*lum)*sunTint;
      vec3 col=(C*vec3(.36,.45,.55)+vec3(.016,.039,.043))*ambient*ao+(sunlit*lum*ao);
      float transmission=sat(dot(normalize(P-cameraPosition),sun));
      col=col*vec3(.86,.96,1.18)+vec3(.004,.036,.065);
      col+=C*transmission*transmission*tex.z*.52*sunTint;
      gl_FragColor=vec4(finish(fog(col,P)),1.);
    }`
  })
  const trees=new T.Mesh(geo,mat);trees.frustumCulled=false
  trees.renderOrder=1
  scene.add(trees)
  return map
}
