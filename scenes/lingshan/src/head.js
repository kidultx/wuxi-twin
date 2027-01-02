// Front elevation, in the same coordinates as the robe. The cheeks, nose,
// lips and lids share one continuous casting, including the recesses.
import {CubicInterpolant} from 'three'
import {TAU,PI,sin,cos,sqrt,abs,max,smooth,bell,lerp,curve,hypot} from './mesh.js'

// Interpolate all three dimensions against height. Matching slopes at the
// section boundaries keep moving specular highlights continuous on the jaw.
const profile=new CubicInterpolant(
  [100,111,123,136,150,169,193,214,233,248,260,267,270],
  [33,37,3, 43,49,3.5, 53,60,4, 59,68,4, 62,72,4, 62,73,2.7,
   61,72,.4, 60,69,0, 56,64,2.2, 48,57,6, 35,46,12, 21,30,16, 0,0,18],3)
function section(y){
  const [width,depth,center]=profile.evaluate(y)
  return {width,depth,center}
}
function skull(a,{width,depth,center}){
  const s=sin(a),c=cos(a)
  const front=c>0?max(0,1-abs(s)**2.54)**(1/2.54):c
  return [s*width,center+depth*front]
}

function face(x,y,base){
  // Full cheek planes and a single arch sweeping from the bridge to the temple.
  const cheek=x-34
  let z=5.1*bell(cheek,22)*bell(y-210,21)+2.1*bell(x,42)*bell(y-156,17)
  let shade=1
  const arch=hypot((x-30.2)/26.2,(y-190)/21.4)
  const brow=smooth(190,181,y)*smooth(56.5,51.5,x)
  const socket=bell(x-30,24)*bell(y-184,14)
  z-=5.8*socket
  z+=brow*(1.65*bell(arch-1.08,.14)-5.9*smooth(1.02,.84,arch))
  shade-=.23*brow*bell(arch-.91,.12)+.11*socket

  // The upper lid folds back on itself. Both edges of the narrow aperture
  // rise to a point beyond the eye, following the sweep of the brow.
  const t=(x-12.5)/41
  const lid=smooth(-.08,.24,t)*smooth(1.09,.68,t)
  const opening=smooth(-.04,.16,t)*smooth(.99,.58,t)
  const line=191.1-1.85*t+1.75*bell(t-.63,.30)-3.7*smooth(.69,1.12,t)
  const h=y-line
  const gap=1.5*opening
  z+=11*bell(x-33,15.8)*bell(y-182.1,9.2)
  z+=lid*(1.05*bell(h+gap+1.4,2.1)-.82*bell(h+gap+3.6,1.6)
     +1.43*bell(h-gap-1.85,3.65)-.4*bell(h-gap-5.2,2.05))
  z-=1.18*opening*bell(h,gap+.65)
  shade-=(.56+.22*bell(x-28,6))*smooth(-.04,.09,t)*smooth(1.03,.77,t)*smooth(gap+1,gap-.37,abs(h))
  shade-=.1*lid*bell(h+gap+3.8,1.35)

  // Planed nasal bridge, rounded tip and separate alar folds.
  const noseWidth=5.5+1.4*smooth(194,212,y)
  const bridge=1/(1+(x/noseWidth)**4)
  z+=bridge*(8.2*smooth(172,193,y)+2.5*smooth(190,206,y))*smooth(221,206,y)
  z+=4.3*bell(x,10)*bell(y-205,17)
  z+=8.7*bell(x,9.2)*bell(y-212.4,7.3)
  z+=11.3*bell(x-10.8,4.2)*bell(y-212.2,5.6)
  z-=1.36*bell(x-8.2,1.8)*bell(y-208,4.2)
  const nostril=bell(x-8.8,3.6)*bell(y-216+.13*(x-8.4),1.45)
  z-=3.5*nostril
  shade-=.64*nostril

  // Philtrum, two lobes of the upper lip, bow and a soft lower lip.
  z+=7.7*bell(x,21)*bell(y-229,16)
  z+=1.15*bell(x-4.5,3.2)*bell(y-221,5)-.65*bell(x,2.5)*bell(y-222,4)
  z-=1.8*bell(x-15-.43*(y-214),3.35)*bell(y-221,10)
  const bow=bell(x-7,4.8)
  const seam=232.5-1.02*bow-3.1*smooth(11,23,x)
  const l=y-seam
  z+=smooth(22,12,x)*(2.96*bell(l+3.3+.71*bow,3.6)-1.5*bell(l,1.06))
  z+=smooth(18.5,11,x)*4.52*bell(l-3.38-.19*bow,3.28)
  z-=2.3*bell(x-20,3.2)*bell(y-230,2.4)
  shade-=.48*smooth(23,16,x)*bell(l,1.1)+.12*smooth(20,15,x)*bell(l+1,5.2)
  z-=1.05*bell(x-16.1,2.5)*bell(y-235,3.65)
  z-=2.75*bell(x,15)*bell(y-239.5,2.25)
  z+=10.4*bell(x,23)*bell(y-247,9.8)
  z-=1.65*bell(x-21-.37*(y-234),2.6)*bell(y-240,6)
  return [base+z*smooth(61,54,x)*smooth(270,260,y),shade]
}

