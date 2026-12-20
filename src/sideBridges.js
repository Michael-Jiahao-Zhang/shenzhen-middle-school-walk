import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The west promenade connects to four L2 doors in the HITAD teaching plan.
// Keep the centre pier at the wide library bridge. All reveals below are
// fitted to the existing window bays rather than surveyed dimensions.
const angle=Math.atan2(34,118)
function portal(x,z,width,a=0){
 return {x,z,r:width/2,c:Math.cos(a),s:Math.sin(a)}
}
const wing=[portal(-72.588,-81.15,2.12,angle)]
const library=[portal(-78.719,-21.533,2.54),portal(-78.719,-1.171,2.31),
 portal(-78.719,3.159,2.31),portal(-78.719,36.476,2.12)]

// Clip the sill, glass, trim and mullions together. Split boundary triangles
// and interpolate every vertex attribute so arch and brick UVs survive.
function cut(mesh,doors){
 const g=mesh.geometry,ix=g.index.array,attrs=Object.entries(g.attributes),p=g.attributes.position
 const keep=[],added=[],faces=[]
 const read=i=>attrs.flatMap(([,a])=>Array.from({length:a.itemSize},(_,k)=>a.getComponent(i,k)))
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2]
  const lo=Math.min(p.getY(a),p.getY(b),p.getY(c)),hi=Math.max(p.getY(a),p.getY(b),p.getY(c))
  if(lo>=7.93||hi<=5||Math.min(p.getX(a),p.getX(b),p.getX(c))>-69){
   keep.push(a,b,c);continue
  }
  let pieces
  for(const d of doors){
   const az=j=>(p.getZ(j)-d.z)*d.c-(p.getX(j)-d.x)*d.s
   const ax=j=>(p.getX(j)-d.x)*d.c+(p.getZ(j)-d.z)*d.s
   if(Math.min(az(a),az(b),az(c))>=d.r||Math.max(az(a),az(b),az(c))<=-d.r||
      Math.min(ax(a),ax(b),ax(c))>=1.48||Math.max(ax(a),ax(b),ax(c))<=-.7)continue
   const Z=v=>(v[2]-d.z)*d.c-(v[0]-d.x)*d.s
   const X=v=>(v[0]-d.x)*d.c+(v[2]-d.z)*d.s
   const planes=[v=>v[1]-5,v=>7.93-v[1],v=>X(v)+.7,v=>1.48-X(v),v=>Z(v)+d.r,v=>d.r-Z(v)]
   const outside=[]
   for(const poly of pieces||[[read(a),read(b),read(c)]]){
    let rest=poly
    for(const distance of planes){
     if(rest.length<3)break
     const inside=[],other=[]
     let u=rest.at(-1),du=distance(u)
     for(const v of rest){
      const dv=distance(v)
      if((du<0)!==(dv<0)){
       const t=du/(du-dv),point=u.map((value,j)=>value+t*(v[j]-value))
       inside.push(point);other.push(point)
      }
      ;(dv<0?other:inside).push(v)
      u=v;du=dv
     }
     if(other.length>=3)outside.push(other)
     rest=inside
    }
   }
   pieces=outside
  }
  if(!pieces){keep.push(a,b,c);continue}
  for(const poly of pieces){
   const start=p.count+added.length
   added.push(...poly)
   for(let i=2;i<poly.length;i++)faces.push(start,start+i-1,start+i)
  }
 }
 if(keep.length===ix.length)return
 let offset=0
 for(const [key,old] of attrs){
  const n=old.itemSize
  const next=new T.BufferAttribute(new old.array.constructor((p.count+added.length)*n),n,old.normalized)
  next.array.set(old.array)
  for(let j=0;j<added.length;j++)for(let k=0;k<n;k++)next.setComponent(p.count+j,k,added[j][offset+k])
  offset+=n
  g.setAttribute(key,next)
 }
 g.setIndex(keep.concat(faces))
}

export function fitSideBridges(scene){
 const promenade=scene.children.find(o=>o.name.includes('Covered_promenade'))
 for(const m of promenade.children)if(m.material.name==='concrete')m.userData.atriumFloor=true
 for(const [name,doors] of [['西北教学楼',wing],['椭圆天井',library]]){
  const hall=scene.children.find(o=>o.name.includes(name))
  const parts={}
  for(const m of hall.children){
   if(m.material.name==='concrete')m.userData.atriumFloor=true
   if(!m.name.startsWith('Oval court'))cut(m,doors)
  }
  for(const {x,z,c,s,r} of doors){
   function box(kind,ink,u,y,v,w,h,d){
    const g=new T.BoxGeometry(w,h,d).rotateY(-Math.atan2(s,c)).translate(x+c*u-s*v,y,z+s*u+c*v)
    const color=new T.Color(ink),rgb=new T.Float32BufferAttribute(new Float32Array(72),3)
    const {position:p,uv}=g.attributes
    for(let i=0;i<24;i++){
     rgb.setXYZ(i,color.r,color.g,color.b)
     uv.setXY(i,(p.getX(i)+p.getZ(i))/3.3,-p.getY(i)/3.3)
    }
    g.setAttribute('color',rgb)
    ;(parts[kind]??=[]).push(g)
   }
   // Stone threshold, two flush reveals, a dark metal door frame and
   // a transom below the retained glazed arch.
   box('stone',0xe1d6c3,.55,5.012,0,1.53,.084,2*r+.02)
   box('metal',0x867a69,-.16,5.061,0,.067,.015,2*r)
   box('metal',0x45453f,.56,7.893,0,.5,.165,2*r+.2)
   box('stone',0xe8dbc5,.273,7.92,0,.12,.21,2*r+.24)
   for(const side of [-1,1]){
    box('stone',0xe8dbc5,.499,5.354,r*side,1.24,.629,.162)
    box('metal',0x434342,.56,6.46,r*side,.49,2.875,.144)
    box('stone',0xe8dbc5,.273,6.449,r*side,.125,2.76,.181)
    box('metal',0x96856d,.34,5.995,(r-.078)*side,.1,1.798,.044)
   }
  }
  for(const [kind,boxes] of Object.entries(parts)){
   const m=new T.Mesh(mergeGeometries(boxes),hall.children.find(o=>o.material.name===kind).material)
   m.name='Promenade entrances '+kind;m.userData.atriumFloor=kind==='stone'
   hall.add(m)
  }
 }
}
