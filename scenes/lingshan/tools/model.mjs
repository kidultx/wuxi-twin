import * as THREE from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {sculpture,lotus} from '../src/buddha.js'
import {precinct} from '../src/precinct.js'

// GLTFExporter only reads binary Blobs for this texture-free model.
globalThis.FileReader ??= class{
  async readAsArrayBuffer(blob){
    this.result=await blob.arrayBuffer()
    this.onloadend?.()
  }
}
const model=new THREE.Group()
model.name='无锡灵山大佛'
model.userData={units:'m',description:'依公开标称高度制作的三维美术复原，细部为近似造型。'}
const ao=readFileSync('assets/ao.bin')
let offset=0
for(const [name,g,stone] of [['佛身',sculpture(),false],['莲花座',lotus(),false],['三层基座',precinct(true),true]]){
  let {position,normal,color}=g.attributes
  assert.equal(color.count,position.count)
  assert(position.array.every(Number.isFinite))
  const colors=new Uint8Array(position.count*4)
  const v=new THREE.Vector3()
  for(let i=0;i<color.count;i++){
    // Trim the small foundation and post overlaps that sit below the plaza.
    if(stone && position.getY(i)<0)position.setY(i,0)
    const occ=stone?1:.20+.80*ao[offset+i]/255
    for(let j=0;j<3;j++){
      const ch=color.array[i*3+j]
      colors[i*4+j]=Math.round(255*Math.min(1,ch**2.16*occ))
    }
    colors[i*4+3]=255
    v.fromBufferAttribute(normal,i)
    if(v.lengthSq()<.00001)v.set(0,1,0)
    v.normalize();normal.setXYZ(i,v.x,v.y,v.z)
  }
  if(!stone)offset+=color.count
  g.setAttribute('color',new THREE.Uint8BufferAttribute(colors,4,true))
  const mat=new THREE.MeshStandardMaterial({color:stone?0xffffff:0xeeb773,vertexColors:true,roughness:stone?.82:.4,metalness:stone?.05:.52,side:THREE.DoubleSide})
  mat.name=stone?'石材':'铜像'
  const mesh=new THREE.Mesh(g,mat)
  mesh.name=name
  model.add(mesh)
}
assert.equal(offset,ao.length,'Geometry changed, rerun node tools/bake.mjs')
const data=await new GLTFExporter().parseAsync(model,{binary:true})
const {scene}=await new GLTFLoader().parseAsync(data,'')
const names=[],bounds={}
scene.traverse(child=>{
  if(!child.isMesh)return
  names.push(child.name)
  const geom=child.geometry
  assert(geom.index.array.every(n=>n<geom.attributes.position.count))
  bounds[child.name]=new THREE.Box3().setFromObject(child)
})
assert.equal(names.length,3)
assert.equal(bounds['佛身'].max.y,101.5)
assert.equal(bounds['莲花座'].min.y,13.5)
// The stone deck meets the lotus at 13.5 m. Rail finials project 1.18 m above it.
assert(Math.abs(bounds['三层基座'].max.y-14.68)<.0001)
const base=scene.getObjectByName('三层基座')
assert(Array.from(base.geometry.attributes.position.array).some((v,i)=>i%3===1&&v===13.5))
assert.equal(bounds['三层基座'].min.y,0)
const file=process.argv[2]||'lingshan.glb'
writeFileSync(file,new Uint8Array(data))
console.log({file,names,bytes:data.byteLength,bounds})
