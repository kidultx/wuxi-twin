import * as T from 'three'
export const { PI, sin,cos,exp,abs,max,min,sqrt,pow,atan2,hypot }=Math
export const TAU=2*PI, lerp=(a,b,t)=>a+(b-a)*t
export const clamp=(a,l=0,h=1)=>max(l,min(h,a))
export function smooth(a,b,x){let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const bell=(v,w=1)=>exp(-(v*v)/(w*w))
export function spline(t,...a){
  t=clamp(t)*(a.length-1)
  let j=min(a.length-2,t|0),u=t-j,p=a[max(0,j-1)],q=a[j],r=a[j+1],s=a[min(a.length-1,j+2)]
  return q+.5*u*(r-p+u*(2*p-5*q+4*r-s+u*(3*(q-r)+s-p)))
}
export function curve(t,...a){
  let n=0
  while(n<a.length-4 && t>a[n+2]) n+=2
  let k=n/2,u=clamp((t-a[n])/(a[n+2]-a[n]))
  return spline((1+u)/3,a[max(1,n-1)],a[n+1],a[n+3],a[min(a.length-1,n+5)])
}
export function rand(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
}
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export function color(c,v=1){return Array.isArray(c)?c.map(n=>n*v):[(c>>16)/255*v,(c>>8&255)/255*v,(c&255)/255*v]}

export class Form {
  constructor(transform=(x,y,z)=>[x,y,z]){ this.tr=transform;this.p=[];this.c=[];this.ix=[];this.seams=[] }
  pt([x,y,z,m=1],c){
    this.p.push(...this.tr(x,y,z))
    if(Array.isArray(m))this.c.push(...m)
    else this.c.push(c[0]*m,c[1]*m,c[2]*m)
  }
  grid(n,m,fn,col=0xffffff,reverse=false,loop=false){
    const p=this.p.length/3,c=color(col),i=this.ix
    for(let j=0;j<=m;j++)
    for(let k=0;k<=n;k++){
      this.pt(fn(k/n,j/m,k,j),c)
      const a=p+j*(n+1)+k,b=a+n+1
      if(k<n&&j<m){
        if(reverse)i.push(a,b,a+1,b,b+1,a+1)
        else i.push(a,a+1,b,b,a+1,b+1)
      }
      if(!k&&loop)this.seams.push([a,a+n])
    }
  }
  lathe(profile,c,sides=48,x=0,z=0,ang=0,rev=false){
    this.grid(sides,profile.length-1,(u,v,i,j)=>{
      const [r,y,b]=profile[j],a=u*TAU+ang
      return [x+sin(a)*r,y,z+cos(a)*r,b]
    },c,rev,true)
  }
  ball(x,y,z,rx,ry,rz,c=0xffffff,n=20,m=14,sy=0,sz=0){
    this.grid(n,m,(u,v)=>{
      const a=u*TAU,b=(v-.5)*PI,d=sin(b)*ry
      return [x+rx*cos(b)*sin(a)+d*sy,y+d,z+rz*cos(b)*cos(a)+sz*d]
    },c,false,true)
  }
  tube(pts,r,col=0xffffff,n=pts.length*3,m=9){
    const path=new T.CatmullRomCurve3(pts.map(p=>V(...p))),s=path.computeFrenetFrames(n)
    this.grid(m,n,(u,v,i,j)=>{
      let p=path.getPointAt(v),a=u*TAU,R=Array.isArray(r)?spline(v,...r):r
      p.addScaledVector(s.normals[j],R*cos(a)).addScaledVector(s.binormals[j],R*sin(a))
      return p.toArray()
    },col,false,true)
  }
  box(x,y,z,w,h,d,c,rot=0){
    let cosA=cos(rot),sinA=sin(rot),t=color(c)
    const p=Array.from({length:8},(_,i)=>{
      const a=(i&1?.5:-.5)*w,b=(i&4?.5:-.5)*d
      return [x+a*cosA+b*sinA,y+(i&2?.5:-.5)*h,z+b*cosA-a*sinA]
    })
    for(let [a,b,l,f] of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[6,7,3,2],[0,1,5,4]]){
      const base=this.p.length/3
      this.pt(p[a],t);this.pt(p[b],t);this.pt(p[l],t);this.pt(p[f],t)
      this.ix.push(base,base+1,base+2,base,base+2,base+3)
    }
  }
  end(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    g.setIndex(this.ix)
    g.computeVertexNormals()
    const n=g.getAttribute('normal')
    for(const [a,b] of this.seams){
      const v=V().fromBufferAttribute(n,a).add(V().fromBufferAttribute(n,b)).normalize()
      n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)
    }
    this.p=this.ix=this.c=this.seams=null
    return g
  }
}
