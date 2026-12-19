import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Dongmen, metres in the baked scene. OSM 493104726 shares its eastern
// endpoint with steps 1412141690. The roof ends south of that flight in
// Esri World Imagery. Heights, stair divisions and fencing are illustrative.
const c=Math.cos(.05), s=Math.sin(.05), deck=6.393
const localZ=(x,z)=>c*(z+34.32)-s*(x+20.15)
// Keep the existing south access fixed. The three 28 m courts are 32.3 m apart.
const oldCentres=[-36.826,-2.581,37.259], newCentres=[-26.4,5.9,38.2]
const roofLength=98.96
const shorten=z=>Math.max(0,55.81-z)*(1-roofLength/111.62)

export function courtWalls(walls){
 return walls.map(poly=>{
  if(!poly.every(([x,z])=>x>-35&&x<-6&&z>-91&&z<22))return poly
  // Three strips of the original hall, excluding the south stair entrance.
  if(!poly.some(([x,z])=>localZ(x,z)<-42))return poly
  return poly.map(([x,z])=>{
   const dz=shorten(localZ(x,z))
   return [x-s*dz,z+c*dz]
  })
 })
}

function fitHall(hall){
 for(const mesh of hall.children){
  const g=mesh.geometry, {position:p,color}=g.attributes
  for(let i=0;i<p.count;i++){
   const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
   const v=localZ(x,z), u=c*(x+20.15)+s*(z+34.32)
   // Move each complete court rigidly, preserving arcs, rims and line widths.
   const court=mesh.material.name==='track' || (y>deck+.005 && Math.abs(u)<9 && Math.abs(v)<54)
   let dz=shorten(v)
   if(court){
    const index=v<-19.7?0:v<17?1:2
    dz=newCentres[index]-oldCentres[index]
    // Leave daylight between back-to-back counterweights.
    const offset=v-oldCentres[index]
    if(Math.abs(offset)>16)dz-=.24*Math.sign(offset)
   }
   p.setXYZ(i,x-s*dz,y,z+c*dz)
   if(mesh.material.name==='track'){
    const main=color.getX(i)>.3
    const shade=main?color.getX(i)/.54:color.getZ(i)/.275
    color.setXYZ(i,...(main?[.042,.099,.207]:[.122,.338,.438]).map(k=>k*shade))
   }
  }
  g.computeBoundingBox()
  g.computeBoundingSphere()
 }
}

export function northBridge(model){
 const group=id=>model.children.find(o=>o.userData.guideID===id)
 const roof=group('courts'), bridge=group('footbridge')
 if(!roof||!bridge)return
 fitHall(roof)

 // Batch the stair and fence in world space so shadow and collision queries
 // see exactly the same positions as the renderer.
 const parts={metal:[],walk:[],concrete:[]}
 const silver=0xc8ceca, green=0x43726c, zinc=0x697578
 function box(kind,ink,x,y,z,w,h,d,yaw,tilt=0){
  const g=new T.BoxGeometry(w,h,d).rotateZ(tilt).rotateY(yaw).translate(x,y,z)
  const p=g.attributes.position, col=new T.Color(ink)
  const rgb=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++){
   rgb.setXYZ(i,col.r,col.g,col.b)
   if(kind!=='metal')g.attributes.uv.setXY(i,p.getX(i)/4,(p.getZ(i)-p.getY(i))/4)
  }
  g.setAttribute('color',rgb)
  parts[kind].push(g)
 }

 // Close the two missing mesh panels on the long side of the old roof.
 const start=-55.325+shorten(-55.325), end=-42.94+shorten(-42.94)
 function fence(v,y,l,h,d,colour=green){
  box(colour===green?'metal':'concrete',colour,-20.15-10.8*c-v*s,deck+y,-34.32-10.8*s+v*c,d,h,l,-.05)
 }
 const length=end-start,mid=(start+end)/2
 fence(mid,.127,length,.256,.26,0xece8db)
 for(let i=0;i<13;i++)fence(mid,.34+.304*i,length,.015,.021)
 for(let i=0;i<22;i++)fence(start+i*length/22,2.04,.015,3.755,.014)
 for(const v of [start,mid])fence(v,2.154,.119,4.302,.114)
 fence(mid,4.231,length,.078,.088)

 // The original span ends 1.46 m beyond its last survey control point.
 const yaw=-Math.atan2(3.605,40.538), a=Math.cos(yaw), b=-Math.sin(yaw)
 function part(kind,col,u,y,v,w,h,d,tilt){
  box(kind,col,-28.072+(1.46+u)*a-v*b,y,-80.827+(1.46+u)*b+v*a,w,h,d,yaw,tilt)
 }
 const rise=(deck-.045)/40, run=.316, landing=1.42
 let u=0, y=deck
 function rails(x0,h0,x1,h1){
  const span=x1-x0, pitch=Math.atan2(h1-h0,span), count=Math.ceil(span/.254)
  for(const side of [-1,1]){
   const v=side*1.576
   for(const h of [.182,.81,1.214])
    part('metal',silver,(x0+x1)/2,(h0+h1)/2+h,v,Math.hypot(span,h1-h0),.062,.068,pitch)
   for(let i=1;i<=count;i++)
    part('metal',silver,x0+span*i/count,h0+(h1-h0)*i/count+.556,v,.042,1.316,.042)
  }
 }
 rails(-4.025,deck,0,deck)
 for(let flight=0;flight<2;flight++){
  const top=y, begin=u
  for(let i=0;i<20;i++){
   y-=rise
   part('walk',0xe2ded5,u+run/2,y-.146,0,run,.292,3.421)
   part('metal',zinc,u+run-.028,y+.003,0,.039,.009,3.31)
   u+=run
  }
  rails(begin,top,u,y)
  const slope=-Math.atan2(rise,run)
  part('concrete',0xc8c4bb,(begin+u)/2,(top+y)/2-.335,0,Math.hypot(run,rise)*20,.297,3.32,slope)
  if(flight===0){
   const centre=u+landing/2
   part('walk',0xe2ded5,centre,y-.155,0,landing,.31,3.421)
   part('concrete',0xcdc9c0,centre,y-.415,0,landing+.18,.285,3.34)
   part('concrete',0xe9e6dd,centre,(y-.54)/2,0,.76,y-.54,1.68)
   rails(u,y,u+landing,y)
   u+=landing
  }
 }
 for(const [kind,pieces] of Object.entries(parts)){
  const material=bridge.children.find(o=>o.material.name===kind).material
  const mesh=new T.Mesh(mergeGeometries(pieces),material)
  mesh.name='North crossing '+kind
  bridge.add(mesh)
 }
}
