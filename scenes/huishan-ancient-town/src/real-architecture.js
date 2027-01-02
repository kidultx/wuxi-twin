// Scene-scale architectural reconstruction: most Huishan ancestral halls were
// described as plain Jiangnan hard-gable brick/timber buildings, with a smaller
// number of higher-ranking hip-and-gable halls. All dimensions below are estimates.
// Reference: https://huishan.yywxc.com/tpl/bgt/bgt_23.html
// The Fan memorial gate is represented as a white-walled, stone-framed doorway,
// not a detached ceremonial gate. The street archways are distinct timber/stone
// forms, informed by photographs; their carving is a stylized geometric relief.
import {roof} from '../../jichang-garden/src/architecture.js'

const PI=Math.PI
const dark=0x382f2d,beam=0x51413a,door=0x443b35,tile=0x42474b,lime=0xe3dfd4,granite=0x908c82,slab=0xaba69a
const colors={
  fan:{wall:0xe3e0d6,base:0x98998f,wood:0x3a312b,roof:0x484c4b},
  academy:{wall:0xd7d5c9,base:0x928e82,wood:0x554339,roof:0x454849},
  shrine:{wall:0xdedacf,base:0x8f8d84,wood:0x493c35,roof:0x3f4347},
  rich:{wall:0xe7e1d6,base:0x9a9386,wood:0x5b3c30,roof:0x45484b},
  plain:{wall:0xd7d5c9,base:0x908d85,wood:0x433d34,roof:0x454a4b},
  brick:{wall:0xbebdb4,base:0x8e918a,wood:0x473e36,roof:0x44494d},
  house:{wall:0xe5e0d6,base:0x99978c,wood:0x54473c,roof:0x41464a},
  shop:{wall:0xe9e4d8,base:0x9c9689,wood:0x58463a,roof:0x47484a},
  timber:{wall:0xe2dbcc,base:0x989287,wood:0x604639,roof:0x444748},
  white:{wall:0xf0ece0,base:0x98958c,wood:0x4a3f36,roof:0x44464b},
  weathered:{wall:0xd2cfc4,base:0x8c8a83,wood:0x544943,roof:0x51504d}
}
const mat=style=>colors[style]||colors.house
const clamp=(a,low,high)=>Math.max(low,Math.min(high,a))
const shade=(c,f)=>{
  const r=clamp(Math.round(((c>>>16)&255)*f),0,255),g=clamp(Math.round(((c>>>8)&255)*f),0,255),b=clamp(Math.round((c&255)*f),0,255)
  return (r<<16)|(g<<8)|b
}
const mix=(a,b,t)=>{
  const ch=k=>Math.round(((a>>>k)&255)*(1-t)+((b>>>k)&255)*t)
  return (ch(16)<<16)|(ch(8)<<8)|ch(0)
}
const wave=(x,y,z)=>.52*Math.sin(x*1.317+y*.92+z*.743)+.28*Math.sin(x*.271-y*1.213+z*.321)+.20*Math.cos(x*3.51+z*2.28+y*.93)
// Subtle, world-anchored variation in the plaster, not random bright patches.
// The pale upper plaster stays intact; the base darkens unevenly with damp,
// age and runoff, and a little sooty weathering collects below the eaves.
function plasterFace(f,x,z,w,h,col){
  const nx=Math.max(3,Math.ceil(w/.88)),ny=Math.max(4,Math.ceil(h/.61)),k=f.b.p.length/3
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const xx=x-w/2+w*i/nx,yy=.18+(h-.18)*j/ny,[X,Y,Z]=f.p(xx,yy,z)
    const damp=.13*Math.exp(-Math.max(0,yy-.34)*2.6)*(.6+.4*wave(X,Y,Z))
    const eave=.07*Math.max(0,j/ny-.7)*3
    const tint=shade(mix(col,0x959181,damp+eave),1+.022*wave(X,Y,Z))
    const id=f.b.point([X,Y,Z],tint)
    if(i&&j){const a=id-nx-2;f.b.idx.push(a,a+1,id,a,id,id-1)}
  }
}
function brickFace(f,x,z,w,y,h,c,cell=.47,course=.17,relief=.007){
  const rows=Math.max(1,Math.round(h/course)),dy=h/rows
  const n=Math.max(1,Math.round(w/cell)),dw=w/n,colors=[.94,.96,1.02,.92,.99,1.03,.965]
  // Faces on the mortar substrate rather than dozens of hidden individual cuboid sides.
  for(let j=0;j<rows;j++){
    let a=-w/2-(j%2)*dw*.5
    while(a<w/2){
      const l=Math.max(a,-w/2),r=Math.min(a+dw,w/2),yy=y+j*dy,xx=x+(l+r)/2
      if(r-l>.03){
        const [X,Y,Z]=f.p(xx,yy,z),m=shade(c,colors[Math.floor(Math.abs(X*5+Z*11+j*3.7))%colors.length])
        f.panel(xx,yy+.007,z+relief,r-l-.012,dy-.014,m)
        // Narrow chipped, lighter top edge and dark bottom joint give small-scale relief.
        if(dy>.095)f.panel(xx,yy+dy-.030,z+relief+.001,r-l-.02,.009,shade(m,1.08))
      }
      a+=dw
    }
  }
}


