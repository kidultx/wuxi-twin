import {Form,PI,TAU,sin,cos,atan2,hypot,lerp} from './mesh.js'
const ivory=0xeee2cc,wall=0xcab79e,rail=0xf4e5cb,paving=0xc8b69e,shadow=0x5f4d3e,red=0x8e3c23,
      beam=0xa84728,tile=0x55565a,glaze=0xc68433,ebony=0x3e352e
const stepHeight=34.96/218
export function precinct(coreOnly=false){
  const g=new Form()
  function banister(x,z,X,Z,y,Y=y,spacing=2.48){
    const l=hypot(X-x,Z-z),n=Math.ceil(l/spacing),ang=atan2(Z-z,X-x)
    for(let k=0;k<=n;k++){
      const fraction=k/n,h=lerp(y,Y,fraction),r=lerp(x,X,fraction),s=lerp(z,Z,fraction)
      g.box(r,h+.56,s,.254,1.15,.254,rail,-ang)
      g.box(r,h+1.12,s,.33,.12,.33,ivory,-ang)
      if(k<n){
        let u=(k+.5)/n,r1=lerp(x,X,u),h1=lerp(y,Y,u),s1=lerp(z,Z,u)
        if(y===Y){
          g.box(r1,h1+.24,s1,l/n,.39,.19,wall,-ang)
          g.box(r1,h1+.9,s1,l/n,.17,.2,ivory,-ang)
        }else for(let height of [.18,.87]){
          g.tube([[r,h+height,s],[lerp(x,X,(k+1)/n),lerp(y,Y,(k+1)/n)+height,lerp(z,Z,(k+1)/n)]],height>.4?.105:.165,rail,1,6)
        }
      }
    }
  }
  function terrace(radius,y,top,n=8,guard=true){
    const a=PI/n
    const R=radius/cos(a)
    g.lathe([[R,y,.84],[R,top-.64,.97],[R+.21,top-.5],[R+.21,top-.21],[R+.55,top-.17],[R+.55,top],[.01,top]],ivory,n,0,0,a)
    for(let i=0;i<n;i++){
      let ang=i*2*a
      const X=(d,b)=>sin(ang)*(radius+d)+cos(ang)*b,Z=(d,b)=>cos(ang)*(radius+d)-sin(ang)*b
      const half=R*sin(a)
      for(let [d,h,e,c] of [[.22,.15,.34,wall],[.11,-.77,.16,shadow],[.26,-.97,.22,wall],[.16,-1.2,.1,wall]]){
        g.box(X(d/2,0),h>0?y+h:top+h,Z(d/2,0),2*half,e,d+.15,c,ang)
      }
      if(guard && !(i%2===0&&top===4.8))banister(X(0,-half),Z(0,-half),X(0,half),Z(0,half),top)
      if(guard&&i%2===0&&top===4.8)for(let s of [-1,1])banister(X(0,4.2*s),Z(0,4.2*s),X(0,half*s),Z(0,half*s),top)
      if(!guard)continue
      for(let j=-2;j<=2;j++){
        let p=j*half*.378,b=top-y
        g.box(X(.03,p),y+b*.47,Z(.03,p),1.97,b*.5,.2,wall,ang)
        g.box(X(.17,p),y+b*.45,Z(.17,p),1.51,b*.42,.16,ebony,ang)
        g.box(X(.24,p),y+b*.685,Z(.24,p),1.92,.21,.36,ivory,ang)
        g.box(X(.27,p),y+b*.19,Z(.27,p),2,.15,.32,ivory,ang)
        g.box(X(.24,p),y+b*.44,Z(.24,p),.09,b*.44,.12,0x927053,ang)
        g.box(X(.17,p+1.35),y+b*.44,Z(.17,p+1.35),.31,b*.66,.33,ivory,ang)
      }
    }
  }
  // Main lookout, three successive stone galleries and four approach stairs.
  if(!coreOnly)terrace(56.6,-16,0,8,false)
  terrace(36.3,0,4.8)
  terrace(31.85,4.8,9.3)
  terrace(27.75,9.3,13.5)
  for(let i=0;i<8;i++){
    let a=i*PI/4
    if(!coreOnly&&i!==0&&i!==4)banister(60.7*sin(a-PI/8),60.7*cos(a-PI/8),60.7*sin(a+PI/8),60.7*cos(a+PI/8),0)
    if(i%2===0){
      for(let k=0;k<28;k++){
        let z=36.4+k*.37,h=4.8*(28-k)/28
        g.box(z*sin(a),h*.5,z*cos(a),8.4,h,.38,ivory,a)
      }
      for(let d of [-1,1]){
        banister(36.4*sin(a)+4.18*d*cos(a),36.4*cos(a)-4.18*d*sin(a),46.5*sin(a)+4.18*d*cos(a),46.5*cos(a)-4.18*d*sin(a),4.8,0)
      }
    }
  }
  if(coreOnly){
    g.lathe([[.001,0],[36.3/cos(PI/8),0]],wall,8,0,0,PI/8)
    return g.end()
  }
  g.box(0,-2,56.9,39,4,2.25,ivory)
  // Stair runs with landings, a carved central strip and white stone balustrades.
  let count=0
  for(let j=0;j<9;j++){
    const n=j<7?24:25
    let z=58+j*(105/9),y=-count*stepHeight
    const stepDepth=9.53/n
    for(let k=0;k<n;k++){
      let h=-stepHeight*count
      g.box(0,h-.54,z+k*stepDepth+stepDepth/2,35,1.08,stepDepth+.012,k%2===0?0xd6c6b0:0xdbcdb8)
      count++
    }
    let b=-stepHeight*count
    g.box(0,b-.7,z+10.6,35,1.4,2.15,paving)
    g.grid(16,25,(u,v)=>[(u-.5)*3.12,lerp(y,b,v)+.22+.063*cos(u*21+sin(15*v))*sin(v*15),z+v*9.53],wall,true)
    for(let x of [-17.28,-1.68,1.68,17.28]){
      banister(x,z,x,z+9.53,y,b,2.02)
      g.box(x,b+.12,z+10.58,.38,.34,2.12,wall)
    }
    for(let d of [-1,1]){
      g.box(18.5*d,y-5.45,z+5.8,1.9,5.8,11.69,0x425430)
      if(j%2===0)lamp(g,d*18.45,y-.4,z+2)
    }
  }
  g.box(0,-39.5,183,92,9,40,paving)
  for(let d of [-1,1]){
    for(let k=0;k<4;k++)lamp(g,d*(21+k*7),0,45-k*6)
    for(let k=0;k<4;k++)lamp(g,d*20,-35,165+k*7)
  }
  censer(g,0,0,50.5,1.08)
  return g.end()
}
function lamp(g,x,y,z){
  const metal=0x45382c
  g.lathe([[.46,y],[.45,y+.37],[.22,y+.58],[.122,y+3.94],[.39,y+4.1],[.35,y+4.25],[.1,y+4.46]],metal,8,x,z)
  for(let i=-1;i<=1;i++){
    g.box(x+i*.35,y+4.03,z,.71,.112,.112,metal)
    g.ball(x+i*.67,y+(i?4.32:4.75),z,.31,.35,.31,0xfff2cf,8,5)
  }
}
function censer(g,x,y,z,h){
  const ring=[[1.61,0],[1.6,.36],[1.22,.51],[.93,.85],[1.69,1.13],[1.72,1.37],[.65,1.46],[.62,2.8],[1.51,2.83],[1.54,3.02],[.36,3.55],[.32,4.31],[1.06,4.33],[1,4.49],[.13,4.98],[.19,5.25],[.01,5.74]]
  g.lathe(ring.map(([r,b])=>[r*h,y+b*h]),0x473e34,10,x,z)
}
