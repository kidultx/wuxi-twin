export {precinct} from './precinct.js'
import {Form,PI,TAU,abs,sin,cos,sqrt,atan2,hypot,smooth,lerp,clamp,rand,V,color,max,min} from './mesh.js'
import demFile from '../assets/dem.bin'
const grid=new Int16Array(demFile.buffer,demFile.byteOffset,demFile.byteLength/2)
export function elevation(x,z){
  const u=clamp(400+(.8660254*x+.5*z)/30,0,799.999)
  const v=clamp(400+(-.5*x+.8660254*z)/30,0,799.999)
  const i=(u|0)+801*(v|0),f=u%1,k=v%1
  return lerp(lerp(grid[i],grid[i+1],f),lerp(grid[i+801],grid[i+802],f),k)
}
const centerHeight=z=>z<58?-.6:z<163?-1-(z-58)*.332:z<326?-36.2-(z-163)*.043:z<525?-43.2-(z-326)*.049:-53-(z-525)*.007
export function hill(x,z){
  let h=elevation(x,z)-66
  let r=hypot(x,z)
  const variance=1.95*sin(x*.052)*sin(z*.078)+1.15*cos(x*.125+z*.02)+.45*sin(z*.42+x*.23)
  h+=variance*smooth(-63,-21,h)
  if(z>=-110&&z<=940&&abs(x)<149){
    const edge=smooth(63,87,r),k=smooth(76,114,abs(x))
    h=lerp(-.82,h,edge)
    if(z>54){
      let band=z<162?smooth(23,58,abs(x)):k
      h=lerp(centerHeight(z),h,1-(1-band)*smooth(53,66,z)*smooth(940,816,z))
    }
  }
  return max(h,-66)
}
export function terrain(){
  const g=new Form()
  g.grid(356,260,(u,v,ix,j)=>{
    let a=u*TAU,r=j<=96?j*2.1:201.6*Math.pow(57.5,(j-96)/164)
    let x=r*sin(a),z=r*cos(a)
    const y=hill(x,z)
    return [x,y,z,1-.33*smooth(25,12,abs(x))*smooth(216,161,z)*smooth(10,40,z)]
  },0xffffff,true,true)
  return g.end()
}

const ivory=0xeee2cc,wall=0xcab79e,rail=0xf4e5cb,paving=0xc8b69e,shadow=0x5f4d3e,red=0x8e3c23,
      beam=0xa84728,tile=0x55565a,glaze=0xc68433,ebony=0x3e352e
