import * as T from 'three'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

// Dongmen, looking north from Renmin Road. The four staggered, rounded
// roof lights and the flared piers are visible in the Nov 2022 panorama
// 0900570012221129121725200GI. Heights and mullion spacing are estimates.
// Insert after the south span has been shortened, before collision baking.
export function fitCanopy(scene,bridge){
 const steel=bridge.children.find(m=>m.material?.name==='metal').material
 const yaw=-Math.atan2(3.176,60.762),deck=6.393
 const frame=[],lights=[]
 function add(g,tint,batch=frame){
  if(!g.index)g=mergeVertices(g)
  const {position:p}=g.attributes
  const color=new T.Color(tint)
  const rgb=new T.Float32BufferAttribute(new Float32Array(3*p.count),3)
  for(let i=0;i<p.count;i++){
   const k=T.MathUtils.clamp(.81+.048*p.getY(i),.78,1)
   rgb.setXYZ(i,k*color.r,k*color.g,k*color.b)
  }
  g.setAttribute('color',rgb)
  batch.push(g)
 }
 const white=0xf2f1ea,rib=0x93988f
 function box(u,y,v,w,h,d,col=white){
  add(new T.BoxGeometry(w,h,d).translate(u,y,v),col)
 }

 // A broad haunch eases the changing width of the support into the beam.
 // Keep the part below head height outside the clear walking width.
 function fork(u,v,base,top,width,radius,depth){
  const a=width/2,r=radius,y=top-r
  const shape=new T.Shape()
  shape.moveTo(-a,base)
  shape.lineTo(-a,y)
  shape.absarc(-a-r,y,r,0,Math.PI/2,false)
  shape.lineTo(a+r,top)
  shape.absarc(a+r,y,r,Math.PI/2,Math.PI,false)
  shape.lineTo(a,base)
  shape.closePath()
  const g=new T.ExtrudeGeometry(shape,{depth,curveSegments:12,bevelEnabled:false})
  add(g.translate(u,0,v-depth/2),white)
 }

 // Intersect the grid with the rounded outline rather than leaving
 // projecting bars at the tapered ends of the roof.
 function limits(points,axis,t){
  let low=Infinity,high=-Infinity
  for(let k=0;k<points.length;k++){
   const a=points[k],b=points[(k+1)%points.length]
   if((a[axis]>t)===(b[axis]>t))continue
   const s=(t-a[axis])/(b[axis]-a[axis])
   const v=T.MathUtils.lerp(a[1-axis],b[1-axis],s)
   low=Math.min(low,v)
   high=Math.max(high,v)
  }
  return [low,high]
 }
 function light(outline,h,posts){
  const corners=outline.map(([u,v])=>new T.Vector2(u,v))
  const points=[]
  for(let i=0;i<corners.length;i++){
   const p=corners[i],n=corners.length
   const edge=index=>corners[(index+n)%n].clone().sub(p).setLength(1.08).add(p)
   const curve=new T.QuadraticBezierCurve(edge(i-1),p,edge(i+1))
   points.push(...curve.getPoints(9))
  }
  const xy=points.map(p=>p.toArray())
  const start=Math.min(...points.map(p=>p.x)),end=Math.max(...points.map(p=>p.x))
  // Build a continuous white fascia with a narrow inset gasket. The
  // horizontal diffuser seats halfway into the ring.
  const outer=new T.Shape(points)
  const inner=points.map((p,i)=>{
   const d=points[(i+1)%points.length].clone().sub(points[(i+points.length-1)%points.length]).normalize()
   return new T.Vector2(p.x-d.y*.162,p.y+d.x*.162)
  })
  outer.holes.push(new T.Path(inner))
  const rim=new T.ExtrudeGeometry(outer,{depth:.355,bevelEnabled:false})
  add(rim.rotateX(Math.PI/2).translate(0,h,0),white)
  const glass=new T.ShapeGeometry(new T.Shape(points))
  add(glass.rotateX(Math.PI/2).translate(0,h-.112,0),0xbab8ad,lights)
  for(const v of [-1.73,1.73]){
   const [x,X]=limits(xy,1,v)
   box((x+X)/2,h-.26,v,X-x-.12,.225,.176)
   for(const u of posts)fork(u,v,-.15,h-.367,.335,.86,.17)
  }
  for(const v of [-.62,.62]){
   const [x,X]=limits(xy,1,v)
   box((x+X)/2,h-.145,v,X-x-.14,.103,.054,rib)
  }
  const bays=Math.ceil((end-start)/1.08)
  for(let i=1;i<bays;i++){
   const u=start+(end-start)*i/bays
   const [z,Z]=limits(xy,0,u)
   box(u,h-.147,(z+Z)/2,.057,.116,Z-z-.115,rib)
  }
 }

 // Coordinates along and across the bridge from its western survey point.
 // Leave both stair turns open to the sky. The lower lights overlap the
 // high pair in plan, with daylight between their fascia boards.
 light([[2.7,-2.86],[9.74,-2.86],[11.8,2.89],[2.26,2.89]],4.44,[5.95])
 light([[7.76,-2.38],[16.18,-2.38],[14.42,3.23],[8.95,3.23]],3.43,[11.95])
 light([[16.38,-2.96],[30.68,-2.96],[28.69,2.9],[12.31,2.9]],4.46,[17.02,25.2])
 light([[26.75,-2.58],[34.72,-2.58],[33.51,2.98],[26.02,2.98]],3.48,[31.38])

 // Two slim portal frames flank the existing round piers, clear of
 // vehicle lanes. Each one rests on a striped protective plinth.
 for(const v of [-1.88,1.88]){
  box(19.04,-.329,v,21.8,.574,.44)
  for(const u of [9.32,28.76]){
   fork(u,v,-deck+.44,-.609,.427,.93,.434)
   for(let k=0;k<5;k++)
    box(u,-deck+.072+k*.128,v,.92,.128,.916,k%2?0x483f39:0xe8aa63)
  }
 }
 function install(list,material,name){
  const g=mergeGeometries(list)
  g.rotateY(yaw).translate(-81.556,deck,51.48)
  const mesh=new T.Mesh(g,material)
  mesh.name='South crossing '+name
  bridge.add(mesh)
  for(const item of list)item.dispose()
  return mesh
 }
 install(frame,steel,'canopy structure')
 // Diffuse daylight through opal panels. Use scene environment lighting
 // instead of the vertical window shader, which adds reflected interiors.
 const opal=new T.MeshStandardMaterial({name:'Opal roof lights',vertexColors:true,side:T.DoubleSide,
  roughness:.38,metalness:.025,transparent:true,opacity:.46,depthWrite:false,
  emissive:0xeadcbe,emissiveIntensity:.09,envMapIntensity:.55})
 opal.forceSinglePass=true
 const mesh=install(lights,opal,'diffusers')
 // Only the ribs and rims should project opaque shadows onto the deck.
 mesh.customDepthMaterial=new T.MeshDepthMaterial({depthWrite:false,colorWrite:false})
 opal.addEventListener('dispose',()=>mesh.customDepthMaterial.dispose())
}
