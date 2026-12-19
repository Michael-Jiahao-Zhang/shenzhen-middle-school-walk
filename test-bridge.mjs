// Exercise the shipped model without loading browser textures or the rest of campus.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {northBridge,courtWalls} from './src/northBridge.js'
import {fitCampus,fitPlan,viewNear} from './src/campusFit.js'
import {obstacles} from './src/navigation.js'
import {plans} from './src/assets.js'

const manifest=JSON.parse(fs.readFileSync('src/app.js','utf8').match(/const manifest=(.+)/)[1])
async function loadCampus(site){
 const ng=site==='ng'
 const glb=gunzipSync(Buffer.concat(manifest[site].map(([name])=>fs.readFileSync('site/'+name))))
 const loader=new GLTFLoader()
 loader.register(parser=>({name:'test-bridge',beforeRoot(){
  const j=parser.json
  j.scenes[0].nodes=j.scenes[0].nodes.filter(i=>j.nodes[i].mesh!==undefined&&i!==1)
  j.materials=j.materials.map(({name})=>({name,doubleSided:true}))
 }}))
 const {scene}=await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'')
 if(!ng)northBridge(scene)
 fitCampus(scene,ng)
 scene.updateMatrixWorld(true)
 return scene
}
const scene=await loadCampus('dm')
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

function checkWalk(model,plan,path,start){
 const blocked=obstacles(model,plan.trees,plan.river)
 const surfaces=[]
 model.traverse(m=>{
  if(m.material?.name==='walk'||(m.parent?.userData.guideID==='dining'&&m.material?.name==='stone'))surfaces.push(m)
 })
 let y=start
 for(let k=1;k<path.length;k++){
  const [x0,z0]=path[k-1], [dx,dz]=[path[k][0]-x0,path[k][1]-z0]
  const count=Math.ceil(Math.hypot(dx,dz)/.075)
  for(let i=0;i<=count;i++){
   const x=x0+dx*i/count,z=z0+dz*i/count
   ray.set(new T.Vector3(x,y+.55,z),down)
   const h=ray.intersectObjects(surfaces,false)[0]?.point.y
   assert(Math.abs(h-y)<.18,'unexpected floor height at '+[x,z,y,h])
   assert(!blocked(x,z,h),'obstacle at '+[x,z,h])
   y=h
  }
 }
 return y
}
const dm=fitPlan(plans.dm,false)
const south=[[-82.86,66.68],[-81.556,51.48],[-42.594,53.516],[-41.14,38.55]]
assert(checkWalk(scene,dm,south,.05)<.3)
const ng=await loadCampus('ng')
const across=[[93,-21],[103,-21],[103,-98.3],[106,-98.3]]
assert(Math.abs(checkWalk(ng,plans.ng,across,5.1)-5.136)<.01)
const water=ng.children.find(o=>o.name.includes('笔架山河')).children.filter(o=>o.material.name==='water')
const apron=ng.children.find(o=>o.name.includes('滨河铺地')).children.filter(o=>o.material.name==='plaza')
let samples=0
for(let x=64;x<78;x+=.25)for(let z=-80;z<-58;z+=.25){
 ray.set(new T.Vector3(x,1,z),down)
 if(!ray.intersectObjects(water,false).length)continue
 samples++
 assert(!ray.intersectObjects(apron,false).length,'paving in river at '+[x,z])
}
assert(samples>1000)
for(const alt of [150,250,400,550,1080,1550]){
 const near=viewNear(alt,false,0)
 assert(alt*alt/(near*2**24)<.002,'overhead precision insufficient at '+alt)
}
assert.equal(viewNear(1.72,false,0),.128)
console.log('South crossing, river gallery,',samples,'river samples and six flight heights verified.')

// The central plaza and hall must meet at one seam. Their surfaces
// previously overlapped for several metres across the width of the steps.
const terraces=scene.children.filter(o=>o.userData.guideID==='liren'||o.name.includes('凤凰木广场'))
 .flatMap(o=>o.children.filter(m=>m.material?.name==='walk'))
assert(terraces.length>=2)
for(let x=20;x<58;x+=.5){
 const seam=(7.45+Math.sin(.041)*(x-39))/Math.cos(.041)-.12
 for(const offset of [-.04,.04]){
  ray.set(new T.Vector3(x,1.2,seam+offset),down)
  const surfaces=new Set(ray.intersectObjects(terraces,false).filter(h=>h.face.normal.y>.99&&Math.abs(h.point.y-1.12)<.0001).map(h=>h.object.parent))
  assert.equal(surfaces.size,1,'plaza seam at '+[x,seam+offset])
 }
}