// Curved black roll-tile roof; ridge is continuous along x. Each strip changes
// normal and tint to show tile ridges without generating separate cylinders.
function hardRoof(f,w,d,y,rise,c,stepped=false){
  const ex=.18,ez=.50,left=-w/2-ex,right=w/2+ex,half=d/2+ez,z0=-d*.5
  const rows=9,roofColors=[0x45494b,0x4f5454,0x44494b,0x3f4447,0x535553,0x474c4e,0x515655]
  const yAt=t=>y+rise*(.52*t+.48*t*t)
  const gableTop=(z)=>yAt(clamp(1-Math.abs(z-z0)/half,0,1))
  for(const side of [1,-1]){
    // Concentrate the finer tiles and eave ends on the street-facing slope.
    // The rear slope is still visibly tiled, using less dense strips.
    const n=Math.max(14,2*Math.round(w/(side===1?.25:.39))),courses=side===1?Math.max(8,Math.round(half/.65)):Math.max(5,Math.round(half/.85))
    for(let j=0;j<=courses;j++){
      const t=j/courses
      for(let i=0;i<=n;i++){
        const x=left+(right-left)*i/n
        const ripple=i%2?.029:-.017
        const z=z0+side*half*(1-t)
        const yy=yAt(t)+ripple*(1-.36*t)+(j%2?.012:-.006)
        const v=f.b.point(f.p(x,yy,z),i%2?roofColors[Math.floor(i/2)%roofColors.length]:c,.88+.12*Math.sin(i*11.2+j*.83)**2)
        if(i&&j){const a=v-n-2;if(side===1)f.b.idx.push(a,a+1,v,a,v,v-1);else f.b.idx.push(a,v,a+1,a,v-1,v)}
      }
    }
    // Timber rafters, open-end tile rolls, and projecting fascia below the eave.
    const z=z0+side*half
    f.cub(0,y-.23,z-side*.15,w+ex*2,.14,.29,0x4a3d34)
    f.cub(0,y-.085,z,w+ex*2,.11,.172,tile)
    f.cub(0,y-.33,z-side*.31,w+.04,.075,.11,0x342e2a)
    if(side===1){
      for(let i=0;i<=n/2;i++){
        const x=left+(right-left)*i/(n/2),r=.046
        f.rod([x,y-.058,z-side*.035],[x,y-.058,z+side*.055],r,i%4===0?0x6d716c:0x444a4a,.041,6,false)
      }
      for(let i=0,nb=Math.max(6,Math.ceil(w/.63));i<=nb;i++){
        const x=left+(right-left)*i/nb
        f.cub(x,y-.30,z-side*.23,.104,.115,.43,shade(beam,.91+(i%3)*.055))
      }
    }
  }
  f.rod([left-.055,y+rise+.03,z0],[right+.055,y+rise+.03,z0],.095,0x474846,.094,7,true)
  f.rod([left-.03,y+rise+.12,z0],[right+.03,y+rise+.12,z0],.039,0x75776e,.037,6,true)
  for(const s of [-1,1]){
    const x=s*w*.5
    // Solid plastered hard gable includes tiled capping and a subtle stepped return.
    for(let side of [-1,1]){
      let n=stepped?5:10
      for(let j=0;j<n;j++){
        let za=z0+side*(d/2)*(1-j/n),zb=z0+side*(d/2)*(1-(j+1)/n)
        let A=[x,y-.12,za],B=[x,y-.12,zb],C=[x,gableTop(zb)+.018,zb],D=[x,gableTop(za)+.018,za]
        if(s*side===1) f.face(A,D,C,B,lime,.96);else f.face(A,B,C,D,lime,.96)
      }
      if(stepped){
        // Small masonry shoulder rather than a generic exaggerated horse-head wall.
        for(let j=0;j<3;j++){
          let z1=z0+side*d*(.38-j*.12),yy=gableTop(z1)+.14
          f.cub(x,yy-.29,z1,.20,.34,d*.115+.02,lime)
          f.cub(x,yy+.05,z1,.28,.075,d*.118+.05,tile)
        }
      }
      for(let j=0;j<rows;j++){
        let t=j/rows,u=(j+1)/rows
        let a=[x+s*.025,yAt(t)+.048,z0+side*half*(1-t)],b=[x+s*.025,yAt(u)+.048,z0+side*half*(1-u)]
        f.rod(a,b,.065,tile,.064,6,false)
      }
    }
  }
}
function wallBase(f,x,z,w,h,th,c,detail=true){
  if(w<=.015||h<=.01)return
  const front=z+th*.5+.007
  f.cub(x,0,z,w,.17,th+.025,c.base)
  f.cub(x,.17,z,w,Math.max(.02,h-.17),th,c.wall)
  f.cub(x,0,front,w,.085,.022,0x938c80)
  f.cub(x,.16,front,w,.044,.026,0x98948a)
  const plinth=Math.min(h-.2,.55)
  if(detail)plasterFace(f,x,front+.002,w,h,c.wall)
  if(plinth>.13){
    f.panel(x,.183,front+.005,w,plinth,shade(c.base,.85))
    if(detail)brickFace(f,x,front+.006,w,.183,plinth,mix(c.base,0x858a84,.2),.52,.137)
    f.cub(x,.185+plinth,front+.009,w,.038,.045,shade(c.base,1.06))
  }
}
function bodyWalls(f,w,d,h,c,frontDoorWidth,doorHeight,backPassage=false){
  const t=.28,span=(w-frontDoorWidth)*.5
  if(span>.02){
    for(const s of [-1,1])wallBase(f,s*(frontDoorWidth/2+span/2),-.15,span,h,t,c)
  }
  if(frontDoorWidth>0&&h>doorHeight)f.cub(0,doorHeight,-.15,frontDoorWidth,h-doorHeight,t,c.wall)
  for(const s of [-1,1]){
    const side=f.turn(s*PI/2,s*(w/2-t*.5),0,-d/2)
    wallBase(side,0,0,d,h,t,c,false)
  }
  const back=f.turn(PI,0,0,-d+.12)
  if(backPassage){
    for(const s of [-1,1])wallBase(back,s*(frontDoorWidth/2+span/2),0,span,h,t,c)
    if(h>doorHeight)back.cub(0,doorHeight,0,frontDoorWidth,h-doorHeight,t,c.wall)
  }else wallBase(back,0,0,w,h,t,c,false)
}
function panelWindow(f,x,y,z,w,h,c,lattice=true,ornate=false){
  // A deeply shaded reveal and the inner wood frame make the grille occupy
  // real depth, rather than resembling black rectangles painted on walls.
  f.cub(x,y-.064,z-.023,w+.18,h+.127,.102,0x837e72)
  f.cub(x,y,z+.035,w,h,.073,shade(c.wood,1.04))
  f.panel(x,y+.091,z+.073,w-.14,Math.max(.08,h-.18),0x292b28)
  for(const s of [-1,1]){
    f.cub(x+s*(w*.5-.026),y+.028,z+.088,.069,h-.057,.054,shade(c.wood,1.10))
    f.cub(x+s*(w*.5-.084),y+.082,z+.098,.025,h-.168,.019,0x93806a)
  }
  if(lattice){
    const cols=Math.max(3,Math.round(w/.16)),rows=Math.max(3,Math.round(h/.25))
    for(let k=1;k<cols;k++)f.cub(x-w/2+w*k/cols,y+.072,z+.083,.034,h-.143,.036,shade(c.wood,k%2?1.12:.98))
    for(let k=1;k<rows;k++)f.cub(x,y+h*k/rows,z+.094,w-.082,.032,.037,shade(c.wood,1.12))
    if(ornate){
      for(let k=0;k<cols-1;k++){
        const xx=x-w/2+(k+1.5)*w/cols
        // Small angular fretwork in the top rail, with thin shadow gaps.
        for(const s of [-1,1])f.rod([xx+s*w/cols*.28,y+h-.29,z+.125],[xx,y+h-.15,z+.125],.014,shade(c.wood,1.28),.014,4,false)
      }
      f.cub(x,y+.16,z+.11,w-.1,.041,.054,shade(c.wood,.86))
    }
  }
  f.cub(x,y-.090,z+.107,w+.22,.069,.215,slab)
  f.cub(x,y-.112,z+.097,w+.27,.032,.22,shade(slab,.83))
  f.cub(x,y+h+.034,z+.084,w+.17,.075,.144,beam)
}
function decorateBrickLintel(f,x,y,z,w,h,c){
  f.cub(x,y,z,w,h,.2,c)
  f.cub(x,y+.026,z+.103,w-.10,h-.053,.03,0x85857d)
  f.cub(x,y+h-.047,z+.116,w+.06,.054,.06,0x9f9e90)
  const n=Math.max(4,Math.round(w/.22))
  for(let i=0;i<n;i++){
    const u=x+(i+.5)*w/n-w/2
    f.cub(u,y+.065,z+.127,w/n*.58,h*.40,.022,i%3?0x6b6c65:0xb0ab9d)
    if(i%2===0){
      f.rod([u-.05,y+.06,z+.14],[u+.035,y+h*.66,z+.14],.018,0xb3afa0,.016,5)
      f.rod([u+.035,y+h*.66,z+.14],[u+.075,y+.085,z+.14],.018,0xb3afa0,.016,5)
    }
  }
}
function drums(f,u,z){
  f.cub(u,0,z,.45,.10,.59,0x8c8c84)
  f.cub(u,.10,z,.33,.15,.43,0xaaa79b)
  f.rod([u,.39,z-.165],[u,.39,z+.16],.20,0x9d9d92,.195,12,true)
  f.rod([u,.39,z+.16],[u,.39,z+.187],.146,0x878a81,.145,12,true)
  f.rod([u,.39,z+.187],[u,.39,z+.199],.115,0xb1b0a3,.115,12,true)
}
function woodDoor(f,x,w,h,z,c){
  f.cub(x,.09,z,w,h-.09,.105,shade(c.wood,.83))
  const n=Math.max(3,Math.round(w/.19)),a=w/n
  for(let i=0;i<n;i++){
    const u=x+(i/n-.5)*w+a*.5,col=shade(c.wood,.94+.1*Math.sin(i*3.41+x*.7))
    f.panel(u,.14,z+.057,a-.011,h-.26,col)
    f.panel(u-a*.47,.15,z+.06,.012,h-.28,shade(col,1.16))
    // Two small longitudinal highlights mimic grain without noisy textures.
    for(let j=0;j<2;j++)f.panel(u+a*(.32-j*.23),.22+(i+j)%3*.09,z+.061,.005,h*.53,shade(col,.81+j*.37))
  }
  for(const y of [.44,h-.29]){
    f.cub(x,y,z+.068,w-.09,.064,.036,shade(c.wood,1.17))
    f.panel(x,y+.065,z+.089,w-.12,.014,shade(c.wood,.81))
  }
  for(const s of [-1,1]){
    const u=x+s*w*.32,cy=h*.5
    f.cub(u,cy-.075,z+.075,.112,.187,.032,0x6d5d43)
    f.rod([u,cy+.108,z+.099],[u,cy+.108,z+.151],.025,0xa58c61,.023,7,true)
    // Door rings and stamped bronze plates.
    for(let i=0;i<6;i++){
      const a=i*PI/3,b=(i+1)*PI/3
      f.rod([u+.039*Math.cos(a),cy+.015+.048*Math.sin(a),z+.145],[u+.039*Math.cos(b),cy+.015+.048*Math.sin(b),z+.145],.010,0xa58a57,.010,5,false)
    }
  }
  for(let i=0;i<Math.max(2,Math.floor(w/.23));i++){
    const u=x+(i+.5)*w/Math.max(2,Math.floor(w/.23))-w/2
    for(const y of [.45,h-.25])f.rod([u,y+.025,z+.089],[u,y+.025,z+.101],.019,0x776246,.015,6,true)
  }
}
function addSign(f,sign,u,y,z,w,h,idx){
  if(typeof sign==='function'&&Number.isInteger(idx)&&idx>=0)sign(f,u,y,z,w,h,idx)
  else {
    f.cub(u,y,z-.055,w,h,.1,0x372f29);f.cub(u,y+.025,z+.005,w-.07,h-.05,.012,0x514231)
  }
}

