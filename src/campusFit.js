import {fitCanopy} from './southCanopy.js'
import {northStand} from './northStand.js'
import {fitSideBridges} from './sideBridges.js'
import {fitAtrium} from './atrium.js'
import {encloseField} from './fieldEdge.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Coordinates in the two released meshes are baked in local metres. Apply
// corrections before generating collision segments, reflection masks and shadows.
const near=(a,b)=>Math.abs(a-b)<.0002
const part=(parent,name)=>parent.children.find(o=>o.material?.name===name)
const group=(scene,id)=>scene.children.find(o=>o.userData.guideID===id)
function edit(mesh,change){
 const g=mesh.geometry,{position:p,color,uv}=g.attributes
 for(let i=0;i<p.count;i++)change(p,i,p.getX(i),p.getY(i),p.getZ(i),color,uv)
 g.computeBoundingBox()
 g.computeBoundingSphere()
}

// With a fixed near plane, the eye-space depth step grows quadratically.
// Keep it below about 1.4 mm at ground level in high, free flights. Maintain
// close focus around buildings and at eye level.
export function viewNear(alt,orbit,distance){
 const normal=orbit?Math.max(.18,distance*.005):alt<.68?.043:.128
 return Math.max(normal,Math.max(0,alt-38)**2*.000058)
}

const slope=3.176/60.762
const eastShift=-21.8
// The original third pier follows the shortened southern span. Move the
// other two piers along their own bridge axes to clear the street drain
// and the school boundary, including the full width of their footing.
const piers=[
 {x:-32.57,z:54.04,dx:-11.15,grade:slope},
 {x:-53.462,z:52.948,dx:.64,grade:slope},
 {x:-35.043,z:-81.447,dx:-1.63,grade:3.605/40.538}
]
const pierAt=(x,z)=>piers.find(p=>Math.abs(x-p.x)<1&&Math.abs(z-p.z)<1.7)
export function fitPlan(plan,ng){
 if(ng){
  const trees=plan.trees.map(t=>{
   const [x,y,z,h,r,seed]=t
   return seed===55893?[x-1.55,y,z,h,r*.69,seed]:t
  })
  // Remove the two footprint blockers for the former single-level stairs.
  const walls=plan.walls.filter(poly=>!poly.every(([x,z])=>x>-67.1&&x<-56.6&&z>-.3&&z<2.41))
  return {...plan,trees,walls}
 }
 // Keep the collision footprints aligned with all three circular piers.
 const walls=plan.walls.map(poly=>{
  if(poly.length!==4)return poly
  const pier=pierAt(...poly[0])
  if(!pier||!poly.every(([x,z])=>pierAt(x,z)===pier))return poly
  return poly.map(([x,z])=>[x+pier.dx,z+pier.dx*pier.grade])
 })
 const trees=plan.trees.map(row=>{
  const [x,y,z,h,r,seed]=row
  // Restore both trees to a planted pavement across the service lane.
  if(seed===31045)return [-74.48,y,-109.6,h,r*.76,seed]
  if(seed===56755)return [-85,y,-111,h,r*.76,seed]
  if(seed===13448)return [x,y,z+2,h,r*.63,seed]
  if(seed===7331||seed===33376)return [x+6,y,z,h,r*.82,seed]
  if(seed===65882||seed===57813)return [x-.24,y,z,h,r*.66,seed]
  return row
 })
 return {...plan,walls,trees}
}

