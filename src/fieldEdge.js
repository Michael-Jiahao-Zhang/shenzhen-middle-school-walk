import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// West athletics ground, Dongmen. The original railing export stopped
// two edges early on OSM 493104719. Use the actual baked end posts.
// The stair and pale tiled railings follow public school sports photographs.
export function encloseField(scene,bridge){
 const fence=scene.children.find(o=>o.name.includes('边界与护栏'))
 const batches=new Map()
 // Pieces are oriented along a line in plan. A pair of heights makes a
 // wedge, with vertical ends and a flat bottom even on the steep flight.
 function frame(x,z,X,Z){
  const length=Math.hypot(X-x,Z-z),c=(X-x)/length,s=(Z-z)/length
  return function piece(kind,ink,u,v,width,base,top,offset=0){
   const g=new T.BoxGeometry(),{position:p,uv}=g.attributes
   const color=new T.Color(ink),rgb=new T.Float32BufferAttribute(new Float32Array(72),3)
   for(let i=0;i<p.count;i++){
    const k=p.getX(i)>0?1:0,t=k?v:u,lateral=offset+p.getZ(i)*width
    const h=p.getY(i)>0?top:base,y=Array.isArray(h)?h[k]:h
    const a=x+c*t-s*lateral,b=z+s*t+c*lateral
    p.setXYZ(i,a,y,b)
    if(i>=8&&i<16)uv.setXY(i,a/4,b/4)
    else {
     const scale=kind==='tile'?1.02:3.3
     uv.setXY(i,(i<8?lateral:t)/scale,-y/scale)
    }
    const shade=.79+.21*Math.min(1,Math.max(0,y)/1.4)
    rgb.setXYZ(i,color.r*shade,color.g*shade,color.b*shade)
   }
   g.computeVertexNormals()
   g.setAttribute('color',rgb)
   if(!batches.has(kind))batches.set(kind,[])
   batches.get(kind).push(g)
  }
 }
 function assemble(parent,name){
  for(const [kind,pieces] of batches){
   const mesh=new T.Mesh(mergeGeometries(pieces),scene.children.flatMap(g=>g.children).find(m=>m.material?.name===kind).material)
   mesh.name=name+' '+kind
   parent.add(mesh)
   for(const g of pieces)g.dispose()
  }
  batches.clear()
 }

 const foot=[-82.942,66.92],turn=[-81.556,51.48]
 const run=Math.hypot(turn[0]-foot[0],turn[1]-foot[1])-1.59
 const wall=frame(...foot,...turn)
 // Close the full section up to the undersides of all 41 treads.
 // Extend inside the landing, under both the projecting fascia and beam.
 const rise=t=>.053+6.34*t/run
 wall('tile',0xf6f5ee,.46,run,2.98,-.08,[rise(.46)-.13,6.263])
 wall('tile',0xf6f5ee,run,run+2.85,2.99,-.09,6.17)
 wall('metal',0x2f564b,run-.11,run+2.91,3.13,5.56,5.86)
 wall('stone',0x948f84,.86,run+2.88,3.06,-.06,.292)
 wall('stone',0xbdb6a8,1.15,run+2.89,3.09,.292,.384)
 // Narrow joints, sloping edge trim and a recessed line below the cap.
 for(const side of [-1,1]){
  for(const dh of [0,.21]){
   wall('metal',0x245342,1.4,run,.17,[rise(1.4)-.4-dh,5.94-dh],[rise(1.4)-.299-dh,6.041-dh],side*1.474)
  }
  // Close the short offset between the sloping handrail and landing.
  const end=side<0?-1.36:1.44
  const x=turn[0]+(end-1.576*.05227)*.99864
  const z=turn[1]+(1.576+end*.05227)*.99864
  const along=Math.hypot(turn[0]-foot[0],turn[1]-foot[1])
  const c=(turn[0]-foot[0])/along,s=(turn[1]-foot[1])/along
  const X=foot[0]+c*run-s*side*1.536,Z=foot[1]+s*run+c*side*1.536
  const tip=frame(x,z,X,Z),d=Math.hypot(x-X,z-Z)
  tip('metal',0xc8ceca,-.031,.031,.064,6.37,7.639)
  for(const h of [6.943,7.353])tip('metal',0xc8ceca,0,d,.055,h-.028,h+.028)
  wall('stone',0x807f77,run-.04,run+2.86,.065,5.485,5.56,side*1.493)
 }
 assemble(bridge,'South stair support')

 const corners=[[-85.11,76.66],[-80.7,70.06],[-69.046,-69.67]]
 for(let j=1;j<corners.length;j++){
  const [a,b]=corners[j-1],[x,z]=corners[j]
  const line=frame(a,b,x,z),len=Math.hypot(x-a,z-b)
  const bays=Math.ceil(len/3.75),bay=len/bays
  line('stone',0x908b81,0,len,.37,-.045,.24)
  line('tile',0xedece7,0,len,.32,.24,.91)
  line('stone',0xe3ddce,0,len,.39,.91,1.01)
  for(const y of [1.105,2.04,2.24])line('metal',0xdedfdc,0,len,.067,y,y+.057)
  // Both existing posts are lower. Sleeve them to support the new
  // upper rails at the height transition without leaving open ends.
  const join=j===1?0:len
  line('tile',0xf5f4ee,join-.31,join+.31,.62,.005,2.316)
  line('stone',0xd9d1c3,join-.343,join+.343,.686,2.316,2.439)
  line('stone',0x948a81,join-.331,join+.331,.662,-.014,.283)
  for(let i=0;i<bays;i++){
   const u=i*bay
   if(i||j===2){
    line('tile',0xf5f4ee,u-.202,u+.202,.42,.008,2.316)
    line('stone',0xe0d9ca,u-.244,u+.244,.49,2.316,2.419)
    line('tile',0x365853,u-.226,u+.226,.46,.012,.655)
    line('metal',0x365853,u-.218,u+.218,.45,2.096,2.172)
   }
   const count=Math.ceil((bay-.4)/.155)
   for(let k=0;k<count;k++){
    const t=u+.2+(k+.5)*(bay-.4)/count
    line('metal',0xe5e6e4,t-.014,t+.014,.031,1.008,2.263)
   }
  }
 }
 assemble(fence,'Field perimeter')
}
