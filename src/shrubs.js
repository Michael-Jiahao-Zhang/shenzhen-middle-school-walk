import {caseArt} from './notice.js'
// A canopy is an irregular set of bent leafy twigs, with a smaller number of
// broader sprays at distance. Its woody interior is in the standalone model.
const {sin,cos,sqrt,PI}=Math
function seeded(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function paper(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
function sprays(){
 const S=320,c=paper(3*S,3*S),rand=seeded(1881)
 function line(x,y,u,v,w,color){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 function blade(x,y,a,len,m,pine=false){
  const w=len*(pine?.097:.255+.18*rand())
  c.save();c.translate(x,y);c.rotate(a)
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-w,-len*.35,-w,-len*.65,0,-len)
  c.bezierCurveTo(w,-len*.61,w,-len*.24,0,0);c.closePath()
  c.fillStyle='rgb('+m+','+(m+4)+','+(m-22)+')';c.fill()
  c.fillStyle='rgba(255,252,204,.28)';c.beginPath();c.moveTo(0,0)
  c.bezierCurveTo(w,-len*.33,w,-len*.6,0,-len);c.fill()
  if(!pine)line(0,0,0,-len*.88,.88,'rgba(255,248,204,.54)')
  c.restore()
 }
 for(let i=0;i<6;i++){
  c.save();c.translate((i%3)*S,Math.floor(i/3)*S);c.beginPath();c.rect(3,3,S-6,S-6);c.clip()
  if(i>=4){
   // A cluster of small, cupped corollas with off-centre pollen cones.
   const heads=7+i%2
   for(let j=0;j<heads;j++){
    let a=j*2.4,r=Math.sqrt(j/heads)*104,x=161+sin(a)*r,y=159+cos(a)*r,l=32+rand()*19
    for(let k=0;k<7;k++){
     c.save();c.translate(x,y);c.rotate(k*.897+a+.09*rand())
     const g=c.createLinearGradient(0,0,0,-l)
     g.addColorStop(0,'#8e686d');g.addColorStop(.58,'#ffdddf');g.addColorStop(1,'#fff7ed')
     c.fillStyle=g;c.beginPath();c.ellipse(0,-.54*l,.279*l,.495*l,.04,0,PI*2);c.fill()
     c.restore()
    }
    c.fillStyle='#ffe69b';c.beginPath();c.arc(x,y,.163*l,0,PI*2);c.fill()
   }
  }else{
   const pine=i>=2
   const tips=[]
   for(let j=0;j<15;j++){
    const side=j%2?1:-1,x0=160,y0=304-j*12,r=rand(),x1=160+side*(41+71*r)*(j>10?.61:1),y1=231-j*13-r*38
    line(160,306,x0,y0,4,'#817962');line(x0,y0,x1,y1,2.4,'#a49273')
    for(let k=1;k<=(pine?21:7);k++){
     let t=k/(pine?21:7)
     const angle=side*.68+(k%2?1:-1)*(.58+rand()*.97)
     const xx=x0+(x1-x0)*t,yy=y0+(y1-y0)*t
     tips.push([xx,yy,angle,26+26*rand(),111+t*56+rand()*84,pine])
    }
   }
   for(let a of tips)blade(...a)
   for(let a of tips.filter((_,j)=>j%5===1)){
    blade(a[0],a[1],a[2]*.68,17+22*rand(),215+rand()*39,pine)
   }
  }
  c.restore()
 }
 // An additional atlas row for macro detail on individual folded leaves.
 for(let i=0;i<3;i++){
  c.save();c.translate(i*S,2*S)
  const grad=c.createLinearGradient(0,0,S,0)
  for(const [u,v] of [[0,211],[.479,174],[.494,246],[.506,238],[.52,196],[1,232]])
   grad.addColorStop(u,'rgb('+(v+4)+','+v+','+(v-10)+')')
  c.fillStyle=grad;c.fillRect(0,0,S,S)
  for(let k=0;k<11;k++)for(let f of [-1,1]){
   let y=101+k*22+rand()*10
   c.beginPath();c.moveTo(160,y);c.quadraticCurveTo(160+f*57,y-26,160+f*164,y-106-rand()*37)
   c.lineWidth=1.45+rand()*1.5;c.strokeStyle='rgba(243,248,174,.38)';c.stroke()
  }
  for(let k=0;k<2100;k++){
   let g=rand()
   c.fillStyle=g<.49?'rgba(52,52,28,.15)':'rgba(255,237,161,.126)'
   c.fillRect(rand()*S,rand()*S,1+4*rand(),1+2*rand())
  }
  c.restore()
 }
 const buf=c.getImageData(0,0,c.canvas.width,c.canvas.height)
 for(let i=0;i<buf.data.length;i+=4)if(!buf.data[i+3]){buf.data[i]=186;buf.data[i+1]=196;buf.data[i+2]=166;buf.data[i+3]=6}
 c.putImageData(buf,0,0)
 return c.canvas
}
function crown(T,kind,near){
 const rand=seeded(79011+kind*999),V=(x,y,z)=>new T.Vector3(x,y,z)
 const pos=[],norm=[],uv=[],shade=[],idx=[],bloom=kind===1
 const count=bloom?(near?8:4):near?93:14
 for(let j=0;j<count;j++){
  const h=1.0-2*(j+.5)/count,phi=j*2.39996+.21*rand(),r=sqrt(1-h*h)
  const axis=V(r*sin(phi),h,r*cos(phi))
  const lobes=kind===0?.896+.148*cos(3*phi+.92*h)*r+.099*sin(phi*5-4*h)+.128*r*sin(phi*2+h*2.937):1
  const shift=axis.clone().multiplyScalar((.67+rand()*.425)*lobes)
  if(near===2)shift.multiplyScalar(.807)
  if(near&&j%4===2)shift.multiplyScalar(.63)
  if(kind===2){
   shift.multiplyScalar(.861+.207*cos(phi*3+.821*h)+.128*sin(6*h-phi*5))
   shift.y+=.116*cos(phi*6)
  }
  const side=axis.clone().cross(Math.abs(h)>.93?V(0,0,1):V(0,1,0)).normalize()
  const roll=(rand()-.5)*2.5
  side.applyAxisAngle(axis,roll)
  const up=side.clone().cross(axis).normalize()
  const len=(near===2?.837:1)*(bloom?1.44:near?.69:1.41)*(.81+rand()*.38)
  side.multiplyScalar(len*.56)
  up.multiplyScalar(len*.45)
  const stem=shift.clone().multiplyScalar(.68).sub(up)
  const end=shift.clone().multiplyScalar(1.168).add(up)
  const patch=(bloom?4:kind===2?2:0)+(rand()>.5?1:0)
  const light=kind===2?.576+.638*rand():.76+.376*rand()
  function vertex(p,u,v){
   const n=p.clone();n.y+=.533;n.normalize()
   const val=(bloom?1.32:1.12+.298*p.y)*light*(.59+v*.49)
   pos.push(...p.toArray());norm.push(...n.toArray());shade.push(val,val,val)
   uv.push((patch%3+.009+.982*u)/3,1-(Math.floor(patch/3)+.991-.982*v)/3)
  }
  const k=pos.length/3
  vertex(stem.clone().sub(side),0,0);vertex(stem.clone().add(side),1,0)
  vertex(end.clone().add(side),1,1);vertex(end.clone().sub(side),0,1)
  if(near){
   vertex(shift.clone().multiplyScalar(1.006),.5,.49)
   idx.push(k,k+1,k+4,k+1,k+2,k+4,k+2,k+3,k+4,k+3,k,k+4)
  }else idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 // At arm's length each shoot has a woody stem and individual opposed leaves.
 // Keep a smaller mass underneath so the shrub isn't hollow between twigs.
 if(near===2&&kind===0){
  const fork=seeded(498306),sky=V(0,1,0)
  const add=(p,n,u,v,br,red,blue,tile)=>{
   const k=pos.length/3
   pos.push(...p.toArray());norm.push(...n.toArray())
   uv.push((tile+.058+.884*u)/3,(.057+.886*v)/3)
   shade.push(br*red,br,br*blue)
   return k
  }
  for(let i=0;i<188;i++){
   const level=1-1.76*(i+.38)/188,r=sqrt(1-level*level),a=i*2.39996+fork()*.25
   const dir=V(sin(a)*r,level,cos(a)*r),side=V(cos(a),0,-sin(a))
   const lobe=.926+.171*cos(a*3+.92*level)*r+.107*sin(a*5-4*level)+.132*r*sin(a*2+level*2.937)
   const tip=dir.clone().multiplyScalar((.737+fork()*.348+(i%17===3?.169:0))*lobe).addScaledVector(sky,.061+fork()*.057)
   const start=tip.clone().multiplyScalar(.61).addScaledVector(sky,-.137)
   const axis=tip.clone().sub(start).normalize(),length=.124+.088*fork()
   const origin=pos.length/3
   for(let j=0;j<=3;j++){
    const normal=side.clone().applyAxisAngle(axis,j*2.09439)
    add(start.clone().addScaledVector(normal,.0097),normal,.1,0,.292,2.67,.766,0)
    add(tip.clone().addScaledVector(normal,.0036),normal,.1,1,.579,1.847,.625,0)
    if(j){let k=origin+j*2;idx.push(k-2,k-1,k,k,k-1,k+1)}
   }
   const baseTwist=fork()*3,ripeness=fork()
   for(let j=0;j<9;j++){
    const t=.26+j*.091,sgn=j%2?-1:1,roll=baseTwist+(j>>1)*1.359+fork()*.55
    const P=start.clone().lerp(tip,t),Z=side.clone().applyAxisAngle(axis,roll).multiplyScalar(sgn)
    const D=Z.clone().multiplyScalar(j===8?.23:1).addScaledVector(axis,.22+.96*fork()).addScaledVector(sky,.09+.34*fork()).normalize()
    const W=D.clone().cross(Math.abs(D.y)<.89?sky:side).normalize().applyAxisAngle(D,(fork()-.5)*1.47)
    const N=W.clone().cross(D).normalize()
    if(N.y<0)N.negate()
    N.addScaledVector(dir,.54).addScaledVector(sky,.274).normalize()
    const length1=length*(.81+.36*fork())*(1-.13*t)
    const w=length1*(.146+.127*fork()),bend=(fork()-.61)*.34
    const tile=(fork()*3)|0,q=.697+fork()*.51
    const bright=(.39+.606*t+.176*level)*q*(.67+.322*lobe)
    const red=.707+.309*ripeness+.22*t+.071*fork(),blue=.91+.306*fork()-.282*t
    for(let k=0;k<=4;k++){
     const f=k/4,C=P.clone().addScaledVector(D,length1*f).addScaledVector(N,length1*(.054*sin(f*3.14159)+bend*f*f))
     const s=w*[[.016,.572,.971,.656,.016],[.037,.781,.976,.824,.044],[.046,.724,.911,.525,.018]][tile][k],M=W.clone().applyAxisAngle(D,f*.4)
     for(let h=-1;h<=1;h++){
      const n=N.clone().addScaledVector(D,.11-f*bend*2.).addScaledVector(M,.314*h).normalize()
      const id=add(C.clone().addScaledVector(M,h*s).addScaledVector(n,-Math.abs(h)*s*.212),n,.5+.48*h,f,bright*(.693+.52*f)*(h===0?1.16:1),red,blue,tile)
      if(k&&h>-1)idx.push(id-4,id-3,id-1,id-1,id-3,id)
     }
    }
   }
  }
 }
 let g=new T.BufferGeometry()
 for(let [key,arr,stride] of [['position',pos,3],['normal',norm,3],['color',shade,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(arr,stride))
 g.setIndex(idx);g.computeBoundingSphere();return g
}
export function shrubbery(T,scene,points){
 if(!points.length)return {update(){}}
 const sheets=new T.CanvasTexture(sprays())
 sheets.colorSpace=T.SRGBColorSpace;sheets.anisotropy=3
 const mats=[.34,.262].map(alphaTest=>{
  const m=new T.MeshLambertMaterial({map:sheets,side:T.DoubleSide,alphaTest,vertexColors:true})
  m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))
    .replace('#include <lights_lambert_fragment>','totalEmissiveRadiance += diffuseColor.rgb * vec3(.143,.161,.083);\n#include <lights_lambert_fragment>')
  }
  return m
 })
 const groups=[[],[],[]],cases=[]
 for(const [x,y,z,w,h,d,yaw,tint,kind] of points){
  const center=new T.Vector3(x,y,z)
  const matrix=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(w,h,kind===4?1:d)).setPosition(center)
  if(kind===4)cases.push([matrix])
  else {
   const hue=new T.Color(tint).lerp(new T.Color(kind===1?tint:0x63804f),.19)
   if(kind===0){
    // Horizontal shear is expressed in the original plant frame. It
    // preserves the soil footprint while breaking the spherical silhouette.
    const lean=.239*sin(x*4.791+z*3.1),slope=.305*cos(5.48*z-x)
    matrix.elements[4]+=lean*Math.min(w,h)
    matrix.elements[6]+=slope*Math.min(h,d)
    matrix.elements[1]+=.227*h*sin(2.44*x-3.17*z)
    matrix.elements[9]+=.207*h*cos(3.95*x+2.51*z)
    hue.multiplyScalar(.939+.098*cos(x*1.27+z))
   }
   if(kind===2){
    const zone=.47*sin(3.16*x+1.37*z)+.37*cos(2.58*y-.82*z)
    hue.lerp(new T.Color(zone>0?0xa4b150:0x284b39),Math.abs(zone)*.52)
    hue.multiplyScalar(.86+.11*zone+.094*sin(11*y+x))
    matrix.scale(new T.Vector3(.917+.197*Math.cos(x+z),.914+.23*sin(2.36*x+z),1+.164*cos(3.8*z)))
    matrix.elements[1]+=.217*sin(4*x+z)
    matrix.elements[9]+=.139*cos(3*z-y)
   }
   if(kind===0||kind===3){
    const growth=.52*sin(1.44*x+.58*z)+.48*cos(3.91*z-1.7*x)
    const crown=.83+.31*growth
    matrix.scale(new T.Vector3(.91+.09*growth,crown,.95+.05*growth))
    matrix.elements[13]+=h*(crown-1)*.37
    hue.lerp(new T.Color(growth>.12?0x879343:0x365143),Math.abs(growth)*.37)
   }
   if(kind===3){
    const growth=.5+.27*sin(x*1.546+z*.319)+.23*cos(z*2.71-x*.516)
    hue.lerp(new T.Color(growth>.48?0x74813c:0x455d42),.43)
    hue.multiplyScalar(.658+.237*growth+.064*sin(11*y+x))
   }else hue.multiplyScalar(kind===1?1.31:kind===2?1:.936+.081*sin(x+z*2.31))
   groups[kind===3?0:kind].push({center,matrix,color:hue,hero:kind===2||kind===3})
  }
 }
 cases.forEach((a,i)=>{
  if(!a.length)return
  const tex=new T.CanvasTexture(caseArt(i));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
  const m=new T.MeshLambertMaterial({map:tex})
  const o=new T.InstancedMesh(new T.PlaneGeometry(1,1),m,a.length)
  a.forEach((v,k)=>o.setMatrixAt(k,v));o.name='Arboretum • noticeboard '+i;o.receiveShadow=true
  scene.add(o)
 })
 const batches=groups.map((a,k)=>a.length?(k===0?[...mats,mats[0]]:mats).map((m,lod)=>{
  let o=new T.InstancedMesh(crown(T,k,lod===2?2:!lod),m,a.length)
  o.name='Arboretum • shrubs '+k+' / '+lod
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.setColorAt(0,new T.Color());o.instanceColor.setUsage(T.DynamicDrawUsage)
  o.count=0;o.frustumCulled=false;o.castShadow=lod!==1;o.receiveShadow=true
  scene.add(o);return o
 }):[])
 const last=new T.Vector3(1e5,0,0),clip=new T.Matrix4(),frustum=new T.Frustum(),bounds=new T.Sphere(),rotation=new T.Quaternion()
 let oldScale
 return {update(cam,low){
  if(last.distanceToSquared(cam.position)<.25&&Math.abs(rotation.dot(cam.quaternion))>.9995&&oldScale===cam.projectionMatrix.elements[5])return
  oldScale=cam.projectionMatrix.elements[5];last.copy(cam.position);rotation.copy(cam.quaternion)
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  groups.forEach((a,k)=>{
   const pair=batches[k];for(const o of pair)o.count=0
   for(const {center,matrix,color,hero} of a){
    const dist=last.distanceToSquared(center)
    if(dist>(low?65:111)**2)continue
    bounds.center.copy(center);bounds.radius=7
    if(dist>31**2&&!frustum.intersectsSphere(bounds))continue
    const o=pair[k===0&&dist<(low?4.5:hero?10.45:5.85)**2?2:+(dist>(low?13:hero?38:24)**2)]
    o.setMatrixAt(o.count,matrix);o.setColorAt(o.count++,color)
   }
   for(const o of pair){
    o.visible=o.count>0
    if(o.visible)for(const attr of [o.instanceMatrix,o.instanceColor]){
     attr.clearUpdateRanges();attr.addUpdateRange(0,o.count*attr.itemSize);attr.needsUpdate=true
    }
   }
  })
 }}
}