// Front facade aligned at local z=0; rear wall at local z=-depth. "open"
// creates a genuine centered entrance and a matching rear opening.
export function shrineFront(f,{width=8,depth=3.8,height=3.8,signIndex,style='fan',open=false,sign}={}){
  const w=width,d=depth,h=height,c=mat(style)
  const gate=clamp(w*.32,1.85,3.15),gh=clamp(h*.72,2.15,2.92)
  bodyWalls(f,w,d,h,c,gate,gh,open)
  if(style==='brick'){
    const span=(w-gate)*.5
    for(const s of [-1,1]){
      const x=s*(gate*.5+span*.5)
      f.panel(x,.77,.013,span,h-.77,shade(c.wall,.87))
      brickFace(f,x,.015,span-.009,.77,h-.77,mix(c.wall,0x8f9289,.32),.54,.238,.002)
    }
  }
  for(const s of [-1,1]){
    const x=s*(gate/2+.09)
    f.cub(x,.03,.017,.155,gh+.06,.19,granite)
    f.cub(x,.06,.125,.087,gh-.05,.034,0xb6b1a5)
    f.cub(x,0,.12,.27,.20,.35,slab)
    f.cub(x,gh-.20,.057,.25,.145,.26,0x8e8d84)
  }
  f.cub(0,gh-.055,.065,gate+.42,.15,.24,slab)
  f.cub(0,gh+.095,.075,gate+.6,.07,.27,0x8e9188)
  decorateBrickLintel(f,0,Math.min(gh+.17,h-.4),.095,gate+.65,.18,0x747a73)
  f.cub(0,.018,-.015,gate+.32,.09,.45,0xa7a294)
  for(const s of [-1,1]){
    // Cornered lower granite drums and modest jambs.
    drums(f,s*(gate/2+.22),.27)
    if(style==='fan'||style==='rich'){
      f.cub(s*(gate/2+.10),.32,.154,.115,Math.min(1.46,gh-.54),.012,0xa94a3a)
    }
    if(!open)woodDoor(f,s*(gate*.25),gate*.5-.019,gh-.08,-.105,c)
    else {
      // Open leaves rest parallel to the portal side walls.
      const g=f.turn(s*PI/2,s*(gate/2-.065),.02,-.57)
      woodDoor(g,0,gate*.46,gh-.1,0,c)
    }
  }
  if(style==='fan'||style==='academy'){
    // Named shrine entrance: carved brick shadow bands above and along the
    // stone portal, not an invented elaborate freestanding paifang.
    for(const side of [-1,1]){
      const x=side*(gate/2+.30)
      f.cub(x,.27,.085,.09,gh-.38,.08,shade(granite,.83))
      f.panel(x,.30,.129,.044,gh-.47,0xbab3a3)
      for(let j=0;j<5;j++)f.panel(x,.37+j*(gh-.57)/5,.132,.05,.013,shade(granite,.72))
    }
    f.cub(0,.005,.33,gate+.56,.07,.28,shade(slab,.91))
    f.cub(0,.075,.19,gate+.30,.048,.28,shade(slab,1.08))
    decorateBrickLintel(f,0,h-.52,.11,Math.min(w-.25,gate+1.15),.16,0x85877d)
  }
  // The horizontally mounted gate tablet sits within the masonry, below eaves.
  const sh=Math.min(.34,h-gh-.27)
  if(sh>.09)addSign(f,sign,0,Math.max(gh+.36,h-.62),.24,Math.min(gate*.84,2.6),sh,signIndex)
  if(style==='academy'||style==='rich'){
    // Higher-ranked gatehouse: ornamental dark gray tile awning and side windows.
    for(const s of [-1,1]){
      if(w-gate>2.8)panelWindow(f,s*(gate*.5+(w-gate)*.25),.96,.023,Math.min(.88,(w-gate)*.23),1.28,c,true,true)
    }
    f.cub(0,h-.12,.08,w-.14,.09,.37,beam)
    // The two named gatehouses earn fine layered beams, rafter supports, and
    // brick relief work; ordinary shrines retain their modest façades.
    for(const s of [-1,1]){
      const u=s*(gate/2+.22)
      for(let j=0;j<3;j++)f.cub(u,h-.45+j*.105,.105+j*.075,.22+j*.10,.093,.24+j*.13,shade(c.wood,.87+j*.12))
    }
    for(let i=0;i<Math.ceil(w/.55);i++){
      const u=(i+.5)*w/Math.ceil(w/.55)-w/2
      f.panel(u,h-.28,.286,.09,.11,shade(c.wood,i%3?.94:1.17))
    }
  }
  hardRoof(f,w,d,h,Math.min(1.48,.92+d*.065),c.roof,style==='rich'||style==='academy')
  return {width:w,depth:d,height:h,gateWidth:gate}
}

