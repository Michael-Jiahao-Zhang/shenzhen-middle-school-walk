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
for(const id of ['dmCourts','dmNorthBridge','dmSouthBridge','dmStandExit']){
 assert(images[id] && fs.existsSync('site/'+images[id]),'missing thumbnail for '+id)
}

function checkWalk(model,plan,path,start){
 const blocked=obstacles(model,plan.trees,plan.river)
 const surfaces=[]
 model.traverse(m=>{
  if(m.userData.atriumFloor||m.material?.name==='walk'||(m.parent?.userData.guideID==='dining'&&m.material?.name==='stone'))surfaces.push(m)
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
// Across the north span, turn onto the white aisle, including its outer lanes.
for(const lane of [-.78,0,.78]){
 const c=Math.cos(.581), s=Math.sin(.581)
 const stand=r=>[-116.5184+r*c-lane*s,-52.987-r*s-lane*c]
 const exit=checkWalk(scene,dm,[[-57,-83.4-lane],[-68.6,-84.44-lane],stand(56.1),stand(45.56)],6.393)
 assert(exit<.3)
}
// Check the street-facing enclosure at ground and shoulder height, including
// the gate, plus both clear sides of the service lane behind the stands.
const enclosure=scene.getObjectByName('North stand tile')
const westward=new T.Vector3(-1,0,0)
for(let z=-90.1;z<-76;z+=.15)for(const y of [.15,1,1.8,2.6]){
 ray.set(new T.Vector3(-62,y,z),westward)
 const face=ray.intersectObject(enclosure,false)[0]
 if(z>-88.88&&z<-85.92&&y<2.32){
  assert(!face||face.distance>6,'street gate sealed at '+[z,y])
 }else if(z<-89.67||z>-85.14||y>2.32){
  assert(face&&face.distance<8,'open street wall at '+[z,y])
 }
}
// Follow the under-stand camera in both directions. Check real meshes
// as well as the movement solver, including objects above its height cap.
const way=new T.Vector3(16.377,0,-7.85).normalize()
const side=new T.Vector3(-way.z,0,way.x)
const standParts=scene.children.find(o=>o.userData.guideID==='footbridge').children
const overhead=new T.Vector3(0,1,0)
const exitHit=obstacles(scene,dm.trees,dm.river)
let exits=0
for(const lane of [-.50,-.25,0,.25,.50]){
 for(const dir of [1,-1]){
  let prev=new T.Vector3(-84.04,0,-79.55).addScaledVector(side,lane).addScaledVector(way,dir===1?0:20.5)
  for(let j=0;j<=410;j++){
   const next=prev.clone().addScaledVector(way,dir*.05)
   ray.set(new T.Vector3(next.x,.52,next.z),down)
   const y=ray.intersectObjects(floors,false)[0]?.point.y??0
   assert(Math.abs(y-prev.y)<.11,'gate sill height '+[j,y])
   next.y=y
   assert(!exitHit(next.x,next.z,y,prev.x,prev.z),'blocked exit '+[j,lane,dir,next.x,next.z])
   ray.set(new T.Vector3(next.x,y+.016,next.z),overhead)
   const ceiling=ray.intersectObjects(standParts,false)[0]
   assert(!ceiling||ceiling.distance>2,'low clearance in passage '+[j,ceiling?.point.y])
   prev=next
   exits++
  }
 }
}
console.log(exits,'under-stand passage checks passed.')
const roads=[]
scene.traverse(o=>{if(o.material?.name==='asphalt')roads.push(o)})
for(const seed of [56755,31045]){
 const [x,,z]=dm.trees.find(row=>row[5]===seed)
 ray.set(new T.Vector3(x,1,z),down)
 assert.equal(ray.intersectObjects(roads,false).length,0,'tree in street '+seed)
}
console.log('North stand connected to the road span, enclosed and clear to the track.')
const south=[[-82.86,66.68],[-81.556,51.48],[-42.594,53.516],[-41.14,38.55]]
assert(checkWalk(scene,dm,south,.05)<.3)
// Check the two formerly absent segments, including both joins, with
// the same collision index used for walking along Renmin Road.
const fieldEdge=dm.boundary[1].slice(-3)
const onEdge=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
for(let j=1;j<fieldEdge.length;j++){
 for(let i=0;i<=1600;i++){
  const [x,z]=onEdge(fieldEdge[j-1],fieldEdge[j],i/1600)
  // End the field-side enclosure at the actual south jamb.
  if(z>-85.17)assert(hit(x,z,.05),'open perimeter at '+[x,z])
 }
}
// The underside is solid up to the stringer. Test from the track side,
// not from the road where the fence would mask a missing stair wall.
const support=scene.getObjectByName('South stair support tile')
assert(support)
const acrossStair=new T.Vector3(15.44,0,1.386).normalize()
for(let i=0;i<=70;i++){
 const t=i/70
 const x=-81.556-1.386*t,z=51.48+15.44*t
 for(let y=.17;y<(t<.1?5.71:6.34*(1-t)/.898-.33);y+=.24){
  ray.set(new T.Vector3(x,y,z).addScaledVector(acrossStair,-4),acrossStair)
  const face=ray.intersectObject(support,false)[0]
  assert(face&&face.distance<3,'hole under the west stair at '+[x,y,z])
 }
}
// Three lines across the landing and western descent, including the
// transition between the two sets of handrails.
for(const lane of [-.92,0,.92]){
 const foot=[-82.92+lane,66.77+.09*lane]
 const bend=[-81.556+lane,51.48+.09*lane]
 assert(Math.abs(checkWalk(scene,dm,[foot,bend],.053)-6.393)<.02)
}
assert(!hit(-83.13,69,.05),'stair exit blocked')
assert(!hit(-66,51,.05),'blocked road under the span')
console.log('Track perimeter, south stair walls, exit and underpass verified.')
const ng=await loadCampus('ng')
const ngPlan=fitPlan(plans.ng,true)
const mid=-57.1295
for(const lane of [-.45,0,.45]){
 const y=checkWalk(ng,ngPlan,[[mid+lane,-7],[mid+lane,9]],5)
 assert(Math.abs(y-5)<.04)
 const h=checkWalk(ng,ngPlan,[[mid,1.059+lane],[-36,1.059+lane]],5.01)
 assert(Math.abs(h-11.133)<.03)
}
console.log('Library crossing and east exit clear on three walking lines.')
// Test the actual clipped glass, door reveals and atrium geometry.
function verifyLibrary(){
 const floors=[],lot=[]
 ng.traverse(o=>{
  if(o.isMesh&&o.userData.atriumFloor)floors.push(o)
  if(o.isMesh&&/西北教学楼|椭圆天井|Covered_promenade/.test(o.parent.name))lot.push(o)
 })
 const plan=ngPlan
 const hit=obstacles(ng,plan.trees,plan.river)
 let samples=0
 for(const [u,v,offset] of [[727,689,0],[727,753,-2.23],[727,753,2.1],[727,852,.47],[747,521,-.1]]){
  const x=(u-950)*.353,z=(v-750)*.353+offset
  const slope=u===747?13/(747-684.02):0
  for(const lane of [-.4,0,.4]){
   let prev=5
   for(let a=-97;a<x+6;a+=.07){
    const b=z+lane+slope*(a-x)
    ray.set(new T.Vector3(a,prev+.55,b),down)
    const y=ray.intersectObjects(floors,false)[0]?.point.y
    assert(!hit(a,b,y),'obstruction on approach '+[a,b,y,lane])
    assert(Math.abs(y-prev)<.09,'floor discontinuity '+[a,b,y,prev])
    prev=y;samples++
   }
   for(let h=5.09;h<7.8;h+=.19){
    ray.set(new T.Vector3(x-2,h,z+lane-2*slope),new T.Vector3(1,0,slope).normalize())
    ray.far=5
    const obstacle=ray.intersectObjects(lot,false)[0]
    assert(!obstacle,'door blocked by '+[obstacle?.object.name,obstacle?.point.x,obstacle?.point.z,h])
    ray.far=Infinity
   }
  }
 }
 assert(hit(-78.72,.8825,5.037),'centre pier deleted')
 assert(hit(-78.06,-25.29,5.037),'adjacent arch deleted')
 console.log('4 spans, 5 portals, 15 routes, '+samples+' floor and obstacle tests, centre pier and adjoining arch verified')

  const walls=plan.walls.map(p=>{let xs=p.map(a=>a[0]),zs=p.map(a=>a[1]);return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs),p]})
  function blocked(x,z){
  return walls.some(([left,right,top,bottom,p])=>{
   if(x<left||x>right||z<top||z>bottom)return false
   let inside=false
   for(let j=0,k=p.length-1;j<p.length;k=j++){
    const [a,b]=p[j],[u,v]=p[k]
    if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)inside=!inside
   }
   return inside
  })
 }
 const rx=13.9435,rz=6.4599,X=-53.4795,Z=1.059
 const overhead=lot.filter(o=>o.parent.name.includes('椭圆'))
 const up=new T.Vector3(0,1,0), probe=new T.Raycaster()
 probe.far=1.97
 let total=0
 function check(label,path,start,steplen=.065){
  let y=start,from=path[0],nSteps=0
  for(let j=1;j<path.length;j++){
    const [a,b]=path[j-1],[A,B]=path[j],n=Math.ceil(Math.hypot(A-a,B-b)/steplen)
    for(let i=1;i<=n;i++){
      const x=a+(A-a)*i/n,z=b+(B-b)*i/n
      ray.set(new T.Vector3(X+x,y+.55,Z+z),down)
      const p=ray.intersectObjects(floors,false)[0],h=p?.point.y||0
      const obs=hit(X+x,Z+z,h,X+from[0],Z+from[1])
      assert(!obs,label+' collision at '+[x,z,h,y])
      assert(Math.abs(y-h)<.18,'jump at '+[x,z,h,y])
      if(y<4.2)assert(!(blocked(X+x,Z+z)&&!blocked(X+from[0],Z+from[1])),'legacy wall at '+[x,z,h,y])
      if(Math.abs(x)<15&&Math.abs(z)<8&&nSteps%3===0){
       probe.set(new T.Vector3(X+x,h+.02,Z+z),up)
       const face=probe.intersectObjects(overhead,false)[0]
       assert(!face,'low headroom '+[x,z,h,y,face?.object.name,face?.point.y])
      }
      nSteps++;from=[x,z];y=h
    }
  }
  total+=nSteps

 }
 for(let s of [-1,1])for(let lane of [-.2,0,.2]){
  const curve=[[-3.65,0],[-12.27+lane,0]]
  for(let k=0;k<=32;k++){
    let t=k/32*Math.PI/2
    curve.push([-5.28-(6.99-.59*Math.sin(2*t)**1.5-lane)*Math.cos(t),s*(1.105+(3.91-.59*Math.sin(2*t)**1.5-lane)*Math.sin(t))])
  }
  curve.push([-3.65,s*(5.015-lane)],[-3.65,0])
  check('curve '+s+' lane '+lane,curve,5.01);check('reverse '+s+' lane '+lane,curve.reverse(),5.01)
 }
 for(let s of [-1,1]){
  const path=Array.from({length:65},(_,i)=>{const a=i*Math.PI/64,c=Math.cos(a),d=Math.sin(a),w=(.8+2.1*c**8)/Math.hypot(c/rx,d/rz);return [rx*c+w*c/rx,s*(rz*d+w*d/rz)]})
  check('ring '+s,[[31,s*7.5],[28.12,s*7.5],[28.12,0],...path,[-20,0]],11.119)
 }
 for(let v of [-2.23,2.1]){
  const x=-78.719-X,z=1.059+v-Z
  check('from promenade '+v,[[-43,z],[x,z],[-18,z],[-18,7.8*Math.sign(z)],[-3.65,7.8*Math.sign(z)],[-3.65,0],[21,0]],5)
 }
 console.log('Verified both curved stairs, roof paths and both double-door approaches over',total,'steps.')
}
verifyLibrary()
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
