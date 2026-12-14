import {surveyPanes,screenSource,screens,lobbyFunctions,lobby} from './screens.js'
import * as T from 'three'
// Collect coplanar panes directly from the GLB. Split wide faces into samples so
// that a person next to one end of a long curtain wall still gets the mirror.
function panes(objects){
 const list=new Map(), a=new T.Vector3(),b=a.clone(),c=a.clone(),n=a.clone(),d=a.clone()
 function sample(g,x,y,z,area,depth=0){
  if(depth<7 && area>3.75){
   const ab=x.distanceToSquared(y),ac=x.distanceToSquared(z),bc=y.distanceToSquared(z)
   if(bc>ab&&bc>ac){let t=x;x=y;y=z;z=t}
   else if(ac>ab){let t=y;y=z;z=t}
   let mid=x.clone().lerp(y,.5)
   sample(g,x,mid,z,area/2,depth+1);sample(g,mid,y,z,area/2,depth+1);return
  }
  g.samples.push((x.x+y.x+z.x)/3,(x.y+y.y+z.y)/3,(x.z+y.z+z.z)/3,area)
 }
 for(const o of objects){
  const {position,normal}=o.geometry.attributes,idx=o.geometry.index.array,water=o.material.name==='water'
  for(let i=0;i<idx.length;i+=3){
   n.fromBufferAttribute(normal,idx[i]).normalize()
   if(water?n.y<.99:Math.abs(n.y)>.04)continue
   a.fromBufferAttribute(position,idx[i]);b.fromBufferAttribute(position,idx[i+1]);c.fromBufferAttribute(position,idx[i+2])
   const area=Math.abs(d.subVectors(a,b).cross(c.clone().sub(b)).dot(n))*.5
   if(area<.16)continue
   const t=-n.dot(a)
   const id=[Math.round(n.x*220),Math.round(n.z*220),Math.round(t*6),water].join(':')
   if(!list.has(id))list.set(id,{n:n.clone(),t,water,id,samples:[],area:0})
   let g=list.get(id);g.area+=area;sample(g,a,b,c,area)
  }
 }
 return [...list.values()].filter(g=>g.area>1.15)
}
function select(groups,camera,last,other=null){
 const p=camera.position,m=camera.matrixWorldInverse.elements,ax=camera.projectionMatrix.elements[0],ay=camera.projectionMatrix.elements[5]
 let best=null,maximum=other?.009:.007
 for(const g of groups){
  let dp=g.n.dot(p)+g.t
  if(dp<.085||dp>(other?18:45))continue
  if(other&&Math.abs(g.n.dot(other.n))>.35)continue
  let score=0,s=g.samples
  for(let i=0;i<s.length;i+=4){
   let x=s[i]-p.x,y=s[i+1]-p.y,z=s[i+2]-p.z
   let depth=-(m[2]*x+m[6]*y+m[10]*z)
   if(depth<.04||depth>60)continue
   let u=ax*(m[0]*x+m[4]*y+m[8]*z)/depth
   let v=ay*(m[1]*x+m[5]*y+m[9]*z)/depth
   if(Math.max(Math.abs(u),Math.abs(v))>1.24+1/depth)continue
   let r2=x*x+y*y+z*z
   score+=s[i+3]*dp/((r2+.1)*Math.sqrt(r2+.1)*(1.+u*u+v*v)*(.9+.025*depth))
  }
  // At a corner, large but recessed parallel façades should not displace
  // the pane a few metres away that occupies the centre of the frame.
  if(!g.water)score/=1+Math.pow(dp/(other?8:9),other?4:3)
  if(g===last)score*=1.38
  if(g.water)score*=1.4
  if(score>maximum){best=g;maximum=score}
 }
 return best
}
// A reflected perspective camera with its near clip plane on the selected
// facade. The projection also lets us reuse this image during small head turns.
export function mirrorCamera(src,dest,g,matrix){
 const n=g.n,p=src.position
 dest.position.copy(p).addScaledVector(n,-2*(n.dot(p)+g.t))
 dest.up.set(0,1,0).applyQuaternion(src.quaternion).reflect(n)
 dest.lookAt(src.getWorldDirection(new T.Vector3()).reflect(n).add(dest.position))
 dest.near=src.near;dest.far=src.far;dest.aspect=src.aspect
 dest.fov=T.MathUtils.radToDeg(2*Math.atan(1.09/src.projectionMatrix.elements[5]))
 dest.updateProjectionMatrix();dest.updateMatrixWorld()
 matrix.multiplyMatrices(dest.projectionMatrix,dest.matrixWorldInverse)
 const clip=new T.Plane(n.clone(),g.t-(g.water?.032:.042)).applyMatrix4(dest.matrixWorldInverse)
 const a=new T.Vector4(...clip.normal.toArray(),clip.constant)
 const q=new T.Vector4(Math.sign(a.x),Math.sign(a.y),1,1).applyMatrix4(dest.projectionMatrixInverse)
 if(a.dot(q)<.00001)return false
 a.multiplyScalar(2/a.dot(q))
 let e=dest.projectionMatrix.elements
 e[2]=a.x;e[6]=a.y;e[10]=a.z+1;e[14]=a.w
 dest.projectionMatrixInverse.copy(dest.projectionMatrix).invert()
 return true
}
const common=`
#ifdef CORNER_PROJECTION
uniform sampler2D cornerImage;
uniform mat4 cornerVP;
uniform vec4 cornerPlane;
uniform float cornerOn;
#endif
uniform float rainGlass;
uniform samplerCube localProbe;
uniform sampler2D facadeImage;
uniform mat4 mirrorVP;
uniform vec4 mirrorPlane;
uniform vec3 probeCenter;
uniform float useProbe,mirrorType;
float filmHash(vec2 p){vec3 h=fract(p.xyx*vec3(.1227,.1631,.1534));h+=dot(h,h.yzx+29.85);return fract((h.x+h.y)*h.z);}
float filmNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(filmHash(i),filmHash(i+vec2(1.,0.)),f.x),mix(filmHash(i+vec2(0.,1.)),filmHash(i+1.),f.x),f.y);
}
vec3 campusReflection(vec3 pos,vec3 norm,vec3 ray,vec2 warp,float kind,float blur){
 float cool=smoothstep(-.15,.45,ray.y);
 vec3 back=mix(vec3(.084,.103,.099),vec3(.35,.53,.71),cool);
 if(useProbe>.5){
  float range=mix(39.,min(50.,max(.4,pos.y)/max(.016,-ray.y)),smoothstep(.02,.36,-ray.y));
  vec3 stepDir=pos-probeCenter;
  float lever=max(7.,range)+.78*length(stepDir);
  vec3 correction=stepDir/lever;
  vec3 lookup=normalize(ray+correction*min(1.,.42/max(.001,length(correction))));
  back=textureCube(localProbe,lookup,.18+blur).rgb;
 }
 if(abs(mirrorType-kind)<.1&&abs(dot(norm,mirrorPlane.xyz))>.9975){
  float delta=abs(dot(mirrorPlane,vec4(pos,1.)));
  vec4 ss=mirrorVP*vec4(pos,1.);
  vec2 uv=ss.xy/max(.01,ss.w)*.5+.5+warp;
  float guard=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
  float blend=smoothstep(.0,.027,guard)*(1.-smoothstep(.12,.54,delta));
  vec3 crisp=texture2D(facadeImage,clamp(uv,.001,.999),blur).rgb;
  back=mix(back,crisp,blend);
 }
 #ifdef CORNER_PROJECTION
 if(cornerOn>.5&&abs(dot(norm,cornerPlane.xyz))>.9975){
  float delta=abs(dot(cornerPlane,vec4(pos,1.)));
  vec4 ss=cornerVP*vec4(pos,1.);
  vec2 uv=ss.xy/max(.01,ss.w)*.5+.5+warp;
  float guard=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
  float blend=smoothstep(0.,.027,guard)*(1.-smoothstep(.12,.54,delta));
  back=mix(back,texture2D(cornerImage,clamp(uv,.001,.999),blur).rgb,blend);
 }
 #endif
 return back;
}
`
const glass=`
 vec3 observer=normalize(vViewPosition);
 vec3 pos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
 vec3 face=normalize((vec4(normal,0.)*viewMatrix).xyz);
 vec3 ray=normalize((vec4(reflect(-observer,normal),0.)*viewMatrix).xyz);
 float ndv=abs(dot(observer,normal)),fresnel=pow(1.-ndv,4.);
 vec2 sheet=vec2(dot(pos.xz,vec2(face.z,-face.x)),pos.y);
 vec2 ripple=vec2(filmNoise(sheet*vec2(.95,1.8)),filmNoise(sheet.yx*vec2(1.7,.8)+.4))-.5;
 float nearGlass=1.-smoothstep(6.,43.,length(vViewPosition));
 // Bias reflection mip levels only once a pane recedes. Avoid sparkling
 // highlights during large altitude changes without blurring the entrance.
 float farPane=smoothstep(34.,144.,length(vViewPosition));
 vec2 flex=ripple*.0012*nearGlass;
 float bead=0.;
 if(rainGlass>.5&&length(vViewPosition)<9.&&abs(face.y)<.33){
   vec2 wet=sheet*vec2(57.,41.);
   vec2 key=floor(wet);
   float k=filmHash(key+.63);
   vec2 p=fract(wet)-vec2(.27+.45*filmHash(key+1.4),.31+.36*filmHash(key+3.4));
   float r=length(p*vec2(.96,1.22));
   float radius=.079+.119*k;
   float feather=clamp(length(fwidth(wet))*.32,.018,.27);
   float lip=1.-smoothstep(radius-feather,radius+feather,r);
   bead=lip*smoothstep(.56,.81,k)*(1.-smoothstep(2.85,8.65,length(vViewPosition)));
   flex+=p*bead*.058;
   bead*=.23+1.4*smoothstep(.013,.128,p.y);
 }
 vec3 lobbyDelta=pos-vec3(74.18,0.,84.15);
 float etched=abs(dot(lobbyDelta,vec3(-.9990322,0.,-.0439858))-16.3845)<.083&&abs(dot(lobbyDelta,vec3(-.0439858,0.,.9990322))-10.74)<8.17&&pos.y<6.91&&pos.y>2.?1.:0.;
 vec3 seen=campusReflection(pos,face,normalize(ray+vec3(flex.x,flex.y,flex.x)),flex,1.,clamp(roughnessFactor*3.+.83*farPane+.65*rainGlass-.37,.0,1.6)+etched*(1.21+.82*smoothstep(3.7,6.28,pos.y))*smoothstep(.135,.63,ndv));
 float tint=clamp(dot(diffuseColor.rgb,vec3(.22,.61,.17))*2.,.05,.95);
 float spots=filmNoise(sheet*vec2(7.,.33))*.53+filmNoise(sheet*vec2(3.,3.))*.47;
 float fres=mix(.239-.098*tint+.035*rainGlass,.91,fresnel);
 vec3 transmission=diffuseColor.rgb*vec3(.176,.208,.222)+.017*vec3(.38,.72,.98);
 vec3 inside=mix(transmission,outgoingLight,.092);
 ${lobby}
 ${screens}
 outgoingLight=mix(inside,seen*vec3(.86,.976,1.02),fres)
   +min(vec3(mix(1.4,.39,farPane)),reflectedLight.directSpecular)*(.44+.23*fres);
 outgoingLight+=bead*vec3(.117,.132,.146);
 outgoingLight+=nearGlass*max(.0,spots-.61)*vec3(.032,.038,.04);
`
const water=`
 vec3 observer=normalize(vViewPosition);
 vec3 pos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
 vec3 face=normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz);
 vec2 uv=pos.xz;
 bool basin=pos.x < -210. && pos.z > -114. && pos.z < -35.;
 float fromEdge=6.96-abs(localFlow.y);
 float moving=basin?.051:.12+.14*smoothstep(0.,2.1,fromEdge);
 vec2 advect=basin?vec2(.6,.8)*moving:vec2(.95,.31)*moving;
 vec2 crest=uv-advect*waterTime;
 vec2 backWave=uv+vec2(.08,-.055)*waterTime;
 vec2 micro=vec2(filmNoise(crest*vec2(4.,12.)),filmNoise(backWave.yx*vec2(8.,2.7)))-.5;
 uv=uv-advect*waterTime*.41;
 vec2 chop=vec2(filmNoise(uv*vec2(1.7,3.2)),filmNoise(uv.yx*vec2(4.,1.2)))-.5;
 vec2 ripple=(chop+micro*.49)*(.93-.76*smoothstep(12.,91.,length(vViewPosition)));
 vec3 nw=normalize(face+vec3(ripple.x*.11,0.,ripple.y*.115));
 vec3 incident=normalize(pos-cameraPosition);
 vec3 ray=reflect(incident,nw);
 vec3 seen=campusReflection(pos,face,ray,ripple*vec2(.017,.041),2.,.0);
 float f=.097+.8*pow(1.-abs(dot(incident,nw)),3.);
 vec3 deep=outgoingLight*.63+vec3(.005,.03,.038);
 if(pos.x < -210. && pos.z > -114. && pos.z < -35.){
  if(pos.y>.1608)discard; // Retire the GLB-only surface stripes.
  // Refract through a virtual column of water to the pool's tiled floor.
  vec3 bottom=pos+refract(incident,nw,.7502)*2.25;
  vec2 q=mat2(.962452,.27145,-.27145,.962452)*(bottom.xz+vec2(234.745,74.13));
  vec2 ca=q*3.27+micro*.14+vec2(.24*sin(waterTime*.81+q.y),.19*cos(waterTime*.76+q.x));
  float net=abs(sin(ca.x+sin(ca.y*1.5))+cos(ca.y+cos(ca.x*1.9)));
  float beams=1.-smoothstep(.015,.197,net);
  vec2 seam=abs(fract(q/.226)-.5);
  float aa=clamp(.49*length(fwidth(q)),.01,.17);
  float tile=(1.-smoothstep(.03,.127,aa))*smoothstep(.437,.492,max(seam.x,seam.y));
  float stripe=abs(mod(q.x,2.4)-1.2);
  float bar=min(max(stripe-.103,abs(q.y)-23.33),max(stripe-.5,abs(abs(q.y)-23.26)-.09));
  float ink=1.-smoothstep(-aa,aa,bar);
  float daylight=clamp(dot(totalDiffuse,vec3(.32,.61,.07))*1.85,.29,1.28);
  daylight=mix(daylight,1.,.62);
  deep=mix(vec3(.011,.204,.292),vec3(.004,.044,.089),ink*.93)*daylight*(.86+beams*.47+tile*.22+chop.y*.16);
  f=.041+.72*pow(1.-abs(dot(incident,nw)),4.);
  outgoingLight=mix(deep,seen*vec3(.78,.949,.98),f)+totalSpecular*.11;
 }else{
  float shoal=1.-smoothstep(.02,1.54,fromEdge+.194*micro.y);
  float eddy=filmNoise(localFlow*vec2(.63,2.4)-vec2(.24*waterTime,0.));
  deep*=mix(vec3(1.),vec3(.65,.88,.81),shoal);
  deep+=vec3(.012,.022,.009)*eddy;
  float seam=1.-smoothstep(.00,.072+fwidth(fromEdge),abs(fromEdge-.093+.033*micro.x));
  vec3 roll=mix(deep,seen*vec3(.92,.99,1.03),f)+totalSpecular*.4;
  outgoingLight=roll*(.6+.4*smoothstep(0.,.52,fromEdge))+seam*vec3(.095,.10,.085)*eddy;
 }
`
export function reflect(R,scene,model,low,path=[]){
 const timer={value:0}
 // Signed cross-stream distance and station stay attached to the bank
 // mitres. Sampling two advected spectra avoids sliding the entire texture.
 function channel(geometry){
  let a=geometry.attributes.position,data=new Float32Array(2*a.count)
  for(let j=0;j<a.count;j++){
   let x=a.getX(j),z=a.getZ(j),d=1e30,l=0
   for(let i=1;i<path.length;i++){
    let [u,v]=path[i-1],dx=path[i][0]-u,dz=path[i][1]-v
    const w=Math.hypot(dx,dz),proj=((x-u)*dx+(z-v)*dz)/w
    let t=Math.max(0,Math.min(w,proj))/w
    const dist=(x-u-t*dx)**2+(z-v-t*dz)**2
    if(dist<d){
     d=dist;data[j*2]=l+proj
     data[j*2+1]=((z-v)*dx-(x-u)*dz)/w
    }
    l+=w
   }
  }
  geometry.setAttribute('flowST',new T.BufferAttribute(data,2))
 }
 const objects=[],targets=new Map(),fallback=new Map()
 model.traverse(o=>{if(o.isMesh&&(o.material.userData.kind==='Low iron glass'||['glass','water'].includes(o.material.name))){
  if(o.material.name==='glass')surveyPanes(o.geometry);else if(o.material.name==='water')channel(o.geometry)
  objects.push(o);targets.set(o,o.material)
 }})
 const groups=panes(objects)
 const type=!low&&R.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
 const cube=new T.WebGLCubeRenderTarget(low?192:512,{type,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 const probe=new T.CubeCamera(.19,9000,cube),mirrored=new T.PerspectiveCamera()
 const shared={rainGlass:{value:0},localProbe:{value:cube.texture},probeCenter:{value:probe.position},useProbe:{value:0}}
 // Keep a façade camera and a water camera separate. Both are needed at the river.
 const layers=(low?[false,true]:[false,true,false]).map(water=>{
   let target=new T.WebGLRenderTarget(16,16,{type,depthBuffer:true,generateMipmaps:!water,minFilter:water?T.LinearFilter:T.LinearMipmapLinearFilter,samples:0})
   let uniforms={...shared,facadeImage:{value:target.texture},mirrorVP:{value:new T.Matrix4()},mirrorPlane:{value:new T.Vector4()},mirrorType:{value:0}}
   return {water,target,uniforms,bays:groups.filter(g=>g.water===water),last:null,lp:new T.Vector3(),ld:new T.Vector3()}
 })
 for(const m of new Set(targets.values())){
  const spare=m.clone();spare.envMapIntensity=.72;spare.roughness=.28;fallback.set(m,spare)
  m.roughness=m.name==='water'?.21:.16;m.metalness=.09;m.envMapIntensity=.28
  m.onBeforeCompile=s=>{
   if(m.userData.kind==='Low iron glass'){
    Object.assign(s.uniforms,layers[0].uniforms)
    if(!low){
     const corner=layers[2].uniforms
     s.defines.CORNER_PROJECTION=1
     Object.assign(s.uniforms,{cornerOn:corner.mirrorType,cornerImage:corner.facadeImage,cornerVP:corner.mirrorVP,cornerPlane:corner.mirrorPlane})
    }
    s.fragmentShader=common+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     vec3 n=normalize((vec4(normal,0.)*viewMatrix).xyz);
     vec3 d=normalize(p-cameraPosition);
     vec2 flex=vec2(filmNoise(p.xy*2.),filmNoise(p.zy*2.))-.5;
     float fr=pow(1.-abs(dot(d,n)),4.);
     vec3 mirror=campusReflection(p,n,reflect(d,n),flex*.001,1.,.08+.3*rainGlass);
     outgoingLight=mirror*vec3(.8,.95,.96)+outgoingLight*.051;
     diffuseColor.a=clamp(.185+fr*.72+rainGlass*.08,.14,.9);
     #include <opaque_fragment>`)
    return
   }
   if(m.name==='glass'){
    screenSource(s)
    if(!low){
     const corner=layers[2].uniforms
     s.defines.CORNER_PROJECTION=1
     Object.assign(s.uniforms,{cornerOn:corner.mirrorType,cornerImage:corner.facadeImage,cornerVP:corner.mirrorVP,cornerPlane:corner.mirrorPlane})
    }
   }
   else{
    s.uniforms.waterTime=timer
    s.vertexShader='attribute vec2 flowST; varying vec2 localFlow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalFlow=flowST;')
    s.fragmentShader='uniform float waterTime; varying vec2 localFlow;\n'+s.fragmentShader
   }
   Object.assign(s.uniforms,layers[+(m.name==='water')].uniforms)
   s.fragmentShader=common+(m.name==='glass'?lobbyFunctions:'')+s.fragmentShader.replace('#include <opaque_fragment>',(m.name==='glass'?glass:water)+'\n#include <opaque_fragment>')
  }
 }
 const f=new T.Vector3(),screen=new T.Vector2()
 function reset(){
  shared.useProbe.value=0
  for(let a of layers){a.uniforms.mirrorType.value=0;a.last=null}
 }
 function update(c,sideGlass=false,dynamic=false){
  if(c.position.y>(low?32:76)){reset();return}
  const newCube=!shared.useProbe.value||probe.position.distanceTo(c.position)>(low?13:9)
  c.getWorldDirection(f)
  R.getDrawingBufferSize(screen)
  let render=[],primary=null
  for(let layer of layers){
   const {water,bays,last,lp,ld,uniforms,target}=layer
   if(!bays.length)continue
   const corner=layer===layers[2]
   let next=corner?(primary&&c.position.y<35?select(bays,c,last,primary):null):select(bays,c,last)
   // With one mirror favour the side pane of the stair that faces the clock.
   if(low&&sideGlass&&!water&&next&&Math.abs(next.n.z)>.95){
    const side=select(bays,c,last,next)
    if(side&&Math.abs(side.t-14.79)<.12)next=side
   }
   if(layer===layers[0])primary=next
   if(!next){uniforms.mirrorType.value=0;layer.last=null;continue}
   const scale=water?(low?.59:.84):(low?.94:1.1)
   const s=Math.min(scale,(water?(low?640:1480):(low?1060:2100))/Math.max(screen.x,screen.y))
   const w=Math.ceil(screen.x*s),h=Math.ceil(screen.y*s)
   if(dynamic||newCube||next!==last||lp.distanceToSquared(c.position)>(low?.045:.0025)||f.dot(ld)<.9986||target.width!==w||target.height!==h)
    render.push({layer,next,w,h})
  }
  if(!render.length&&!newCube)return
  const saved=R.getRenderTarget()
  for(const o of objects)o.material=fallback.get(targets.get(o))
  try{
   if(newCube){
    probe.position.copy(c.position);probe.update(R,scene);shared.useProbe.value=1
   }
   for(const {layer,next,w,h} of render){
    const {target,uniforms:vu}=layer
    vu.mirrorType.value=0
    if(mirrorCamera(c,mirrored,next,vu.mirrorVP.value)){
     target.setSize(w,h);R.setRenderTarget(target);R.render(scene,mirrored)
     vu.mirrorType.value=next.water?2:1
     vu.mirrorPlane.value.set(...next.n.toArray(),next.t)
     layer.last=next;layer.lp.copy(c.position);layer.ld.copy(f)
    }else layer.last=null
   }
  }finally{
   R.setRenderTarget(saved)
   for(const o of objects)o.material=targets.get(o)
  }
 }
 update.wet=shared.rainGlass;update.time=timer;update.refresh=reset
 update.dispose=()=>{cube.dispose();for(let a of layers)a.target.dispose();for(const m of fallback.values())m.dispose()}
 return update
}