// OSM way 493104725 ends at the north-west corner of Lixing Hall
// (way 493104705). Keep the turn and descent outside the facade. The
// stairs and guardrails are an interpretation, not a measured floor plan.
function southBridge(bridge){
 for(const mesh of bridge.children){
  if(mesh.name.startsWith('North crossing'))continue
  const kind=mesh.material.name
  edit(mesh,(p,i,x,y,z,color,uv)=>{
   // Set the top tread just below the abutment, preserving the deck datum.
   if(kind==='walk'&&near(y,6.393)&&color.getX(i)<.79){
    y=6.382
    p.setY(i,y)
   }
   if(kind==='concrete'&&y<5.91){
    const pier=pierAt(x,z)
    if(pier){
     p.setXYZ(i,x+pier.dx,y,z+pier.dx*pier.grade)
     return
    }
   }
   if(z<0)return
   let dx=0
   if(x> -22.88)dx=eastShift // end of deck, fascia and complete stair assembly
   else if(kind==='metal'||kind==='plain'){
    // Preserve the sign and letters at full size. Compress only the rails.
    const lateral=(z-51.48-slope*(x+81.556))/Math.hypot(1,slope)
    const sign=Math.abs(lateral)>1.617&&x>-54&&x<-48
    if(sign||kind==='plain')dx=eastShift/2
    else if(x>-80&&y>=6.39){
     const along=(x+81.556+slope*(z-51.48))/Math.hypot(1,slope)
     dx=eastShift*(along-2.565)/(Math.hypot(60.762,3.176)-5.13)
    }
   }
   if(!dx)return
   p.setXYZ(i,x+dx,y,z+dx*slope)
   if(uv&&kind==='walk'&&y>6.39)uv.setXY(i,(x+dx)/4,(z+dx*slope)/4)
  })
 }
 // Return rails around the exposed edges of the three turning landings.
 const bars=[]
 function rail(x,z,u,v){
  const length=Math.hypot(u-x,v-z),yaw=Math.atan2(z-v,u-x)
  const count=Math.ceil(length/.245)
  function bar(t,h,w,b,d){
   const g=new T.BoxGeometry(w,b,d).rotateY(yaw).translate(x+(u-x)*t,6.393+h,z+(v-z)*t)
   const colors=new T.Float32BufferAttribute(new Float32Array(72),3)
   for(let i=0;i<24;i++)colors.setXYZ(i,.577,.616,.592)
   bars.push(g.setAttribute('color',colors))
  }
  for(let i=0;i<count;i++)bar(i/count,.606,.047,1.212,.047)
  for(const h of [.182,.81,1.214])bar(.5,h,length,.064,.068)
 }
 function turn(x,z,angle,side,skew){
  const c=Math.cos(angle),s=Math.sin(angle)
  const at=(a,b)=>[x+c*a-s*b,z+s*a+c*b]
  const corners=[[2.565,-side*1.576],[-1.36,-side*1.576],[-1.36,side*1.576]]
  if(skew)corners.push([-.75,side*1.576])
  for(let i=1;i<corners.length;i++)rail(...at(...corners[i-1]),...at(...corners[i]))
  rail(...at(skew?1.02:1.44,side*1.576),...at(2.565,side*1.576))
 }
 turn(-81.556,51.48,Math.atan(slope),1,false)
 turn(-20.794+eastShift,54.656+eastShift*slope,Math.PI+Math.atan(slope),1,false)

 const rails=new T.Mesh(mergeGeometries(bars),part(bridge,'metal').material)
 rails.name='Landing guardrails'
 bridge.add(rails)
}

function dongmen(scene){
 const bridge=group(scene,'footbridge')
 southBridge(bridge)
 fitCanopy(scene,bridge)
 northStand(scene,bridge)
 encloseField(scene,bridge)
 // Move the complete fixture clear of the new double gate.
 const lights=scene.children.find(o=>o.name.includes('庭院灯'))
 for(const mesh of lights.children)edit(mesh,(p,i,x,y,z)=>{
  if(Math.abs(x+64.88)<.45&&Math.abs(z+89)<.45)p.setXYZ(i,x+.25,y,z-2.88)
 })
 // Trim the plaza against Liren's angled front edge, in the hall's local frame.
 const plaza=scene.children.find(o=>o.name.includes('凤凰木广场'))
 const c=Math.cos(.041),s=Math.sin(.041)
 edit(part(plaza,'walk'),(p,i,x,y,z,color,uv)=>{
  if(z>5||x<15||x>61)return
  const edge=(7.45+s*(x-39))/c-.12
  if(z>=edge)return
  p.setZ(i,edge)
  if(y>1.11)uv.setY(i,edge/4)
 })
 edit(part(plaza,'stone'),(p,i,x,y,z)=>{
  if(near(y,1.12))p.setY(i,1.129)
 })
 // The last tile used to occupy the same plane as the court apron.
 edit(part(group(scene,'courts'),'walk'),(p,i,x,y,z)=>{
  if(z>20&&z<22&&x>-30&&x<-25&&near(y,6.393))p.setY(i,6.382)
 })
}

