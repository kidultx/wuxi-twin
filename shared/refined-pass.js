// Optional screen-space contact lighting and gentle contrast for the detailed
// heritage scenes. Uses the same live 3D geometry/depth; never alters the scene.
import * as T from 'three'

const quadVertex = `
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const quadFragment = `
uniform sampler2D colorBuffer,depthBuffer;
uniform mat4 inverseProjection;
uniform vec2 resolution;
uniform float focalLength,contactStrength;
varying vec2 vUv;
vec3 viewPosition(vec2 uv,float depth){
  vec4 p=inverseProjection*vec4(uv*2.-1.,depth*2.-1.,1.);
  return p.xyz/p.w;
}
float depthAt(vec2 uv){return texture2D(depthBuffer,clamp(uv,vec2(.001),vec2(.999))).r;}
float aoTap(vec2 uv,vec3 p,vec3 n,vec2 direction,float scale,float radius){
  vec2 q=uv+direction*scale/resolution;
  float d=depthAt(q);
  if(d>=.999998)return 0.;
  vec3 offset=viewPosition(q,d)-p;
  float dist=length(offset);
  // Reject horizon discontinuities and surfaces much farther than the local
  // neighbourhood. The normal-facing hemisphere contributes occlusion.
  float angle=max(0.,dot(offset,n)/max(dist,.0001)-.12);
  float falloff=1.-smoothstep(radius*.20,radius,dist);
  return angle*falloff*smoothstep(.018,.09,dist);
}
vec3 graded(vec3 c){
  c=clamp(c,0.,1.);
  float lum=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(lum),c,1.055);
  vec3 curve=c*c*(3.-2.*c);
  return mix(c,curve,.18);
}
void main(){
  vec3 c=texture2D(colorBuffer,vUv).rgb;
  float d=depthAt(vUv);
  float ao=0.;
  if(d<.999998){
    vec3 p=viewPosition(vUv,d);
    float dist=length(p);
    if(dist<1100.){
      vec2 px=1./resolution;
      vec3 l=viewPosition(vUv-vec2(px.x,0.),depthAt(vUv-vec2(px.x,0.)));
      vec3 r=viewPosition(vUv+vec2(px.x,0.),depthAt(vUv+vec2(px.x,0.)));
      vec3 b=viewPosition(vUv-vec2(0.,px.y),depthAt(vUv-vec2(0.,px.y)));
      vec3 t=viewPosition(vUv+vec2(0.,px.y),depthAt(vUv+vec2(0.,px.y)));
      // Use the nearer derivative at a silhouette instead of connecting the
      // foreground to the background with an artificial screen-space wall.
      vec3 dx=length(r-p)<length(p-l)?r-p:p-l;
      vec3 dy=length(t-p)<length(p-b)?t-p:p-b;
      vec3 normal=cross(dx,dy);
      float nl=length(normal);
      if(nl>.00000005){
        normal/=nl;
        if(dot(normal,-p)<0.)normal=-normal;
        float radius=clamp(dist*.032,.65,10.);
        float radiusPx=clamp(radius*focalLength/max(-p.z,.35),3.,26.);
        const vec2 A=vec2(.9239,.3827),B=vec2(-.3827,.9239);
        ao+=aoTap(vUv,p,normal,A,radiusPx*.36,radius);
        ao+=aoTap(vUv,p,normal,-A,radiusPx*.36,radius);
        ao+=aoTap(vUv,p,normal,B,radiusPx*.36,radius);
        ao+=aoTap(vUv,p,normal,-B,radiusPx*.36,radius);
        ao+=aoTap(vUv,p,normal,vec2(.3827,.9239),radiusPx*.82,radius);
        ao+=aoTap(vUv,p,normal,vec2(-.3827,-.9239),radiusPx*.82,radius);
        ao+=aoTap(vUv,p,normal,vec2(.9239,-.3827),radiusPx*.82,radius);
        ao+=aoTap(vUv,p,normal,vec2(-.9239,.3827),radiusPx*.82,radius);
        ao=clamp(ao*.32,0.,.78)*(1.-smoothstep(260.,1100.,dist));
      }
    }
  }
  c*=1.-contactStrength*ao;
  gl_FragColor=vec4(graded(c),1.);
}
`
export function createRefinedPass(renderer,{contactStrength=.48}={}){
  const target=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false})
  target.texture.generateMipmaps=false
  target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
  target.depthTexture.minFilter=T.NearestFilter
  target.depthTexture.magFilter=T.NearestFilter
  // The depth texture is resolved along with MSAA in WebGL2. Two samples keep
  // thin railings and roof eaves clear without excessive framebuffer memory.
  target.samples=Math.min(2,renderer.capabilities.maxSamples||0)
  const uniforms={
    colorBuffer:{value:target.texture},depthBuffer:{value:target.depthTexture},
    inverseProjection:{value:new T.Matrix4()},resolution:{value:new T.Vector2(1,1)},
    focalLength:{value:1},contactStrength:{value:contactStrength}
  }
  const scene=new T.Scene(),camera=new T.Camera()
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,vertexShader:quadVertex,fragmentShader:quadFragment,
    depthWrite:false,depthTest:false,toneMapped:false
  }))
  quad.frustumCulled=false;scene.add(quad)
  const size=new T.Vector2()
  return {
    render(model,view){
      renderer.getDrawingBufferSize(size)
      const w=Math.max(1,Math.round(size.x)),h=Math.max(1,Math.round(size.y))
      if(target.width!==w||target.height!==h)target.setSize(w,h)
      uniforms.resolution.value.set(w,h)
      uniforms.inverseProjection.value.copy(view.projectionMatrixInverse)
      uniforms.focalLength.value=h*view.projectionMatrix.elements[5]*.5
      renderer.setRenderTarget(target);renderer.render(model,view)
      renderer.setRenderTarget(null);renderer.render(scene,camera)
    },
    dispose(){target.dispose();quad.geometry.dispose();quad.material.dispose()}
  }
}

// The first mode is common to both renewed heritage scenes, and also to
// their CPU-generated offline previews. Keep the two evening modes separate.
export const detailedLighting=[
  [[-.64,.76,.42],[1.20,1.11,.96],[.91,1.03,1.15],[.78,.87,.94],1,.72,0,0],
  [[-.68,.34,.58],[1.25,.83,.49],[.85,.94,1.16],[.91,.69,.57],2,.58,.20,.67],
  [[-.52,.52,-.7],[.50,.61,.90],[.44,.54,.77],[.15,.25,.43],1,.57,.93,1]
]