function roof(g,x,y,z,w,d,h,c,short=false){
  for(let i=0;i<4;i++){
    let a=i*PI/2,s=sin(a),b=cos(a),ridge=max(0,(w-d)*.5)*.83
    const point=(u,v)=>{
      let l=(u-.5)*(i%2?d:w),depth=(i%2?w:d)/2
      let spread=lerp(l,(u-.5)*(i%2?0:ridge*2),v)
      let dep=lerp(depth,i%2?ridge:0,v)
      let pos=powAbs(2*u-1,5)
      return [x+b*spread+s*dep,y+h*(.6*v+.4*v*v+.28*pos*(1-v)**3),z+b*dep-s*spread,.82+.18*(1-v)+.038*cos(100*u)]
    }
    g.grid(short?6:18,short?2:6,point,c,true)
    if(!short){
      g.tube(Array.from({length:8},(_,k)=>point(0,k/7).slice(0,3)),.31,0xd69942,8,5)
      g.tube(Array.from({length:18},(_,k)=>point(k/17,0).slice(0,3)),.18,0x68432a,18,5)
    }
  }
  if(!short)g.box(x,y+h,z,max(.5,(w-d)*.84),.68,.75,0xcd954e)
}
const powAbs=(x,n)=>Math.pow(abs(x),n)
function pavilion(g,x,y,z,w,d,h,c=glaze,short=false){
  g.box(x,y+.52,z,w+1,1.23,d+1,wall)
  g.box(x,y+h*.45,z,w*.76,h*.82,d*.79,red)
  g.box(x,y+h*.83,z,w*.92,h*.15,d*.91,beam)
  if(!short)for(let side of [-1,1]){
    for(let k=-3;k<=3;k++)g.box(x+k*w*.143,y+h*.5,z+side*d*.436,.58,h,.59,0xbb4824)
    g.box(x,y+h*.47,z+d*.399*side,w*.68,h*.44,.16,0x50301c)
  }
  roof(g,x,y+h*.87,z,w+4,d+4,h*.48,c,short)
  if(!short)roof(g,x,y+h*1.25,z,w*.88,d*.84,h*.63,c)
}
export function temple(){
  const g=new Form(),rng=rand(12)
  for(let [z,y,w,d,h] of [[212,-37.2,36,21,12],[268,-39.2,47,25,17],[324,-41,35,21,12],[376,-44.4,27,16,9]]){
    g.box(0,y-2.3,z,133,4.6,57,0xb39d86)
    g.box(0,y-.1,z,12,.3,56.8,0xd4c4aa)
    for(let s of [-1,1])for(let k=-2;k<=2;k++){
      g.box(31*s,y+.15,z+k*11,4,.55,9,0x405632)
      g.box(63*s,y+.1,z+k*11,7,.6,9,0x486046)
    }
    pavilion(g,0,y,z,w,d,h)
    for(let side of [-1,1]){
      pavilion(g,side*47,y,z,23,19,8,tile,true)
      pavilion(g,side*57,y,z+19,16,14,6,tile,true)
      g.box(side*35,y+.6,z,1.9,3.6,57,0xe9ab4b)
      g.box(side*35,y+2.4,z,3.6,1,57,tile)
    }
  }
  // Release pond and three bridges.
  g.box(0,-47.8,429,156,4,48,0x4d8682)
  for(let x of [-19,0,19])for(let j=-10;j<=10;j++){
    const y=-45.8+3.2*cos(j*PI/20)
    g.box(x,y,429+j*2.4,9,1.3,2.6,ivory)
    for(let side of [-1,1])g.box(x+side*4.3,y+.9,429+j*2.4,.27,1.4,2.58,rail)
  }
  g.box(0,-55,548,58,8,187,paving)
  g.box(0,-57,694,112,6,204,paving)
  g.lathe([[58,-59],[58,-52],[40,-51.9],[40,-50],[36,-50],[36,-50.4],[.1,-50.4]],wall,42,5,692)
  g.lathe([[19,-50],[15,-46],[8,-45],[3.3,-34],[8,-29],[1,-25]],0xbd8349,16,5,692)
  for(let side of [-1,1])for(let k=0;k<7;k++){
    let x=side*(44+rng()*35),z=492+k*48
    pavilion(g,x,hill(x,z),z,23,15,8,glaze,true)
  }
  // Distant Brahma Palace, shown in outline on the eastern hillside.
  const X=403,Z=411,Y=hill(X,Z)
  g.box(X,Y+6,Z,166,29,101,wall)
  for(let k=-2;k<=2;k++){
    const x=X+32*k
    g.box(x,Y+20,Z,30,22,78,0xd6b78a)
    const h=Y+36-abs(k)*2.6
    g.lathe([[19,Y+28],[19,h],[15,h+1],[15,h+5],[17,h+6],[13,h+7],[11.5,h+13],[12.6,h+14],[10,h+15],[9,h+18],[8,h+20],[4,h+23],[2,h+26],[3,h+27],[.15,h+35]],0xe0ac4b,16,x,Z)
    for(let j of [-1,1]){
      g.box(x,Y+12,Z+j*51,29,18,4,0xd5be97)
      g.box(x,Y+21,Z+j*51,32,1.2,5,0x9a6641)
      for(let k=-2;k<=2;k++){
        g.box(x+k*5,Y+10,Z+j*53,2.5,13,1,0x493d35)
        g.box(x+k*5,Y+26,Z+j*39.2,2.2,6,.5,0x5a4a36)
      }
    }
  }
  // Low settlement massing on the Ma Shan plain.
  for(let i=0;i<750;i++){
    let x=(rng()-.5)*3600,z=870+rng()*1880,h=hill(x,z)
    if(h>-38||h< -64.4||abs(x)<52)continue
    let w=11+rng()*21,d=12+rng()*9,f=5+rng()*10
    g.box(x,h+f/2,z,w,f,d,0xe8dbca);g.box(x,h+f,z,w+2,2,d+2,tile)
  }
  return g.end()
}
