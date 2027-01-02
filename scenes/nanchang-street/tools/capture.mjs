// Offline software previews from the same geometry and camera presets.
// No WebGL or browser is needed. Real-time lighting/water shaders are approximated.
import * as T from 'three'
import sharp from 'sharp'
import {buildDistrict,shopNames} from '../src/district.js'
import {point} from '../src/alignment.js'
import {views} from '../src/settings.js'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const noOp=()=>{}
globalThis.document={createElement:()=>({width:1024,height:1024,getContext:()=>({scale:noOp,fillRect:noOp,strokeRect:noOp,fillText:noOp})})}
const scene=new T.Scene()
const world={
  prep(group){group.traverse(o=>{if(o.isMesh)o.userData.kind=o.userData.glow?'GLOW':'MODEL'});return group},
  mesh(g,kind){
    if(kind==='LEAF'){
      const root=g.attributes.root.array,shape=g.attributes.shape.array,tint=g.attributes.tint.array,template=new T.SphereGeometry(1,6,4)
      const v=template.attributes.position.array,index=template.index.array,positions=[],colors=[],indices=[]
      for(let i=0;i<root.length;i+=3){
        const start=positions.length/3
        for(let j=0;j<v.length;j+=3){
          const stretch=shape[i+1]*.47
          positions.push(root[i]+v[j]*Math.abs(shape[i])*.36,root[i+1]+stretch*.54+v[j+1]*stretch,root[i+2]+v[j+2]*Math.abs(shape[i])*.34)
          colors.push(tint[i]*(.8+.2*v[j+1]),tint[i+1]*(.8+.2*v[j+1]),tint[i+2]*(.8+.2*v[j+1]))
        }
        for(const j of index)indices.push(start+j)
      }
      const leaf=new T.BufferGeometry();leaf.setAttribute('position',new T.Float32BufferAttribute(positions,3));leaf.setAttribute('color',new T.Float32BufferAttribute(colors,3));leaf.setIndex(indices)
      const o=new T.Mesh(leaf,new T.MeshBasicMaterial());o.userData.kind='SOLID';scene.add(o);return o
    }
    const o=new T.Mesh(g,new T.MeshBasicMaterial());o.userData.kind=kind;scene.add(o);return o
  },
  material(){return new T.MeshBasicMaterial()}
}
const {boat,update}=buildDistrict(scene,world);boat.position.set(...point(1.35,0,-22))
scene.updateMatrixWorld(true)
const meshes=[]
scene.traverse(m=>{if(m.isMesh&&m.geometry.attributes.position&&m.geometry.attributes.color&&m.geometry.index)meshes.push(m)})
console.log(meshes.length,'meshes',meshes.reduce((n,m)=>n+m.geometry.index.count/3,0),'triangles')
const W=1200,H=750,N=W*H
const signSvg='<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">'+Array.from({length:16},(_,i)=>{
  const x=(i%2)*512,y=Math.floor(i/2)*128
  return `<rect x="${x}" y="${y}" width="512" height="128" fill="${i===15?'#612a22':i%3===0?'#51362a':'#302823'}"/><rect x="${x+8}" y="${y+8}" width="496" height="112" fill="none" stroke="#cba66d" stroke-width="3"/><rect x="${x+15}" y="${y+15}" width="482" height="98" fill="none" stroke="#cba66d" stroke-width="3"/><text x="${x+256}" y="${y+91}" font-family="Songti SC, PingFang SC, serif" font-size="76" text-anchor="middle" fill="#f5d9a1">${i===15?'南长街':shopNames[i%shopNames.length]}</text>`
}).join('')+'</svg>'
const atlas=await sharp(Buffer.from(signSvg)).removeAlpha().raw().toBuffer()
const clamp=(x,lo=0,hi=255)=>Math.max(lo,Math.min(hi,x))
function software(view,index){
  update(view.eye[2],view.eye[1])
  const camera=new T.PerspectiveCamera(42.1,W/H,.07,300)
  camera.position.fromArray(view.eye);camera.lookAt(...view.target);camera.updateMatrixWorld(true);camera.updateProjectionMatrix()
  const cam=camera.position, inv=camera.matrixWorldInverse.elements,mw=camera.matrixWorld.elements,fx=camera.projectionMatrix.elements[0],fy=camera.projectionMatrix.elements[5]
  const img=Buffer.alloc(N*3),buffer=new Float32Array(N).fill(Infinity),water=new Uint8Array(N)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const p=y*W+x,dx=(2*(x+.5)/W-1)/fx,dy=(1-2*(y+.5)/H)/fy
    const rx=mw[0]*dx+mw[4]*dy-mw[8],ry=mw[1]*dx+mw[5]*dy-mw[9],rz=mw[2]*dx+mw[6]*dy-mw[10]
    const t=-cam.y/ry,wx=cam.x+t*rx,wz=cam.z+t*rz
    let r,g,b
    if(t>0&&Math.abs(wx)<9.2&&Math.abs(wz)<170){
      water[p]=1;const wave=2.6*Math.sin(x*.12+y*.51)+1.9*Math.sin(x*.06-y*.21),fog=Math.min(.5,t/340)
      r=21+wave+fog*22;g=47+wave+fog*20;b=56+wave+fog*32
    }else if(t>0&&Math.abs(wx)<160&&Math.abs(wz)<145){
      r=61;g=61;b=59
    }else{
      const k=clamp((ry+.09)*2.5,0,1)
      const h=(1-k)**3
      r=15+61*h;g=30+59*h;b=52+65*h
    }
    img[p*3]=r;img[p*3+1]=g;img[p*3+2]=b
  }
  function raster(a,b,c,r,g,bl,reflection,uv){
    const ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1]
    const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
    if(Math.abs(area)<.02)return
    const l=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),rr=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)))
    const top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bot=Math.min(H-1,Math.floor(Math.max(ay,by,cy)))
    if(rr<l||bot<top)return
    const axb=bx-ax,ayb=by-ay,axc=cx-ax,ayc=cy-ay,invA=1/area
    for(let y=top;y<=bot;y++){
      const vy=y+.5-ay
      let u=((l+.5-ax)*ayc-vy*axc)*invA,v=(axb*vy-ayb*(l+.5-ax))*invA
      const du=ayc*invA,dv=-ayb*invA
      for(let x=l;x<=rr;x++,u+=du,v+=dv){
        if(u<0||v<0||u+v>1)continue
        const p=y*W+x
        if(reflection&&!water[p])continue
        const depth=1/((1-u-v)*a[2]+u*b[2]+v*c[2])
        if(depth>=buffer[p])continue
        buffer[p]=depth
        const j=p*3,fog=1-Math.exp(-depth*.006)
        let R=r,G=g,B=bl
        if(uv){
          const U=((1-u-v)*a[2]*uv[0]+u*b[2]*uv[2]+v*c[2]*uv[4])*depth,V=((1-u-v)*a[2]*uv[1]+u*b[2]*uv[3]+v*c[2]*uv[5])*depth
          const i=(Math.floor(clamp(1-V,0,.99999)*1024)*1024+Math.floor(clamp(U,0,.99999)*1024))*3
          R=atlas[i]*.94;G=atlas[i+1]*.76;B=atlas[i+2]*.65
        }
        if(reflection){
          const k=.56+.085*Math.sin(y*.31+x*.075);img[j]=clamp(R*k+13);img[j+1]=clamp(G*k+24);img[j+2]=clamp(B*k+31)
        }else{
          img[j]=clamp(R*(1-fog)+45*fog);img[j+1]=clamp(G*(1-fog)+58*fog);img[j+2]=clamp(B*(1-fog)+78*fog)
        }
      }
    }
  }
  const light=new T.Vector3(-.6,.8,-.51).normalize()
  function renderObjects(reflection){
    for(const mesh of meshes){
      if(!mesh.visible||!mesh.parent.visible)continue
      const geom=mesh.geometry,vs=geom.attributes.position.array,cs=geom.attributes.color.array,idx=geom.index.array,mat=mesh.matrixWorld.elements,kind=mesh.userData.kind
      const count=vs.length/3,proj=new Float32Array(count*3),wp=new Float32Array(count*3),cp=new Float32Array(count*3)
      for(let i=0;i<vs.length;i+=3){
        const x=vs[i],y=vs[i+1],z=vs[i+2],X=mat[0]*x+mat[4]*y+mat[8]*z+mat[12],Y=mat[1]*x+mat[5]*y+mat[9]*z+mat[13],Z=mat[2]*x+mat[6]*y+mat[10]*z+mat[14],R=reflection?-Y:Y
        wp[i]=X;wp[i+1]=Y;wp[i+2]=Z
        const a=inv[0]*X+inv[4]*R+inv[8]*Z+inv[12],b=inv[1]*X+inv[5]*R+inv[9]*Z+inv[13],d=-(inv[2]*X+inv[6]*R+inv[10]*Z+inv[14])
        cp[i]=a;cp[i+1]=b;cp[i+2]=d
        if(d>.07){proj[i]=(a*fx/d+1)*W/2;proj[i+1]=(1-b*fy/d)*H/2;proj[i+2]=1/d}
      }
      const model=kind==='MODEL'||kind==='GLOW',isGlow=kind==='GLOW'
      for(let k=0;k<idx.length;k+=3){
        const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3
        const za=cp[a+2],zb=cp[b+2],zc=cp[c+2]
        if(Math.max(za,zb,zc)<.07||Math.min(za,zb,zc)>180)continue
        if(reflection&&Math.max(wp[a+1],wp[b+1],wp[c+1])<.1)continue
        if(Math.min(za,zb,zc)>.07&&(Math.max(proj[a],proj[b],proj[c])<0||Math.min(proj[a],proj[b],proj[c])>=W||Math.max(proj[a+1],proj[b+1],proj[c+1])<0||Math.min(proj[a+1],proj[b+1],proj[c+1])>=H))continue
        const dx=wp[b]-wp[a],dy=wp[b+1]-wp[a+1],dz=wp[b+2]-wp[a+2],ex=wp[c]-wp[a],ey=wp[c+1]-wp[a+1],ez=wp[c+2]-wp[a+2]
        const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex,ln=Math.hypot(nx,ny,nz)||1
        const l=.62+.38*Math.abs((nx*light.x+ny*light.y+nz*light.z)/ln)
        const x=(wp[a]+wp[b]+wp[c])/3,y=(wp[a+1]+wp[b+1]+wp[c+1])/3
        const warm=Math.max(Math.exp(-Math.abs(x+25)*.115),.75*Math.exp(-Math.abs(Math.abs(x)-12)*.18))*Math.exp(-Math.abs(y-4)*.15)
        let r=(cs[a]+cs[b]+cs[c])/3,g=(cs[a+1]+cs[b+1]+cs[c+1])/3,bl=(cs[a+2]+cs[b+2]+cs[c+2])/3
        if(model){r=r**.4545;g=g**.4545;bl=bl**.4545}
        if(isGlow){r=255*Math.min(1,r*1.18+.2);g=255*Math.min(1,g*1.02+.058);bl=255*Math.min(1,bl*.8+.02)}
        else{r*=255*l*(.57+.48*warm);g*=255*l*(.59+.17*warm);bl*=255*l*(.69+.04*warm)}
        if(Math.min(za,zb,zc)>.07){
          const uv=kind==='SIGN'?([a,b,c].flatMap(j=>{let u=j/3*2;return [geom.attributes.uv.array[u],geom.attributes.uv.array[u+1]]})):null
          raster(proj.subarray(a,a+3),proj.subarray(b,b+3),proj.subarray(c,c+3),r,g,bl,reflection,uv)
        }else{
          let poly=[a,b,c].map(j=>[cp[j],cp[j+1],cp[j+2]]),clipped=[]
          for(let j=0;j<3;j++){let p=poly[j],q=poly[(j+1)%3],inP=p[2]>.07,inQ=q[2]>.07;if(inP)clipped.push(p);if(inP!==inQ){let t=(.071-p[2])/(q[2]-p[2]);clipped.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,.071])}}
          clipped=clipped.map(([x,y,z])=>[(x*fx/z+1)*W/2,(1-y*fy/z)*H/2,1/z])
          for(let j=1;j+1<clipped.length;j++)raster(clipped[0],clipped[j],clipped[j+1],r,g,bl,reflection)
        }
      }
    }
  }
  if(index>=2){renderObjects(true);buffer.fill(Infinity)}
  renderObjects(false)
  const bloom=Buffer.alloc(N*3)
  for(let i=0;i<bloom.length;i+=3){const k=Math.max(0,(img[i]-185)/70)*Math.max(0,(img[i]-img[i+2]-35)/160);bloom[i]=Math.min(255,img[i]*k*.54);bloom[i+1]=Math.min(255,img[i+1]*k*.35);bloom[i+2]=Math.min(255,img[i+2]*k*.22)}
  return sharp(bloom,{raw:{width:W,height:H,channels:3}}).blur(6).raw().toBuffer().then(blur=>{
    for(let i=0;i<img.length;i++)img[i]=Math.min(255,img[i]+blur[i])
    return sharp(img,{raw:{width:W,height:H,channels:3}}).webp({quality:88}).toFile(resolve(root,'assets/view'+index+'.webp'))
  })
}
for(const [i,v] of views.entries()){await software(v,i);console.log('Preview',i,v.name)}
