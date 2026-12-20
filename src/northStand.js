import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// 2017/18 school sports photographs show yellow tiers with a white central
// stair. 2021/22 street panoramas show a closed tiled corner and a separate
// circular road pier. These faces describe the envelope, not load paths.
const cx=-116.5184,cz=-52.987,base=45.49,crown=55.24,deck=6.393
// Stop the southeast cheek before the sprint runout. The inner
// corner now clears its red apron by ~1.6 m along the straight.
const border=[[-69.046,-69.67],[-67.43,-90.36],[-74.69,-95.6],[-91,-97.75]]
const angle=([x,z])=>Math.atan2(cz-z,x-cx)
const radius=([x,z])=>Math.hypot(x-cx,z-cz)
const at=(a,r)=>[cx+r*Math.cos(a),cz-r*Math.sin(a)]
const angles=border.map(angle)
const gain=(deck-.065-.055)/(crown-base)
const height=r=>.055+gain*Math.max(0,Math.min(crown-base,r-base))
const ivory=0xf5f3ea,green=0x275c4c,alloy=0xbfc6c6
function trim(mesh,remove){
 const g=mesh.geometry,ix=g.index.array,p=g.attributes.position,keep=[]
 for(let i=0;i<ix.length;i+=3){
  const tri=[ix[i],ix[i+1],ix[i+2]]
  if(!remove(tri.map(j=>[p.getX(j),p.getY(j),p.getZ(j)])))keep.push(...tri)
 }
 g.setIndex(keep)
}
function removeFlight(bridge,fence){
 for(const mesh of bridge.children){
  if(mesh.name.startsWith('North crossing')||mesh.name==='Landing guardrails')continue
  trim(mesh,tri=>{
   if(!tri.every(([x,y,z])=>x<-66.8&&z< -65))return false
   // Keep the very end of the deck and the fascia flush with the landing.
   if(mesh.material.name==='walk'&&tri.some(([,y])=>y>6.39))return false
   return true
  })
 }
 for(const mesh of fence.children)trim(mesh,tri=>{
  const x=tri.reduce((v,p)=>v+p[0]/3,0),z=tri.reduce((v,p)=>v+p[2]/3,0)
  return x>-90.73&&x<-66&&z<-86.8&&z>-99
 })
}
export function northStand(scene,bridge){
 const fence=scene.children.find(o=>o.name.includes('边界与护栏'))
 removeFlight(bridge,fence)
 const bins={}
 function pack(kind,ink,g){
  const p=g.attributes.position,col=new T.Color(ink)
  const rgb=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++){
   const gain=.84+.16*Math.min(1,Math.max(0,p.getY(i))/.7)
   rgb.setXYZ(i,col.r*gain,col.g*gain,col.b*gain)
  }
  g.computeVertexNormals()
  g.setAttribute('color',rgb)
  ;(bins[kind]??=[]).push(g)
 }
 // Project a box to an annular tread or a tapered wall. The four corners
 // run along the two edges in the same direction.
 function block(kind,ink,points,top,depth){
  const g=new T.BoxGeometry(),{position:p,uv}=g.attributes
  for(let i=0;i<p.count;i++){
   const k=(p.getX(i)>0?1:0)+(p.getZ(i)>0?2:0)
   const [x,z]=points[k],h=Array.isArray(top)?top[k%2]:top
   const y=p.getY(i)>0?h:depth?h-depth:-.033
   p.setXYZ(i,x,y,z)
   if(i>=8&&i<16)uv.setXY(i,x/3,z/3)
   else uv.setXY(i,(x+z)/(kind==='tile'?.98:3.2),-y/(kind==='tile'?.98:3.2))
  }
  pack(kind,ink,g)
 }
 function line(kind,ink,A,B,w,h,d,off=0){
  const [x,z]=A,dx=B[0]-x,dz=B[1]-z,l=Math.hypot(dx,dz)
  const shift=([a,b],v)=>[a-dz/l*v,b+dx/l*v]
  block(kind,ink,[shift(A,off-w/2),shift(B,off-w/2),shift(A,off+w/2),shift(B,off+w/2)],h,d)
 }
 // Intersect each radial with the surveyed, three-sided street boundary.
 function point(a){
  const i=Math.max(0,Math.min(2,angles.findIndex(t=>t>=a)-1))
  const A=border[i],B=border[i+1],dx=B[0]-A[0],dz=B[1]-A[1]
  const r=((A[0]-cx)*dz-(A[1]-cz)*dx)/(Math.cos(a)*dz+Math.sin(a)*dx)
  return at(a,r)
 }
 // All exposed sides have a continuous coping and matching end posts.
 function guard(A,B,ha,hb,finalPost=false){
  const n=Math.max(1,Math.ceil(Math.hypot(B[0]-A[0],B[1]-A[1])/.18))
  for(const h of [1.012,.81,.104])line('metal',alloy,A,B,.051,[ha+h,hb+h],.052)
  for(let j=0;j<n+(finalPost?1:0);j++){
   const t=j/n,x=A[0]*(1-t)+B[0]*t,z=A[1]*(1-t)+B[1]*t
   line('metal',alloy,[x-.016,z],[x+.016,z],.032,ha*(1-t)+hb*t+1,1.02)
  }
 }
 const centre=.581,half=.031
 const southJamb=angle([-68.08,-82.58]),northJamb=angle([-67.77,-86.28])
 // A riser is 0.483 m high. Keep the top of the wall above the entire
 // stepped profile, even where cut on the bias at the street corners.
 const parapet=r=>Math.min(height(r)+.64,deck+.15)
 const sideGreen=0x478568
 // The field entrance is reconstructed from a recollection. The opposite
 // opening coincides with the photographed four-panel street gate.
 const left=.694,right=.621,lintel=2.46
 const throat=base+5*(crown-base)/13
 const jamb=t=>[-67.663+.07971*t,-87.4-.99682*t]
 const jamb1=angle(jamb(-2.15)),jamb2=angle(jamb(2.15))
 const cuts=[...angles,left,right,jamb1,jamb2,centre-half,centre+half,northJamb,southJamb]
 for(let j=1;j<48;j++)cuts.push(angles[0]+(angles[3]-angles[0])*j/48)
 cuts.sort((a,b)=>a-b)
 for(let k=1;k<cuts.length;k++){
  const a=cuts[k-1],b=cuts[k],m=(a+b)/2
  const A=point(a),B=point(b),ra=radius(A),rb=radius(B)
  const stairs=Math.abs(m-centre)<half
  const rows=stairs?39:13
  for(let j=0;j<=rows;j++){
   const r=base+j*(crown-base)/rows,R=j===rows?64:r+(crown-base)/rows
   if(r>=Math.max(ra,rb))continue
   const clip=(a,q,limit)=>at(a,Math.min(q,limit))
   const h=height(Math.min(R,crown))
   const mouth=m>right&&m<left
   // Cut the first five rows back to a full-height opening. Carry the
   // higher rows as slabs over the passage, keeping their original tops.
   if(mouth&&r<throat-.001)continue
   const over=m>centre-half&&m<left&&r>=throat-.001
   const top=j===rows||stairs
   const tint=top?0xf2f1e8:[0xe7db87,0xe7dd85,0xe5d983,0xe9df8c][j%4]
   // Angle increases towards the west. Keep the top faces upward.
   block('walk',tint,[clip(a,r,ra),clip(b,r,rb),clip(a,R,ra),clip(b,R,rb)],h,over?h-lintel:undefined)
   if(j<rows&&r+.053<Math.min(ra,rb)){
    block('metal',stairs?0xbeb9aa:0xf7edaa,[at(a,r+.008),at(b,r+.008),at(a,r+.046),at(b,r+.046)],h+.004,.009)
   }
  }
  if(m>right&&m<left){
   const A=at(a,throat),B=at(b,throat)
   const first=height(throat+.75)
   line('tile',ivory,A,B,.21,first,first-lintel+.035)
   line('metal',green,A,B,.259,first+.028,.066)
   guard(A,B,first,first,b===left)
  }
  const ha=parapet(ra),hb=parapet(rb)
  const opening=m>southJamb&&m<northJamb
  const cap=opening?[5.91,5.91]:[ha,hb]
  const exit=m>jamb1&&m<jamb2
  line('tile',ivory,A,B,.29,cap,exit?cap[0]-2.32:undefined)
  if(opening)continue
  // Green on the stand side, with a double stripe on the street side.
  line('tile',sideGreen,A,B,.044,cap.map(y=>y-.014),.81,-.151)
  line('metal',green,A,B,.356,cap.map(y=>y+.01),.092)
  line('metal',green,A,B,.041,cap.map(y=>y-.23),.092,.152)
  guard(A,B,ha,hb,b===southJamb)
 }
 // Return both wings to track level. Extend each guard to its last
 // riser instead of leaving the ends of the upper rows open.
 for(const [i,sign] of [[0,1],[3,-1]]){
  const A=at(angles[i],base),B=border[i]
  const low=parapet(base),high=parapet(radius(B))
  line('tile',ivory,A,B,.265,[low,high])
  line('tile',sideGreen,A,B,.048,[low-.012,high-.012],.66,-sign*.139)
  line('metal',green,A,B,.342,[low+.012,high+.012],.085)
  guard(A,B,low,high,true)
 }
 // Retain the short high section behind the last aisle step at the
 // deck joint. No railing crosses the open span.
 for(const side of [-1,1]){
  const q=side*1.576,x=-68.61-q*.08858,z=-84.432+q*.99607
  const A=[x+2.565*.99607,z+.2272],B=[x+.73,z+.065]
  const jamb=point(side<0?northJamb:southJamb)
  const railTop=parapet(radius(jamb))
  for(const [h,H] of [[.182,.104],[.81,.81],[1.214,1.012]]){
   line('metal',alloy,A,B,.068,deck+h,.058)
   line('metal',alloy,B,jamb,.068,[deck+h,railTop+H],.058)
  }
  const xMid=(B[0]+jamb[0])/2,zMid=(B[1]+jamb[1])/2
  line('metal',alloy,[xMid-.02,zMid],[xMid+.02,zMid],.04,deck+1.18,1.2)
  for(let i=0;i<10;i++){
   const t=i/10,u=A[0]*t+B[0]*(1-t),v=A[1]*t+B[1]*(1-t)
   line('metal',alloy,[u-.022,v],[u+.022,v],.044,deck+1.21,1.22)
  }
 }
 // A short open cut in the seating leads to the covered passage.
 // Its walls splay out to meet the wider gate parallel to Renmin Road.
 const entry=[at(right,base),at(left,base)]
 const tunnel=[at(right,throat),at(left,throat)]
 const street=[jamb(-2.15),jamb(2.15)]
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 const station=t=>tunnel.map((p,i)=>mix(p,street[i],t))
 const paving=0xcac6ba
 // Follow the slight widening at both transitions. The floor and ceiling
 // are separate so rays cast at walking height see only the paving.
 function span(kind,col,A,B,h,d){
  block(kind,col,[A[1],B[1],A[0],B[0]],h,d)
 }
 span('walk',paving,entry,tunnel,.067,.091)
 span('walk',0xaaa699,tunnel,station(1.026),.067,.091)
 span('tile',0xbdb9ad,station(-.003),station(1.002),2.485,.104)
 for(const i of [0,1]){
  const a=entry[i],b=tunnel[i],c=street[i]
  line('tile',ivory,a,b,.185,[.36,2.79])
  line('metal',green,a,b,.212,[.365,2.795],.07)
  line('tile',0xdedbcf,b,c,.19,2.455)
  line('stone',0x726f64,b,c,.208,.31)
  line('metal',green,b,c,.208,1.095,.064)
  line('metal',green,b,c,.205,.992,.028)
  line('tile',ivory,mix(a,b,.963),mix(b,c,.012),.31,2.94)
  // Handrails protect the open ends of the cut without spanning the exit.
  guard(a,b,.37,2.8,true)
 }
 for(const t of [.19,.49,.79]){
  const [a,b]=station(t)
  line('metal',0x71716c,mix(a,b,.307),mix(a,b,.693),.215,2.396,.067)
  line('lamp',0xfff5dc,mix(a,b,.325),mix(a,b,.675),.158,2.334,.021)
 }
 for(const t of [.018,.984]){
  const [a,b]=station(t)
  line('metal',0x5b605d,a,b,.076,.072,.012)
 }
 // Fold the four framed mesh leaves against each reveal. The coloured
 // metal frame and the open grille are modelled on both faces.
 const cream=0xe6dfcf
 line('metal',cream,...street,.39,2.365,.108)
 for(const i of [0,1]){
  const origin=street[i],back=tunnel[i]
  const len=Math.hypot(back[0]-origin[0],back[1]-origin[1])
  const wing=(t,off)=>{
   const [x,z]=mix(origin,back,t/len)
   const sign=i===0?1:-1
   return [x-(back[1]-origin[1])*off*sign/len,z+(back[0]-origin[0])*off*sign/len]
  }
  line('metal',cream,wing(-.164,0),wing(.155,0),.192,2.345)
  for(const shift of [.154,.263]){
   const A=wing(.046,shift),B=wing(1.108,shift)
   const beam=(u,v,h,d,w,col)=>line('metal',col,mix(A,B,u),mix(A,B,v),w,h,d)
   for(const h of [.195,1.168,2.286])beam(0,1,h,.075,.063,cream)
   for(const t of [.034,.966])beam(t-.032,t+.032,2.28,2.15,.07,cream)
   for(let j=1;j<12;j++)beam(j/12-.008,j/12+.008,2.234,2.05,.019,0xc4bfb1)
   for(let j=1;j<22;j++)beam(.052,.948,.18+j*.094,.012,.024,0xb0ac9f)
   beam(.84,.874,1.248,.246,.123,0x665f55)
  }
 }
 for(const t of [.26,.71]){
  const p=u=>[-67.43-7.26*t-.811*u,-90.36-5.24*t-.585*u]
  line('metal',0x656963,p(-1.05),p(1.05),.04,2.12,.73,.177)
  for(let j=0;j<9;j++)line('metal',0x909188,p(-1.05),p(1.05),.04,1.43+j*.085,.028,.204)
 }
 // Street-side round column alongside the independent kerb pier.
 pack('concrete',0xdadbd6,new T.CylinderGeometry(.37,.395,5.54,24).translate(-66.99,2.76,-84.29))
 line('concrete',0xd2d3ce,[-66.98,-85.71],[-66.98,-82.89],1.04,5.83,.41)
 for(const [kind,parts] of Object.entries(bins)){
  const mat=scene.children.flatMap(g=>g.children).find(m=>m.material?.name===kind).material
  const mesh=new T.Mesh(mergeGeometries(parts),mat)
  mesh.name='North stand '+kind
  bridge.add(mesh)
  for(const g of parts)g.dispose()
 }
}
