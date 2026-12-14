import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
// Positions in the Blender layer have already been transformed to world metres.
// Coalesce colour variants per building and finish. Never merge with old GLB
// nodes. Their identifiers drive geographic labels, floor tests and navigation.
export function studioLayer(scene,low){
 const groups=new Map(),lod=[]
 scene.traverse(o=>{
  if(!o.isMesh||!o.userData.studio)return
  const m=o.material
  if(m.name==='bronze')return
  const kind=m.userData.kind||m.name
  const geo=o.geometry
  if(!geo.boundingSphere)geo.computeBoundingSphere()
  let center=geo.boundingSphere.center
  const cell=/leaf|twig/.test(kind)?19:54
  const key=[o.userData.origin.startsWith('Tree pit')?'roots':'',Math.round(center.x/cell),Math.round(center.z/cell),kind].join('/')
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(o)
 })
 for(const a of groups.values()){
  const o=a[0],kind=o.material.userData.kind||''
  if(a.length>1){
   const geo=mergeGeometries(a.map(c=>c.geometry))
   if(geo){for(const c of a){c.geometry.dispose();if(c!==o)c.removeFromParent()}o.geometry=geo}
  }
  o.geometry.computeBoundingSphere()
  if(/leaf|twig|cast |root|litter|herb/.test(kind))lod.push([o,/cast /.test(kind)?(low?27:60):(low?58:110)])
  if(kind==='Low iron glass'){
   o.material.depthWrite=false;o.material.transparent=true;o.material.side=T.FrontSide;o.renderOrder=2
  }
  if(kind==='Opal diffuser')o.material.emissiveIntensity=2.35
 }
 return p=>{for(const [o,r] of lod){
  const b=o.geometry.boundingSphere
  o.visible=p.distanceToSquared(b.center)<(b.radius+r)**2
 }}
}
