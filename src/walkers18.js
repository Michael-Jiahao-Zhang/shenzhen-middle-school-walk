import {shadows} from './projection18.js'
import * as T from 'three'
import {pose,locate} from './stride18.js'
export function campusLife(model,scene,low){
 const crowd=model.getObjectByName('CAMPUS_LIFE')
 if(!crowd)return {update(){},reset(){},toggle(){}}
 const people=crowd.userData.actors
 crowd.removeFromParent()
 const group=new T.Group(),variants=[],batches=[]
 group.name='Students & staff';scene.add(group)
 const cotton=new T.MeshStandardMaterial({vertexColors:true,roughness:.73,side:T.DoubleSide})
 function batch(g,m,n){
  const mesh=new T.InstancedMesh(g,m,n)
  mesh.frustumCulled=false;mesh.count=0
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.receiveShadow=m===cotton
  group.add(mesh);batches.push(mesh);return mesh
 }
 crowd.traverse(o=>{
  if(!o.isMesh)return
  let {variant:id,joint}=o.userData
  const parts=variants[id]??={}
  parts[joint]=batch(o.geometry,cotton,people.filter(p=>p.id===id).length)
 })
 const silhouette=shadows(group,low)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 for(let [t,a] of [[0,.95],[.4,.63],[.68,.29],[1,0]])grad.addColorStop(t,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const shade=batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),color:0x171421,transparent:true,opacity:.47,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),people.length*6)
 const root=new T.Matrix4(),m=new T.Matrix4(),p=new T.Vector3(),sphere=new T.Sphere(p,1.28),frustum=new T.Frustum()
 function ellipse(x,y,z,w,h,yaw){
  m.makeRotationY(yaw);m.elements[0]*=w;m.elements[2]*=w;m.elements[8]*=h;m.elements[10]*=h
  m.setPosition(x,y,z);shade.setMatrixAt(shade.count++,m)
 }
 let start=0,offCamera=new Set()
 function update(now,cam,warm){
  if(!group.visible)return
  frustum.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(let b of batches)b.count=0
  silhouette.begin()
  let t=Math.max(0,now-start)
  for(const a of people){
   if(offCamera.has(a))continue
   let [x,y,z,yaw]=locate(a,t)
   p.set(x,y+.86,z)
   let dist=p.distanceTo(cam.position)
   if(dist>(low?87:177)||!frustum.intersectsSphere(sphere)||Math.hypot(x-cam.position.x,z-cam.position.z)<.46&&cam.position.y<y+1.92)continue
   const P=pose(a,t),size=a.size
   root.makeRotationY(yaw).scale(p.setScalar(size)).setPosition(x,y,z)
   let parts=variants[a.id]
   for(let k in parts){
    let mesh=parts[k];mesh.setMatrixAt(mesh.count++,m.multiplyMatrices(root,P[k]))
   }
   if(dist>60)continue
   let h=y+.012
   ellipse(x,h,z,1.06,1.22,yaw)
   for(let s of [-1,1]){
    p.set(.094*s,.018,.04).applyMatrix4(P['shoe'+s]).applyMatrix4(root)
    if(p.y<y+.135)ellipse(p.x,h+.001,p.z,.279,.50,yaw)
   }
   if(dist<(low?8:17)&&silhouette.cast(root,P,a,x,y,z,warm))continue
   const dx=warm?2.56:-.533,dz=warm?-1.44:-.689,yDir=Math.atan2(dx,dz),len=Math.hypot(dx,dz)
   for(let j of [.38,1,1.48])ellipse(x+dx*j*size,h,z+dz*j*size,j===1?.88:.59,.4+len*size*(j===1?1.16:.92),yDir)
  }
  silhouette.end()
  for(let b of batches){b.visible=b.count>0;if(b.visible)b.instanceMatrix.needsUpdate=true}
 }
 return {update,selectCast(exclude=[]){offCamera=new Set(exclude.map(i=>people[i]))},reset(now){start=now},toggle(v){group.visible=v}}
}