// Low Jiangnan street block. The shop variant combines a broad wooden portal
// and plastered structural bays; it is not an all-timber two-story frontage.
export function streetHouse(f,{width=6,depth=7,floors=1,style='house',signIndex,sign}={}){
  const w=width,d=depth,c=mat(style)
  const shop=style==='shop'||style==='timber'
  const h=floors>1?5.45:3.05+(style==='shrine'?.35:0)
  const gate=shop?clamp(w*.62,2.25,4.7):clamp(w*.23,.93,1.8),gh=2.36
  bodyWalls(f,w,d,h,c,gate,gh,false)
  if(shop){
    f.cub(0,.08,-.20,gate+.09,.13,.80,slab)
    f.cub(0,.21,-.24,gate*.88,gh-.21,.15,c.wood)
    f.panel(0,.25,-.152,gate*.82,gh-.51,0x383430)
    const bays=Math.max(2,Math.round(gate/.94))
    for(let i=0;i<=bays;i++){
      const x=(i/bays-.5)*gate
      f.cub(x,.18,.031,.12,gh-.04,.19,c.wood)
    }
    for(let i=0;i<bays;i++){
      const x=((i+.5)/bays-.5)*gate
      // Lattice in upper third and shutters in the other bays.
      panelWindow(f,x,1.45,-.065,gate/bays-.13,.53,c,true)
      if(i!==Math.floor(bays/2)) {
        f.cub(x,.25,.012,gate/bays-.13,1.13,.105,0x614a38)
        for(let j=1;j<4;j++)f.cub(x+(j/4-.5)*(gate/bays-.13),.30,.075,.025,1.02,.023,dark)
      }
    }
    f.cub(0,gh+.01,.035,gate+.27,.175,.31,c.wood)
    addSign(f,sign,0,gh+.20,.22,Math.min(gate*.73,2.65),.31,signIndex)
    // Recessed two-leaf entrance, pale stone raised threshold, sign bracket.
    f.cub(0,.02,.16,gate+.32,.10,.42,shade(slab,.86))
    for(const s of [-1,1]){
      const u=s*(gate*.5+.17)
      f.cub(u,.10,.064,.118,gh+.07,.19,c.wood)
      f.cub(u,.10,.091,.194,.19,.24,slab)
      f.cub(u,gh-.08,.115,.22,.11,.24,beam)
      f.rod([u,gh+.005,.13],[u,gh+.29,.30],.034,0x6b583f,.025,5,false)
    }
    // Shop shutters, and occasional richer projecting canopy, kept close to
    // the wall so the street route retains its original clear width.
    if(floors>1||style==='timber'||Math.sin(f.p(0,0,0)[0]*.63+f.p(0,0,0)[2]*.4)>.18){
      const zz=.37,yy=2.72
      for(let j=0;j<4;j++){
        let t=j/4,z1=-.01+t*.85,z2=z1+.85/4
        const y1=yy-.23*t,y2=yy-.23*(t+.25)
        f.face([-gate/2-.4,y1,z1],[-gate/2-.4,y2,z2],[gate/2+.4,y2,z2],[gate/2+.4,y1,z1],c.roof)
      }
      for(let i=0;i<=Math.ceil(gate/.19);i++){
        const u=-gate/2-.4+(gate+.8)*i/Math.ceil(gate/.19)
        f.rod([u,yy+.02,-.02],[u,yy-.21,.84],.041,i%3?tile:0x686b67,.045,5,false)
      }
    }
  }else{
    woodDoor(f,0,gate-.06,gh,-.06,c)
    for(const s of [-1,1]){
      f.cub(s*(gate/2+.045),.015,-.015,.119,gh+.07,.205,granite)
      const ww=Math.min(1.03,((w-gate)/2)-.28)
      if(ww>.4)panelWindow(f,s*(gate*.5+(w-gate)*.25),.94,.020,ww,1.07,c,true)
    }
    f.cub(0,gh+.035,.016,gate+.27,.10,.25,granite)
    const [X,,Z]=f.p(0,0,0)
    if(Math.sin(X*1.39+Z*.86)>.15){
      f.cub(0,.015,.14,gate+.24,.08,.30,shade(slab,.91))
      f.cub(0,gh+.13,.09,gate+.35,.06,.31,shade(granite,.84))
    }
    if(Number.isInteger(signIndex))addSign(f,sign,0,gh+.17,.21,Math.min(gate+.30,2.2),.26,signIndex)
  }
  if(floors>1){
    const n=Math.max(2,Math.floor(w/1.46))
    for(let i=0;i<n;i++){
      const x=(i+.5)*w/n-w/2
      panelWindow(f,x,3.48,.035,Math.min(1.04,w/n-.23),1.17,c,true)
    }
    f.cub(0,3.14,.012,w-.03,.13,.16,granite)
    // Side windows high in gabled end walls to avoid uniform street canyon.
    for(const s of [-1,1]){
      const g=f.turn(s*PI/2,s*w/2,0,-d*.44)
      panelWindow(g,0,3.58,.01,.77,1.01,c,true)
    }
  }
  hardRoof(f,w,d,h,floors>1?1.58:1.35,c.roof,style==='weathered'||style==='white')
  return {width:w,depth:d,height:h}
}