export function head(g,bronze){
  // Concentrate samples around the eye and lip folds, keep the back coarse.
  const rows=[]
  for(let y=100;y<270;y+=y<156?1.25:y<245?.4:.75)rows.push({y,...section(y)})
  rows.push({y:270,...section(270)})
  g.grid(344,rows.length-1,(u,v,i,j)=>{
    const row=rows[j],t=2*u-1
    const a=t*1.48+Math.sign(t)*(PI-1.48)*max(0,(abs(t)-.76)/.24)**2
    const [x,z]=skull(a,row)
    if(abs(a)>PI/2 || row.y<130)return [x,row.y,z]
    const [depth,shade]=face(abs(x),row.y,z)
    return [x,row.y,lerp(z,depth,smooth(PI/2,1.18,abs(a))),shade]
  },bronze,true,true)
  const urna=face(0,167,skull(0,section(167))[1])[0]
  g.ball(0,167,urna-.25,3.3,3.25,1.75,bronze,32,18)
  g.ball(0,167,urna+1.25,1.32,1.3,.8,0xfffae5,20,12)

  for(const d of [-1,1]){
    // Flared rim and a broad lobe that turns out at its lower end.
    g.grid(48,88,(u,v)=>{
      const a=TAU*u,y=164+v*101
      const c=curve(v,0,69,.14,65,.38,61,.65,58,.85,60,1,63)
      const radius=curve(v,0,.1,.08,9,.18,10,.4,8,.66,6.8,.9,7.6,1,7.6)
      const r=radius*sqrt(max(0,1-(max(0,v-.915)/.085)**2))
      const cavity=bell(sin(a)-.24,.52)*smooth(.25,.9,cos(a))*bell(y-188,21)
      return [d*(c+r*sin(a)),y,12+v*13+r*cos(a)*1.25-8*cavity,1-.28*cavity]
    },bronze,d>0,true)
    g.tube([[62*d,179,17],[71*d,168,18],[75*d,171,19],[73*d,186,21],[68*d,205,24],[64*d,230,25]],[.6,2.6,2.5,1.85,.1],bronze,46,12)
    g.tube([[66*d,182,17],[70*d,179,18],[70*d,188,19],[64*d,200,21],[63*d,212,24]],[.3,1.7,2,.35],bronze,32)
  }
  g.grid(88,64,(u,v)=>{
    const a=TAU*u,y=225+v*95
    const r=curve(y,225,41,257,43,267,45.5,280,47,292,52,320,76)-1.45*bell(y-272,2)-1.28*bell(y-282,2.2)
    return [sin(a)*r,y,cos(a)*r*1.1+2]
  },bronze,true,true)
  curls(g,bronze)
}

function curls(g,bronze){
  // Smooth crown above the first band. Its apex fixes the model height.
  g.ball(0,107.5635,3,36,23,37,bronze,80,40)
  const counts=[24,29,33,36,38,40,42,42,42,42,42,42]
  for(let j=0;j<counts.length;j++){
    const y=102+8.65*j, row=section(y), n=counts[j]
    const tilt=lerp(.44,0,smooth(0,6,j)),up=sin(tilt),out=cos(tilt)
    for(let i=0;i<n;i++){
      const a=TAU*((i+.5*(j%2))/n-.5)
      // Leave the forehead exposed while continuing the curls over the ears.
      if(j>5 && abs(a)<1.09+.02*(j-6))continue
      const [x,z]=skull(a,row)
      const size=lerp(5.05,5.58,smooth(0,5,j))
      const segments=abs(a)>PI/2?12:16
      g.grid(segments,segments-1,(u,v)=>{
        const b=TAU*u+PI/2
        const spiral=sin(TAU*v*2.45-b)*smooth(0,.27,v)
        const r=size*sin(v*1.87)*(1+.128*spiral)
        const h=8.85-11.55*v**1.27+1.1*spiral
        const side=r*sin(b),down=r*cos(b)
        const radial=out*h+up*down
        return [x+radial*sin(a)+side*cos(a),y+down*out-up*h,z+radial*cos(a)-side*sin(a),.95+.145*spiral]
      },0xe7d5ba,false,true)
    }
  }
}
