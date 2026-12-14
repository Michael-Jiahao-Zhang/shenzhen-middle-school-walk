// Read the inner soil squares from the baked paving geometry. A planting bed is
// always clipped to its actual clear opening, even at an angled footway.
const {sin,cos,abs,PI,max,min,hypot,sqrt}=Math, tau=PI*2
const key=(x,z)=>Math.round(x*100)+','+Math.round(z*100)
function readBeds(scene,trees){
 const planted=new Set(trees.map(([x,_,z])=>key(x,z))),beds=new Map()
 let court=false
 scene.traverse(o=>{
  if(!o.isMesh||o.material.name!=='asphalt')return
  const name=o.parent.name+' '+o.name
  if(!/Courts[ _]and[ _]promenades|Footways[ _]and[ _]carriageways/.test(name))return
  if(name.includes('Courts'))court=true
  const t=o.geometry.index.array,x=o.geometry.attributes.position
  for(let i=0;i+5<t.length;i+=3){
   const a=t[i],b=t[i+1],d=t[i+2]
   if(a!==t[i+3]||d!==t[i+4])continue
   const u=x.getX(b)-x.getX(a),v=x.getZ(b)-x.getZ(a),len=hypot(u,v)
   if(len<1.15||len>2.41||abs(len-hypot(x.getX(d)-x.getX(b),x.getZ(d)-x.getZ(b)))>.001)continue
   const midX=(x.getX(a)+x.getX(d))*.5,midZ=(x.getZ(a)+x.getZ(d))*.5,id=key(midX,midZ)
   if(planted.has(id))beds.set(id,{x:midX,z:midZ,y:x.getY(a),r:len*.5,a:Math.atan2(u,v),lawn:false})
  }
 })
 if(court)for(const [x,y,z,h,r] of trees)
   if(y===0&&abs(abs(x)-9.1)<.41&&z>=12&&z<41)beds.set(key(x,z),{x,z,y,r:r*.301,a:x+z,lawn:true})
 // The raised plaza of Knowledge is 1.12 m above the street. A few avenue
 // trees were laid out on the underlying terrain. Set them on its finished
 // pavement and leave the sloping ramp and handrails clear.
 if(!court)for(const [x,y,z,h,r] of trees){
   const u=(x-37.1)*cos(.048)+(z-39.6)*sin(.048),v=(z-39.6)*cos(.048)-(x-37.1)*sin(.048)
   if((y===0||y===1.137)&&abs(u)>14&&abs(u)<21&&v>-23&&v<5)
     beds.set(key(x,z),{x,z,y:1.137,r:min(1.37,r*.303),a:-.048,lawn:true})
   if(y===0&&((abs(x-15.73)<.02&&abs(z-47.03)<.02)||(abs(x-12.82)<.02&&abs(z-41.83)<.02)))
     beds.set(key(x,z),{x:12.82,z:41.83,y:0,r:1.13,a:-.048,lawn:true})
   if(y===0&&abs(x-22.52)<.02&&abs(z-47.08)<.02)
     beds.set(key(x,z),{x,z,y:.083,r:1.18,a:-.048,lawn:true})
   if(y===1.14&&abs(abs(u)-10.93)<.03&&v>-18&&v<2){
     const dz=min(0,-.14-v)
     beds.set(key(x,z),{x:x-sin(.048)*dz,z:z+cos(.048)*dz,y:1.215,r:1.42,a:-.048,lawn:true})
   }
 }
 return beds
}
function patch(T,variant){
 const lawn=variant===4,lush=variant===1||variant===2
 const p=[],n=[],rgb=[],indices=[],color=new T.Color()
 let seed=753415+variant*937
 function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function pt(x,y,z,hex,br,nx=0,nz=0,ny=1){
  p.push(x,y,z);const inv=1/hypot(nx,ny,nz)
  n.push(nx*inv,ny*inv,nz*inv);color.setHex(hex)
  rgb.push(color.r*br,color.g*br,color.b*br)
  return p.length/3-1
 }
 const pick=a=>a[Math.floor(a.length*r())]
 const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d)
 const rough=(x,z)=>.44*sin(15.2*x+sin(z*8.1))*cos(8.4*z)+.318*cos(x*35+z*33.3)+.242*sin(x*51-z*69)
 const edge=(x,z)=>lawn?hypot(x,z)+.122*rough(x,z)+.076*sin(z*8+x*3):max(abs(x),abs(z))
 const height=(x,z)=>{
  const v=max(0,1-edge(x,z)),t=rough(x,z),b=hypot(x,z)
  if(lawn)return (.083-.116*b)+t*.024-max(0,edge(x,z)-.654)*.132
  return .005+.023*v+.018*t*min(1,6*v)+.109*max(0,.58-b)
 }
 // A rough height field darkened at the trunk, under plant clumps and against
 // the curb. The lawn version falls below the turf in an irregular scallop.
 const clumps=[]
 const num=lawn?34:variant===0?26:variant===1?42:variant===2?39:29
 for(let j=0;j<num;j++){
  let x,z
  if(lawn){const a=r()*tau,d=.408+r()*.226;x=d*sin(a);z=d*cos(a)}
  else{
   const a=r()*1.6-.8,b=(r()>.5?1:-1)*(.567+r()*.245)
   x=j%2===0?a:b;z=j%2===0?b:a
  }
  if(clumps.some(t=>hypot(t[0]-x,t[1]-z)<.102))continue
  clumps.push([x,z,(.58+r()*.72)*(lawn?.502:variant===0?.738:variant===1?1.12:variant===2?.956:.793)])
 }
 const grid=41
 for(let j=0;j<=grid;j++)for(let i=0;i<=grid;i++){
  const x=(i/grid-.5)*1.982,z=(j/grid-.5)*1.982
  const d=hypot(x,z),h=height(x,z),a=rough(x,z)
  let brightness=(.395+.79*min(1,d))*(.71+.68*r()+a*.36)*(.46+.54*min(1,(1-edge(x,z))*9))
  for(let [u,v,t] of clumps)brightness*=1-.46*max(0,1-hypot(u-x,v-z)/(.183*t))
  const k=pt(x,h,z,lawn?0x594730:0x503e2d,brightness,(h-height(x+.016,z))*46,(h-height(x,z+.016))*46)
  if(i&&j&&(!lawn||d<1.032))quad(k-grid-2,k-1,k,k-grid-1)
 }
 // Small wood chips, broken seeds and weathered gravel embedded in the bed.
 for(let j=0;j<(lawn?196:427);j++){
  const x=r()*1.91-.955,z=r()*1.91-.955,h=height(x,z)
  if(h<.002||edge(x,z)>.949)continue
  const w=.004+.024*r(),d=w*(.46+r()*.417),sz=.004+r()*.018
  const tint=pick([0x4e402f,0x916747,0x665039,0x634832,0x876544,0x867567,0x6b6b58,0x5d513b])
  const k=pt(x,h+sz,z,tint,1.106+.198*r()),a0=tau*r()
  for(let i=0;i<5;i++){
   const a=a0+tau*i/5,dx=sin(a),dz=cos(a)
   pt(x+dx*w,h-.011,z+dz*d,tint,.21+r()*.42,dx*1.36,dz*1.36)
   indices.push(k,k+1+i,k+1+(i+1)%5)
  }
 }
 const tones=[0x5d713b,0x64813d,0x61793f,0x708948,0x7c8a32,0x66803f,0x789345]
 for(let [x,z,s] of clumps){
  const sy=max(.003,height(x,z)),w=s*(.0065+.005*r()),offset=tau*r(),m=8+Math.floor(14*r())
  const mid=pick(tones)
  for(let k=0;k<m;k++){
   const a=offset+k*2.3999632+.53*r(),u=sin(a),v=cos(a)
   const w1=w*(.612+.75*r()),ratio=.44+k/m*.255+.365*r(),vigor=.71+.38*r()
   let startX=x+.021*s*u,startZ=z+.021*s*v
   const extent=min(s*(.085+ratio*.161),(.987-abs(startX))/max(.001,abs(u)),(.987-abs(startZ))/max(.001,abs(v)))
   if(extent<.03)continue
   const extension=lush?.31:.259,reach=s*(extension+.084*r())*(1.29-ratio*.54),bend=ratio*.76
   let tint=r()>.08?mid:0xa78b49
   for(let j=0;j<=5;j++){
    const t=j/5,off=extent*t*(.39+.61*t),cx=startX+off*u,cz=startZ+off*v
    const y=sy-.018+reach*(1.33*t-bend*t*t*t),span=w1*[.32,.729,1,.88,.67,.028][j]
    const br=vigor*(.15+.94*t),dx=v*span,dz=-u*span
    const k0=pt(cx-dx,y,cz-dz,tint,br*.826,-.72*v-u*(1-t),.72*u-v*(1-t))
    pt(cx,y+span*.363,cz,tint,br*1.21,-u*(1-t),-v*(1-t))
    pt(cx+dx,y,cz+dz,tint,br,.72*v-u*(1-t),-.72*u-v*(1-t))
    if(j){quad(k0-3,k0,k0+1,k0-2);quad(k0-2,k0+1,k0+2,k0-1)}
   }
  }
 }
 // Curled fallen leaves lie largely below the living shoots.
 for(let j=0;j<(lawn?32:72);j++){
  const x=r()*1.834-.917,z=r()*1.834-.917,h=height(x,z)
  if(h<.003||edge(x,z)>.89)continue
  const len=.046+.089*r(),a=r()*tau,u=sin(a),v=cos(a)
  const tint=pick([0xb89850,0x745832,0x88623b,0xb18a4e,0xbaa25f,0x926536,0x986228])
  for(let k=0;k<5;k++){
   const t=k/4,l=(t-.5)*len,dx=u*l,dz=v*l,y=h+.004+abs(t-.5)*.019
   const width=[.02,.18,.228,.155,.004][k]*len
   const i=pt(x+dx-v*width,y+.003,z+dz+u*width,tint,.843,-v*.51,u*.51)
   pt(x+dx,y,z+dz,tint,.541)
   pt(x+dx+v*width,y+.006,z+dz-u*width,tint,.984,v*.68,-u*.68)
   if(k){quad(i-3,i,i+1,i-2);quad(i-2,i+1,i+2,i-1)}
  }
 }
 const uv=[]
 for(let i=0;i<p.length/3;i++){
  if(i<(grid+1)**2)uv.push(p[i*3]*1.437+.417*variant,p[i*3+2]*1.437-.291*variant)
  else uv.push(.5,.5)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 for(const [name,arr] of [['position',p],['normal',n],['color',rgb]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,3))
 geo.setIndex(indices);geo.computeBoundingSphere();return geo
}
// Packed height gradients and a seamless multi-scale albedo. The soil under
// the roots remains textured even when the player stands directly over a pit.
function earthTexture(T){
 let seed=19603
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const N=512,M=N-1,texels=new Uint8Array(N*N*4),h=new Float32Array(N*N)
 for(let [freq,amp] of [[6,.18],[21,.258],[56,.32],[121,.39],[234,.37],[512,.436]]){
  const a=Float32Array.from({length:freq*freq},()=>rnd()-.5)
  for(let v=0;v<N;v++){
   const y=v*freq/N,j=y|0,q=j*freq,r=(j+1)%freq*freq,t=(y-j)**2*(3-2*(y-j))
   for(let u=0;u<N;u++){
    const x=u*freq/N,i=x|0,b=(i+1)%freq,s=(x-i)**2*(3-2*(x-i))
    h[u+v*N]+=amp*((1-t)*(a[q+i]*(1-s)+a[q+b]*s)+t*(a[r+i]*(1-s)+a[r+b]*s))
   }
  }
 }
 const unit=v=>min(255,max(0,Math.round(v*255)))
 for(let i=0;i<h.length;i++){
  const x=i%N,y=i>>9,k=i*4
  texels[k]=unit(.5+h[i]*.907)
  texels[k+1]=unit(.5+.697*(h[y*N+((x-1)&M)]-h[y*N+((x+1)&M)]))
  texels[k+2]=unit(.5+.697*(h[x+N*((y-1)&M)]-h[x+N*((y+1)&M)]))
  texels[k+3]=255
 }
 for(let y=255;y<257;y++)for(let x=255;x<257;x++)texels.fill(128,(y*N+x)*4,(y*N+x)*4+3)
 const m=new T.DataTexture(texels,N,N,T.RGBAFormat)
 m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter
 m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=8;m.needsUpdate=true
 return m
}
export function understory(T,scene,trees){
 const map=readBeds(scene,trees),groups=[[],[],[],[],[]]
 for(const a of map.values()){
  const k=Math.abs(Math.floor(a.x*173.9+a.z*2401.7))
  const yaw=a.a+(k>>3)%4*PI/2
  const m=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(a.r,.88+a.r*.115,a.r)).setPosition(a.x,a.y,a.z)
  groups[a.lawn?4:k%4].push({point:new T.Vector3(a.x,a.y,a.z),m})
 }
 const mulch=new T.MeshLambertMaterial({map:earthTexture(T),side:T.DoubleSide,vertexColors:true})
 mulch.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    vec3 soilDetail=texture2D(map,vMapUv).rgb;
    diffuseColor.rgb*=.18+1.82*soilDetail.r;
   `).replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;','')+`
     vec2 slopes=soilDetail.gb-.5;
     normal=normalize(normal+mat3(viewMatrix)*vec3(slopes.x,0.,slopes.y)*1.49);
   `)
 }
 const batches=groups.map((g,k)=>{
  if(!g.length)return
  const o=new T.InstancedMesh(patch(T,k),mulch,g.length)
  o.name='Arboretum • understory '+k
  o.frustumCulled=false;o.count=0;o.castShadow=true;o.receiveShadow=true
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(o)
  return o
 })
 const prev=new T.Vector3(1e5,1e5,1e5)
 return {
  base(x,z){return map.get(key(x,z))},
  update(cam,low){
   if(prev.distanceToSquared(cam.position)<3.5)return
   prev.copy(cam.position)
   groups.forEach((g,k)=>{
    if(!g.length)return
    const o=batches[k];o.count=0
    for(let b of g)if(b.point.distanceToSquared(prev)<(low?23:38)**2)o.setMatrixAt(o.count++,b.m)
    o.visible=!!o.count
    if(o.visible){o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.addUpdateRange(0,o.count*16);o.instanceMatrix.needsUpdate=true;o.boundingSphere=null}
   })
  }
 }
}
