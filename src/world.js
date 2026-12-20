import {fitCampus,fitPlan,viewNear} from './campusFit.js'
import {courtWalls,northBridge} from './northBridge.js'
import {campusLife} from './walkers18.js'
import {farDistrict} from './farDistrict.js'
import {district} from "./district.js"
import {refineCast,ridges} from './castRefinement.js'
import {contactDetail} from './contactDetail.js'
import {loadScans} from './scans.js'
import {traffic} from './traffic.js'
import {breeze} from './breeze.js'
import {atmosphere} from './atmosphere.js'
import {courtLighting} from './floor.js'
import {obstacles} from './navigation.js'
import {distanceShade} from './distance.js'
import {lightField} from './lightfield.js'
import {shrubbery} from './shrubs.js'
import {studioLayer} from './studio17.js'
import {finish,studioFinish} from './finish.js'
import {cinema} from './cinema.js'
import {reflect} from './glazing.js'
import {meadow} from './grass.js'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {grove} from './grove.js'
const clamp=T.MathUtils.clamp,pi=Math.PI
const ground=()=>0
export async function create(canvas,data,notify,site,plan){
 const ng=site==='ng',ac=new AbortController()
 plan=fitPlan(plan,ng)
 const {views,trees}=plan
 let disposed=false,warm=false
 const walls=(ng?plan.walls:courtWalls(plan.walls)).map(p=>{let xs=p.map(a=>a[0]),zs=p.map(a=>a[1]);return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs),p]})
 function blocked(x,z){
 return walls.some(([left,right,top,bottom,p])=>{
  if(x<left||x>right||z<top||z>bottom)return false
  let inside=false
  for(let j=0,k=p.length-1;j<p.length;k=j++){
   const [a,b]=p[j],[u,v]=p[k]
   if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)inside=!inside
  }
  return inside
 })
}

 const low=matchMedia('(max-width:760px)').matches||navigator.deviceMemory<6
 const R=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.12,6500)
 R.setPixelRatio(Math.min(devicePixelRatio,low?1.42:1.86)); R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false
 // Keep the same shoulder and shadow response when bypassing the HDR gather
 // on phones and high flights. Offscreen probes stay scene-linear.
 T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace(
   'vec3 CustomToneMapping( vec3 color ) { return color; }',`
   vec3 CustomToneMapping(vec3 color) {
     float Y=max(0.,dot(color,vec3(.2126,.7152,.0722))*toneMappingExposure);
     return ACESFilmicToneMapping(color*(1.+.61/(1.+Y*(15.+55.*Y))));
   }`)
 R.toneMapping=T.CustomToneMapping;R.toneMappingExposure=1.01
 scene.background=new T.Color(0xd4e1e6)
 scene.fog=new T.FogExp2(0xc3d3df,.00048)
 let sky=await atmosphere();scene.add(sky)
 const skyScene=new T.Scene(),smallSky=sky.clone();smallSky.scale.setScalar(.001);skyScene.add(smallSky)
 const pm=new T.PMREMGenerator(R)
 const probes=[0,1].map(t=>{
   sky.material.uniforms.evening.value=t
   return pm.fromScene(skyScene,.035,.1,10,{size:low?128:256})
 })
 sky.material.uniforms.evening.value=0
 scene.environment=probes[0].texture;scene.environmentIntensity=.32;pm.dispose()
 // Integrate the actual sky opacity across the solar aureole.
 function sunFlux(evening){
   const v=new T.Vector3(...(evening?[-.82,.32,.46]:[.48,.90,.62])).normalize()
   const {data,width,height}=sky.material.uniforms.scattering.value.image
   const cx=Math.floor(Math.atan2(v.z,v.x)*width/(2*pi)), cy=Math.floor(Math.asin(v.y)*height*2/pi)
   let sum=0
   for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++)
    sum+=data[4*((cx+i+width)%width+width*clamp(cy+j,0,height-1))]
   return (evening?4.63:4.59)*(1-.31*sum/(169*255))
 }
 const sun=new T.DirectionalLight(0xffedda,sunFlux(false))
 sun.castShadow=true;scene.add(sun,sun.target)
 const shadow=sun.shadow
 shadow.mapSize.setScalar(low?2048:4096)
 shadow.radius=1.13;shadow.intensity=.97
 const hemi=new T.HemisphereLight(0xd2e7ff,0xffe1c7,.81);scene.add(hemi)
 let lightFill=new T.DirectionalLight(0xc3dcff,.092);lightFill.position.set(-80,50,80);scene.add(lightFill)
 notify(.3)
 const scanPromise=loadScans(low,site),fieldPromise=lightField(site),floorPromise=courtLighting(R,scene,site,low)
 const loader=new GLTFLoader()
 loader.register(parser=>({name:'runtime-grove',beforeRoot(){for(const n of parser.json.nodes)if(n.name==='GROVE')n.children=[]
  else if(n.name==='CAMPUS_LIFE'){
   const used=new Set()
   n.children=n.children.filter(k=>{const id=parser.json.nodes[k].extras.variant;if(used.has(id))return false;used.add(id);return true})
  }}}))
 const {scene:model}=await loader.parseAsync(data,'')
 if(!ng)northBridge(model)
 fitCampus(model,ng)
 const people=campusLife(model,scene,low)
 notify(.68)
 let unique=new Set()
 const beds=[...(plan.shrubs||[])]
 const studio=studioLayer(model,low)
 district(model,ng,low,beds)
 model.traverse(o=>{
  if(!o.isMesh)return
  let m=o.material
  if(!low&&m.name==='grass'&&o.geometry.attributes.position.count===40401&&o.name.includes('Hills'))ridges(o,ng)
  o.receiveShadow=true;o.castShadow=m.userData.kind!=='Low iron glass'&&m.name!=='terrain'&&!m.name.startsWith('sign')
  if(unique.has(m))return
  unique.add(m)
  if(!m.normalMap&&['roof','wood','plaza'].includes(m.name)){m.bumpMap=m.map;m.bumpScale=.019}
  if(m.name==='lamp') {m.emissive.setHex(0xffd08b);m.emissiveIntensity=1.42}
  if(m.name==='water'){m.roughness=.21;m.metalness=.34;m.bumpMap=m.map;m.bumpScale=.07}
  if(m.name==='breeze'){m.bumpMap=m.map;m.bumpScale=.069}
 })
 const scans=await scanPromise
 finish(unique,R,low,site,scans)
 for(const m of unique)if(m.userData.studio)studioFinish(m,!ng,low)
 scene.add(model)
 const groundMaterial=[...unique].find(m=>m.name==='terrain')
 let foliage=grove(T,scene,trees,scans.wood)
 foliage.bindRoots(model)
 const bushes=shrubbery(T,scene,beds)
 const grass=meadow(T,scene,groundMaterial.map,ground,model,ng,trees)
 const paper=document.createElement('canvas');paper.width=1200;paper.height=1200
 const ctx=paper.getContext('2d')
 ctx.fillStyle='#000';ctx.fillRect(0,0,1200,1200);ctx.fillStyle='#fff';ctx.filter='blur(4px)'
 for(const ring of (ng?[...plan.boundary,[[-76,120],[68,120],[68,156],[-76,156]]]:[...plan.boundary,[[15,103],[51,103],[51,129],[15,129]], [[-86,43],[-32,43],[-32,58],[-86,58]], [[-72,-94],[-23,-94],[-23,-76],[-72,-76]]])){
  ctx.beginPath();ring.forEach(([x,z])=>ctx.lineTo(x+600,z+600));ctx.closePath();ctx.fill()
 }
 const fleet=traffic(T,scene,model,plan,site,low)
 let clockSeconds=0,lastFleetMirror=-1
 const renderCinema=cinema(R,scene,cam,low),reflection=reflect(R,scene,model,low,plan.river)
 scene.traverse(o=>{if(o.isMesh && o.name.startsWith('Arboretum') && (o.material.isMeshLambertMaterial||o.material.userData.bark)){o.material.name=o.name.split(' ').slice(0,3).join(' ');unique.add(o.material)}})
 const courts=await floorPromise,field=await fieldPromise,farShade=distanceShade(R,scene,model,low)
 const outside=farDistrict(scene,ng,low)
 const mask=new T.CanvasTexture(paper);mask.flipY=false
 for(const mat of unique){
  const prev=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>mat.name+String(prev)
  mat.onBeforeCompile=(shader,r)=>{
   prev.call(mat,shader,r)
   const vegetation=!!(mat.isMeshLambertMaterial||mat.userData.bark)
   if(vegetation){
    shader.vertexShader='varying vec3 grovPos;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n grovPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader='varying vec3 grovPos;\n'+shader.fragmentShader
   }
   field.inject(shader,vegetation)
   farShade.inject(shader)
   courts.inject(shader,mat)
   contactDetail(shader,mat.name,site)
   shader.uniforms.campusStencil={value:mask}
   shader.uniforms.outerAtlas={value:outside.atlas}
   shader.fragmentShader='uniform sampler2D outerAtlas;uniform sampler2D campusStencil;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
    float heightMix=smoothstep(56.,300.,cameraPosition.y);
    if(heightMix>.001){
      vec3 pos=${vegetation?'grovPos':'cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz'};
      vec2 tile=(pos.xz+vec2(600.,600.))/vec2(1200.,1200.);
      float interior=texture2D(campusStencil,tile).r;
      float edge=min(min(tile.x,tile.y),min(1.-tile.x,1.-tile.y));
      vec3 outer=mix(gl_FragColor.rgb,mix(vec3(.22,.288,.33),vec3(.39,.245,.16),1.-smoothstep(.25,.398,giScale))+vec3(.485)*dot(gl_FragColor.rgb,vec3(.32,.55,.13)),.39);
      float radius=max(abs(pos.x),abs(pos.z));
      vec3 blocks=texture2D(outerAtlas,.5+pos.xz/4200.).rgb;
      float air=.114+.886*smoothstep(665.,1900.,radius);
      vec3 belt=mix(blocks*vec3(.94,.98,1.03),fogColor,air);
      float feather=smoothstep(.0,.115,edge+.009*sin(.044*pos.z+.018*pos.x));
      vec3 rich=mix(belt,mix(outer,gl_FragColor.rgb*vec3(1.03,1.026,1.01),interior),feather);
      if(pos.y>7.&&radius>448.)rich=mix(rich,mix(outer,fogColor,air),.81*smoothstep(7.,22.,pos.y));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,rich,heightMix);
    }
   `)
  }
 }

 const wind=breeze(scene)
 let manual=0,still=false,pass=0,drawnAt=0,focusDistance=0
 const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
 const intersects=obstacles(model,trees,plan.river)
 // Preserve the original collision surfaces when refining the visual cast.
 if(!low&&!ng)model.traverse(o=>{if(o.isMesh&&o.material.name==='bronze'&&!o.userData.studio)refineCast(o)})
 const floors=[]
 model.traverse(o=>{
  if(!o.isMesh)return
  let footway=/Courts_and_promenades|Footways_and_carriageways|Courts and promenades|Footways and carriageways/.test(o.parent.name+' '+o.name)
  const gallery=o.parent.userData.guideID==='dining'&&o.material.name==='stone'
  if(o.userData.atriumFloor||gallery||o.material.name==='walk'||footway&&['plaza','asphalt','concrete'].includes(o.material.name))floors.push(o)
 })
 model.updateMatrixWorld(true)
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0)
 function height(x,z,current,landing=false){
  ray.set(new T.Vector3(x,landing?13:current+.55,z),down)
  const a=ray.intersectObjects(floors,false)
  return a.length?Math.max(0,a[0].point.y):0
 }
 let portraitDistance=0
 let detail='',lens=0,lensBlend=0,gateFov=false,eyeHeight=1.72
 let mode='fly',target=new T.Vector3(-100,2,95),heading=0,pitch=-.95,dist=1500,keys=new Set(),drag=null,dirty=true,last=performance.now(),stick={x:0,y:0,lift:0},zoomTween=0,lock=false
 let lastShadow=new T.Vector3(1e6,1e6,1e6),lastSpan=0,hook=()=>{}
 const dir=new T.Vector3(),cursor=new T.Vector3(),vec=new T.Vector3(),flat=new T.Vector3()
 function direction(){return dir.set(Math.sin(heading)*Math.cos(pitch),Math.sin(pitch),-Math.cos(heading)*Math.cos(pitch))}
 function pose(){
  if(mode==='fly')cam.position.copy(target).addScaledVector(direction(),-dist)
  cam.lookAt(vec.copy(cam.position).add(direction()));cam.updateMatrixWorld()
 }
 function resize(w=canvas.clientWidth,h=canvas.clientHeight){
  const overview=mode==='fly'&&dist>325&&Math.abs(target.x-(ng?-13:22))<2.5
  cam.aspect=w/Math.max(1,h)
  R.setSize(w,h,false);if(overview)view(null);dirty=true
 }
 // Horizontal fit in frame heights, leaving room for the phone controls.
 const portraitWidths={dmPortrait:1.06,dmSky:1.24,ngStone:1.14,dmFace:2.06,dmBronze:1.44,dmFold:2.12,dmStone:1.1,ngStair:.86,ngDial:1.05,ngDialView:1.17,ngLower:1.19,ngSeal:.77}
 function view(v,id=''){
  detail=id
  people.selectCast?.()
  if(/^(dm|ng)(Class|Chat|Run|Read)$/.test(id))people.reset(clockSeconds)
  portraitDistance=({dmPortrait:4.22,dmFace:6.94,dmKey:15.85,dmSky:9.9,dmFold:6.04})[id]||0
  renderCinema.portrait.value=still&&manual>=0?0:portraitDistance
  eyeHeight=1.72;focusDistance=0;lens=v?.[7]||0;lensBlend=lens||portraitWidths[id]||id==='dmMotto'?1:0
  lastSpan=0;reflection.refresh();courts.refresh();zoomTween=0;gateFov=v===views.dmGate
  if(!v){
   mode='fly';pitch=ng?-.805:-.909;heading=ng?.32:.174;target.set(ng?-13:22,6,ng?12:-4)
   dist=Math.max(ng?444:391,(ng?644:535)/Math.max(.43,cam.aspect))
   if(cam.aspect<.82){
    pitch=-1.11;heading=ng?1.24:1.15
    dist=Math.max(ng?765:683,(ng?438:415)/Math.max(.37,cam.aspect))
    target.set(ng?-12:24,6,ng?-18:-7)
   }
   pose()
  }else{
   let [x,z,u,w,y=1.72,ty=6]=v
   if(cam.aspect<1.02){
    const short=clamp((810-canvas.clientHeight)/170,0,1)
    if(id==='dmNorthStand'){x=-105;z=-62;u=-73;w=-84;y=23;ty=3.3}
    if(id==='dmNorthWall'){x=-46;z=-108;u=-69;w=-88;y=6;ty=3.5}
    if(id==='dmSouthBridge'){x=-114;z=38;u=-81.8;w=57.5;y=21;ty=3}
    if(id==='dmNorthBridge'){x=-43;z=-85;u=-23;w=-79.6;y=33;ty=4.8}
    if(id==='dmMotto')ty-=.94+short*.84
    if(id==='dmKey')ty-=short*1.75
    if(id==='dmStone'){z+=1.17;x-=.064;ty+=.49-short*.94}
    if(id==='dmFold'){u+=.18;ty+=.30}
    if(id==='dmFace')u+=.087
    if(id==='ngDial'||id==='ngDialView'){u+=.31;ty-=short*.66}
    if(id==='ngStair'){w-=.77;ty-=.38}
    if(id==='ngLower'){z+=7.7;ty-=.61}
   }
   if(cam.aspect<.82&&v===views.gate)z+=3.75
   if(cam.aspect<.82&&v===views.dmGate){x=36.72;z=131.33;u=34.61;ty=5.37}
   cam.position.set(x,ground(x,z)+y,z)
   let dx=u-x,dz=w-z,dy=ground(u,w)+ty-cam.position.y
   heading=Math.atan2(dx,-dz);pitch=Math.atan2(dy,Math.hypot(dx,dz))
   mode=(v[6]===1||y>=14)?'fly':'walk'
   // Low tripod presets need to step from the real floor, not from an
   // assumed standing height below the pavement. Rise over the first metre.
   if(y<1.16)focusDistance=y<.58?Math.max(.76,y*4.3):Math.min(2.45,Math.hypot(u-x,w-z))
   if(lens&&mode==='walk')eyeHeight=y-height(x,z,0,true)
   else if(y<2.25&&Math.abs(y-1.72)>.34){
    const floorY=height(x,z,Math.max(0,y-1.08))
    if(y-floorY>.12)eyeHeight=y-floorY
   }
   if(mode==='fly'){target.set(u,ground(u,w)+ty,w);dist=Math.hypot(dx,dy,dz)}
   pose()
  }
  dirty=true
 }
 // A free camera never derives its position from the orbit target.
 function airHeight(delta){
  const p=cam.position
  p.y=clamp(p.y+delta,1.55,1550)
  dirty=true
 }
 function level(){pitch=0;dirty=true}
 function matchShot(v,id,shot,elapsed){
  const [x,y,z,u,h,w,fov]=v
  view([x,z,u,w,y,h,0,fov],id)
  people.selectCast?.(shot.skip)
  people.reset(clockSeconds-shot.time-elapsed)
  cam.position.set(x,y,z);target.set(u,h,w)
  heading=Math.atan2(u-x,z-w);pitch=Math.atan2(h-y,Math.hypot(u-x,z-w))
  dist=target.distanceTo(cam.position)
  // Keep floating production cameras clear of the walk collision solver.
  mode=y>3.6?'air':'walk'
  if(mode==='walk')eyeHeight=y-height(x,z,0,true)
  pose();dirty=true
 }
 function switchMode(m,landing=null){
  if(m===mode)return
  if(m!=='air')people.selectCast?.()
  stick.lift=0
  if(document.pointerLockElement===canvas)document.exitPointerLock()
  if(m==='air'){
   lens=cam.fov;lensBlend=1;detail='';gateFov=false;focusDistance=0
   portraitDistance=renderCinema.portrait.value=0
   mode=m;dirty=true;return
  }
  detail='';lens=lensBlend=0;gateFov=false
  if(m==='walk'){
   const origin=landing||(mode==='air'?cam.position:target)
   if(!landing&&mode==='fly'&&dist>245){view(ng?views.gate:views.dmGate);return}
   const x=clamp(origin.x,-310,298),z=clamp(origin.z,-249,228)
   function land(a,b){
    if(a< -312||a>300||b< -251||b>230)return false
    const y=height(a,b,0,true)
    if((y<=4.2&&blocked(a,b))||intersects(a,b,y))return false
    eyeHeight=1.72;cam.position.set(a,y+eyeHeight,b);pitch=.04
    mode='walk';pose();dirty=true;return true
   }
   if(land(x,z))return
   for(let r=.85;r<=64;r*=1.38){
    for(let i=0;i<16;i++){
     const a=heading+i*pi/8
     if(land(x-r*Math.sin(a),z+r*Math.cos(a)))return
    }
   }
   view(ng?views.gate:views.dmGate);return
  }else{
   target.copy(cam.position).addScaledVector(flat.set(Math.sin(heading),0,-Math.cos(heading)),37)
   pitch=-.54;dist=139
  }
  mode=m;pose();dirty=true
 }
 function frame(){
  pose()
  let p=cam.position,fly=mode==='fly'
  if(fly&&p.y<ground(p.x,p.z)+3){target.y+=ground(p.x,p.z)+3-p.y;pose()}
  cam.near=viewNear(p.y,fly,dist)
  cam.far=9000;const air=mode==='air',alt=cam.position.y
  const normalFov=fly?50:air?(cam.aspect<.8?82:62):cam.aspect<.8?(gateFov?clamp(2*Math.atan(.595/cam.aspect)*180/pi,83,115):83):66
  // Match the longer focal length of the plaza elevation. Preserve the
  // silhouette across narrow viewports, and ease back to a walking lens.
  const narrow=cam.aspect<1.02,fit=narrow?portraitWidths[detail]:0
  const focal=lens||(fly?50:66),ratio=fit||1.16
  let portrait=Math.min(narrow?109:105,Math.atan(Math.tan(focal*pi/360)*Math.max(1,ratio/cam.aspect))*360/pi)
  if(narrow&&detail==='dmMotto')portrait=81+clamp((810-canvas.clientHeight)/170,0,1)*7
  const keep=narrow&&(fit||detail==='dmMotto')?1:0
  if(air&&!detail)portrait=lens
  cam.fov=normalFov+(portrait-normalFov)*(lens||keep?lensBlend:0);cam.updateProjectionMatrix()
  outside.update(p.y)
  sky.position.copy(p)
  let flying=Math.min(1,Math.max(0,(p.y-220)/600))

  R.toneMappingExposure=(warm?1.147:1.062)*field.exposure(p,direction())-flying*.07
  scene.fog.density=fly?Math.min(.00148,.218/dist):air?Math.min(.00191,.19/Math.max(alt,1)):.00191
  const closeCast=!ng&&Math.hypot(p.x-37.1,p.z-39.6)<17&&p.y<12
  const span=closeCast?19:fly?clamp(dist*.84,56,580):air?clamp(alt*1.55,39,580):39
  if(closeCast)cursor.set(37.1,4,39.6)
  else if(fly)cursor.copy(target)
  else if(air){cursor.copy(p).addScaledVector(direction(),clamp(alt*1.15,14,450));cursor.y=2}
  else cursor.copy(p).addScaledVector(flat.set(Math.sin(heading),0,-Math.cos(heading)),13)
  if(Math.abs(lastSpan-span)>span*.22||cursor.distanceTo(lastShadow)>span*.20||lastSpan===0){
   lastSpan=span;lastShadow.copy(cursor)
   let s=shadow.camera
   Object.assign(s,{top:span,bottom:-span,left:-span,right:span,near:5,far:1800})
   s.updateProjectionMatrix()
   sun.target.position.copy(cursor)
   sun.position.copy(cursor).addScaledVector((warm?vec.set(-.82,.32,.46):vec.set(.48,.90,.62)).normalize(),853)
   shadow.bias=-Math.min(.000024,.000002+span*.000056/(low?480:900));shadow.normalBias=span*(low?.00078:.00039);R.shadowMap.needsUpdate=true
  }
  studio(cam.position);people.update(clockSeconds,cam,warm);fleet.update(clockSeconds,cam,warm);foliage.update(cam,low);bushes.update(cam,low);grass.update(cam,low)
  farShade.update(warm,lastShadow,lastSpan)
  refreshMirrors();renderCinema();pass=1;drawnAt=performance.now()
  dirty=false;hook({x:p.x,z:p.z,angle:heading,y:p.y,pitch,mode,dist,tx:target.x,tz:target.z})
 }
 function refreshMirrors(idle=false){
  const p=cam.position
  const trafficVisible=p.y<35&&(ng?p.x< -128:Math.abs(p.x+57.25+.101*p.z)<39)
  const refresh=!low&&trafficVisible&&clockSeconds-lastFleetMirror>.16
  if(refresh){lastFleetMirror=clockSeconds;courts.refresh()}
  if(!idle||refresh){reflection(cam,detail==='ngStair',refresh);courts.update(cam)}
 }
 function advance(dx,dz,dy=0){
  let c=Math.cos(heading),s=Math.sin(heading),p=mode==='fly'?target:cam.position
  let a=clamp(p.x+dx*c+dz*s,-312,300),b=clamp(p.z+dx*s-dz*c,-251,230)
  if(mode==='air'){
   // A bird's-eye preset may start beyond the normal walking boundary.
   p.x=clamp(p.x+dx*c+dz*s,Math.min(-412,p.x),Math.max(411,p.x))
   p.z=clamp(p.z+dx*s-dz*c,Math.min(-361,p.z),Math.max(340,p.z))
   lensBlend=Math.max(0,lensBlend-Math.hypot(dx,dz,dy)*.06)
   if(dy)airHeight(dy)
  }else if(mode==='walk'){
   if(Math.hypot(dx,dz)>.19){
    let steps=Math.ceil(Math.hypot(dx,dz)/.19)
    for(let i=0;i<steps;i++)advance(dx/steps,dz/steps)
    return
   }
   function tryStep(x,z){
    if(x===p.x&&z===p.z)return true
    let prev=p.y-eyeHeight
    if(prev<4.2&&blocked(x,z)&&!blocked(p.x,p.z))return false
    let y=height(x,z,prev)
    if(prev-y>.45||y-prev>.424||intersects(x,z,y,p.x,p.z))return false
    if(focusDistance>0)onStride?.()
    focusDistance=0;const stride=Math.hypot(p.x-x,p.z-z)
    lensBlend=Math.max(0,lensBlend-stride*.34)
    eyeHeight+=clamp(1.72-eyeHeight,-stride*.55,stride*.55)
    p.set(x,eyeHeight+y,z);return true
   }
   if(!tryStep(a,b)){
    // Let glancing forward motion slide along the rounded corners. Never
    // skip a collision query and never displace someone facing a solid panel.
    if(ng&&Math.abs(a)>5.7&&Math.abs(a)<12.91&&Math.abs(b-116.49)<1.26&&Math.abs(a-p.x)<.45*Math.abs(b-p.z)){
     const d=Math.abs(a)-5.86,offset=d-1.38*Math.round(d/1.38)
     if(Math.abs(offset)>.119&&Math.abs(offset)<.36){
      const slide=Math.sign(a*offset)*Math.min(.118,Math.abs(b-p.z))
      if(tryStep(a+slide,b)||tryStep(a+slide,p.z))return
     }
    }
    tryStep(a,p.z)
    tryStep(p.x,b)
   }
  }else{
   p.set(a,dist<42?p.y:ground(a,b)+2,b);dist=clamp(dist+dy,3.5,1500)
  }
  dirty=true
 }
 function orbit(dx,dy){
  let f=mode==='fly'
  const focalGain=lensBlend?Math.max(.17,cam.fov/(f?50:66)):1
  heading+=dx*focalGain*(f?.005:-.004)
  renderCinema.portrait.value=portraitDistance=0
  pitch=clamp(pitch+(f?-.0035:.0035)*dy*focalGain,f?-1.545:-1.43,f?(dist<42?.224:-.125):1.48)
  dirty=true
 }
 function zoom(d){
  renderCinema.portrait.value=portraitDistance=0
  if(mode==='fly'){dist=clamp(dist*Math.exp(d*.00175),3.5,1500);dirty=true}
  else if(mode==='air'){
   const step=-d*clamp(cam.position.y*.0011,.013,.55)
   advance(0,Math.cos(pitch)*step,Math.sin(pitch)*step)
  }else advance(0,-d*.012)
 }
 function run(now){
  if(disposed)return
  const dt=Math.min(.064,(now-last)*.001);last=now
  if(!lock){
   const pressed=(a,b)=>+(keys.has(a)||keys.has(b))
   const free=mode==='air'
   if(free){
    const turn=pressed('ArrowRight')-pressed('ArrowLeft'),tilt=pressed('ArrowUp')-pressed('ArrowDown')
    if(turn||tilt){heading+=turn*dt*1.38;pitch=clamp(pitch+tilt*dt*1.12,-1.556,1.54);dirty=true}
   }
   let dx=free?pressed('KeyD')-pressed('KeyA')+stick.x:pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+stick.x,dz=free?pressed('KeyW')-pressed('KeyS')-stick.y:pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')-stick.y,dy=free?clamp(+(keys.has('Space')||keys.has('KeyE'))-pressed('KeyQ','KeyC')+stick.lift,-1,1):0
   let steps=(free?clamp(10+cam.position.y*.5,10,170):mode==='fly'?Math.max(10,dist*.48):4.4)*(pressed('ShiftLeft','ShiftRight')?2.75:1)*dt
   if(dx||dz||dy)renderCinema.portrait.value=portraitDistance=0
   if(dx||dz||dy){
    const size=free?Math.max(1,Math.hypot(dx,dz)):1
    advance(dx*steps/size,dz*steps/size,dy*steps)
   }
   const movingRoad=(ng?cam.position.x< -111:Math.abs(cam.position.x+57)<115)&&cam.position.y<104
   const animate=!still&&!reduceMotion.matches&&!document.hidden&&(mode==='walk'||movingRoad||cam.position.y<75)
   if(animate){
    clockSeconds+=dt
    wind.value=reflection.time.value=courts.time.value=clockSeconds
   }
   if(dirty)frame()
   else if(!document.hidden&&(!low||animate)&&cam.position.y<=104){
    if(animate&&now-drawnAt>(low?80:movingRoad?32:42)){people.update(clockSeconds,cam,warm);fleet.update(clockSeconds,cam,warm);refreshMirrors(true);renderCinema();drawnAt=now}
    else if(!animate&&pass<9&&now-drawnAt>135)renderCinema(pass++,manual<0?focusDistance:manual)
   }
  }
  requestAnimationFrame(run)
 }
 let onStride=null
 let pts=new Map(),prevLen=0,inspect=null,tap=null,tapTimer=0
 // Keep clicks distinct from orbiting, two-finger gestures and double-click-to-land.
 function readAt(x,y){
  if(disposed||lock||document.pointerLockElement||!inspect||pts.size)return
  const pick=new T.Raycaster()
  pick.setFromCamera(new T.Vector2(x/canvas.clientWidth*2-1,1-y/canvas.clientHeight*2),cam)
  const hit=pick.intersectObject(model,true)[0]
  let o=hit?.object
  while(o&&o!==model&&!o.userData.guideID)o=o.parent
  if(o?.userData.guideID)inspect(o.userData.guideID)
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
  if(lock)return
  clearTimeout(tapTimer)
  tap=!e.altKey&&!pts.size&&e.button===0&&!e.shiftKey&&!document.pointerLockElement?[e.clientX,e.clientY]:null
  canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY,e.shiftKey||e.button===2];prevLen=0
  if(e.altKey&&mode==='air'){
   ray.setFromCamera(new T.Vector2(0,0),cam)
   let hit=ray.intersectObject(model,true)[0]
   drag[3]=clamp(hit?.distance||cam.position.y*1.4,4,450)
   drag[4]=cam.position.clone().addScaledVector(direction(),drag[3])
  }
 }
 canvas.onpointermove=e=>{
  if(document.pointerLockElement===canvas&&mode==='walk'){orbit(-e.movementX,-e.movementY);return}
  if(!drag||lock||!pts.has(e.pointerId))return
  if(tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])>5)tap=null
  pts.set(e.pointerId,[e.clientX,e.clientY])
  let dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag[0]=e.clientX;drag[1]=e.clientY
  if(pts.size===2){
   let [a,b]=[...pts.values()],l=Math.hypot(a[0]-b[0],a[1]-b[1])
   if(prevLen&&l>1)zoom(550*Math.log(prevLen/l));prevLen=l
  }else if(drag[4]&&mode==='air'){
   heading+=dx*.004
   pitch=clamp(pitch-dy*.0035,-1.545,Math.asin(clamp((drag[4].y-1.55)/drag[3],-.999,1)))
   cam.position.copy(drag[4]).addScaledVector(direction(),-drag[3]);dirty=true
  }else if(drag[2]&&mode==='fly')advance(-dx*dist/canvas.clientHeight,dy*dist/canvas.clientHeight)
  else orbit(dx,dy)
 }
 canvas.onpointerup=canvas.onpointercancel=e=>{
  if(tap&&e.type==='pointerup'&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])<6){
   const [x,y]=tap;tapTimer=setTimeout(()=>readAt(x,y),350)
  }
  tap=null;pts.delete(e.pointerId);if(!pts.size)drag=null;else drag=[...[...pts.values()][0],false]}
 canvas.ondblclick=e=>{
  clearTimeout(tapTimer)
  if(mode==='walk')canvas.requestPointerLock?.()?.catch(()=>{})
  else{
   ray.setFromCamera(new T.Vector2(e.offsetX/canvas.clientWidth*2-1,1-e.offsetY/canvas.clientHeight*2),cam)
   let pos=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
   if(pos)switchMode('walk',pos)
  }
 }
 canvas.onwheel=e=>{e.preventDefault();zoom(clamp(e.deltaY,-166,166))};canvas.addEventListener('wheel',e=>e.preventDefault(),{passive:false})
 const listen=(event,fn)=>window.addEventListener(event,fn,{signal:ac.signal})
 listen('keydown',e=>{if(!lock&&!e.ctrlKey&&!e.metaKey&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))keys.add(e.code)})
 listen('keyup',e=>keys.delete(e.code));listen('blur',()=>{keys.clear();stick.lift=stick.x=stick.y=0;pts.clear();drag=tap=null});listen('resize',()=>resize())
 resize();view(null);notify(.88)
 frame();requestAnimationFrame(run)
 function light(value){
  warm=value;field.warm(warm);sun.color.setHex(warm?0xffb773:0xffedda);sun.intensity=sunFlux(warm)
  hemi.color.setHex(warm?0xc8d6ff:0xd2e7ff);hemi.groundColor.setHex(warm?0xffb384:0xffe1c7)
  hemi.intensity=warm?.69:.81;lightFill.color.setHex(warm?0xffc190:0xc3dcff)
  lightFill.position.set(warm?80:-80,50,80)
  scene.environment=probes[+warm].texture
  scene.environmentIntensity=warm?.205:.32
  scene.fog.color.setHex(warm?0xf4cbab:0xc3d3df)
  sky.material.uniforms.evening.value=+warm
  for(const m of unique){if(m.name==='lamp')m.emissiveIntensity=warm?2.5:1.42}
  courts.refresh();reflection.refresh?.();lastSpan=0;dirty=true
 }
 function dispose(){
  outside.dispose();scans.dispose()
  sky.material.uniforms.scattering.value.dispose()
  disposed=true;ac.abort();fleet.dispose()
  scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}})
  courts.dispose();farShade.dispose();renderCinema.dispose();field.dispose();reflection.dispose();probes.forEach(rt=>rt.dispose());R.dispose();R.forceContextLoss()
 }
 function project(x,y,z){
   vec.set(x,y,z).project(cam);return vec.z>1||vec.z<0?null:[(1+vec.x)*canvas.clientWidth/2,(1-vec.y)*canvas.clientHeight/2]
 }
 return {crowd(v){people.toggle(v);courts.refresh();dirty=true},set onStride(cb){onStride=cb},get optical(){return !low&&cam.position.y<=104},focus(v){manual=v;renderCinema.portrait.value=still&&v>=0?0:portraitDistance;dirty=true},
  photograph(){frame();if(!low&&cam.position.y<=104)while(pass<9)renderCinema(pass++,manual<0?focusDistance:manual)
   return new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  },still(v){still=v;renderCinema.portrait.value=v&&manual>=0?0:portraitDistance;dirty=true},refine(n=9){
  if(low||cam.position.y>104)return
  while(pass<Math.min(9,n))renderCinema(pass++,manual<0?focusDistance:manual)
 },rain:v=>{reflection.wet.value=+v;courts.set(v);reflection.refresh();dirty=true},light,dispose,blocked,project,view,switchMode,matchShot,level,lift:airHeight,zoom,resize,frame,cam,R,scene,stick,get mode(){return mode},set inspect(fn){inspect=fn},set hook(fn){hook=fn;dirty=true},set lock(b){clearTimeout(tapTimer);tap=null;lock=b;keys.clear();stick.lift=stick.x=stick.y=0;drag=null;pts.clear();if(document.pointerLockElement)document.exitPointerLock()},recenter(){heading=ng?.254:0;dirty=true}}
}
