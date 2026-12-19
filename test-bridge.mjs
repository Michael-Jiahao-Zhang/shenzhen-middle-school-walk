// Exercise the shipped model without loading browser textures or the rest of campus.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {northBridge,courtWalls} from './src/northBridge.js'
import {obstacles} from './src/navigation.js'
import {plans} from './src/assets.js'

const manifest=JSON.parse(fs.readFileSync('src/app.js','utf8').match(/const manifest=(.+)/)[1])
const glb=gunzipSync(Buffer.concat(manifest.dm.map(([name])=>fs.readFileSync('site/'+name))))
const loader=new GLTFLoader()
loader.register(parser=>({name:'test-bridge',beforeRoot(){
 const j=parser.json
 j.scenes[0].nodes=j.scenes[0].nodes.filter(i=>['courts','footbridge'].includes(j.nodes[i].extras?.guideID))
 j.materials=j.materials.map(({name})=>({name,doubleSided:true}))
}}))
const {scene}=await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'')
northBridge(scene)
scene.updateMatrixWorld(true)
const hall=scene.children.find(m=>m.userData.guideID==='courts')
const stairs=scene.getObjectByName('North crossing walk')
assert.ok(stairs)
const floors=[]
scene.traverse(m=>{if(m.material?.name==='walk')floors.push(m)})
const hit=obstacles(scene,[],[])
const ray=new T.Raycaster()
const down=new T.Vector3(0,-1,0)
const c=Math.cos(.05),s=Math.sin(.05)
const localZ=(x,z)=>c*(z+34.32)-s*(x+20.15)
const roof=hall.children.find(m=>m.material.name==='walk').geometry.attributes.position
let edge=Infinity
for(let i=0;i<roof.count;i++)edge=Math.min(edge,localZ(roof.getX(i),roof.getZ(i)))
const p=stairs.geometry.attributes.position
for(let i=0;i<p.count;i++)assert(localZ(p.getX(i),p.getZ(i))<edge)
const walls=courtWalls(plans.dm.walls)
assert.equal(walls.filter((w,i)=>w!==plans.dm.walls[i]).length,3)
for(const lane of [-1,0,1]){
 let y=6.393
 const a=Math.atan2(3.605,40.538)
 for(let i=0;i<440;i++){
  const t=i*.05-6.6
  const x=-28.072+t*Math.cos(a)-lane*Math.sin(a),z=-80.827+t*Math.sin(a)+lane*Math.cos(a)
  ray.set(new T.Vector3(x,y+.55,z),down)
  const hits=ray.intersectObjects(floors,false)
  assert(hits.length>0,'missing step at '+t)
  const h=hits[0].point.y
  assert(Math.abs(h-y)<.17 && h<=y+.001,'uneven flight at '+t)
  assert(!hit(x,z,h),'blocked lane at '+t)
  assert(!hits.some(r=>r.object.parent===hall),'bridge overlaps court')
  y=h
 }
 assert(y<.1)
}
console.log('North bridge clear of the courts, all three walking lines descend to pavement.')

const {images}=await import('./src/assets.js')
for(const id of ['dmCourts','dmNorthBridge']){
 assert(images[id] && fs.existsSync('site/'+images[id]),'missing thumbnail for '+id)
}
