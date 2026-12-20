// Horizontal capsule queries against the walkable model's vertical faces.
// Broad phase uses a 3 m grid. Store height intervals so an elevated crossing
// and the street below it remain separately traversable.
export function obstacles(model,trees,river){
 const grid=new Map()
 const slot=(x,z)=>Math.floor(x/3)+Math.floor(z/3)*2048
 function segment(x,z,u,v,y,h,r){
   if(Math.min(x,u)>301||Math.max(x,u)<-313||Math.min(z,v)>231||Math.max(z,v)<-252)return
   const a=u-x,b=v-z
   let q={x,z,a,b,y,h,r2:r*r,k:1/(a*a+b*b+.000001)}
   for(let i=Math.floor((Math.min(x,u)-r)/3);i<=Math.floor((Math.max(x,u)+r)/3);i++){
    for(let j=Math.floor((Math.min(z,v)-r)/3);j<=Math.floor((Math.max(z,v)+r)/3);j++){
     const id=i+2048*j
     if(!grid.has(id))grid.set(id,[])
     grid.get(id).push(q)
    }
   }
 }
 for(const [x,y,z,h,r] of trees)if(y<3)segment(x,z,x,z,y,y+h*.55,.39+Math.min(.43,r*.074))
 for(let i=1;i<river.length;i++)segment(...river[i-1],...river[i],-.4,1.65,10.115)
 model.traverse(o=>{
  if(!o.isMesh||o.userData.studio&&o.material.userData.kind!=="Low iron glass"&&o.material.name!=="bronze")return
  let m=o.material.name
  if(['terrain','grass','track','asphalt','roof','water','cityCaps'].includes(m)||m.startsWith('sign'))return
  const g=o.geometry,p=g.attributes.position.array,ix=g.index.array
  for(let i=0;i<ix.length;i+=3){
   let a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
   let y=Math.min(p[a+1],p[b+1],p[c+1]),h=Math.max(p[a+1],p[b+1],p[c+1])
   if(y>(o.name.startsWith('Oval court')?12.3:11)||h<.4||h-y<.023)continue
   let x=p[a],z=p[a+2],u=p[b],v=p[b+2],X=p[c],Z=p[c+2]
   let dx=u-x,dz=v-z,ex=X-x,ez=Z-z
   let ab=dx*dx+dz*dz,ac=ex*ex+ez*ez,bc=(dx-ex)**2+(dz-ez)**2
   let L=Math.max(ab,ac,bc)
   if(L<.0003||(dx*ez-dz*ex)**2>.0012*L)continue
   // Raised stair sides taper in height. Keep the walkable treads clear.
   if((m==='walk'||o.userData.atriumFloor)&&h-y<.36)continue
   // On the west flight of the south bridge the original sloping
   // stringers are now inside the solid wall. Their bounding intervals
   // used to block the outer walking lanes as if they were vertical.
   if(m==='concrete'&&o.parent.userData.guideID==='footbridge'&&
      x< -79&&z>52&&z<68&&h-y>5.8&&L>180)continue
   let radius=m==='glass'?.56:m==='metal'?.332:.398
   // Waist-high housings at the south entrance need body clearance only.
   // Their glass trims sit below eye level, unlike a full-height door.
   if(river.length&&h<1.34&&Math.abs(x)>5.55&&Math.abs(x)<13&&z>115.6&&z<117.42)radius=.226
   if(L===bc)segment(u,v,X,Z,y,h,radius)
   else if(L===ac)segment(x,z,X,Z,y,h,radius)
   else segment(x,z,u,v,y,h,radius)
  }
 })
 function distance(q,x,z){
  let u=x-q.x,v=z-q.z
  let t=Math.max(0,Math.min(1,(u*q.a+v*q.b)*q.k))
  return (u-t*q.a)**2+(v-t*q.b)**2
 }
 return function(x,z,y,fromX,fromZ){
  const near=grid.get(slot(x,z))
  if(!near)return false
  for(const q of near){
   if(q.h<y+.439||q.y>y+1.854)continue
   let d=distance(q,x,z)
   if(d<q.r2&&(fromX===undefined||d<distance(q,fromX,fromZ)-.0000001))return true
  }
  return false
 }
}
