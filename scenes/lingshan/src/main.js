import { createLanguageToggle } from '../../../shared/i18n.js'
import {createWorld} from './scene.js'
import {views,pose,notes} from './views.js'
import {V,clamp,PI,cos,sin,abs,lerp,max,min} from './mesh.js'
import v0 from '../assets/view0.webp'
import v1 from '../assets/view1.webp'
import v2 from '../assets/view2.webp'
import v3 from '../assets/view3.webp'
import v4 from '../assets/view4.webp'
import v5 from '../assets/view5.webp'

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
createLanguageToggle({ sceneId: 'lingshan' })
const root=$('main'),canvas=$('canvas'),gallery=$('#gallery'),dlg=$('#sheet'),detail=$('#detail')
const photos=[v0,v1,v2,v3,v4,v5],reduce=matchMedia('(prefers-reduced-motion: reduce)')
const pressed=(b,v)=>b.setAttribute('aria-pressed',String(v))
let world,active=0,p=pose(views[0]),goal={...p},moving=null
let orbit=false,labels=true,meter=false,ret=null,request=0,last=0,toast=0,time=2
const wrap=a=>(a%360+360)%360
const shortest=(a,b)=>a+wrap(b-a+180)-180
function say(text){
  clearTimeout(toast)
  $('#notice').textContent=text
  $('#notice').classList.add('show')
  toast=setTimeout(()=>$('#notice').classList.remove('show'),1750)
}
function icon(target,name){$(target+' use').setAttribute('href','#'+name)}
function setOrbit(go){
  orbit=go
  pressed($('#auto'),go)
  $('#auto span:last-child').textContent=go?'暂停环绕':'自动环绕'
  icon('#auto',go?'pause':'play')
  if(go){cancelFlight();closeDetail();tick()}
}
function select(i){
  active=i
  $$('.view').forEach((b,k)=>b.setAttribute('aria-current',String(k===i)))
  const b=gallery.children[i]
  if(gallery.scrollWidth>gallery.clientWidth+2)gallery.scrollTo({left:b.offsetLeft+(b.offsetWidth-gallery.clientWidth)/2,behavior:reduce.matches?'instant':'smooth'})
}
function staticView(i){
  $('#poster').src=photos[i];$('#poster').alt=views[i][0]
}
function cameraPose(view){
  const p=pose(view)
  // Leave space for the controls beside the ear on narrow screens.
  if(view===views[3]){
    const portrait=clamp((.56-innerWidth/innerHeight)/.1)
    p.fov+=4*portrait
    p.x+=.7*portrait
  }
  return p
}
function gotoView(i){
  setOrbit(false);closeDetail();setMeasure(false)
  select(i)
  if(!world){staticView(i);return}
  fly(cameraPose(views[i]))
}
views.forEach(([title],i)=>{
  const button=document.createElement('button');button.className='view'
  const img=new Image();img.alt='';img.src=photos[i];img.draggable=false
  const label=document.createElement('span');label.textContent=title
  button.append(img,label);button.addEventListener('click',()=>gotoView(i))
  gallery.append(button)
})
select(0);staticView(0)
function closeDetail(){
  detail.hidden=true;ret=null
}
function restorePose(){
  const state=ret
  closeDetail()
  if(state)fly(state,880)
}
function inspect(i){
  if(!world)return
  setOrbit(false)
  ret={...p}
  detail.querySelector('h2').textContent=notes[i][0]
  detail.querySelector('p').textContent=notes[i][4]
  detail.hidden=false
  fly(cameraPose(notes[i][3]))
  detail.querySelector('button').focus({preventScroll:true})
}
const points=notes.map(([name,coord,side],i)=>{
  const b=document.createElement('button')
  b.className='point off'+(side<0?' left':'')
  b.innerHTML='<i></i><span>'+name+'</span>'
  b.onclick=()=>inspect(i)
  $('#points').append(b)
  return b
})
const measures=$('#measures')
const lines=Array.from({length:3},()=>{
  const e=document.createElement('i');e.className='ruler-line'
  measures.prepend(e);return e
})
function setMeasure(v){
  meter=v
  pressed($('#meter'),v);pressed($('#tags'),!v&&labels)
  measures.hidden=!v;tick()
}
function project(a){
  let v=V(...a).project(world.camera)
  return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2,v.z]
}
function overlays(){
  const direction=wrap(p.angle),side=abs(shortest(0,direction)),compact=innerWidth<740,land=innerHeight<620&&innerWidth>innerHeight
  const top=land?55:compact?99:96,bottom=land?64:compact?145:120
  $('#dial').style.transform='rotate('+(p.angle+30)+'deg)'
  $('#compass').title='视线方位 '+wrap(Math.round(-30-p.angle))+'° · 点击朝北'
  const placed=[]
  points.forEach((b,i)=>{
    const [name,coord,d]=notes[i]
    const [x,y,z]=project(coord)
    let visible=labels&&!meter&&detail.hidden&&z<1&&z>0&&y>top&&y<innerHeight-bottom
    if(i===0||i===1||i===3){
      visible&&=side<(i===3?80:67)&&p.dist>88
      if(i===3&&p.dist>300)visible=false
    }else if(i===2)visible&&=side<86&&p.dist>108
    else if(i===4)visible&&=side<135&&p.dist>190
    else if(i===5)visible&&=(side>110||p.tilt>20)&&y>innerHeight*.25
    const len=(compact?22:clamp(.042*innerWidth,35,88))+name.length*(compact?13:16)+(compact?23:28)
    let left=d===-1
    const vertical=compact&&!land&&i===1&&innerWidth-x<len+63
    b.classList.toggle("vertical",vertical)
    const enough=s=>s?x>len+6:innerWidth-x>(vertical?101:len+(abs(y-innerHeight*.5)<166?(compact?60:84):9))
    if(!enough(left)&&i>3)left=!left
    visible&&=enough(left)&&!placed.find(a=>abs(a[0]-x)<len*1.4&&abs(a[1]-y)<40)
    b.classList.toggle('off',!visible)
    b.classList.toggle('left',left)
    if(visible){b.style.transform='translate('+x+'px,'+y+'px)';placed.push([x,y])}
  })
  if(meter&&!measures.hidden){
    const line=(k,r,y1,y2,cls)=>{
      const a=p.angle*PI/180
      const [x1,t]=project([r*cos(a),y1,-r*sin(a)]),[,b]=project([r*cos(a),y2,-r*sin(a)])
      const x=clamp(x1,45,innerWidth-(innerWidth<=370?61:compact?95:104)),y=clamp(t,top-12,innerHeight-bottom-30)
      let h=max(16,min(b,innerHeight-bottom+11)-y)
      Object.assign(lines[k].style,{left:x+'px',top:y+'px',height:h+'px'})
      Object.assign($(cls).style,{left:x+'px',top:(y+h*.5)+'px'})
    }
    line(0,-31,101.5,13.5,'.mainSize')
    line(1,-31,13.5,0,'.smallSize')
    line(2,32,101.5,0,'.fullSize')
  }
}
function cancelFlight(){moving=null;goal={...p}}
function fly(next,duration=1270){
  if(!world)return
  const end={...p,...next}
  end.angle=shortest(p.angle,end.angle)
  moving={from:{...p},start:performance.now(),duration:reduce.matches?0:duration}
  goal=end
  tick()
}
function tick(){if(world&&!request)request=requestAnimationFrame(frame)}
function frame(t){
  request=0
  if(!world)return
  const dt=clamp(t-last,1,55);last=t
  if(document.querySelector('#atlas-chooser[open]')){tick();return}
  let keep=orbit
  if(moving){
    let s=moving.duration?clamp((t-moving.start)/moving.duration):1
    const k=s*s*s*(s*(s*6-15)+10)
    for(let key in p)p[key]=lerp(moving.from[key],goal[key],k)
    if(s>=1)moving=null
    else keep=true
  }else if(orbit){
    p.angle+=dt*.0055;goal.angle=p.angle
  }else{
    const damping=reduce.matches?1:1-Math.exp(-dt/58)
    for(let key in p){
      p[key]=lerp(p[key],goal[key],damping)
      if(abs(goal[key]-p[key])>.002)keep=true
      else p[key]=goal[key]
    }
  }
  world.draw(p);overlays()
  if(keep)tick()
}
function takeControl(){
  if(orbit)setOrbit(false)
  if(moving)cancelFlight()
  if(!detail.hidden)closeDetail()
}
function zoomBy(f){
  if(!world)return
  takeControl()
  const d=goal.dist*f
  if(meter&&d<170)setMeasure(false)
  // Use optical zoom for the closest views, outside the sculpted surface.
  const low=Math.max(32,Math.hypot(goal.x,goal.z)+29)
  if(d<low||goal.fov<30&&f>1){
    goal.fov=clamp(goal.fov*f,15,39)
    if(d<low)goal.dist=low
  }else goal.dist=clamp(d,low,745)
  tick()
}
function rotate(dx,dy,pan){
  if(!world)return
  takeControl()
  if(pan)goal.y=clamp(goal.y+dy*goal.dist*.00092,7,115)
  else{
    goal.angle-=dx*min(.37,183/innerWidth)
    goal.tilt=clamp(goal.tilt+dy*123/innerHeight,-32,79)
  }
  if(meter&&(pan||goal.tilt>38))setMeasure(false)
  tick()
}
const pointers=new Map()
function pair(){
  const [a,b]=pointers.values()
  return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0
}
canvas.addEventListener('pointerdown',e=>{
  if(!world)return
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  takeControl();tick()
})
canvas.addEventListener('pointermove',e=>{
  const old=pointers.get(e.pointerId)
  if(!old)return
  const before=pair()
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(pointers.size===1)rotate(e.clientX-old.x,e.clientY-old.y,e.shiftKey||e.buttons===2)
  else if(before>5&&pair()>5)zoomBy(before/pair())
})
for(let event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>pointers.delete(e.pointerId))
canvas.oncontextmenu=e=>e.preventDefault()
canvas.ondblclick=()=>gotoView(0)
canvas.addEventListener('wheel',e=>{
  e.preventDefault();zoomBy(Math.exp(clamp(e.deltaY*(e.ctrlKey?.009:e.deltaMode===1?.033:.00135),-.34,.34)))
},{passive:false})
$('#closer').onclick=()=>zoomBy(.8)
$('#further').onclick=()=>zoomBy(1.25)
$('#compass').onclick=()=>{takeControl();fly({angle:-30},750)}
$('#reset').onclick=()=>gotoView(0)
$('#auto').onclick=()=>setOrbit(!orbit)
$('#tags').onclick=()=>{labels=meter||!labels;closeDetail();setMeasure(false)}
$('#meter').onclick=()=>{
  if(meter){setMeasure(false);return}
  setOrbit(false);closeDetail()
  if(p.dist<170||p.dist>330||abs(p.y-44)>11||p.tilt>38||p.tilt< -5||p.z>1||p.fov<36){select(0);fly(pose(views[0]),850)}
  setMeasure(true)
}
$('#return').onclick=restorePose
$('#detail .dismiss').onclick=restorePose
$$('#times button').forEach((b,i)=>b.onclick=()=>{
  if(!world||i===time)return
  time=i
  $$('#times button').forEach((el,k)=>pressed(el,i===k))
  world.light.set(i);tick()
})
$('#info').onclick=()=>{
  setOrbit(false);dlg.showModal();dlg.scrollTop=0
}
dlg.querySelector('.dismiss').onclick=()=>dlg.close()
for(const a of $$('#credits a')){a.target='_blank';a.rel='noopener noreferrer'}
dlg.addEventListener('click',e=>{
  const r=dlg.getBoundingClientRect()
  if(e.target===dlg&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dlg.close()
})
function immersive(on){
  root.classList.toggle('immersive',on)
  $('#restore').hidden=!on
  for(let el of $$('header,footer,#points,#tools'))el.inert=on
  if(on)closeDetail()
}
$('#clean').onclick=()=>immersive(true)
$('#restore').onclick=()=>immersive(false)
$('#full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
    else throw Error()
  }catch{immersive(true);say('已隐藏界面，轻点右上角恢复')}
}
document.onfullscreenchange=()=>{
  const b=$('#full'),yes=!!document.fullscreenElement
  icon('#full',yes?'shrink':'expand')
  b.title=yes?'退出全屏':'全屏观赏';b.setAttribute('aria-label',b.title)
}
document.addEventListener('keydown',e=>{
  if(dlg.open||e.ctrlKey||e.altKey||e.metaKey||!world)return
  if(e.code==='Escape'){
    if(!$('#restore').hidden)immersive(false)
    else if(!detail.hidden)restorePose()
    else{setMeasure(false);setOrbit(false)}
    return
  }
  if(e.target.tagName==='BUTTON'&&['Enter','Space'].includes(e.code))return
  const ops={Space:()=>setOrbit(!orbit),ArrowLeft:()=>rotate(46,0),ArrowRight:()=>rotate(-46,0),ArrowUp:()=>rotate(0,30),ArrowDown:()=>rotate(0,-30),Equal:()=>zoomBy(.84),Minus:()=>zoomBy(1.2),Home:()=>gotoView(0)}
  if(ops[e.code]){e.preventDefault();ops[e.code]()}
})
function fallback(){
  root.classList.add('static');$('#staticTip').hidden=false
  setOrbit(false);staticView(active);world=null
  $('#points').hidden=true;measures.hidden=true
}
function start(){
  try{
    if(!canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true}))return fallback()
    world=createWorld(canvas)
    function loaded(){
      tick()
      if(world.atlas.image&&world.light.skies[time].image){root.classList.add('loaded')}
    }
    for(const s of [world.atlas,...world.light.skies])s.onUpdate=()=>{s.onUpdate=null;tick()}
    const ready=setInterval(()=>{
      if(!world){clearInterval(ready);return}
      loaded()
      if(world.atlas.image&&world.light.skies.every(s=>s.image))clearInterval(ready)
    },110)
    setTimeout(()=>{clearInterval(ready);if(world){root.classList.add('loaded');tick()}},3200)
    window.addEventListener('resize',()=>{world?.resize();tick()})
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()})
    tick()
  }catch(e){console.error(e);fallback()}
}
requestAnimationFrame(()=>requestAnimationFrame(start))
