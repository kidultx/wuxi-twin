import {plant} from './forest.js'
import {precinct,temple,terrain,hill} from './grounds.js'
import * as T from 'three'
import {sculpture,lotus} from './buddha.js'
import ao from '../assets/ao.bin'
import {lighting} from './light.js'
import {V, cos, sin, PI, max, min, abs, hypot, lerp, smooth} from './mesh.js'
export function createWorld(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.68,16700)
  const light=lighting(scene,renderer)
  let offset=0
  for(let shape of [sculpture,lotus]){
    const geo=shape(),n=geo.attributes.position.count
    const o=ao.length>=offset+n?ao.slice(offset,offset+n):new Uint8Array(n).fill(255)
    geo.setAttribute('occlusion',new T.Uint8BufferAttribute(o,1,true));offset+=n
    light.mesh(geo,'COPPER')
  }
  light.mesh(terrain(),'GROUND',false)
  light.mesh(precinct(),'STONE')
  light.mesh(temple(),'STONE',false)
  const atlas=plant(scene,light);light.set(2)
  function resize(){
    const w=innerWidth,h=innerHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(3500000/(w*h))))
    renderer.setSize(w,h,false)
    camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  resize()
  const radians=PI/180
  function draw(p){
    const angle=p.angle*radians,beta=p.tilt*radians,r=p.dist
    const ratio=camera.aspect
    const screenScale=ratio<.85?min(1.38,.83+.18/ratio):1
    camera.fov=(p.fov||39)*screenScale
    const target=V(p.x||0,p.y,p.z||0)
    camera.position.set(sin(angle)*cos(beta)*r,sin(beta)*r,cos(angle)*cos(beta)*r).add(target)
    // Test the last part of the sightline against the DEM and the tree canopy.
    const eye=camera.position
    let minimum= -60
    for(let i=0;i<=14;i++){
      const f=1-i*.047
      const x=lerp(target.x,eye.x,f),z=lerp(target.z,eye.z,f)
      const R=hypot(x,z)
      let floor=hill(x,z)+17
      if(z>=55&&z<=190){
        const aisle=lerp(5,-31,smooth(57,163,z))
        floor=lerp(aisle,floor,smooth(10,28,abs(x)))
      }else if(z>190&&z<405&&abs(x)<63)floor+=12
      floor=lerp(lerp(17,6,smooth(27,52,R)),floor,smooth(57,68,R))
      const lower=lerp(target.y,max(6,target.y-min(56,r*.30)),smooth(0,-80,z))
      minimum=max(minimum,lower+(floor-lower)/f)
    }
    eye.y=max(eye.y,minimum)
    camera.lookAt(target);camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  return {camera,renderer,scene,light,resize,draw,atlas}
}
