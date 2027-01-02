// Offline software previews from the same geometry and camera presets.
// No WebGL or browser is needed. A world-space material/normal lighting pass,
// contact AO, shadow atlas, reflected geometry and SSAA approximate live rendering.
import * as T from 'three'
import sharp from 'sharp'
import {buildDistrict,makeLakeSurface} from '../src/district.js'
import {views} from '../src/settings.js'
import {detailViews} from '../src/detail-views.js'
const captureDetails=process.env.CAPTURE_DETAILS==='1'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const output=resolve(process.env.CAPTURE_DIR||resolve(root,'assets'))
await mkdir(output,{recursive:true})
const captureWidth=Number(process.env.CAPTURE_WIDTH)||1200
if(!Number.isInteger(captureWidth)||captureWidth<320||captureWidth>2800)throw new Error('CAPTURE_WIDTH must be 320–2800')
const captureHeight=Math.round(captureWidth*5/8)
const ssaa=Math.min(2,Math.max(1,Number(process.env.CAPTURE_SSAA)||4/3))
const W=Math.round(captureWidth*ssaa),H=Math.round(W*5/8),N=W*H
const FAR=22000
const key=[1.20,1.11,.96],fill=[.91,1.03,1.15],fogTint=[.78,.87,.94]
const NEAR=.07
const scene=new T.Scene()
const foliage=[]
let hasLake=false
function previewMesh(g,kind){
  if(kind==='LEAF'){foliage.push(g.attributes);return {frustumCulled:false}}
  if(kind==='WATER_LOCAL')hasLake=true
  if(!g.attributes.color){const c=new Float32Array(g.attributes.position.count*3);c.fill(.42);g.setAttribute('color',new T.BufferAttribute(c,3))}
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  const o=new T.Mesh(g,new T.MeshBasicMaterial());o.userData.kind=kind;scene.add(o);return o
}
const world={
  previewWater:true,
  prep(group){group.traverse(o=>{if(o.isMesh)o.userData.kind=o.userData.glow?'GLOW':'MODEL'});return group},
  mesh(g,kind){
    return previewMesh(g,kind)
  },
  material(){return new T.MeshBasicMaterial()}
}
await buildDistrict(scene,world)
if(!hasLake&&makeLakeSurface)previewMesh(makeLakeSurface(),'WATER_LOCAL')
scene.updateMatrixWorld(true)
const meshes=[]
scene.traverse(m=>{if(m.isMesh&&m.geometry.attributes.position&&m.geometry.attributes.color&&m.geometry.index)meshes.push(m)})
console.log(meshes.length,'meshes',meshes.reduce((n,m)=>n+m.geometry.index.count/3,0),'triangles')
// Untextured plaque fallback. Main architecture uses regular colored geometry;
// if SIGN geometry is present, avoid displaying unrelated lettering.
const atlas=Buffer.alloc(1024*1024*3)
for(let i=0;i<atlas.length;i+=3){atlas[i]=53;atlas[i+1]=47;atlas[i+2]=38}
const leafAtlas=await sharp(resolve(root,'../../shared/assets/foliage.webp')).raw().toBuffer()
const skyAtlas=await sharp(resolve(root,'../../shared/assets/sky1.webp')).resize(2048,1024).raw().toBuffer()
const clamp=(x,lo=0,hi=255)=>Math.max(lo,Math.min(hi,x))
// Transform the geometry only once, then reuse its world-space coordinates in
// every perspective pass and in the directional light's orthographic pass.
const light=new T.Vector3(-.64,.76,.42).normalize()
const right=new T.Vector3(light.z,0,-light.x).normalize(),up=new T.Vector3().crossVectors(light,right).normalize()
const escapeText=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const plaqueAtlas=new Map()
for(const mesh of meshes){
  const text=mesh.userData.plaqueText
  if(!text||plaqueAtlas.has(text))continue
  const width=Math.round(Math.max(384,Math.min(1024,mesh.userData.plaqueAspect*192||600))),height=192
  const color='#'+(mesh.userData.plaqueColor??0x242d35).toString(16).padStart(6,'0')
  const size=Math.min(142,(width-36)/[...text].length)
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${color}"/><text x="50%" y="52%" text-anchor="middle" dominant-baseline="middle" font-family="Songti SC, PingFang SC, serif" font-weight="bold" font-size="${size}" fill="#e9c784">${escapeText(text)}</text></svg>`
  plaqueAtlas.set(text,{data:await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer(),width,height})
}
const defaultAtlas={data:atlas,width:1024,height:1024}
const objects=meshes.map(mesh=>{
  const geom=mesh.geometry,vs=geom.attributes.position.array,m=mesh.matrixWorld.elements
  const wp=new Float32Array(vs.length)
  for(let i=0;i<vs.length;i+=3){
    const x=vs[i],y=vs[i+1],z=vs[i+2]
    wp[i]=m[0]*x+m[4]*y+m[8]*z+m[12];wp[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];wp[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
  }
  const normals=new Float32Array(wp.length)
  if(geom.attributes.normal){
    const a=geom.attributes.normal.array,mm=new T.Matrix3().getNormalMatrix(mesh.matrixWorld).elements
    for(let i=0;i<a.length;i+=3){
      const x=a[i],y=a[i+1],z=a[i+2],X=mm[0]*x+mm[3]*y+mm[6]*z,Y=mm[1]*x+mm[4]*y+mm[7]*z,Z=mm[2]*x+mm[5]*y+mm[8]*z,l=Math.hypot(X,Y,Z)||1
      normals[i]=X/l;normals[i+1]=Y/l;normals[i+2]=Z/l
    }
  }
  const kind=mesh.userData.previewMirror?'MIRROR_POOL':mesh.userData.plaqueText?'SIGN':mesh.userData.kind
  return {wp,ns:normals,cs:geom.attributes.color.array,idx:geom.index.array,uv:geom.attributes.uv?.array,kind,texture:plaqueAtlas.get(mesh.userData.plaqueText)||defaultAtlas}
})

// The light map covers the built district in local metres. The hill backdrop
// remains lit using smooth normal shading, rather than casting pixel-scale
// shadow-map artifacts over the whole valley.
const S=3072,shadow=new Float32Array(S*S).fill(-Infinity)
let Umin=Infinity,Umax=-Infinity,Vmin=Infinity,Vmax=-Infinity
for(const x of [-450,800])for(const z of [-370,480])for(const y of [0,175]){
  const U=x*right.x+y*right.y+z*right.z,V=x*up.x+y*up.y+z*up.z
  Umin=Math.min(Umin,U);Umax=Math.max(Umax,U);Vmin=Math.min(Vmin,V);Vmax=Math.max(Vmax,V)
}
Umin-=9;Umax+=9;Vmin-=9;Vmax+=9
const su=S/(Umax-Umin),sv=S/(Vmax-Vmin)
const sx=(x,y,z)=>(x*right.x+y*right.y+z*right.z-Umin)*su
const sy=(x,y,z)=>(x*up.x+y*up.y+z*up.z-Vmin)*sv
const sd=(x,y,z)=>x*light.x+y*light.y+z*light.z
function shadowTri(a,b,c,p){
  const ax=p[a],ay=p[a+1],bx=p[b],by=p[b+1],cx=p[c],cy=p[c+1],area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
  if(Math.abs(area)<.008)return
  const lo=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),hi=Math.min(S-1,Math.floor(Math.max(ax,bx,cx)-.5))
  const top=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),bot=Math.min(S-1,Math.floor(Math.max(ay,by,cy)-.5))
  if(lo>hi||top>bot)return
  const abx=bx-ax,aby=by-ay,acx=cx-ax,acy=cy-ay,inv=1/area,du=acy*inv,dv=-aby*inv
  const da=p[a+2],db=p[b+2]-da,dc=p[c+2]-da
  for(let y=top;y<=bot;y++){
    const vy=y+.5-ay
    let u=((lo+.5-ax)*acy-vy*acx)*inv,v=(abx*vy-aby*(lo+.5-ax))*inv
    for(let x=lo;x<=hi;x++,u+=du,v+=dv){
      if(u<0||v<0||u+v>1)continue
      const d=da+u*db+v*dc,i=y*S+x
      if(d>shadow[i])shadow[i]=d
    }
  }
}
for(const o of objects){
  if(o.kind==='WATER_LOCAL'||o.kind==='MIRROR_POOL'||o.kind==='SIGN'||o.kind==='GLOW')continue
  const p=new Float32Array(o.wp.length)
  for(let i=0;i<p.length;i+=3){
    const x=o.wp[i],y=o.wp[i+1],z=o.wp[i+2]
    p[i]=sx(x,y,z);p[i+1]=sy(x,y,z);p[i+2]=sd(x,y,z)
  }
  for(let i=0;i<o.idx.length;i+=3)shadowTri(o.idx[i]*3,o.idx[i+1]*3,o.idx[i+2]*3,p)
}
// The foliage atlas already describes the actual cutout silhouettes. Stamp
// those silhouettes into the light map, using light-facing billboards.
for(const leafGroup of foliage){
  const {root,shape}=leafGroup
  for(let i=0;i<root.array.length;i+=3){
    const x=root.array[i],y=root.array[i+1],z=root.array[i+2],w=Math.abs(shape.array[i]),h=shape.array[i+1],species=shape.array[i+2]
    const X=sx(x,y,z),Y=sy(x,y,z),D=sd(x,y,z),l=X-w*su/2,r=X+w*su/2,b=Y+h*sv
    if(r<0||l>=S||b<0||Y>=S)continue
    const u0=species%4/4,v0=Math.floor(species/4)/2
    for(let yy=Math.max(0,Math.ceil(Y));yy<=Math.min(S-1,Math.floor(b));yy++){
      const v=clamp(v0+(yy+.5-Y)/(b-Y)*.5,0,.99999),row=Math.floor((1-v)*1023)*2048*4
      for(let xx=Math.max(0,Math.ceil(l));xx<=Math.min(S-1,Math.floor(r));xx++){
        const f=(xx+.5-l)/(r-l),u=clamp(u0+(shape.array[i]<0?1-f:f)*.25,0,.99999),p=yy*S+xx
        if(leafAtlas[row+Math.floor(u*2048)*4+3]>=110&&D>shadow[p])shadow[p]=D
      }
    }
  }
}
console.log('Shadow atlas prepared',S+'×'+S)
function visibility(x,y,z,n){
  const u=sx(x,y,z),v=sy(x,y,z),ix=Math.floor(u),iy=Math.floor(v)
  if(ix<2||iy<2||ix>=S-2||iy>=S-2)return 1
  const d=sd(x,y,z)+.23+.37*(1-n)
  let lit=0
  // Bilinear PCF removes stair-step edges across the irregular stone paths.
  for(let a=-1;a<=1;a+=2)for(let b=-1;b<=1;b+=2){
    const fx=u+a*.67,fy=v+b*.67,X=Math.floor(fx),Y=Math.floor(fy),tx=fx-X,ty=fy-Y,k=Y*S+X
    lit+=(shadow[k]<=d?1:0)*(1-tx)*(1-ty)+(shadow[k+1]<=d?1:0)*tx*(1-ty)+(shadow[k+S]<=d?1:0)*(1-tx)*ty+(shadow[k+S+1]<=d?1:0)*tx*ty
  }
  return lit*.25
}
const unit=(v)=>clamp(v,0,1)
const smooth=(a,b,x)=>{const t=unit((x-a)/(b-a));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
function skySample(rx,ry,rz){
  const len=Math.hypot(rx,ry,rz)||1,u=((Math.atan2(rx,-rz)/(2*Math.PI)+.72)%1+1)%1,v=unit(.5-Math.asin(ry/len)/Math.PI)
  const xx=u*2048-.5,yy=clamp(v*1024-.5,0,1023),ix=Math.floor(xx),iy=Math.floor(yy),tx=xx-ix,ty=yy-iy
  const a=(iy*2048+(ix+2048)%2048)*3,b=(iy*2048+(ix+2049)%2048)*3,c=(Math.min(1023,iy+1)*2048+(ix+2048)%2048)*3,d=(Math.min(1023,iy+1)*2048+(ix+2049)%2048)*3
  const haze=1-smooth(-.035,.12,ry/len),glow=Math.max(0,(rx*light.x+ry*light.y+rz*light.z)/len)**9
  const rgb=[]
  for(let k=0;k<3;k++){
    const photo=mix(mix(skyAtlas[a+k],skyAtlas[b+k],tx),mix(skyAtlas[c+k],skyAtlas[d+k],tx),ty)/255
    const tint=[.27,.64,.90][k]
    rgb.push(clamp((mix(mix(photo,tint,.15)*(k===0?1.045:1.03)+key[k]*glow*.12,fogTint[k],haze))*255))
  }
  return rgb
}
function hash(ix,iy,iz){
  let n=(Math.imul(ix,73856093)^Math.imul(iy,19349663)^Math.imul(iz,83492791))|0
  n=Math.imul(n^(n>>>16),0x45d9f3b);n^=n>>>16
  return (n&65535)/65535
}
// Continuous, stable world-space noise with no periodic checkerboard pattern.
function noise(x,y,z){
 const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z)
 let a=x-ix,b=y-iy,c=z-iz
 a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c)
 return mix(mix(mix(hash(ix,iy,iz),hash(ix+1,iy,iz),a),mix(hash(ix,iy+1,iz),hash(ix+1,iy+1,iz),a),b),mix(mix(hash(ix,iy,iz+1),hash(ix+1,iy,iz+1),a),mix(hash(ix,iy+1,iz+1),hash(ix+1,iy+1,iz+1),a),b),c)-.5
}
function grain(x,y,z){return hash(Math.floor(x*47),Math.floor(y*47),Math.floor(z*47))-.5}
function film(v){
 v=Math.max(0,v)
 // Restrained shoulder: preserve dark detail and rolling highlights without hard clipping.
 const t=v>.88?1-.12*Math.exp(-(v-.88)/.15):v
 return clamp((t+.018*(t-.45)*(1-Math.abs(t-.5)*1.45))*255)
}
function software(view,index){
  const camera=new T.PerspectiveCamera(45.6,W/H,NEAR,FAR)
  camera.position.fromArray(view.eye);camera.lookAt(...view.target);camera.updateMatrixWorld(true);camera.updateProjectionMatrix()
  const inv=camera.matrixWorldInverse.elements,mw=camera.matrixWorld.elements,fx=camera.projectionMatrix.elements[0],fy=camera.projectionMatrix.elements[5]
  const eyeX=mw[12],eyeY=mw[13],eyeZ=mw[14]
  const aerialFog=1-.63*smooth(125,880,Math.abs(eyeY))
  const img=Buffer.alloc(N*3),buffer=new Float32Array(N).fill(Infinity)
  const surface=new Uint8Array(N),normal=new Uint8Array(N*3),occbuf=new Uint8Array(N).fill(255),mirrored=Buffer.alloc(N*3)
  let dst=img,zbuffer=buffer,mirror=false
  // Frustum rays depend only on the screen coordinates. Scale by depth to
  // reconstruct a world point without carrying extra interpolant buffers.
  const xray=new Float32Array(W*3),yray=new Float32Array(H*3)
  for(let x=0;x<W;x++){const dx=(2*(x+.5)/W-1)/fx;for(let j=0;j<3;j++)xray[x*3+j]=mw[j]*dx-mw[8+j]}
  for(let y=0;y<H;y++){const dy=(1-2*(y+.5)/H)/fy;for(let j=0;j<3;j++)yray[y*3+j]=mw[4+j]*dy}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const p=(y*W+x)*3,rx=xray[x*3]+yray[y*3],ry=xray[x*3+1]+yray[y*3+1],rz=xray[x*3+2]+yray[y*3+2]
    const [r,g,b]=skySample(rx,ry,rz);img[p]=r;img[p+1]=g;img[p+2]=b
  }
  let minWX=W,maxWX=-1,minWY=H,maxWY=-1
  // Raster output is a compact G-buffer: actual interpolated albedo, surface
  // normal, atlas occlusion and depth. Shade only after visibility is known.
  function raster(a,b,c,attrs,uv,leaf=false,kind=1,texture=defaultAtlas){
    const ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1]
    const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
    if(Math.abs(area)<.012)return
    const l=Math.max(mirror?minWX:0,Math.ceil(Math.min(ax,bx,cx)-.5)),rr=Math.min(mirror?maxWX:W-1,Math.floor(Math.max(ax,bx,cx)-.5))
    const top=Math.max(mirror?minWY:0,Math.ceil(Math.min(ay,by,cy)-.5)),bot=Math.min(mirror?maxWY:H-1,Math.floor(Math.max(ay,by,cy)-.5))
    if(rr<l||bot<top)return
    const axb=bx-ax,ayb=by-ay,axc=cx-ax,ayc=cy-ay,invA=1/area
    for(let y=top;y<=bot;y++){
      const vy=y+.5-ay
      let u=((l+.5-ax)*ayc-vy*axc)*invA,v=(axb*vy-ayb*(l+.5-ax))*invA
      const du=ayc*invA,dv=-ayb*invA
      for(let x=l;x<=rr;x++,u+=du,v+=dv){
        if(u<-.00001||v<-.00001||u+v>1.00001)continue
        const p=y*W+x
        if(mirror&&surface[p]!==5)continue
        const depth=1/((1-u-v)*a[2]+u*b[2]+v*c[2])
        if(depth>=zbuffer[p])continue
        const aa=(1-u-v)*a[2]*depth,bb=u*b[2]*depth,cc=v*c[2]*depth,j=p*3
        let R=attrs[0]*aa+attrs[6]*bb+attrs[12]*cc,G=attrs[1]*aa+attrs[7]*bb+attrs[13]*cc,B=attrs[2]*aa+attrs[8]*bb+attrs[14]*cc
        let nx=attrs[3]*aa+attrs[9]*bb+attrs[15]*cc,ny=attrs[4]*aa+attrs[10]*bb+attrs[16]*cc,nz=attrs[5]*aa+attrs[11]*bb+attrs[17]*cc,occ=1
        if(uv){
          const U=aa*uv[0]+bb*uv[2]+cc*uv[4],V=aa*uv[1]+bb*uv[3]+cc*uv[5]
          if(leaf){
            const i=(Math.floor(clamp(1-V,0,.99999)*1024)*2048+Math.floor(clamp(U,0,.99999)*2048))*4
            if(leafAtlas[i+3]<100)continue
            const mx=(leafAtlas[i]/127.5-1)*(uv[2]<uv[0]?-1:1),my=leafAtlas[i+1]/127.5-1,mz=Math.sqrt(Math.max(0,1-mx*mx-my*my))
            occ=leafAtlas[i+2]/255
            // The atlas stores normal-map and occlusion data, not flat green.
            nx=mw[0]*mx+mw[4]*my+mw[8]*mz;ny=(mw[1]*mx+mw[5]*my+mw[9]*mz)*(mirror?-1:1);nz=mw[2]*mx+mw[6]*my+mw[10]*mz
            if(occ<.15&&attrs[3]===-1){R=65;G=49;B=36}
          }else{
            const {data,width,height}=texture,i=(Math.floor(clamp(1-V,0,.99999)*height)*width+Math.floor(clamp(U,0,.99999)*width))*3
            R=data[i];G=data[i+1];B=data[i+2]
          }
        }
        const norm=Math.hypot(nx,ny,nz)||1;nx/=norm;ny/=norm;nz/=norm
        zbuffer[p]=depth
        if(!mirror){
          surface[p]=kind;normal[j]=Math.round((nx*.5+.5)*255);normal[j+1]=Math.round((ny*.5+.5)*255);normal[j+2]=Math.round((nz*.5+.5)*255);occbuf[p]=Math.round(occ*255)
          dst[j]=clamp(R);dst[j+1]=clamp(G);dst[j+2]=clamp(B)
        }else{
          const n=Math.max(0,nx*light.x+ny*light.y+nz*light.z),f=(kind===4?.45+.55*occ:1),fade=1-Math.exp(-depth*.00043*aerialFog)
          dst[j]=film(mix(R/255*(fill[0]*(.45+.12*ny)+key[0]*.59*n)*f,fogTint[0],fade))
          dst[j+1]=film(mix(G/255*(fill[1]*(.45+.12*ny)+key[1]*.59*n)*f,fogTint[1],fade))
          dst[j+2]=film(mix(B/255*(fill[2]*(.45+.12*ny)+key[2]*.59*n)*f,fogTint[2],fade))
        }
      }
    }
  }
  function renderObjects(waterOnly=false){
    for(const o of objects){
      const {wp,ns,cs,idx,kind,uv:st,texture}=o
      if(waterOnly!==(kind==='WATER_LOCAL'))continue
      if(mirror&&(kind==='WATER_LOCAL'||kind==='MIRROR_POOL'))continue
      const proj=new Float32Array(wp.length),cp=new Float32Array(wp.length)
      for(let i=0;i<wp.length;i+=3){
        const X=wp[i],Y=mirror?-wp[i+1]:wp[i+1],Z=wp[i+2]
        const a=inv[0]*X+inv[4]*Y+inv[8]*Z+inv[12],b=inv[1]*X+inv[5]*Y+inv[9]*Z+inv[13],d=-(inv[2]*X+inv[6]*Y+inv[10]*Z+inv[14])
        cp[i]=a;cp[i+1]=b;cp[i+2]=d
        if(d>NEAR){proj[i]=(a*fx/d+1)*W/2;proj[i+1]=(1-b*fy/d)*H/2;proj[i+2]=1/d}
      }
      const model=kind==='MODEL'||kind==='GLOW',type=kind==='WATER_LOCAL'?5:kind==='MIRROR_POOL'?6:kind==='LAND'?2:kind==='SIGN'?3:kind==='PATH'?7:kind==='GLOW'?8:1
      for(let k=0;k<idx.length;k+=3){
        const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3
        if(mirror&&Math.min(wp[a+1],wp[b+1],wp[c+1])<-.025)continue
        const za=cp[a+2],zb=cp[b+2],zc=cp[c+2]
        if(Math.max(za,zb,zc)<NEAR||Math.min(za,zb,zc)>FAR)continue
        if(Math.min(za,zb,zc)>NEAR&&(Math.max(proj[a],proj[b],proj[c])<(mirror?minWX:0)||Math.min(proj[a],proj[b],proj[c])>(mirror?maxWX:W)||Math.max(proj[a+1],proj[b+1],proj[c+1])<(mirror?minWY:0)||Math.min(proj[a+1],proj[b+1],proj[c+1])>(mirror?maxWY:H)))continue
        const dx=wp[b]-wp[a],dy=wp[b+1]-wp[a+1],dz=wp[b+2]-wp[a+2],ex=wp[c]-wp[a],ey=wp[c+1]-wp[a+1],ez=wp[c+2]-wp[a+2]
        const NX=dy*ez-dz*ey,NY=dz*ex-dx*ez,NZ=dx*ey-dy*ex,ln=Math.hypot(NX,NY,NZ)||1
        const facing=NX*(eyeX-wp[a])+NY*((mirror?-eyeY:eyeY)-wp[a+1])+NZ*(eyeZ-wp[a+2]),sgn=facing<0?-1:1
        // Use genuine smooth vertex normals on curved surfaces, but maintain
        // each visible side of the original double-sided roof/wall geometry.
        const getVertex=j=>{
          let nx=ns[j],ny=ns[j+1],nz=ns[j+2]
          if(nx===0&&ny===0&&nz===0){nx=NX/ln;ny=NY/ln;nz=NZ/ln}
          if(nx*NX+ny*NY+nz*NZ<0){nx=-nx;ny=-ny;nz=-nz}
          return [cs[j]*(model?Math.max(cs[j],.0001)**(-.5455):1)*255,cs[j+1]*(model?Math.max(cs[j+1],.0001)**(-.5455):1)*255,cs[j+2]*(model?Math.max(cs[j+2],.0001)**(-.5455):1)*255,nx*sgn,ny*sgn,nz*sgn]
        }
        const va=getVertex(a),vb=getVertex(b),vc=getVertex(c)
        const uv=kind==='SIGN'&&st?[a,b,c].flatMap(j=>{const u=j/3*2;return [st[u],st[u+1]]}):null
        if(Math.min(za,zb,zc)>NEAR){
          raster(proj.subarray(a,a+3),proj.subarray(b,b+3),proj.subarray(c,c+3),[...va,...vb,...vc],uv,false,type,texture)
        }else{
          // Near-plane clipping interpolates all vertex attributes and UVs.
          const poly=[a,b,c].map((j,i)=>[cp[j],cp[j+1],cp[j+2],...[va,vb,vc][i],...(uv?uv.slice(i*2,i*2+2):[0,0])]),clipped=[]
          for(let j=0;j<3;j++){const p=poly[j],q=poly[(j+1)%3],inP=p[2]>NEAR,inQ=q[2]>NEAR;if(inP)clipped.push(p);if(inP!==inQ){const t=(NEAR+.0001-p[2])/(q[2]-p[2]);clipped.push(p.map((e,l)=>mix(e,q[l],t)))}}
          const screen=clipped.map(([x,y,z])=>[(x*fx/z+1)*W/2,(1-y*fy/z)*H/2,1/z])
          for(let j=1;j+1<screen.length;j++){
            const tri=[clipped[0],clipped[j],clipped[j+1]]
            raster(screen[0],screen[j],screen[j+1],tri.flatMap(p=>p.slice(3,9)),uv?tri.flatMap(p=>p.slice(9)):null,false,type,texture)
          }
        }
      }
    }
  }
  function renderFoliage(){
    for(const leafGroup of foliage){
    const {root,shape,tint}=leafGroup
    for(let i=0;i<root.array.length;i+=3){
      const X=root.array[i],Y=mirror?-root.array[i+1]:root.array[i+1],Z=root.array[i+2],w=Math.abs(shape.array[i]),h=shape.array[i+1],species=shape.array[i+2]
      const a=inv[0]*X+inv[4]*Y+inv[8]*Z+inv[12],b=inv[1]*X+inv[5]*Y+inv[9]*Z+inv[13],d=-(inv[2]*X+inv[6]*Y+inv[10]*Z+inv[14])
      if(d<1.7||d>FAR)continue
      const x0=(a*fx/d+1)*W/2,x1=w*fx/d*W/4,y0=(1-b*fy/d)*H/2,y1=h*fy/d*H/2*(mirror?-1:1)
      if(x0+x1<0||x0-x1>W||Math.max(y0,y0-y1)<0||Math.min(y0,y0-y1)>H)continue
      const p=[x0-x1,y0,1/d],q=[x0+x1,y0,1/d],u=[x0+x1,y0-y1,1/d],v=[x0-x1,y0-y1,1/d]
      const U=species%4/4,V=Math.floor(species/4)/2,flip=shape.array[i]<0,U0=U+(flip?.25:0),U1=U+(flip?0:.25),R=tint.array[i]*255,G=tint.array[i+1]*255,B=tint.array[i+2]*255
      const vert=[R,G,B,species<4?-1:1,0,1],attrs=[...vert,...vert,...vert]
      raster(p,q,u,attrs,[U0,V,U1,V,U1,V+.5],true,4)
      raster(p,u,v,attrs,[U0,V,U1,V+.5,U0,V+.5],true,4)
    }
    }
  }
  renderObjects();renderFoliage();renderObjects(true)
  // Geometry-aware contact occlusion: directions are measured in world
  // space, so flat walls and depth discontinuities don't gain a false outline.
  const directions=[[1,0],[.7,.7],[0,1],[-.7,.7],[-1,0],[-.7,-.7],[0,-1],[.7,-.7]]
  function contactAO(x,y,p,depth,rx,ry,rz,nx,ny,nz){
    if(depth>210)return 1
    const range=depth>45?2.1:1.1
    const rad=clamp(Math.round(range*H*fy/(depth*2)),2,36*ssaa)
    let occluded=0
    for(let j=0;j<directions.length;j++){
      const [dx,dy]=directions[j]
      for(const scale of [.43,.91]){
        const qx=x+Math.round(dx*rad*scale),qy=y+Math.round(dy*rad*scale)
        if(qx<0||qy<0||qx>=W||qy>=H)continue
        const q=qy*W+qx,qtype=surface[q]
        if(!qtype||qtype===5||qtype===6)continue
        const D=buffer[q],a=D*(xray[qx*3]+yray[qy*3])-depth*rx,b=D*(xray[qx*3+1]+yray[qy*3+1])-depth*ry,c=D*(xray[qx*3+2]+yray[qy*3+2])-depth*rz
        const r2=a*a+b*b+c*c
        if(r2>.0025&&r2<range*range){
          const h=(a*nx+b*ny+c*nz)/Math.sqrt(r2)
          occluded+=Math.max(0,h-.13)*(1-r2/(range*range))
        }
      }
    }
    return 1-.49*unit(occluded*.27)
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const p=y*W+x,type=surface[p],depth=buffer[p],j=p*3
    if(type===0)continue
    const rx=xray[x*3]+yray[y*3],ry=xray[x*3+1]+yray[y*3+1],rz=xray[x*3+2]+yray[y*3+2]
    const X=eyeX+depth*rx,Y=eyeY+depth*ry,Z=eyeZ+depth*rz
    if(type===6){
      // Elevated mirror pool reflects sky from its own level.
      const [r,g,b]=skySample(rx,-ry,rz),F=.73+.20*(1-Math.abs(ry)/Math.hypot(rx,ry,rz))**4
      img[j]=clamp(r*F+49*(1-F));img[j+1]=clamp(g*F+81*(1-F));img[j+2]=clamp(b*F+98*(1-F))
      continue
    }
    if(type===5){
      minWX=Math.min(minWX,x);maxWX=Math.max(maxWX,x);minWY=Math.min(minWY,y);maxWY=Math.max(maxWY,y)
      const [r,g,b]=skySample(rx,-ry,rz);mirrored[j]=r;mirrored[j+1]=g;mirrored[j+2]=b
      continue
    }
    const nx=normal[j]/127.5-1,ny=normal[j+1]/127.5-1,nz=normal[j+2]/127.5-1
    const nd=unit(nx*light.x+ny*light.y+nz*light.z),occ=occbuf[p]/255
    const isLeaf=type===4,vis=visibility(X+(isLeaf?light.x*.22:0),Y+(isLeaf?light.y*.22:0),Z+(isLeaf?light.z*.22:0),nd)
    const ao=isLeaf?.44+.56*occ:contactAO(x,y,p,depth,rx,ry,rz,nx,ny,nz)
    const R=img[j]/255,G=img[j+1]/255,B=img[j+2]/255,hi=Math.max(R,G,B),lo=Math.min(R,G,B),sat=hi-lo
    const green=G>R*1.05&&G>B*1.08,purple=B>G*1.12&&R>G*.93,wood=R>G*1.10&&G>B*1.06&&hi<.73
    let texture=1,rough=.9
    // The geometry carries actual joints, slats and tiles; use color/normal
    // to distinguish their surface grain rather than painting fake grooves.
    if(depth<250&&type!==3&&type!==8){
      const fine=grain(X,Y,Z)*(1-smooth(24,95,depth)),coarse=noise(X*.73,Y*.73,Z*.73),medium=noise(X*4.2,Y*4.2,Z*4.2)
      const fade=1-smooth(70,250,depth)
      if(type===2){
        const broad=noise(X*.042,Y*.04,Z*.042)
        texture=1+.24*broad+.21*coarse+.13*medium+.09*fine
      }else if(isLeaf){
        texture=1+.11*coarse+.055*medium+.06*fine;rough=.64
      }else if(green||purple){
        const foliageGrain=noise(X*15,Y*11,Z*15)
        texture=1+.20*coarse+.26*medium+.23*foliageGrain*fade+.16*fine;rough=.70
      }else if(wood){
        const grainV=noise(X*9.4,Y*.37,Z*9.4),fiber=noise(X*29,Y*1.4,Z*29)
        texture=1+.11*coarse+.18*grainV*fade+.12*fiber*fade+.05*fine;rough=.52
      }else if(hi>.60&&sat<.20&&Math.abs(ny)<.3){
        const streak=noise(X*1.9,Y*.32,Z*1.9),patina=noise(X*.51,Y*.46,Z*.51)
        texture=1+.14*patina+.12*streak*fade+.055*medium+.045*fine
      }else{
        texture=1+.11*coarse+.16*medium+.10*fine
        if(hi<.42&&sat<.22)rough=.53
      }
    }
    // Broad skylight with cool reflected fill and warm direct sunlight.
    // AO attenuates indirect light, while true cast shadows attenuate key.
    const sky=unit(ny*.5+.5),indirect=isLeaf?(.31+.17*sky)*(.43+.57*occ):(.40+.15*Math.max(0,ny)+.063*unit(1-ny))*ao
    const sunlit=isLeaf?(.11+.57*nd)*(.59+.41*vis)*ao*(.81+.19*vis):.76*nd*vis
    const vLen=Math.hypot(rx,ry,rz),vx=-rx/vLen,vy=-ry/vLen,vz=-rz/vLen
    const hX=vx+light.x,hY=vy+light.y,hZ=vz+light.z,hL=Math.hypot(hX,hY,hZ)||1
    const nh=unit((nx*hX+ny*hY+nz*hZ)/hL),spec=Math.pow(nh,mix(55,13,rough))*(1-rough)*.14*vis*(isLeaf?.7:1),back=isLeaf?unit(-(vx*light.x+vy*light.y+vz*light.z))**2*.12*occ:0
    const distance=depth*vLen,highMist=1-smooth(8,140,Y)
    let hazeK=(Math.max(0,distance-22)*.00042+smooth(60,960,distance)*.16+smooth(36,182,distance)*.09+smooth(180,1200,distance)*highMist*.09)*aerialFog
    const fog=1-Math.exp(-hazeK),gleam=Math.max(0,(rx*light.x+ry*light.y+rz*light.z)/vLen)**6
    const hazeTone=fogTint.map((t,k)=>mix(t*[.82,.91,.98][k],t,smooth(500,5100,distance))+.085*gleam*key[k])
    const lum=.2126*R+.7152*G+.0722*B,albedo=isLeaf?[mix(lum,R,.94),mix(lum,G,.94),mix(lum,B,.94)]:[R,G,B]
    for(let k=0;k<3;k++){
      let c=albedo[k]*texture*(fill[k]*indirect+key[k]*(sunlit+.035+back))+key[k]*spec
      if(isLeaf)c+=k===2?.017*fill[k]:k===1?.006*fill[k]:0
      img[j+k]=film(mix(c,hazeTone[k],fog))
    }
  }
  if(maxWX>=0){
    // Render a second view of the same geometry reflected across y=0 into
    // exactly the visible lake pixels; this preserves nearby shoreline
    // and foliage silhouettes rather than using a flat tint.
    mirror=true;dst=mirrored;zbuffer=new Float32Array(N).fill(Infinity)
    renderObjects();renderFoliage()
    for(let y=minWY;y<=maxWY;y++)for(let x=minWX;x<=maxWX;x++){
      const p=y*W+x,j=p*3
      if(surface[p]!==5)continue
      const depth=buffer[p],rx=xray[x*3]+yray[y*3],ry=xray[x*3+1]+yray[y*3+1],rz=xray[x*3+2]+yray[y*3+2]
      const X=eyeX+depth*rx,Z=eyeZ+depth*rz
      const wave=Math.sin(X*3.5+Z*5.9)*.58+Math.sin(X*10.7-Z*2.7)*.28
      const wave2=Math.sin(Z*8.7+X*.5),dx=Math.round(wave*2.3),dy=Math.round(wave2*.9)
      const qx=clamp(x+dx,0,W-1),qy=clamp(y+dy,0,H-1),q=qy*W+qx,s=(surface[q]===5?q:p)*3
      // Fresnel reflection is strongest when looking across the lake and
      // reveals more blue-green lake water at aerial viewing angles.
      const F=.20+.50*(1-clamp(Math.abs(ry)/Math.hypot(rx,ry,rz),0,1))**3
      const tint=.96+.035*wave,worldShade=.92+.08*visibility(X,0,Z,1),fog=1-Math.exp(-depth*.00034*aerialFog)
      const ripple=wave*3.0+wave2*1.5
      img[j]=clamp(((47*(1-F)+mirrored[s]*F*tint+ripple)*worldShade)*(1-fog*.16)+fogTint[0]*255*fog*.16)
      img[j+1]=clamp(((96*(1-F)+mirrored[s+1]*F*tint+ripple)*worldShade)*(1-fog*.16)+fogTint[1]*255*fog*.16)
      img[j+2]=clamp(((133*(1-F)+mirrored[s+2]*F*tint+ripple)*worldShade)*(1-fog*.16)+fogTint[2]*255*fog*.16)
    }
  }
  return sharp(img,{raw:{width:W,height:H,channels:3}}).resize(captureWidth,captureHeight,{kernel:'lanczos3'}).webp({quality:91}).toFile(resolve(output,(captureDetails?'detail':'view')+index+'.webp'))
}
const subset=process.argv.slice(2).map(Number)
const entries=captureDetails?Object.entries(detailViews).map(([i,v])=>[Number(i),v]):Array.from(views.entries())
if(subset.some(i=>!Number.isInteger(i)||!entries.some(([key])=>key===i)))throw new Error('Expected available zero-based view indices')
for(const [i,v] of entries){
  if(subset.length&&!subset.includes(i))continue
  const start=performance.now()
  await software(v,i)
  console.log(captureDetails?'Detail':'Preview',i,v.name,Math.round(performance.now()-start)+' ms')
}