// Ochre masonry screen gate at the historic mountain entrance. The arch is
// built as a genuine opening, with radially jointed gray stone voussoirs.
function mountainGate(f,{width=9,signIndex,sign}){
  const w=width,h=w*.54,d=.66,r=w*.155,baseY=h*.50,cap=h*.93
  const wall=0xd5ad55,wallDark=0xc29e51,grayStone=0x9a9a90,stoneTrim=0x757974
  const sideW=(w-2*r)*.5
  for(const s of [-1,1]){
    f.cub(s*(r+sideW/2),0,0,sideW,cap,d,wall)
    f.cub(s*(r+sideW/2),0,0,sideW,.23,d+.06,0x83867d)
    for(const front of [-1,1]){
      const g=front===1?f:f.turn(PI),xx=front*s*(r+sideW/2)
      plasterFace(g,xx,d/2+.004,sideW,cap,wall)
      g.panel(xx,.18,d/2+.012,sideW,.44,0x88897f)
      brickFace(g,xx,d/2+.016,sideW,.18,.44,0x98998d,.49,.147,.002)
      g.cub(xx,.62,d/2+.011,sideW,.049,.06,0xb2b09c)
    }
    f.cub(s*(r+.09),0,0,.18,baseY,d+.12,grayStone)
    for(let i=0;i<Math.floor(baseY/.39);i++)f.cub(s*(r+.09),i*.39,0,.19,.025,d+.13,stoneTrim)
    const shoulder=(w*.16)
    f.cub(s*(w/2+shoulder/2),0,0,shoulder,cap*.75,d,wallDark)
    f.cub(s*(w/2+shoulder/2),cap*.75,0,shoulder+.24,.13,d+.28,tile)
    f.cub(s*(w/2+shoulder*1.5),0,0,shoulder,cap*.56,d,wall)
    f.cub(s*(w/2+shoulder*1.5),cap*.56,0,shoulder+.2,.12,d+.26,tile)
  }
  const arc=(a,R,z)=>[R*Math.cos(a),baseY+R*Math.sin(a),z]
  const segments=28
  for(let i=0;i<segments;i++){
    const a=i*PI/segments,b=(i+1)*PI/segments
    const [ax,ay]=arc(a,r,0),[bx,by]=arc(b,r,0)
    for(const s of [-1,1]){
      const z=s*d/2
      const A=[ax,ay,z],B=[bx,by,z],C=[bx,cap,z],D=[ax,cap,z]
      s===1?f.face(A,D,C,B,wall):f.face(A,B,C,D,wall)
      const ri=r+.01,ro=r+.19
      let p=[arc(a+.006,ri,z+s*.03),arc(b-.006,ri,z+s*.03),arc(b-.006,ro,z+s*.08),arc(a+.006,ro,z+s*.08)]
      if(s===1)f.face(p[0],p[3],p[2],p[1],i%5?grayStone:stoneTrim);else f.face(...p,i%5?grayStone:stoneTrim)
      const z1=z+s*.014
      f.rod(arc(a,r+.20,z1),arc(b,r+.20,z1),.036,stoneTrim,.036,5,false)
    }
    f.face(arc(a,r,d*.5),arc(b,r,d*.5),arc(b,r,-d*.5),arc(a,r,-d*.5),0x72746d)
  }
  f.cub(0,baseY+r+.21,0,2*r+.47,.10,d+.18,0x8d8e82)
  const plaqueY=baseY+r+.34
  addSign(f,sign,0,plaqueY,d*.5+.10,Math.min(2*r*.84,2.8),Math.max(.22,Math.min(.38,cap-plaqueY-.15)),signIndex)
  f.cub(0,cap,0,w+.20,.15,d+.22,0x7b7f76)
  // Narrow tiled cap with barely lifted tips rather than a large temple roof.
  roof(f,w*.52,d*.9,cap+.10,.38,.28,true)
  return {width:w*(1+.32*2),height:cap+.60}
}

