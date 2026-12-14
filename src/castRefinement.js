import * as T from 'three'
// Normal-guided midpoint interpolation on the closed bronze solids only.
// Clamp the displacement across sharp creases and preserve each original
// silhouette point. Midpoint indices are shared by adjacent triangles.
export function refineCast(mesh){
 const old=mesh.geometry,p=old.attributes.position,n=old.attributes.normal,c=old.attributes.color
 const count=p.count,faces=old.index.array,cache=new Map()
 const positions=Array.from(p.array),colors=Array.from(c.array),indices=new Uint32Array(faces.length*4)
 const v=new T.Vector3(),u=v.clone(),a=v.clone(),b=v.clone(),e=v.clone()
 function between(i,j){
  const key=Math.min(i,j)*count+Math.max(i,j)
  if(cache.has(key))return cache.get(key)
  const id=positions.length/3
  cache.set(key,id)
  v.fromBufferAttribute(p,i);u.fromBufferAttribute(p,j)
  a.fromBufferAttribute(n,i);b.fromBufferAttribute(n,j)
  e.subVectors(u,v)
  const gain=.122*T.MathUtils.smoothstep(a.dot(b),.09,.78)*Math.min(1,.084/Math.max(1e-6,e.length()))
  v.lerp(u,.5).addScaledVector(a,-gain*a.dot(e)).addScaledVector(b,gain*b.dot(e))
  positions.push(v.x,v.y,v.z)
  for(let h=0;h<c.itemSize;h++)colors.push(Math.round((c.array[c.itemSize*i+h]+c.array[c.itemSize*j+h])*.5))
  return id
 }
 for(let i=0;i<faces.length;i+=3){
  const x=faces[i],y=faces[i+1],z=faces[i+2]
  const xy=between(x,y),yz=between(y,z),zx=between(z,x)
  indices.set([x,xy,zx,xy,y,yz,zx,yz,z,xy,yz,zx],i*4)
 }
 // Relax only tightly localised knuckles and the knee return. Average
 // along mesh edges, never between neighbouring disconnected shapes.
 const sums=new Float32Array(positions.length),degree=new Uint16Array(positions.length/3)
 for(let j=0;j<indices.length;j++){
  const i=indices[j],k=indices[j%3===2?j-2:j+1]
  if(positions[i*3+1]<3.89)continue
  degree[i]++
  for(let t=0;t<3;t++)sums[3*i+t]+=positions[3*k+t]-positions[3*i+t]
 }
 for(let j=0;j<degree.length;j++){
  if(!degree[j])continue
  const i=3*j,dx=positions[i]-37.1,dz=positions[i+2]-39.6
  const x=(dx*.998848+dz*.047982)*338+556,y=1189-(positions[i+1]-3.537)*338
  const hand=y>145&&y<203&&(x>319&&x<417||x>694&&x<804)||x>1047&&y>719&&y<772
  const knee=x>706&&x<993&&y>797&&y<1057
  if(!hand&&!knee)continue
  const motion=Math.min((hand?.83:.68)/degree[j],(hand?.00236:.0071)/(Math.hypot(sums[i],sums[i+1],sums[i+2])+1e-8))
  for(let t=0;t<3;t++)positions[i+t]+=motion*sums[i+t]
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.BufferAttribute(new c.array.constructor(colors),c.itemSize,c.normalized))
 geo.setIndex(new T.BufferAttribute(indices,1))
 geo.computeVertexNormals()
 mesh.geometry=geo
 old.dispose()
}
// Replace the coarsely sampled elevation only on the distant hill mesh.
// Keep the same base function and central plateau used for tree placement.
export function ridges(mesh,ng){
 const geo=new T.PlaneGeometry(4000,4000,336,336)
 geo.rotateX(-Math.PI/2)
 const p=geo.attributes.position,col=[],uv=[],tangent=[]
 const {sin,cos}=Math
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),d=Math.max(Math.abs(x),Math.abs(z))
  const f=T.MathUtils.smoothstep(d,653,1070)
  let height=135+sin(.009*x+.003*z)*48+sin(.021*z-.007*x)*17+cos(.014*x+.024*z)*20+12*sin(.033*x-.037*z)+7*cos(.079*x+.048*z)
  height+=f*(3.7*sin(.103*x+.064*z)+1.84*cos(.148*z-.069*x))
  p.setY(i,-.5+f*height*(ng?1:.61))
  const c=new T.Color(0x929b74).lerp(new T.Color(ng?0x425f37:0x506746),T.MathUtils.smoothstep(d,581,707))
  c.multiplyScalar(.91+.12*sin(x*.052+z*.087)+.082*cos(.207*x-.11*z))
  col.push(c.r,c.g,c.b);uv.push(x/5,z/5);tangent.push(1,0,0,-1)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('tangent',new T.Float32BufferAttribute(tangent,4))
 geo.computeVertexNormals()
 mesh.geometry.dispose();mesh.geometry=geo
}
