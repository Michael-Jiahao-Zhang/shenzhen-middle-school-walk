import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// HITAD teaching plans 2 and 3. The crosswalk is one floor BELOW the
// garden. The long eastern stair is the only break in the roof parapet.
// Distances and risers are fitted to the existing model, in metres.
const x0=-53.4795,z0=1.059,rx=13.9435,rz=6.4599
function removeOld(kind,x,y,z){
 x-=x0; z-=z0
 // Four whole beams in the imported grid cross the void. Their vertices
 // lie well outside it, so the ellipse test below misses all four.
 if(kind==='concrete'&&(
  Math.abs(Math.abs(y-4.426)-.1595)<.0001&&Math.abs(x)<9&&Math.abs(z)<59||
  Math.abs(Math.abs(y-4.427)-.1575)<.0001&&Math.abs(z-2.942)<.24
 ))return true
 if(kind==='plaza'&&Math.abs(x+4.7655)<.9&&Math.abs(z)<12.5&&y>11.04&&y<11.14)return true
 if((x/rx)**2+(z/rz)**2>1.26||y>12.24||y<-.4)return false
 if(kind==='plaza')return [4.57,5.01,10.57,11.01].some(h=>Math.abs(y-h)<.001)
 if(kind==='concrete')return Math.abs(y-4.516)>.001&&Math.abs(y-4.986)>.001
 if(kind==='metal')return y<10.6
 return ['glass','stone','brick'].includes(kind)
}
export function fitAtrium(scene){
 const hall=scene.children.find(o=>o.name.includes('椭圆天井'))
 for(const m of hall.children){
  if(['concrete','plaza','grass'].includes(m.material.name))m.userData.atriumFloor=true
  const g=m.geometry,p=g.attributes.position,ix=g.index.array,keep=[]
  const mask=Array.from({length:p.count},(_,i)=>removeOld(m.material.name,p.getX(i),p.getY(i),p.getZ(i)))
  for(let i=0;i<ix.length;i+=3){
   if(mask[ix[i]]&&mask[ix[i+1]]&&mask[ix[i+2]])continue
   keep.push(ix[i],ix[i+1],ix[i+2])
  }
  g.setIndex(keep)
 }
 for(const [kind,geometry] of Object.entries(ovalParts())){
  const m=new T.Mesh(geometry,hall.children.find(o=>o.material.name===kind).material)
  m.name='Oval court '+kind
  m.userData.atriumFloor=kind==='plaza'
  hall.add(m)
 }
}
export function ovalParts(){
 const parts={}
 const colors={brick:0xc4795e,concrete:0xefe1ce,metal:0x514942,plaza:0xe8d7c5,glass:0x405866,stone:0xf3e4ce}
 // Local x along the piece, local z across it. End heights can differ.
 function bar(kind,x,z,X,Z,w,y,Y,h){
  const dx=X-x,dz=Z-z,len=Math.hypot(dx,dz)
  const g=new T.BoxGeometry(),{position:p,uv}=g.attributes
  const rgb=new T.Float32BufferAttribute(new Float32Array(72),3)
  const col=new T.Color(colors[kind])
  for(let i=0;i<24;i++){
   const t=p.getX(i)+.5,v=p.getZ(i)*w
   const a=x0+x+t*dx-dz*v/len,b=z0+z+t*dz+dx*v/len
   const level=y+(Y-y)*t+(p.getY(i)-.5)*h
   p.setXYZ(i,a,level,b)
   if(i>=8&&i<16)uv.setXY(i,a/4,b/4)
   else uv.setXY(i,(i<8?v:t*len)/3.05,-level/3.05)
   rgb.setXYZ(i,col.r,col.g,col.b)
  }
  g.computeVertexNormals()
  g.setAttribute('color',rgb)
  ;(parts[kind]??=[]).push(g)
 }
 function edge(x,z,X,Z,y,Y=y,w=.2){
  bar('brick',x,z,X,Z,w,y+.99,Y+.99,1.12)
  bar('stone',x,z,X,Z,w+.044,y+1.078,Y+1.078,.094)
 }
 const mid=-3.65,half=1.65,lo=mid-half,hi=mid+half,floor=5.01,roof=11.127
 // Restore both halves up to the curved edge beam, clear of the stairs.
 for(const x of [-8.4367,-.1059,8.2249]){
  const z=rz*Math.sqrt(1-(x/rx)**2)
  bar('concrete',x,-25.15478,x,-z,.50832,4.5855,4.5855,.319)
  bar('concrete',x,z,x,58.68978,.50832,4.5855,4.5855,.319)
 }
 const beamZ=2.941667,beamX=rx*Math.sqrt(1-(beamZ/rz)**2)
 bar('concrete',-17.21228,beamZ,-beamX,beamZ,.4589,4.5845,4.5845,.315)
 bar('concrete',beamX,beamZ,25.33128,beamZ,.4589,4.5845,4.5845,.315)
 // Continuous paving around the closed west rim. Widen it by the benches
 // so the two axial paths connect without crossing the stair enclosure.
 const ring=new T.BufferGeometry(),pos=[],uv=[],rgb=[],ix=[]
 const tone=new T.Color(colors.plaza)
 for(let i=0;i<128;i++){
  const t=i*Math.PI/64,c=Math.cos(t),s=Math.sin(t)
  const x=x0+rx*c,z=z0+rz*s
  const w=(1.45+2.1*c**8)/Math.hypot(c/rx,s/rz)
  const a=x+w*c/rx,b=z+w*s/rz
  pos.push(x,11.099,z,a,11.099,b,a,11.031,b)
  uv.push(x/4,z/4,a/4,b/4,a/4,b/4+.017)
  for(let j=0;j<3;j++)rgb.push(tone.r,tone.g,tone.b)
  const k=i*3,l=(i+1)%128*3
  ix.push(k,l,k+1,l,l+1,k+1,k+1,l+1,k+2,l+1,l+2,k+2)
 }
 ring.setIndex(ix)
 for(const [name,attr,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])ring.setAttribute(name,new T.Float32BufferAttribute(attr,n))
 ring.computeVertexNormals()
 parts.plaza=[ring]
 // Cross path between the eastern planting beds and the overlook.
 bar('plaza',28.12,-8.33,28.12,8.33,1.65,11.119,11.119,.085)
 for(const s of [-1,1])bar('plaza',28.945,s*7.505,32.75,s*7.505,1.65,11.119,11.119,.085)
 const angles=[0,Math.PI*2]
 for(let i=1;i<96;i++)angles.push(i*Math.PI/48)
 for(const x of [lo,hi]){const a=Math.acos(x/rx);angles.push(a,2*Math.PI-a)}
 const cut=Math.asin(1.1/rz)
 angles.push(cut,2*Math.PI-cut)
 angles.sort((a,b)=>a-b)
 const xy=a=>[rx*Math.cos(a),rz*Math.sin(a)]
 for(let j=1;j<angles.length;j++){
  const [x,z]=xy(angles[j-1]),[X,Z]=xy(angles[j])
  const u=(x+X)/2,v=(z+Z)/2
  const door=u>lo&&u<hi
  const top=u>0&&Math.abs(v)<1.1
  if(!top)edge(x,z,X,Z,11.053,11.053,.322)
  bar('concrete',x,z,X,Z,.37,10.927,10.927,.36)
  bar('concrete',x,z,X,Z,.37,4.915,4.915,.35)
  if(!door){
   edge(x,z,X,Z,4.986,4.986,.31)
   bar('glass',x,z,X,Z,.045,10.665,10.665,4.66)
   if(j%3===0)bar('metal',x-.04,z,x+.04,z,.142,10.615,10.615,4.59)
  }else bar('glass',x,z,X,Z,.045,10.665,10.665,2.6)
 }
 // Open the parapets at the T junctions, carry the paving through the
 // reveals, and frame both entrances with a glazed transom.
 bar('plaza',mid,-6.7,mid,6.7,2*half,floor,floor,.44)
 for(const s of [-1,1]){
  for(const x of [lo,hi]){
   const end=s*rz*Math.sqrt(1-(x/rx)**2)
   if(x===hi)edge(x,s*1.095,x,end,floor)
   else {edge(x,s*1.095,x,s*4.17,floor);edge(x,s*5.88,x,end,floor)}
   bar('metal',x-.064,end,x+.064,end,.21,10.6,10.6,5.6)
  }
  bar('metal',lo,6.2*s,hi,6.2*s,.22,8.12,8.12,.15)
 }
 // Three equal flights with two level rest landings, rising east.
 const start=hi,stop=13.735,run=(stop-start-2*1.37)/3
 let x=start,y=floor
 function stairs(a,b,h,H,count){
  const d=(b-a)/count
  for(let k=0;k<count;k++){
   const top=h+(H-h)*(k+1)/count
   bar('plaza',a+d*k,0,a+d*(k+1),0,2.2,top,top,.318)
  }
  bar('concrete',a,0,b,0,2.19,h-.09,H-.09,.24)
  for(const s of [-1,1])edge(a,s*1.1,b,s*1.1,h,H)
 }
 for(let i=0;i<3;i++){
  const next=floor+(roof-floor)*(i+1)/3
  stairs(x,x+run,y,next,13)
  x+=run;y=next
  const end=i===2?14.22:x+1.37
  bar('plaza',x,0,end,0,2.2,y,y,.34)
  for(const s of [-1,1])edge(x,s*1.1,i===2?13.8:end,s*1.1,y)
  x=end
 }
 // Western stair and its paired curved returns at the lower level.
 const low=2.45
 stairs(-11.45,lo,low,floor,17)
 bar('plaza',-13.17,0,-11.45,0,2.26,low,low,.31)
 edge(-13.13,-1.11,-13.13,1.11,low)
 for(const side of [-1,1]){
  const point=t=>{
   // Pull the middle treads inward for head clearance beneath the
   // glazing without shifting either end of the return.
   const inset=.59*Math.sin(Math.PI*t)**1.5
   return [-5.28-(6.99-inset)*Math.cos(t*Math.PI/2),side*(1.105+(3.91-inset)*Math.sin(t*Math.PI/2))]
  }
  for(let i=0;i<17;i++){
   const [a,b]=point(i/17),[c,d]=point((i+1)/17)
   const h=low+(floor-low)*i/17,H=low+(floor-low)*(i+1)/17
   const l=Math.hypot(c-a,d-b),u=(d-b)/l,v=(a-c)/l
   bar('plaza',a+v*.139,b-u*.139,c-v*.139,d+u*.139,1.68,H,H,.33)
   for(const s of [-.792,.792])edge(a+u*s,b+v*s,c+u*s,d+v*s,h,H,.135)
  }
 }
 const out={}
 for(const [kind,geos] of Object.entries(parts)){
  out[kind]=mergeGeometries(geos)
  for(const g of geos)g.dispose()
 }
 return out
}