// Four posts, three bays: unlike a timber gatehouse, the stone arch has
// three vertically stepped roof groups and restrained grey reliefs.
// style='wood' (or 'wulixiangcheng') gives the timber/eaves variation.
export function stoneArch(f,{width=7,signIndex,style='stone',sign}={}){
  if(style==='mountain')return mountainGate(f,{width,signIndex,sign})
  const wooden=['wood','timber','wulixiangcheng'].includes(style)
  const w=width,half=w/2,inner=w*.214
  const column=wooden?0xbf9f71:0xb1b0a7,stone=wooden?0x8b6040:0xa7aaa2,relief=wooden?0xb2945b:0xc1c0b4,edge=wooden?0x583a26:0x90948d
  const sy=w/7,centerY=4.06*sy,sideY=3.42*sy
  for(const x of [-half,-inner,inner,half]){
    const tall=Math.abs(x)<inner+.1,h=tall?centerY:sideY
    const colW=.39*sy
    f.cub(x,0,0,.80*sy,.16*sy,.83*sy,stone)
    f.cub(x,.16*sy,0,.56*sy,.29*sy,.59*sy,column)
    f.cub(x,.45*sy,0,colW,h-.45*sy,colW,column)
    f.cub(x,h-.17*sy,0,.60*sy,.20*sy,.63*sy,edge)
    for(const s of [-1,1]){
      const g=s===1?f:f.turn(PI),xx=x*s,zz=colW*.5+.008
      // Framed shaft, soft chamfer, granite base moulding and recessed relief.
      g.cub(xx,.54*sy,zz,.31*sy,h-.76*sy,.022*sy,shade(column,1.045))
      g.panel(xx,.65*sy,zz+.014*sy,.25*sy,h-.96*sy,shade(column,.93))
      for(const k of [-1,1])g.panel(xx+k*.118*sy,.66*sy,zz+.016*sy,.016*sy,h-.97*sy,shade(column,1.1))
      for(let j=0;j<3;j++)g.cub(xx,(.17+j*.086)*sy,.31*sy,.64*sy,.035*sy,.051*sy,shade(stone,1+(j-1)*.045))
      f.cub(x,.47*sy,s*.23*sy,.43*sy,.35*sy,.47*sy,stone)
      f.rod([x,.82*sy,s*.41*sy],[x,1.05*sy,s*.18*sy],.12*sy,relief,.08*sy,8)
    }
  }
  const archRoof=(g,...args)=>{
    const start=g.b.c.length;roof(g,...args)
    if(!wooden)for(let i=start;i<g.b.c.length;i+=3){
      const k=(g.b.c[i]+g.b.c[i+1]+g.b.c[i+2])/3,gray=.36+k*.34
      g.b.c[i]=gray*1.035;g.b.c[i+1]=gray*1.015;g.b.c[i+2]=gray*.98
    }
  }
  const ornament=(x,base,bay,high)=>{
    f.cub(x,base,0,bay+.44*sy,.29*sy,.37*sy,edge)
    f.cub(x,base+.25*sy,0,bay+.40*sy,.44*sy,.31*sy,stone)
    for(const side of [-1,1]){
      const g=side===1?f:f.turn(PI)
      const xx=x*side
      decorateBrickLintel(g,xx,base+.24*sy,.22*sy,bay+.21*sy,.28*sy,stone)
      // Open-work-like geometric carving bands, subdued instead of bright gold.
      for(let i=0;i<Math.max(3,Math.round(bay/(.38*sy)));i++){
        const n=Math.max(3,Math.round(bay/(.38*sy))),u=xx+((i+.5)/n-.5)*bay
        g.cub(u,base+.58*sy,.18*sy,.09*sy,.23*sy,.25*sy,relief)
        for(const s of [-1,1])g.rod([u,base+.83*sy,.31*sy],[u+s*.085*sy,base+.66*sy,.31*sy],.027*sy,edge,.028*sy,5)
      }
    }
    if(wooden){
      // Subtle layered carved fascia and timber brackets under the eaves.
      for(const side of [-1,1]){
        const g=side===1?f:f.turn(PI),xx=x*side
        for(let j=0;j<3;j++){
          g.cub(xx,base+(.09+j*.15)*sy,.285*sy,bay+.14*sy,.075*sy,.12*sy,j%2?0x845736:0x60402b)
          for(let k=0,n=Math.max(5,Math.round(bay/(.20*sy)));k<n;k++){
            const u=xx+((k+.5)/n-.5)*bay
            g.cub(u,base+(.105+j*.15)*sy,.36*sy,.07*sy,.045*sy,.10*sy,k%4===0?0xb49968:0x956b44)
          }
        }
        for(let k=0,n=Math.max(3,Math.round(bay/(.55*sy)));k<n;k++){
          const u=xx+((k+.5)/n-.5)*bay
          for(let j=0;j<3;j++)g.cub(u,base+(.61+j*.12)*sy,(.19+j*.09)*sy,.12*sy,.10*sy,.20*sy,0x66452d)
        }
      }
    }
    if(high){
      const g=f.turn(0,x,0,0)
      archRoof(g,bay*.55+.25*sy,.83*sy,base+.88*sy,.56*sy,.47*sy,true)
      f.cub(x,base+1.38*sy,0,bay*.58,.23*sy,.38*sy,stone)
      archRoof(g,bay*.38+.20*sy,.63*sy,base+1.66*sy,.46*sy,.31*sy,true)
    }else archRoof(f.turn(0,x,0,0),bay*.56+.18*sy,.72*sy,base+.82*sy,.48*sy,.34*sy,true)
  }
  ornament(0,centerY-.10*sy,inner*2,true)
  for(const s of [-1,1])ornament(s*(half+inner)/2,sideY-.10*sy,half-inner,false)
  // Main tablet: texture supplied by the district builder.
  addSign(f,sign,0,centerY+.29*sy,.46*sy,inner*1.43,.30*sy,signIndex)
  return {width:w,height:centerY+2.21*sy}
}
