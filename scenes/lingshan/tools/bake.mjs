// Builds a per-vertex visibility term from orthographic scans of the sculpture.
import { sculpture,lotus } from '../src/buddha.js'
import { writeFileSync } from 'node:fs'
const shapes=[sculpture(),lotus()]
const positions=[],indices=[]
for (let g of shapes){
  const start=positions.length/3
  for(let i of g.index.array)indices.push(i+start)
  for(let f of g.attributes.position.array)positions.push(f)
}
const N=positions.length/3, A=indices.length
const S=1536,M=S*S, K=80
const result=new Float32Array(N),buf=new Float32Array(M)
const X=new Float32Array(N),Y=new Float32Array(N),D=new Float32Array(N)
for(let scan=0;scan<K;scan++){
  const yaw=scan*2.39996323,az=Math.asin(1-2*(scan+.5)/K)
  const c=Math.cos(yaw),s=Math.sin(yaw),ca=Math.cos(az),sa=Math.sin(az)
  const scale=S/108
  let w=.85+.27*sa
  for(let i=0;i<N;i++){
    let x=positions[3*i],y=positions[3*i+1]-56,z=positions[3*i+2]
    let a=x*s+z*c
    X[i]=S/2+scale*(c*x-s*z)
    Y[i]=S/2+scale*(y*ca-a*sa)
    D[i]=(a*ca+y*sa)*scale
  }
  buf.fill(-1e4)
  for(let j=0;j<A;j+=3){
    const a=indices[j],b=indices[j+1],e=indices[j+2]
    const x=X[a],y=Y[a],z=D[a],x1=X[b],y1=Y[b],x2=X[e],y2=Y[e]
    const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y
    const det=dx*ey-dy*ex
    if(Math.abs(det)<.00001) continue
    const l=Math.ceil(Math.min(x,x1,x2)),r=Math.max(x,x1,x2),t=Math.ceil(Math.min(y,y1,y2)),d=Math.max(y,y1,y2)
    const dz=D[b]-z,ez=D[e]-z
    for(let m=t;m<=d;m++)for(let n=l;n<=r;n++){
      const p=((n-x)*ey-(m-y)*ex)/det,q=((m-y)*dx-(n-x)*dy)/det
      if(p>=0&&q>=0&&p+q<=1){
        const f=m*S+n
        buf[f]=Math.max(buf[f],z+dz*p+ez*q)
      }
    }
  }
  for(let i=0;i<N;i++){
    const f=(Y[i]+.5|0)*S+(X[i]+.5|0)
    let delta=buf[f]-D[i]
    if(delta<.9)result[i]+=w
    else if(delta<2.5)result[i]+=w*(2.5-delta)/1.6
  }
}
let out=Uint8Array.from(result,v=>Math.max(0,Math.min(255,255*(v*2/K)**.8)))
writeFileSync('assets/ao.bin',out)
console.log(N,'vertices sampled')
