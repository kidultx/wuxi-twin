// Sculpt in a front elevation with positive z towards the staircase. World units are metres.
import {Form,PI,TAU,sin,cos,sqrt,abs,pow,max,min,smooth,bell,clamp,lerp,spline,curve,atan2,hypot,color,V} from './mesh.js'
const bronze=0xfff3dc, edge=0xfff9df, dark=0x664731
const sx=.083, sy=79/911
const xyz=(x,y,z)=>[x*sx,101.5-(y-84.5635)*sy,z*sx]
export function sculpture(){
  const g=new Form(xyz)
  head(g)
  robe(g)
  sleeves(g)
  hands(g)
  feet(g)
  return g.end()
}
function head(g){
  const r=(y)=>curve(y,93,1,106,39,123,56,141,64,166,66,197,65,222,61,239,55,254,44,266,28,272,1)
  const rz=(y)=>curve(y,93,2,110,54,135,69,165,70,205,68,232,62,250,52,264,36,272,2)
  const center=y=>curve(y,93,2,150,1,200,9,240,16,258,20,272,29)
  const relief=(X,y)=>{
    const x=abs(X),dx=x-31,eye=177+.0019*dx*dx+.074*dx,arc=158+.015*dx*dx+.074*dx
    let z=3.5*bell(dx,22)*bell(y-207,19)-3.1*bell(dx,26)*bell(y-175,14)
    z+=4*bell(dx,22)*bell(y-arc+1,5)-2*bell(dx,23)*bell(y-arc-4,3)
    z+=(6*bell(y-eye+5,5.5)-3.5*bell(y-eye,1.5)+2.3*bell(y-eye-4,3.5))*bell(dx,17)
    z+=12*bell(x,7.7)*bell(y-190,25)+14.5*bell(x,9.6)*bell(y-201,7.1)
    z+=9*bell(x-10,5.4)*bell(y-204,5)-4*bell(x-8,3)*bell(y-207,1.8)
    z+=3.4*bell(x,16)*bell(y-213,11)-1.1*bell(x,2)*bell(y-214,5)
    z-=2*bell(x-16-.57*(y-211),2.8)*bell(y-217,10)
    const line=225.8-.0085*x*x
    z+=7*bell(x,23)*bell(y-225,14)
    z+=smooth(23,12,x)*(3.1*bell(y-line+3.6+.85*bell(x-5,3),2.7)+4.6*bell(y-line-4.3,3.1)-2.1*bell(y-line,1.4))
    z-=2*bell(x-21,2.5)*bell(y-222,3)+2*bell(x,18)*bell(y-236,4)
    z+=7*bell(x,24)*bell(y-249,13)
    return z
  }
  function front(x,y){
    return center(y)+rz(y)*pow(max(0,1-(abs(x)/r(y))**2.42),1/2.42)+relief(x,y)
  }
  g.grid(208,158,(u,v)=>{
    let a=TAU*(u-.5), y=lerp(94,272,v), x=r(y)*sin(a)
    let z=cos(a)>0?front(x,y):center(y)+rz(y)*cos(a)
    let shade=1
    if(cos(a)>.38){
      let dx=abs(x)-31
      shade-=.48*bell(y-177-.0019*dx*dx-.074*dx,1.4)*bell(dx,17)
      shade-=.54*bell(y-225.8+.0085*x*x,1.3)*smooth(23,16,abs(x))
      shade-=.5*bell(abs(x)-8,3.8)*bell(y-207,1.75)
    }
    return [x,y,z,shade]
  },bronze,false,true)
  for(const d of [-1,1]){
    // Fine cast brow ridges and half-closed eyelids.
    for(let j=0;j<3;j++){
      const pts=[]
      for(let i=0;i<=26;i++){
        let u=i/26,x=lerp(j?12:7,j?51:56,u),h=x-31
        let y=j===0?158+.015*h*h+.074*h:177+.0019*h*h+.074*h+(j===1?0:2.85*sin(u*PI))
        pts.push([d*x,y,front(x,y)+(j===1?.95:.18)])
      }
      g.tube(pts,j===0?[.23,1.4,1.62,1.1,.05]:[.08,.7,.85,.75,.04],j===2?bronze:j===1?0x4b372e:0x896240,42,8)
    }
    // Long lobes with a continuous helical rim.
    g.grid(40,60,(u,v)=>{
      let a=TAU*u,y=172+v*108,c=spline(v,62,69,65,61,63,67)
      let e=curve(v,0,.1,.12,11,.29,12,.52,9,.73,7.5,.93,7,1,.4)
      e=v>.89?7*sqrt(max(0,1-((v-.89)/.11)**2)):e
      return [d*(c+e*sin(a)),y,12+e*cos(a)+v*17-5*bell(a-PI*2,.65)*bell(y-205,24)]
    },bronze,d<0,true)
    g.tube([[60*d,188,20],[71*d,179,24],[79*d,185,24],[76*d,204,25],[70*d,219,28],[65*d,239,31]],[1.1,3.5,3,2,.25],edge,32)
    g.tube([[67*d,194,24],[72*d,192,25],[70*d,201,26],[65*d,206,24],[66*d,216,28]],[1,2.5,1.5,.5],bronze)
  }
  g.ball(0,144,front(0,144),3.55,3.55,2.3,0xffffef)
  let smile=[]
  for(let i=-20;i<=20;i++){let y=225.8-.0085*i*i;smile.push([i,y,front(i,y)+.7])}
  g.tube(smile,[.02,.57,.66,.57,.02],0x795644,48,7)
  g.grid(72,48,(u,v)=>{
    const a=TAU*u,y=225+v*95,r=curve(y,225,41,257,43,267,45.5,280,47,292,52,320,76)-1.45*bell(y-272,2)-1.28*bell(y-282,2.2)
    return [sin(a)*r,y,cos(a)*r*1.1+2]
  },bronze,false,true)
  // Rounded curls arranged in staggered bands around the whole head.
  const hair=0x846a58
  const cap=(a,t)=>{
    let radius=curve(t,0,0,.09,24,.19,34,.29,35,.37,46,.56,58,.76,65,1,66)
    let y=curve(t,0,93,.13,95,.27,102,.38,106,.62,115,.84,124,1,132)
    let drop=(1-cos(a))*34*t**1.7+11*smooth(1.02,1.5,abs(atan2(sin(a),cos(a))))*t**2
    let edgeR=max(radius,r(y+drop)+1)
    radius=lerp(radius,edgeR,smooth(.03,.65,1-cos(a)))
    return [radius*sin(a),y+drop,1+cos(a)*radius*1.082+drop*.057]
  }
  g.grid(72,30,(u,v)=>cap(TAU*u,v),0x674f40,false,true)
  for(let j=0;j<10;j++){
    let t=(j+.3)/9.3
    const count=[5,14,19,23,27,30,33,36,37,37][j]
    for(let i=0;i<count;i++){
      let a=TAU*(i+j*.5)/count,[x,y,z]=cap(a,t)
      let s=lerp(5.25,6.25,t),ny=-cos(min(t*1.65,PI/2)),nx=sin(a)*sqrt(1-ny*ny),nz=cos(a)*sqrt(1-ny*ny)
      g.grid(10,7,(u,v)=>{
        let b=u*TAU,p=(v-.5)*PI,l=s*(1+.085*sin(p*12+b)),rad=cos(p)*l
        return [x+rad*sin(b)+nx*2.4,y+sin(p)*l*1.1+ny*2.4,z+rad*cos(b)+nz*2.4,1+.16*sin(p*12+b)]
      },hair,false,true)
    }
  }
  // Temple curls continue down from the hairline.
  for(let d of [-1,1])for(let j=0;j<4;j++)for(let i=0;i<3;i++){
    let a=d*(1.18+i*.145+j*.025),[x,y,z]=cap(a,1)
    g.ball(x*1.004,y+10+j*9,z,5,5.4,5,hair,10,7)
  }
}
function feet(g){
  for(let d of [-1,1]){
    g.ball(d*61,975,33,36,19,73,bronze,32,18)
    for(let i=0;i<5;i++){
      const x=(40+i*12)*d,y=985+i*.5,z=106-i*2-i*i*.47,r=8.2-i*.8
      g.ball(x,y,z,r,r,13-i*.6,bronze,18,12)
      g.ball(x,y-r*.93,z+3.5,r*.68,.72,r*.82,edge,14,8)
    }
  }
}
function robe(g){
  // The inner robe flares across the feet. The mantle has an asymmetric, scalloped hem.
  g.grid(176,58,(u,v)=>{
    const a=TAU*(u-.5),x=sin(a),z=cos(a),d=sin(13*a+.47*sin(5*a)+v)*4+3*cos(22*a+v*2)+2.5*cos(9*a+3*v)
    let r=116+12*v+19*v**4+(d+6*bell(abs(a)-.52,.22))*(.6+.67*v)
    return [r*x,lerp(541,985-14*bell(abs(a)-.43,.4)+4*sin(9*a),v),(.56*r+d+9*v)*z,.93+.009*d]
  },bronze,false,true)
  const gown=(a,v)=>{
    let f=smooth(.2,.93,cos(a)),x=sin(a),z=cos(a)
    let hem=793+64*smooth(-.38,.18,a)*(1-smooth(1.4,2.5,a))+13*sin(3*a+.2)+8*sin(9*a)+4*sin(17*a)
    hem-=58*bell(a+.77,.57)
    const y=lerp(424,hem,v),r=119+24*v+5*v*v
    const k=a-.075-.058*v+.018*sin(5*v)
    let delta=(sin(16*k+v*2)*5.5+cos(28*k-v)*2.2+cos(9*a+v*3)*4+sin(22*k+v*4)*2.7)*(1-.92*bell(k,.53))
    let deep=0
    for(let j=0;j<5;j++){
      let w=12+3.4*j,off=k+.02*j
      let b=(y-[539,581,618,689,755][j]+(76+14*j)*(off/.56)**2+4*sin(12*off+1.2*j))/w
      deep+=(bell(b-.3,.92)-bell(b+1,.74)*.68)*smooth(.63,.10,abs(off))*(6+.7*j)
    }
    let pleat=delta*(1+v*.7)+deep*f+v**5*3.7*sin(25*a)
    let rr=r+pleat+7*bell(k+.75,.18)
    return [rr*x,y,z*(r*.63+23+pleat)+2,.98+pleat*.006]
  }
  g.grid(222,105,(u,v)=>gown(TAU*(u-.5),v),bronze,false,true)
  g.grid(222,3,(u,v)=>{
    let a=TAU*(u-.5),[x,y,z]=gown(a,1)
    return [x*(1-v*.13),y+.9*sin(v*PI)-5*v,z*(1-v*.13),1-v*.55]
  },edge,false,true)
  const torso=(a,y)=>{
    let r=curve(y,280,44,289,76,301,126,319,144,368,142,424,136,465,124,493,115)
    let rz=curve(y,280,46,290,55,315,80,340,93,390,99,435,106,490,103)
    const x=sin(a)*r,f=cos(a)
    let z=rz*f+smooth(0,.8,f)*(bell(abs(x)-42,38)*bell(y-344,29)*9-3*bell(y-365+.005*x*x,4)*bell(abs(x)-43,31))
    return [x,y,z]
  }
  g.grid(124,72,(u,v)=>torso(TAU*u,280+211*v),bronze,false,true)
  function chest(x,y){
    const rx=torso(PI*.5,y)[0]
    return torso(Math.asin(clamp(x/rx,-1,1)),y)[2]
  }
  // Chest emblem, set just above the bronze surface.
  for(let i=0;i<4;i++){
    let a=i*PI/2
    const at=(x,y)=>{const X=x*cos(a)-y*sin(a),Y=329+x*sin(a)+y*cos(a);return [X,Y,chest(X,Y)+1]}
    g.tube([at(0,0),at(5,0),at(10,0)],1.55,edge,10,8)
    g.tube([at(10,0),at(10,-5),at(10,-10)],1.55,edge,10,8)
  }
  // Back and shoulder fabric.
  g.grid(122,64,(u,v)=>{
    let a=lerp(.76,TAU-.82,u),y=lerp(291+12*abs(sin(a)),483+18*sin(4*a),v)
    let [x,_,z]=torso(a,y),d=8+2.4*sin(a*19+v*3)+4*sin(12*a)*v
    return [x+d*sin(a),y+v*18,z+(d+v*7)*cos(a)]
  },bronze)
  const mantle=(t,h)=>{
    let x=spline(t,57,52,34,3,-36,-87,-119),y=spline(t,284,339,379,391,404,416,422)
    x+=h*spline(t,18,23,24,12,3,0,0)
    y+=h*spline(t,3,8,17,24,25,26,24)
    return [x,y,chest(x,y)+4+4*h+1.8*(bell(h,.08)+bell(h-1,.08))]
  }
  g.grid(84,12,mantle,edge,true)
  const brocade=(p,count)=>{
    for(let j=0;j<count;j++){
      const band=[]
      for(let i=0;i<23;i++){
        const a=i/22,b=a*PI*2.35
        let [x,y,z]=p((j+.51+cos(b)*.5*(1-.75*a))/count,.5+sin(b)*.39*(1-.75*a))
        band.push([x,y,z+.3])
      }
      g.tube(band,[.25,.93,.95,.68,.1],edge,21,5)
    }
    for(let f of [0,.1,.91,1]){
      const pts=Array.from({length:45},(_,i)=>p(i/44,f).slice(0,3))
      g.tube(pts,1.1,edge,70,6)
    }
  }
  brocade(mantle,11)
  const outer=(u,v)=>{
    let x=spline(u,67,68,54,20,-16,-52,-87,-112)+v*spline(u,49,46,61,72,65,40,8,0)
    let y=spline(u,286,349,399,420,428,431,430,423)+v*spline(u,8,7,29,49,49,39,22,20)
    let d=sin(v*PI*6+.27*sin(u*8))*(3.5+u*2)+5*bell(v-.85,.08)
    return [x,y,chest(x,y)+10-15*bell(u,.07)+smooth(290,450,y)*8+d,1+d*.016]
  }
  g.grid(86,44,outer,bronze,true)
  for(let v of [0,.34,.67,1]){
    g.tube(Array.from({length:52},(_,i)=>outer(i/51,v).slice(0,3)),1.1,edge,52,8)
  }
  const stole=(u,v)=>{
    let y=lerp(285,446,u)+v*7,x=spline(u,-54,-65,-69,-68,-68.5)-v*48
    return [x,y,chest(x,y)+13-21*bell(u,.08)+5*cos(v*9)+u*9]
  }
  g.grid(46,18,stole,bronze,true)
  brocade((u,v)=>stole(u,v*.47),7)
}
function sleeves(g){
  // Heavy hanging cloth below the arms, with an inner return at the edges.
  for(const d of [-1,1]){
    const flap=(a,v)=>{
      let x=spline(v,105,140,153,160,167,162,151)
      let w=spline(v,14,43,47,42,39,38,33)
      let wave=sin(a*7+v*5)*5+cos(3*a-v*5)*6+sin(a*9-3*v)*2
      let y=lerp(296,817+21*cos(3*a+2)+9*sin(a*6)-28*cos(a),v)
      return [d*(x+sin(a)*(w+wave)),y,cos(a)*(w*1.27+14+wave)-4+14*sin(8*v+a),1+wave*.012]
    }
    g.grid(76,70,(u,v)=>flap(TAU*u,v),bronze,d<0,true)
    g.grid(76,12,(u,v)=>{
      let [x,y,z]=flap(TAU*u,1-.22*v)
      return [lerp(x,154*d,v*.72),y+2,z*(1-.7*v),.77-.45*v]
    },bronze,d>0,true)
  }
  // Lowered anatomical left arm.
  g.grid(86,88,(u,v)=>{
    let a=TAU*u,y=lerp(312,599,v)+12*sin(a)*v
    let z=spline(v,3,7,15,21,44,81,116)
    let x=spline(v,117,139,147,151,158,162,163)
    let r=spline(v,15,41,46,43,40,39,36),k=v+.042*sin(a+v*6)
    let folds=sin(k*TAU*6)*2+3*cos(a*6+v*7)*(1-v)
    for(let j of [.36,.51,.66,.78,.83,.89,.945,.996]){
      const w=k-j
      folds+=4.8*bell(w,.015)-3.7*bell(w+.017,.01)
    }
    return [x+sin(a)*(r+folds),y-24*v*v*cos(a),z+cos(a)*(r+folds),1+.015*folds]
  },bronze,false,true)
  // Shoulder folds continue across the arm line before turning under the hem.
  for(const d of [-1,1]){
    const cap=(a,v)=>{
      let m=sin(a),n=cos(a),layer=v*sin(6*a+.3)+.48*v*sin(10*a-.7)
      let w=curve(v,0,.5,.12,35,.36,61,.61,66,1,68)+layer*5.3
      let x=d*(spline(v,70,107,126,133,137)+m*w)
      let y=lerp(284+5*m,393+25*m+11*layer,v)+14*m*bell(v-.43,.42)
      let z=n*(curve(v,0,1,.16,46,.38,74,.65,88,1,96)+layer*9)+v*4
      return [x,y,z,1+.06*layer]
    }
    g.grid(80,48,(u,v)=>cap(u*TAU,v),bronze,d<0,true)
    g.grid(80,7,(u,v)=>{
      const [x,y,z]=cap(TAU*u,1)
      return [lerp(x,135*d,v*.18),y-5*v+2*sin(v*PI),z*(1-.19*v),1-v*.46]
    },bronze,d<0,true)
  }
  // Raised right forearm and its folded, open cuff.
  g.tube([[-130,324,1],[-165,461,29],[-163,470,83],[-160,419,125],[-159,369,148]], [24,34,33,29,24],bronze,52,30)
  // Sleeves dip at the outer edge of the cuff, then return around the wrist.
  const cuff=(a,v)=>{
    const u=sin(a),w=cos(a)
    let groove=sin(a*5+v*3)+.54*cos(a*8+v*5)
    const r=(spline(v,28,44,47,51,49,46,40)+groove*(1+5.6*v))
    const h=v+.052*sin(2*a-2*v)
    let folds=-5*bell(h-.16,.046)+5*bell(h-.22,.049)-4*bell(h-.35,.05)+3*bell(h-.41,.045)
    return [-161+(r+folds)*u,
        lerp(369+8*u+3*sin(a*3),561+26*sin(a*3)-29*w+12*sin(a*5),v),
        spline(v,147,129,108,85,57)+(r+folds+9*v)*w,
        1+.024*folds]
  }
  g.grid(80,69,(u,v)=>cuff(u*TAU,v),bronze,false,true)
  g.grid(80,12,(u,v)=>{
    const [x,y,z]=cuff(u*TAU,0)
    return [lerp(x,-160,.32*v),y+v*10-3*sin(v*PI),lerp(z,147,.32*v),1.07-.46*v]
  },edge,true,true)
  g.grid(56,46,(u,v)=>{
    let f=spline(v,1,1.2,1.04,.99,.89,1.03,1.1)
    return [-162+f*(39*cos(u*PI)+8*sin(u*4*PI)),lerp(472+5*sin(u*PI),762+41*cos(u*3*PI),v),lerp(91+13*cos(4*PI*u),42+16*cos(u*PI),v)+11*sin(u*5*PI+v*2)]
  },bronze,true)
}
function hands(g){
  for(const high of [true,false]){
    let d=high?-1:1,x0=high?-159:165,y0=high?329:622,z0=high?154:139
    function p(x,y,z){return [x0+x+(high?.031:.08)*y,y0+d*y,z0+z+y*(high?.058:.25)]}
    const n=high
    g.grid(60,36,(u,v)=>{
      const a=TAU*u,h=lerp(-61,36,v),w=spline(v,19,23,24,31,34,34,33,29,2)
      const r=spline(v,19,21,20,20,16.5,14,11,8,1)
      return p(w*sin(a),h,r*cos(a)+2.4*bell(sin(a)-.52,.42)*bell(h+8,20))
    },bronze,!n,true)
    // Finger joints and softly rounded tips.
    for(let j=0;j<4;j++){
      const x=-24.5+j*16,L=(high?[49,61,67,60]:[48,54,58,56])[j],w=[6.7,7.1,7.5,7.15][j]
      g.grid(24,48,(u,v)=>{
        const a=TAU*u,t=26+L*v
        const r=w*spline(v,1.1,1.09,1,1,.98,.975,.947,.915,.9)
        const round=v>.86?w*.915*sqrt(max(0,1-((v-.86)/.14)**2)):r
        const rad=round
          *(1-.115*bell(v-.47,.02)-.092*bell(v-.735,.017))
        return [...p(x+sin(a)*rad+(j-1.45)*v**1.6*1.95,t,rad*cos(a)-1+3*v**3),1-.21*bell(v-.47,.017)-.15*bell(v-.735,.015)]
      },bronze,!n,true)
      g.ball(...p(x+(j-1.45)*1.68,26+L-8,-4.4),w*.69,6,1.8,edge,14,9)
    }
    let thumb=(high?[[17,-14,3],[28,1,6],[36,14,8],[39,30,12],[38,48,15],[39,54,16]]:[[19,-16,0],[29,-8,6],[36,2,9],[40,14,14],[46,27,18],[48,32,19]]).map(v=>p(...v))
    g.tube(thumb,[14,13,11,10,9,9,8,6],bronze,38,18)
    g.ball(...thumb.at(-1),6.25,6.25,6.25,bronze,20,16)
    for(let r of [2.6,10.9,12.8]){
      let pts=Array.from({length:39},(_,i)=>{let a=TAU*i/38;return p(r*sin(a),r*cos(a)+1,17.3-2.1*sin(a)**2-r*.087*cos(a))})
      g.tube(pts,.66,r===10.9?0xbe9258:edge,40,6)
    }
    for(let j=0;j<12;j++){
      let a=j*TAU/12
      g.tube([p(2.5*sin(a),2.5*cos(a)+1,17.4),p(11*sin(a),11*cos(a)+1,17.4-2.1*sin(a)**2-.9*cos(a))],.59,edge,3,6)
    }
  }
}
export function lotus(){
  const g=new Form()
  g.lathe([[.001,13.5],[18.6,13.5],[18.7,13.94],[18.3,14.1],[18.2,14.6],[19.32,15.9],[19.1,18.8],[17.5,20.6],[15,22.15],[14.2,22.5],[10,22.80],[.001,22.8]],0xdcb784,96)
  for(let j=0;j<4;j++)for(let k=0;k<22;k++){
    let a=(k+(j%2)*.5)*TAU/22,level=14+j*1.49,r=[18.55,18.85,17.53,15.28][j]
    const petal=(u,v)=>{
      let f=u*PI,b=v*PI,w=sin(b)**.49*1.04,dy=sin(f)**.7
      let angle=a+.151*cos(f)*w,bulge=w*(.55+1.9*dy)
      let rr=r+bulge+v*.46+.18*bell(v-.87,.04)*sin(f)-.115*bell(u-.5,.048)*w-.65*(1-v)**3
      return [sin(angle)*rr,level+v*4.1+v**6*dy*.46,cos(angle)*rr,.82+.16*v+.08*dy]
    }
    g.grid(20,16,petal,bronze,true)
    g.grid(20,8,(u,v)=>{let [x,y,z]=petal(u,v);return [x*.992,y,z*.992,.67]},bronze,false)
    for(let side of [0,1]){
      let points=Array.from({length:14},(_,i)=>petal(side,i/13).slice(0,3))
      g.tube(points,[.012,.088,.065,.064],edge,14,6)
    }
  }
  for(let j of [0,1,2]){
    let r=13.8+j*.25
    g.lathe([[r,22.34],[r+.12,22.41],[r,22.5]],edge,96)
  }
  return g.end()
}