function nigang(scene){
 fitAtrium(scene)
 fitSideBridges(scene)
 diningLandings(group(scene,'dining'))
 // Garden beds were exported with a second copy of the atrium slab.
 // Keep the continuous library and east-court slabs, including the voids.
 for(const wing of scene.children.filter(o=>/西南教学楼|东南教学楼/.test(o.name))){
  const g=part(wing,'plaza').geometry, p=g.attributes.position
  const slab=i=>near(p.getY(i),10.516)||near(p.getY(i),10.986)
  const keep=[],ix=g.index.array
  for(let i=0;i<ix.length;i+=3){
   if(!(slab(ix[i])&&slab(ix[i+1])&&slab(ix[i+2])))keep.push(ix[i],ix[i+1],ix[i+2])
  }
  g.setIndex(keep)
 }
 // The two approach roads share an elevation where the slip roads
 // meet the main carriageway. Recess the lighter underlay at these joins.
 const roads=scene.children.find(o=>o.name.includes('Arterial'))
 edit(part(roads,'asphalt'),(p,i,x,y,z,color)=>{
  if(near(y,.016)&&x< -210&&z>20&&color.getX(i)>.15)p.setY(i,.011)
 })
 edit(part(group(scene,'clockcourt'),'brick'),(p,i,x,y,z,color)=>{
  if(near(y,28)&&color.getX(i)>.59)p.setY(i,27.987)
 })
 const paving=scene.children.find(o=>o.name.includes('滨河铺地'))
 // Miter the east court at the river bend. Move the shared corner in both
 // adjacent quads and reproject its UV, keeping the planting strip clear.
 edit(part(paving,'plaza'),(p,i,x,y,z,color,uv)=>{
  if(!near(z,-75)||!near(y,.029)||!(near(x,65)||near(x,77)))return
  const bank=near(x,65)?-71.42:-59.32
  p.setZ(i,bank)
  uv.setY(i,bank/3)
 })
 // The rooftop playing surface and runoff use two shades of blue in
 // World Imagery. Retain the baked shading and the white court markings.
 edit(part(group(scene,'tennis'),'track'),(p,i,x,y,z,color)=>{
  const inner=color.getZ(i)>.32
  const shade=inner?color.getZ(i)/.51:color.getY(i)/.341
  const rgb=inner?[.026,.068,.163]:[.075,.184,.309]
  color.setXYZ(i,rgb[0]*shade,rgb[1]*shade,rgb[2]*shade)
 })
}
export function fitCampus(scene,ng){
 if(ng)nigang(scene)
 else dongmen(scene)
}

// Link the covered span to the oblique dormitory terrace and the narrower
// dining-side return. The details of these two thresholds are inferred.
function diningLandings(dining){
 const line=x=>-100.1362+(x-93.5337)*6.2/27.4
 const west=100.475,east=109.725
 const parts={brick:[],stone:[]}
 for(const kind of ['brick','stone']){
  edit(part(dining,kind),(p,i,x,y,z)=>{
   const parapet=kind==='brick'?y>5.075:y>6.2
   if(!parapet||y>6.4)return
   if(near(x,106)&&z>-23.46&&z< -23.07)p.setX(i,west+.29)
   if(x>120.9&&x<121.01&&Math.abs(z-line(x))<.36){
    p.setXYZ(i,west+.29,y,z+line(west+.29)-line(x))
   }
  })
 }
 function slab(kind,x1,x2,z1,z2,y,h){
  const g=new T.BoxGeometry(1,h,1),p=g.attributes.position
  const color=new T.Color(kind==='stone'?0xe2d6bf:0xbd7553)
  const rgb=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)<0?x1:x2
   const z=p.getZ(i)<0?z1(x):z2(x)
   const height=p.getY(i)+y-h/2
   p.setXYZ(i,x,height,z)
   rgb.setXYZ(i,color.r,color.g,color.b)
   if(Math.abs(g.attributes.normal.getY(i))>.5)g.attributes.uv.setXY(i,x/6,z/6)
   else g.attributes.uv.setXY(i,(x+z)/3.05,-height/3.05)
  }
  g.computeVertexNormals()
  g.setAttribute('color',rgb)
  parts[kind].push(g)
 }
 const wall=(x1,x2,z1,z2)=>{
  slab('brick',x1,x2,z1,z2,6.27,1.16)
  slab('stone',x1-.022,x2+.022,z1,z2,6.365,.123)
 }
 for(const [x2,from,to] of [[east,line,()=>-94.4],[105.85,()=>-30.45,()=>-23.405]]){
  slab('brick',west,x2,from,to,5.052,.64)
  slab('stone',west,x2,from,to,5.132,.09)
  wall(west,west+.3,from,to)
 }
 wall(east-.3,east,line,()=>-94.4)
 wall(east-.3,120.95,x=>line(x)-.29,line)
 for(const [kind,geos] of Object.entries(parts)){
  const mesh=new T.Mesh(mergeGeometries(geos),part(dining,kind).material)
  mesh.name='River gallery landings '+kind
  dining.add(mesh)
 }
}
