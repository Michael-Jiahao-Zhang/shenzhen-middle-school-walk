import {scannedFinish} from './scans.js'
import * as T from 'three'
// Texture addresses vary by whole masonry units so that bedding joints remain
// continuous. Derivatives come from the original UVs, never the shuffled ones.
const noise=`
float siteHash(vec2 p){
 vec3 h=fract(p.xyx*vec3(.1049,.1487,.1271));h+=dot(h,h.zyx+27.38);
 return fract((h.x+h.y)*h.z);
}
float siteNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(siteHash(i),siteHash(i+vec2(1.,0.)),f.x),mix(siteHash(i+vec2(0.,1.)),siteHash(i+1.),f.x),f.y);
}
`
const projected=`
 vec3 surfPos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
 float sight=length(vViewPosition);
 float faceNear=1.-smoothstep(12.,67.,sight);
`
// Four seamless masks shared by all surfaces. The first two are deposits
// and rain channels. The last two carry fine grit and branching fissures.
// CPU-generated once, with mipmaps to keep centimetre detail stable in motion.
let weatherField
function patinaField(){
 if(weatherField)return weatherField
 let seed=1734
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const n=512,N=n*n,mask=n-1,bytes=new Uint8Array(4*N)
 const sat=x=>Math.max(0,Math.min(1,x)),lod=new Float32Array(N),rills=lod.slice(),grit=lod.slice()
 function layer(out,nx,ny,gain){
  const points=Float32Array.from({length:nx*ny},()=>rnd()-.5)
  let j=0
  for(let v=0;v<n;v++){
   const y=v*ny/n,i=y|0,p=i*nx,q=(i+1)%ny*nx
   let b=y-i;b=b*b*(3-2*b)
   for(let u=0;u<n;u++){
    const x=u*nx/n,l=x|0,r=(l+1)%nx
    let a=x-l;a=a*a*(3-2*a)
    out[j++]+=gain*((1-b)*((1-a)*points[p+l]+a*points[p+r])+b*((1-a)*points[q+l]+a*points[q+r]))
   }
  }
 }
 for(let [f,g] of [[5,.41],[11,.34],[21,.29],[51,.24],[127,.2],[253,.16],[512,.13]])layer(lod,f,f,g)
 for(let [f,g] of [[14,.36],[31,.45],[93,.32],[216,.3],[370,.15]])layer(rills,f,Math.ceil(f*.072),g)
 for(let [f,g] of [[28,.28],[74,.28],[142,.22],[211,.18],[384,.3],[512,.48]])layer(grit,f,f,g)
 for(let j=0;j<N;j++){
  bytes[j*4]=255*sat(.5+lod[j])
  bytes[j*4+1]=255*sat(.5+rills[j]+lod[j]*.15)
  bytes[j*4+2]=255*sat(.5+grit[j])
 }
 function fissure(x,y,a,length,r,branch){
  let heading=a
  for(let i=0;i<length;i++){
   if(i%7===0)heading+=(a-heading)*.29+(rnd()-.5)*1.25
   const t=heading+(rnd()-.5)*1.26
   x+=Math.cos(t)*.8;y+=Math.sin(t)*.8
   if(branch&&rnd()<.017)fissure(x,y,heading+(rnd()>.5?1:-1)*(.58+rnd()*.74),14+rnd()*length*.29,r*.66,false)
   const radius=r*(.7+.4*rnd())*Math.min(1,.18+Math.min(i,length-i)*.075)
   for(let iy=(Math.floor(y)-1);iy<=Math.floor(y)+1;iy++)
    for(let ix=(Math.floor(x)-1);ix<=Math.floor(x)+1;ix++){
     const j=4*((iy&mask)*n+(ix&mask))+3
     bytes[j]=Math.max(bytes[j],255*sat(radius+.27-Math.hypot(x-ix,y-iy)))
    }
  }
 }
 for(let i=0;i<12;i++)fissure(rnd()*n,rnd()*n,rnd()*6.28,64+rnd()*197,.68+rnd()*.47,true)
 const tex=new T.DataTexture(bytes,n,n,T.RGBAFormat)
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;tex.needsUpdate=true
 weatherField=tex
 return tex
}
const patinaHeader='uniform sampler2D patinaMask;\n'
// Local frames match the road geometry, including the 2.3 degree bend
// outside the Dongmen gate and the skewed north-south arterial.
function roadFrame(dm){
 return dm?`
  vec2 patStreet=surfPos.xz-vec2(33.4,110.3);
  vec2 patLane=mat2(.9992001,-.039989,.039989,.9992001)*patStreet-vec2(0.,8.895);
  vec2 patNorth=mat2(-.10033,-.99495,.99495,-.10033)*(surfPos.xz+vec2(57.25,0.));
  bool patArterial=abs(patNorth.y)<11.5&&abs(patNorth.x)<125.;
  if(patArterial)patLane=patNorth;
  float patHalf=patArterial?8.61:4.595;
  float patCenter=patArterial?(abs(patLane.y)>4.3?6.4:2.12):2.22;
  float patRoute=patArterial?1.:(1.-smoothstep(80.,101.,abs(patLane.x))); `:`
  vec2 patLane=mat2(.999997,-.00243,.00243,.999997)*(surfPos.xz-vec2(0.,165.501));
  float patHalf=5.12,patCenter=2.46;
  float patRoute=1.-smoothstep(110.,126.,abs(patLane.x-40.));`
}
function agedSurface(kind,dm,low){
 const tarmac=kind==='asphalt',cast=kind==='concrete',paint=kind==='plain',trim=kind==='metal'
 const grid=['plaza','walk','tile','brick','stone'].includes(kind)
 const vertical=['stone','tile','brick','concrete','walk'].includes(kind)
 const horizontal=['plaza','walk','tile','stone','concrete'].includes(kind)
 const road=tarmac||cast||paint||trim||kind==='plaza'||kind==='stone'
 if(!(road||grid))return ''
 return `
  float patAge=${dm?'1.0':'.735'};
  vec3 patNormal=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
  float patWall=1.-smoothstep(.23,.78,abs(patNormal.y));
  float patGain=1.-smoothstep(${low?'11.,39.':'27.,84.'},sight);
  float patFoot=max(fwidth(surfPos.x),max(fwidth(surfPos.y),fwidth(surfPos.z)));
  float patDetail=1.-smoothstep(.008,.06,patFoot);
  ${road?roadFrame(dm)+`
   float patEdge=patHalf-abs(patLane.y);
   patRoute*=1.-smoothstep(.3,.65,surfPos.y);
   float patInRoad=patRoute*smoothstep(-.045,.018,patEdge);
   float patKerb=patRoute*(1.-smoothstep(.03,.72,abs(patEdge))); `:''}
  // Derivatives are taken outside local masks. Nothing in the patina moves
  // when the camera pans or a glass reflection is rendered.
  vec2 patSq=mix(surfPos.xz,vec2(surfPos.x+.824*surfPos.z,surfPos.y),patWall);
  vec4 patWide=texture2D(patinaMask,patSq*.0729);
  vec2 patJit=(patWide.rb-vec2(.5))*.028;
  vec4 patMid=texture2D(patinaMask,patSq*.345+patJit+vec2(.26,.31));
  vec4 patSpeck=texture2D(patinaMask,mat2(.837,-.974,.974,.837)*patSq+vec2(.11,.35));
  float patBreak=.42*patMid.r+.38*patWide.r+.2*patSpeck.b;
  float patDust=0.;
  ${vertical?`
   float patBase=.047;
   ${dm?`
    vec2 patCh=mat2(-.043986,-.999033,.999033,-.043986)*(surfPos.xz-vec2(74.18,84.15));
    if(patCh.x> -9.8&&patCh.x<20.49&&patCh.y>14.&&patCh.y<23.7)patBase=2.065;
    if(abs(surfPos.x-37.1)<22.&&surfPos.z>1.&&surfPos.z<45.6)patBase=1.12;
    if(surfPos.z>105.)patBase=.093;`:`
    if(abs(surfPos.x)<3.63&&abs(surfPos.z-140.494)<.9)patBase=.232;`}
   float patRise=max(surfPos.y-patBase,0.);
   float patWetH=.054+.47*patWide.g+.22*patMid.r+.065*patSpeck.b;
   float patSplash=(1.-smoothstep(.01,patWetH,patRise))*(.48+.71*patMid.r);
   float patSkirt=(1.-smoothstep(.009,.031+.08*patMid.r,patRise));
   float patBloom=smoothstep(.57,.83,.52*patMid.r+.29*patWide.b+.19*patSpeck.b);
   float patShadow=.7+.32*max(0.,dot(patNormal.xz,vec2(-.68,-.73)));
   float patRain=smoothstep(.5,.845,.57*patWide.g+.43*patMid.g+patJit.x);
   float patFlow=smoothstep(.38,.77,patWide.r+.15*(patSpeck.b-.5));
   float patTrail=patRain*(.29+.71*patFlow)*(.48+patSpeck.g*.82);
   // Narrow deposits follow gravity. Length, surface porosity and the larger
   // wetted area are independent so neighbouring streaks stop at different levels.
   float patRun=texture2D(patinaMask,patSq*vec2(.257,.154)+vec2(.133,.519)+patJit*.22).g;
   float patVein=smoothstep(.645,.887,patRun+.17*(patWide.g-.5))*smoothstep(.39,.69,patMid.r+.083*patSpeck.b);
   patTrail+=patVein*(.38+.44*patFlow);
   float patCrust=patBloom*(.22+patSplash*.77+patTrail*.49);
   float patGrime=patWall*patAge*patGain*patShadow;
   ${dm&&kind==='concrete'?`
   if(abs(surfPos.x-37.1)<1.75&&abs(surfPos.z-39.6)<.61&&surfPos.y<3.46){
    patTrail*=.19;patGrime*=.53;
   }`:''}
   float patBlack=min(.78,.362*patTrail+.36*patSplash+.274*patSkirt+.081*patFlow);
   diffuseColor.rgb*=1.-patBlack*vec3(1.06,1.,.96)*patGrime;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.404,.34),patCrust*patGrime*.27);
   patDust+=patGrime*(.16*patTrail+.12*patCrust-.074*patSplash);
   // Wide, interrupted mineral runoff below sill lines and capstones.
   // The fine mask breaks up the lime edge instead of darkening every wall.
   float patChannel=smoothstep(.486,.804,patMid.g*.57+.43*patWide.g);
   float patWash=patGrime*patChannel*(.264+.657*patMid.r+.131*patSpeck.b);
   diffuseColor.rgb*=1.-patWash*vec3(.151,.145,.119);
   float patTideH=.154+.27*patWide.r+.102*patMid.b+.041*patSpeck.r;
   float patSalt=(1.-smoothstep(.015,.121,abs(patRise-patTideH)))*smoothstep(.49,.864,patMid.r+.159*patSpeck.b);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.354,.292,.206),.327*patGrime*patSalt);
   float patLichen=patGrime*(1.-smoothstep(.025,.375,patRise))*smoothstep(.54,.814,patMid.b+.164*patSpeck.g);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.049,.056,.024),.367*patLichen);
   patDust+=.068*patWash+.117*patSalt*patGrime;
   ${kind==='brick'?`
    float patKiln=siteHash(cell.yx+vec2(.43,41.));
    vec3 patClay=mix(vec3(1.016,.80,.68),vec3(.98,1.138,1.235),patKiln);
    diffuseColor.rgb*=mix(vec3(1.),patClay,patWall*patGain*.785);
    vec4 coursesBelow=${dm?'vec4(5.12,9.1,11.98,16.44)':'vec4(5.36,7.72,10.10,13.68)'}-surfPos.y;
    vec4 sillRun=step(vec4(0.),coursesBelow)*(1.-smoothstep(vec4(0.),vec4(.68+patWide.g*.94),coursesBelow));
    ${dm?`
    if(patCh.x> -1.7&&patCh.x<20.25&&patCh.y>11.&&patCh.y<21.2&&surfPos.y<7.49)sillRun*=.03;
    `:''}
    diffuseColor.rgb*=1.-dot(sillRun,vec4(1.))*patGrime*patChannel*vec3(.27,.26,.36);
    float patPowder=smoothstep(.59,.87,.55*patWide.r+.31*patMid.b+.14*patSpeck.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.45,.39,.31),patPowder*patGrime*.2);
    vec2 clayUV=fract(pattern+vec2(.5*mod(floor(pattern.y),2.),0.));
    vec2 clayEdge=min(clayUV,1.-clayUV)*vec2(.254,.076);
    float distToBed=min(clayEdge.x,clayEdge.y);
    float patLip=1.-smoothstep(.001,.008+.003*patSpeck.r,distToBed);
    float patSpall=smoothstep(.577,.801,patSpeck.b+.088*patMid.r)*smoothstep(.57,.86,patKiln);
    float patTiny=1.-smoothstep(.003,.016,patFoot);
    float patBurn=smoothstep(.45,.73,patMid.r)*smoothstep(.47,.817,patWide.b);
    diffuseColor.rgb*=1.-patGrime*patBurn*(.103+.173*patKiln);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.274,.206,.159),patGrime*patLip*patSpall*patTiny*.596);
    patDust+=patTiny*patGrime*(.148*patLip+.034*patSpeck.b);
   
   `:''}
  `:''}
  ${horizontal?`
   float patUp=smoothstep(.69,.96,patNormal.y)*patGain*patAge;
   float patShaded=1.-smoothstep(2.4,7.5,surfPos.y);
   float patStain=smoothstep(.524,.714,patBreak+.06*(patMid.b-.5));
   float patSilt=patStain*(.52+.48*patSpeck.r);
   float patPore=smoothstep(.76,.97,patSpeck.b)*smoothstep(.31,.72,patMid.b)*patDetail;
   ${grid?`
    vec2 patSeam=abs(fract(pattern+vec2(${kind==='stone'||kind==='plaza'?'mod(floor(pattern.y),2.)*.5':'0.'},0.))-.5);
    float patJoint=smoothstep(.41,.49,max(patSeam.x,patSeam.y));
    patSilt+=patJoint*patStain*.87*patDetail;
   `:''}
   float patMargin=${road?'patKerb':'0.'};
   float patTint=(patMid.g-.5)*.057+(patWide.r-.5)*.098;
   diffuseColor.rgb*=1.+patUp*(patTint-vec3(.253,.273,.298)*patSilt*(.49+.51*patShaded)-.28*patPore-.19*patMargin*(.44+patMid.r));
   patDust+=patUp*(.061*patSilt-.105*patStain-.066*patMid.g);
   ${!low?`
    ${dm&&kind==='walk'?`
    vec2 porch=mat2(-.043986,-.999033,.999033,-.043986)*(surfPos.xz-vec2(74.18,84.15));
    float dCol=length(vec2(min(abs(porch.x-3.52),min(abs(porch.x-10.91),abs(porch.x-18.16))),porch.y-18.45));
    float footContact=(1.-smoothstep(.601,.699,dCol))*.157+(1.-smoothstep(.605,.908,dCol))*.054;
    diffuseColor.rgb*=1.-patUp*footContact;
    `:''}
    float patFracture=patMid.a*smoothstep(.56,.78,patWide.b)*patDetail;
    diffuseColor.rgb*=1.-patFracture*patUp*.48;
   `:''}
  `:''}
  ${tarmac||paint||cast?`
   float patNear=smoothstep(.55,.9,patNormal.y)*patGain*patInRoad;
   float patSide=abs(patLane.y)-patCenter;
   float patDrift=.038*(patWide.g-.5)+.081*(patWide.r-.5)+.063*sin(.43*patLane.x+.62*sign(patLane.y));
   float patGap=abs(abs(patSide+patDrift)-.785);
   float patTyre=(1.-smoothstep(.06,.42,patGap))*(.35+.61*patWide.r+.31*patMid.r);
   float patTread=(1.-smoothstep(.04,.145,patGap))*(.12+.88*patSpeck.r);
   float patOil=smoothstep(.584,.731,patBreak+.135*(patWide.b-.5))*(1.-smoothstep(.23,1.31,abs(patSide)));
   ${tarmac?`
    float patCrack=patMid.a*smoothstep(.38,.64,patWide.g)+patWide.a*.6*smoothstep(.36,.64,patMid.b);
    float patAsphalt=(patBreak-.5)*.44+(patMid.b-.5)*.13;
    float patEdgeDirt=(1.-smoothstep(.00,.22+.44*patMid.r,patEdge))*(.47+.52*patMid.g);
    diffuseColor.rgb*=1.+patNear*max(-.895,patAsphalt-.271*patTyre-.119*patTread-.52*patOil-.39*patEdgeDirt-.655*patCrack);
    diffuseColor.rgb+=vec3(.026,.021,.012)*patNear*patEdgeDirt*smoothstep(.41,.79,patMid.r);
    patDust+=patNear*(.14*patEdgeDirt-.17*patTyre-.12*patTread-.34*patOil);
   `:`
    float patMask=smoothstep(.17,.39,diffuseColor.r);
    float patScuff=patNear*patMask*patAge;
    float patFlake=smoothstep(.56,.735,patMid.b*.34+patSpeck.b*.49+patWide.r*.17+.137*patTyre);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.068,.061,.054),patScuff*clamp(.96*patFlake+.171*patTyre+.048*patWide.r+.96*patMid.a,0.,.95));
   `}
  `:''}
  ${trim?`
   float patFacing=smoothstep(.75,.99,patNormal.y);
   float patIron=patGain*patFacing*patInRoad;
   float patRust=smoothstep(.451,.78,patBreak);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.136,.064,.023),patRust*patIron*.42);
   diffuseColor.rgb*=1.+patIron*(.24*(patSpeck.b-.5)+.23*(patMid.r-.5));
   patDust+=.26*patIron*patRust;
   ${dm?'':`
    float patTile=patGain*patFacing*(1.-smoothstep(.012,.025,abs(surfPos.y-.2325)))*step(abs(surfPos.x),4.26)*step(abs(surfPos.z-140.494),4.26);
    float patDamp=smoothstep(.33,.54,patBreak+.06*(patSpeck.r-.5));
    diffuseColor.rgb*=1.-patTile*(.36*patDamp+.22*patSpeck.a);
    diffuseColor.rgb+=vec3(.008)*patTile*smoothstep(.39,.71,patMid.g);
    patDust+=patTile*(-.06-.164*patDamp+.08*(patSpeck.b-.5));
   `}
  `:''}
 `
}

function weather(shader,source){
 if(!source)return
 shader.uniforms.patinaMask={value:patinaField()}
 shader.fragmentShader=patinaHeader+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+source)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+patDust,.132,.979);')
}
function masonry(m,grid,dm,low,scans){
 const base=m.name,brick=base==='brick',rock=base==='stone',offset=brick||rock||base==='plaza'
 m.onBeforeCompile=s=>{
  const variant=grid?`
    vec2 grid=vec2(${grid[0]}.,${grid[1]}.);
    vec2 pattern=vMapUv*grid;
    vec2 cell=floor(pattern+vec2(${offset?'mod(floor(pattern.y),2.)*.5':'0.'},0.));
    float one=siteHash(cell),two=siteHash(cell.yx+9.25);
    // Fillet follows each staggered masonry unit. Derive the tangent slope
    // in view coordinates from the height field, including rotated faces.
    vec2 mortar=abs(fract(pattern+vec2(${offset?'mod(floor(pattern.y),2.)*.5':'0.'},0.))-.5);
    vec2 seam=(.5-mortar)*vec2(1.,grid.x/grid.y);
    float widthEdge=(.014+.021*two+.011*siteNoise(vMapUv*62.));
    vec2 fp=fwidth(vMapUv)*grid.x;
    float edgeFade=(1.-smoothstep(.008,.057,length(fp)))*faceNear;
    float rimHeight=smoothstep(.001,widthEdge,min(seam.x,seam.y));
    float relief=(rimHeight-1.)*edgeFade*${brick?'.0017':'.0026'};
    float rollOff=edgeFade*4.*rimHeight*(1.-rimHeight);
    vec2 shuffle=floor(vec2(one,two)*vec2(grid.x,${offset?'grid.y*.5':'grid.y'}))*vec2(1.,${offset?'2.':'1.'})/grid;
    vec2 uvStone=vMapUv+shuffle;
    vec2 du=dFdx(vMapUv),dv=dFdy(vMapUv);
    vec3 albedo=textureGrad(map,uvStone,du,dv).rgb;
    vec3 tint=vec3(1.)+(one-.5)*vec3(.083,.064,.045)+(two-.5)*vec3(.06);
    diffuseColor.rgb*=albedo*mix(vec3(1.),tint,1.-smoothstep(38.,120.,sight));
    float soil=(siteNoise(vMapUv*1.84)-.5)*.124+(siteNoise(vMapUv*10.4)-.5)*.059;
    float splash=1.-smoothstep(.02,.17+soil*.45,surfPos.y);
    float drip=siteNoise(vMapUv*vec2(27.,1.56))-.5;
    diffuseColor.rgb*=1.+(soil+drip*${brick||rock?'.087':'.027'}-.061*splash)*faceNear;
    diffuseColor.rgb+=vec3(.03,.036,.04)*max(0.,.55-albedo.r)*faceNear;`:
    `#include <map_fragment>
    float soil=(siteNoise(vMapUv*1.67)-.5)*.126+(siteNoise(vMapUv*vec2(12.,4.))-.5)*.085;
    vec3 fine=texture2D(map,mat2(1.77,.957,-.957,1.77)*vMapUv+vec2(.34,.71)).rgb;
    diffuseColor.rgb*=1.+(soil+(fine.g-.64)*${base==='asphalt'?'.57':'.26'})*faceNear;`
  s.fragmentShader=noise+s.fragmentShader.replace('#include <map_fragment>',projected+variant)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+soil*.93,.22,.98);')
  if(base==='track')s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec2 mixST=surfPos.xz;
   float grit=1.-smoothstep(.0016,.0095,length(fwidth(mixST)));
   vec2 epdm=(mixST+.001*vec2(1.,sin(mixST.x*371.)))*184.;
   vec2 fill=fract(epdm)-.5;
   vec2 noiseUV=floor(epdm);
   float grain=siteHash(noiseUV);
   float ridge=1.-smoothstep(.27,.47,length(fill));
   float dust=siteNoise(mixST*vec2(6.,1.9));
   diffuseColor.rgb*=1.+grit*((grain-.50)*.58+.18*(ridge-.5))+.10*(dust-.58);
   normal=normalize(normal+mat3(viewMatrix)*vec3(fill.x,0.,fill.y)*grit*.23*ridge);
  `)
  weather(s,agedSurface(m.name,dm,low))
  if(grid)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 tx=-dFdx(vViewPosition),ty=-dFdy(vViewPosition);
    vec3 t0=cross(ty,normal),t1=cross(normal,tx);
    float areaEdge=dot(tx,t0);
    vec3 slopeEdge=(dFdx(relief)*t0+dFdy(relief)*t1)*sign(areaEdge)/max(1e-11,abs(areaEdge));
    normal=normalize(normal-slopeEdge/max(1.,length(slopeEdge)*1.9));
    roughnessFactor=clamp(roughnessFactor-rollOff*(.11+.18*one)+.12*edgeFade*(1.-rimHeight),.18,.975);
    diffuseColor.rgb*=1.+rollOff*(.075+.14*one);
  `)
  if(brick&&dm)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    // The columns share a draw with the masonry, but have a continuous painted finish.
    vec2 colDelta=vec2(patCh.x-(patCh.x<7.2?3.52:patCh.x<14.5?10.91:18.16),patCh.y-18.45);
    float rad=length(colDelta);
    if(rad<.703&&surfPos.y>2.04&&surfPos.y<7.32){
      vec2 circle=colDelta/max(.001,rad);
      float angle=atan(circle.y,circle.x);
      vec2 cyl=vec2((angle/6.283185+.5)*64.,surfPos.y*14.25);
      float stipple=siteNoise(cyl*3.)-.5;
      float undercoat=siteNoise(vec2(cyl.x*.25,cyl.y*.124))-.5;
      float scuff=(1.-smoothstep(2.3,2.96,surfPos.y))*smoothstep(.37,.86,patWide.g*.69+patSpeck.b*.31);
      diffuseColor.rgb=vec3(.425,.048,.032)*(1.+.087*stipple+.117*undercoat-.184*scuff-.06*patTrail);
      diffuseColor.rgb+=vec3(.053,.031,.019)*scuff;
      normal=normalize(nonPerturbedNormal+mat3(viewMatrix)*vec3(patSpeck.b-.5,stipple,patSpeck.r-.5)*.052);
      roughnessFactor=.532+.136*undercoat+.115*stipple+.167*scuff;
    }
  `)
  scannedFinish(s,m.name,scans,dm)
  if(grid&&m.normalMap)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv )','textureGrad(normalMap,uvStone,du,dv)'))
 }
}
// For areas beyond the 3D curb network the low-res map supplies zoning and
// contact shadows. Near the eye, actual stone and aggregate are sampled in metres.
function siteSurface(m,lookup){
 const pavement=lookup('plaza')||lookup('walk')||lookup('tile')
 const street=lookup('asphalt')||lookup('concrete')
 const turf=lookup('grass')||pavement
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{fieldTile:{value:pavement.map},fieldAsphalt:{value:street.map},fieldGrass:{value:turf.map},fieldNormal:{value:pavement.normalMap},roadNormal:{value:street.normalMap},sodNormal:{value:turf.normalMap}})
  s.fragmentShader=noise+'uniform sampler2D fieldTile,fieldAsphalt,fieldGrass,fieldNormal,roadNormal,sodNormal;\n'+s.fragmentShader
    .replace('#include <map_fragment>',projected+`
     vec3 district=texture2D(map,vMapUv).rgb;
     vec2 uv=surfPos.xz;
     vec2 tile=uv/3.;
     vec2 du=dFdx(tile),dv=dFdy(tile);
     vec2 aggregate=uv*.25;
     vec2 cell=floor(vec2(tile.x*5.+mod(floor(tile.y*10.),2.)*.5,tile.y*10.));
     tile+=floor(vec2(siteHash(cell),siteHash(cell-2.17))*5.)/5.;
     float plant=smoothstep(.026,.052,district.g-district.r);
     float path=smoothstep(.236,.32,district.r)*(1.-plant);
     float rut=1.-path-plant;
     vec3 bed=textureGrad(fieldTile,tile,du,dv).rgb;
     vec3 grain=texture2D(fieldAsphalt,aggregate).rgb;
     vec3 sod=texture2D(fieldGrass,uv*.216).rgb;
     float soil=siteNoise(uv*.47)*.09+siteNoise(uv*3.7)*.07-.08;
     vec3 ground=(.265+district*.43)*bed*1.46*path+mix(vec3(.177,.183,.19),district,.48)*grain*1.32*rut+district*sod*vec3(1.10,1.34,1.17)*plant;
     diffuseColor.rgb=mix(district,ground*(1.+soil),1.-smoothstep(26.,101.,sight));
    `)
    .replace('#include <normal_fragment_maps>',`
      vec2 plate=textureGrad(fieldNormal,tile,du,dv).xy-.5;
      vec2 grit=texture2D(roadNormal,aggregate).xy-.5;
      vec2 thatchN=texture2D(sodNormal,uv*.216).xy-.5;
      vec2 detail=(plate*path+grit*rut+thatchN*plant*.87)*1.35*faceNear;
      normal=normalize(normal+mat3(viewMatrix)*vec3(detail.x,0.,detail.y));
    `)
 }
}
export function finish(materials,renderer,low,site='ng',scans){
 const dm=site==='dm'
 const grids={brick:[12,40],plaza:[5,10],walk:[8,8],stone:[8,16],tile:[8,8]}
 const lookup=key=>[...materials].find(q=>q.name===key)
 const max=renderer.capabilities.getMaxAnisotropy()
 for(const m of materials){
  if(m.map)m.map.anisotropy=Math.min(max,low?4:16)
  if(m.normalMap)m.normalMap.anisotropy=Math.min(max,low?4:8)
  if(grids[m.name]||['asphalt','concrete','track','grass'].includes(m.name))masonry(m,grids[m.name],dm,low,scans)
  if(m.name==='terrain')siteSurface(m,lookup)
  if(m.name==='roof'||m.name==='cityCaps'||m.name==='wood'){
   m.onBeforeCompile=s=>{
    s.uniforms.patinaMask={value:patinaField()}
    let timber=m.name==='wood'
    s.fragmentShader=noise+patinaHeader+s.fragmentShader.replace('#include <color_fragment>',projected+'#include <color_fragment>\n'+`
     vec2 drift=surfPos.xz+vec2(.3,-.76)*surfPos.y;
     vec4 dried=texture2D(patinaMask,drift*.128);
     vec4 wear=texture2D(patinaMask,drift*${timber?'vec2(1.78,.56)':'vec2(.284,.347)'});
     float spot=smoothstep(.57,.81,dried.r*.6+wear.r*.4+.02*wear.g);
     vec3 edgeTone=vec3(1.01,.967,.893);
     float blot=clamp(spot*.21+.23*dried.r+.09*wear.b,0.,1.);
     diffuseColor.rgb*=1.147-blot;
     diffuseColor.rgb*=mix(vec3(1.),edgeTone,spot);
     ${timber?'diffuseColor.rgb+=vec3(.077,.064,.049)*smoothstep(.68,.94,wear.g)*faceNear;':''}
    `)
   }
  }
  if(m.name==='cityFaces'){
   m.onBeforeCompile=s=>{
    s.fragmentShader=noise+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 eye=normalize(vViewPosition);
     vec3 ray=(vec4(reflect(-eye,normal),0.)*viewMatrix).xyz;
     float glaze=(1.-smoothstep(.22,.43,diffuseColor.g))*smoothstep(-.016,.045,diffuseColor.b-diffuseColor.r);
     float rim=pow(1.-abs(dot(eye,normal)),3.);
     float cover=siteNoise(ray.xz*4.5/max(.15,ray.y+.21));
     vec3 haze=mix(vec3(.057,.07,.077),vec3(.47,.68,.91)*(.69+.48*cover),smoothstep(-.12,.26,ray.y));
     // Give each bay a stable identity beyond the 8 x 8 atlas. A floor-wide
     // colour cast, partly drawn blinds and a distant skyline in the glass.
     vec2 bayUV=vMapUv*32.;
     vec2 pane=fract(bayUV);
     vec3 here=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     // Resolve the affine world-space position at the centre of the bay.
     vec2 dx=dFdx(bayUV),dy=dFdy(bayUV),off=.5-pane;
     float den=dx.x*dy.y-dx.y*dy.x;
     vec3 mid=here;
     vec3 ax=dFdx(here),ay=dFdy(here);
     if(abs(den)>1.e-10)mid+=(ax*(off.x*dy.y-off.y*dy.x)+ay*(off.y*dx.x-off.x*dx.y))/den;
     vec2 blockID=floor(vec2(dot(mid.xz,vec2(.338,.274)),mid.y*.235+dot(mid.xz,vec2(-.127,.37))));
     vec2 anchor=floor(bayUV)+blockID*vec2(47.,31.);
     float id=siteHash(anchor+3.9),tilt=siteHash(anchor*1.7+7.8);
     float ag=clamp(length(fwidth(bayUV))*.58,.007,.44);
     float span=1.-smoothstep(.435-ag,.51+ag,max(abs(pane.x-.5),abs(pane.y-.5)));
     float blind=1.-smoothstep(.22+tilt*.63-ag,.22+tilt*.63+ag,pane.y);
     float frost=smoothstep(.49,.71,id)*blind*span;
     float warm=siteHash(anchor+41.7);
     float coverSky=siteNoise(vec2(atan(ray.z,ray.x)*18.,.55));
     float skyline=smoothstep(-.065,.05,ray.y-.15*coverSky-.02);
     haze=mix(haze*vec3(.56,.59,.62),haze,skyline);
     vec3 shades=mix(vec3(.14,.179,.212),vec3(.294,.239,.163),warm);
     float orientation=siteHash(floor(anchor*vec2(.43,1.)));
     float openCell=smoothstep(.77,.91,orientation)*span;
     vec3 room=outgoingLight*(.38+.96*tilt+.18*id);
     room*=mix(vec3(.78,.94,1.03),vec3(1.23,1.071,.843),warm);
     room*=1.-.54*openCell;
     float halfFold=1.-smoothstep(.152-ag,.201+ag,abs(pane.x-.76));
     room+=vec3(.09,.072,.048)*halfFold*openCell*blind;
     room=mix(room,shades*min(1.,.24+3.74*outgoingLight.g),frost*.90);
     float glint=mix(.11,.28,siteHash(anchor-9.42))+.32*rim;
     room=mix(room,haze,glint*(1.-.65*frost)*(1.-.73*openCell));
     // Activity varies by vertical stack and lease, with a smaller number
     // of lights on before dusk. The emissive term only affects glass.
     float dusk=1.-smoothstep(.31,.399,giScale);
     // Vary groups of floors and the apparent depth of recessed bays.
     float lease=siteHash(floor(vec2(dot(mid.xz,vec2(.09,.07)),mid.y*.084)));
     vec2 reveal=pane+vec2(dot(ray.xz,vec2(.61,-.79)),ray.y)*(.13+.19*lease);
     float recess=smoothstep(.28-ag,.49+ag,max(abs(reveal.x-.5),abs(reveal.y-.5)));
     room*=1.-(.24+.26*lease)*recess*span;
     room*=mix(vec3(.77,.88,.96),vec3(1.19,1.06,.92),lease);
     float suite=siteHash(floor(anchor*vec2(.43,1.))+191.7);
     float switchedOn=smoothstep(.79-.13*dusk,.90-.10*dusk,.68*suite+.32*id);
     float windowMask=span*(1.-smoothstep(.334-ag,.414+ag,abs(pane.y-.423)));
     float led=1.-smoothstep(.015,.052+ag,abs(pane.y-.28));
     float dim=(1.-.41*frost)*(1.-.61*openCell);
     vec3 lampTint=mix(vec3(1.,.53,.235),vec3(.70,.83,1.),smoothstep(.55,.91,warm));
     room+=lampTint*dim*windowMask*switchedOn*(.041+.275*dusk)*(1.+led*.67);
     // Thin blind valances and folded drapes survive only when resolved.
     float woven=.46+.54*cos(38.*pane.x+.45*id);
     room*=1.-(.144*woven+.33*smoothstep(.72,.93,pane.y))*frost*(1.-smoothstep(.023,.069,ag));
     outgoingLight=mix(outgoingLight,room,glaze*(1.-smoothstep(300.,648.,length(vViewPosition))));
     #include <opaque_fragment>`)
   }
  }
  if(m.name==='plain'&&!low){
   m.onBeforeCompile=s=>{
    weather(s,projected+agedSurface(m.name,dm,low))
    if(dm)return
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     if(abs(surfPos.x-14.3)<.26&&abs(surfPos.z-36.)<.95&&surfPos.y>.506&&surfPos.y<1.01){
      vec2 textile=vec2(surfPos.z+.46*surfPos.x,surfPos.y+.21*surfPos.x);
      float thread=1.-smoothstep(.0012,.0035,length(fwidth(textile)));
      vec2 weave=sin(textile*vec2(2256.,1881.));
      float fabric=smoothstep(.01,.04,diffuseColor.b-diffuseColor.r);
      float grain=patSpeck.b-.5;
      diffuseColor.rgb*=1.+fabric*(.43*grain+.082*thread*(weave.x+weave.y));
      normal=normalize(normal+mat3(viewMatrix)*vec3(.0,weave.x,weave.y)*thread*fabric*.115);
      roughnessFactor=mix(.465,.932,fabric);
     }
     if(surfPos.x< -120.&&surfPos.y<16.&&patWall>.1){
      float pour=fract(surfPos.y*.629+.071);
      float seam=1.-smoothstep(.012,.036+fwidth(pour),abs(pour-.48));
      float salt=smoothstep(.42,.735,patWide.g*.65+.35*patMid.g);
      float dirt=1.-smoothstep(.0,.83+.75*patMid.r,surfPos.y);
      diffuseColor.rgb*=1.-patWall*(.126*seam+.285*salt+.4*dirt+.24*(patSpeck.b-.5));
     }
    `)
   }
  }
  if(m.name==='quartz'){
   m.onBeforeCompile=s=>{
    s.fragmentShader=noise+s.fragmentShader.replace('#include <color_fragment>',projected+'#include <color_fragment>\n'+`
     vec2 pebble=surfPos.xz*26.5;
     vec2 cell=floor(pebble),q=fract(pebble),bedXY=vec2(0.);
     float nearOne=3.,nearTwo=3.,salt=0.;
     for(int ix=-1;ix<2;ix++)for(int iz=-1;iz<2;iz++){
      vec2 o=vec2(float(ix),float(iz));
      vec2 d=q-o-.09-.82*vec2(siteHash(cell+o),siteHash(cell+o+3.22));
      float dd=dot(d,d);
      if(dd<nearOne){nearTwo=nearOne;nearOne=dd;bedXY=d;salt=siteHash(cell+o+1.457);}
      else nearTwo=min(nearTwo,dd);
     }
     float granularity=1.-smoothstep(.28,1.24,length(fwidth(pebble)));
     float edging=smoothstep(0.,.17,nearTwo-nearOne);
     diffuseColor.rgb*=mix(.94,(.72+.45*salt)*(.54+.51*edging),granularity);
    `).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+mat3(viewMatrix)*vec3(bedXY.x,0.,bedXY.y)*granularity*1.28);')
   }
  }
  if(m.name==='bronze'||m.name==='keySilver'){
   const key=m.name==='keySilver'
   const found=!key&&scans.bronze
   m.customProgramCacheKey=()=>key?'plaza-key':found?'cast-texture':'plaza-bronze'
   m.onBeforeCompile=s=>{
    s.uniforms.patinaMask={value:patinaField()}
    s.fragmentShader=noise+patinaHeader+s.fragmentShader.replace('#include <color_fragment>',projected+'#include <color_fragment>\n'+`
      vec3 foundry=surfPos-vec3(37.1,3.54,39.6);
      vec3 nCast=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
      vec2 castXY=foundry.xy+vec2(.612,.473)*foundry.z;
      vec2 castZY=foundry.zy+vec2(-.38,.135)*foundry.x;
      vec4 mottled=texture2D(patinaMask,castXY*.82+vec2(.12,.41));
      vec4 pitting=texture2D(patinaMask,castZY*1.63+castXY*1.39);
      float oxideGrain=siteNoise(castXY*32.+castZY*33.);
      float rains=siteNoise(vec2(34.,18.)*(castXY+castZY*.47)+.24*mottled.r);
      float worn=smoothstep(.46,.83,mottled.r*.64+oxideGrain*.16+.12*pitting.r+.19*(rains-.41)+.22*nCast.y);
      float speckle=1.-smoothstep(.001,.013,max(length(dFdx(castXY)),length(dFdy(castXY))));
      float pores=(pitting.b-.5)*speckle;
      ${key?`
       diffuseColor.rgb*=1.+.09*(rains-.5)+.15*pores;
      `:`
       float lum=dot(diffuseColor.rgb,vec3(.28,.55,.17));
       float crust=smoothstep(.67,.88,pitting.b*.45+mottled.r*.31+rains*.33)*speckle;
       diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(.78,1.22,1.12),.085+.64*worn+.23*crust);
       diffuseColor.rgb*=(.82+.21*oxideGrain+.39*(mottled.r-.37)+.08*(rains-.5)+pores*.46);
       diffuseColor.rgb+=vec3(.048,.070,.062)*crust;
      `}
     `)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.142*worn+.2*pores+.09*(oxideGrain-.5),.185,.72);')
     .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+`
      vec3 pitVec=vec3(pores,(pitting.g-.5)*speckle,(oxideGrain-.5)*.44);
      normal=normalize(normal+mat3(viewMatrix)*pitVec*${key?'.025':'.083'});
     `)
     .replace('#include <opaque_fragment>',`
      vec3 castN=normalize((vec4(normal,0.)*viewMatrix).xyz);
      float skyray=pow(max(.0,1.-abs(dot(normal,normalize(vViewPosition)))),2.4);
      ${key?`
       outgoingLight+=diffuseColor.rgb*(.195+.15*castN.y+.148*skyray)*vec3(.96,1.,1.065);
      `:`
       vec3 skyBounce=vec3(.064,.098,.11)*(.46+.54*castN.y)*(.39+worn*.52+skyray*1.97);
       outgoingLight+=skyBounce*faceNear*.71+diffuseColor.rgb*vec3(.088,.066,.048);
       outgoingLight*=.71+.29*smoothstep(-.62,.35,castN.y);
      `}
      #include <opaque_fragment>
     `)
    if(found){
     s.uniforms.foundryMap={value:found}
     s.fragmentShader='uniform sampler2D foundryMap;\n'+s.fragmentShader.replace('diffuseColor.rgb+=vec3(.048,.070,.062)*crust;',`
       vec3 plane=pow(abs(nCast),vec3(3.5));
       plane/=max(dot(plane,vec3(1.)),.001);
       vec3 tPos=foundry*1.63;
       vec3 age=texture2D(foundryMap,tPos.xy).rgb*plane.z+
         texture2D(foundryMap,tPos.zy+vec2(.17,.39)).rgb*plane.x+
         texture2D(foundryMap,tPos.xz+vec2(.58,.21)).rgb*plane.y;
       float fleck=clamp((age.g-.271)*5.6,-.59,.69);
       float oxide=smoothstep(-.056,.035,age.g-age.r);
       float strength=mix(.62,.34,smoothstep(2.31,2.79,foundry.y));
       diffuseColor.rgb*=mix(vec3(1.),vec3(1.15,1.0,.87)*(1.+fleck),strength);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.139,.10),oxide*.51*strength);
       pores+=fleck*.62*strength;
     `)
    }
   }
  }
  if(m.name==='metal'){
   m.onBeforeCompile=s=>{
    s.fragmentShader=noise+s.fragmentShader.replace('#include <color_fragment>',projected+'#include <color_fragment>\n'+`
      vec2 st=vec2(surfPos.x+surfPos.z,surfPos.y+.28*surfPos.z);
      float striation=siteNoise(st*vec2(4.7,141.))-.5;
      float brush=1.-smoothstep(.001,.018,length(fwidth(st)));
      float fade=siteNoise(st*vec2(17.,4.))-.5;
      diffuseColor.rgb*=1.+faceNear*(fade*.1+brush*striation*.072);
     `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor+=faceNear*(.11*fade+.19*brush*striation);')
    if(dm)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      if(surfPos.y<.31&&surfPos.z>111.&&surfPos.z<116.){
        vec2 g=mat2(.9992,-.039989,.039989,.9992)*(surfPos.xz-vec2(33.4,110.3));
        float delta=abs(g.x)-3.22;
        float ring=length(vec2(delta-1.14*clamp(floor(delta/1.14+.5),0.,2.),g.y-3.6));
        if(ring<.169&&surfPos.y<.083)outgoingLight+=vec3(.034,.031,.026)*(.61+.54*patMid.r);
      }
      // Light scattered back onto the aged bronze by the pale court.
      if(abs(surfPos.x-37.1)<1.95&&abs(surfPos.z-39.6)<.74&&surfPos.y>3.44&&surfPos.y<7.3){
       vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);
       float glancing=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),3.);
       float warmStone=.157+.089*dot(wn,normalize(vec3(-.51,.4,.57)));
       outgoingLight+=diffuseColor.rgb*warmStone*vec3(1.13,1.036,.874);
       outgoingLight+=vec3(.047,.038,.024)*glancing;
      }
      #include <opaque_fragment>
    `)
    weather(s,agedSurface(m.name,dm,low))
   }
  }
 }
}

// Studio finishes use the same world-space moisture field as the campus.
// Assign the dark base at the actual plinth height, including raised courts.
export function studioFinish(m,dm,low){
 const kind=m.userData.kind||''
 const porous=/Limestone|Terracotta|granite|Granite|Fired brick|Split face|Flamed basalt|Warm plaster/.test(kind)
 if(!porous&&!/oak|leaf|twig/.test(kind))return
 m.onBeforeCompile=s=>{
  s.uniforms.patinaMask={value:patinaField()}
  s.fragmentShader=patinaHeader+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 stP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
   vec3 stN=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
   float stWall=1.-smoothstep(.13,.76,abs(stN.y));
   vec2 stUV=mix(stP.xz,vec2(stP.x+stP.z*.825,stP.y),stWall);
   vec4 broad=texture2D(patinaMask,stUV*.129);
   vec4 run=texture2D(patinaMask,stUV*vec2(.365,.128)+.013*broad.rg);
   vec4 sand=texture2D(patinaMask,stUV*2.73);
   float stGain=1.-smoothstep(33.,120.,length(vViewPosition));
   float stDetail=1.-smoothstep(.002,.031,length(fwidth(stUV)));
   ${porous?`
   float stBase=.04;
   ${dm?`if(stP.x>20.&&stP.x<56.&&stP.z<45.)stBase=1.12;
          if(stP.x>48.&&stP.x<65.&&stP.z>84.&&stP.z<109.)stBase=2.063;`:''}
   float stWet=1.-smoothstep(.02,.27+1.28*broad.r,stP.y-stBase);
   float stRill=smoothstep(.53,.72,.36*broad.r+.54*run.g+.10*sand.r);
   float stSalt=smoothstep(.50,.76,run.r+.12*(sand.r-.5));
   vec4 stSill=${dm?'vec4(5.12,9.10,11.98,16.44)':'vec4(5.36,7.72,10.10,13.68)'}-stP.y;
   vec4 stUnder=step(vec4(0.),stSill)*(1.-smoothstep(vec4(.012),vec4(.65+.9*broad.r),stSill));
   float stDrip=dot(stUnder,vec4(1.))*smoothstep(.445,.75,run.g+.19*(broad.g-.5));
   ${dm?`
    // Rain cannot run down piers sheltered by the deep Chengmei canopy.
    vec2 coverLocal=mat2(-.043986,-.999033,.999033,-.043986)*(stP.xz-vec2(74.18,84.15));
    float coverMask=(1.-smoothstep(7.06,7.61,stP.y))*(1.-smoothstep(18.95,20.92,coverLocal.y))*smoothstep(10.,12.,coverLocal.y);
    coverMask*=smoothstep(-1.8,.03,coverLocal.x)*(1.-smoothstep(18.95,20.43,coverLocal.x));
    stDrip*=1.-coverMask;stRill*=1.-.84*coverMask;
   `:''}
   float stBlack=stWall*(stDrip*.82+stRill*(.29+.57*broad.g)+stWet*(.24+.59*stSalt)+.115*stSalt);
   diffuseColor.rgb*=1.-stBlack*vec3(.5,.43,.52)*stGain;
   diffuseColor.rgb*=1.+stGain*((broad.r-.50)*.31+(run.r-.50)*.18+(sand.b-.5)*.56*stDetail);
   diffuseColor.rgb+=vec3(.042,.04,.035)*stSalt*stWall*stGain;
   ${dm?`
    vec2 porch=mat2(-.043986,-.999033,.999033,-.043986)*(stP.xz-vec2(74.18,84.15));
    if(porch.x> -8.&&porch.x<20.&&porch.y>11.&&porch.y<23.75){
      float recess=1.-smoothstep(16.,21.,porch.y);
      diffuseColor.rgb*=vec3(.64,.92,.83)*(1.-.20*recess);
      diffuseColor.rgb*=.80+.20*smoothstep(0.,.31,abs(stP.y-2.08));
    }`:''}
   `:/oak/.test(kind)?`
    diffuseColor.rgb*=.72+texture2D(patinaMask,stUV*vec2(4.3,.18)).g*.58;
   `:`
    diffuseColor.rgb*=.58+.84*run.r;
    diffuseColor.rgb+=vec3(.04,.053,.009)*max(stN.y,0.);
   `}`)
   .replace('#include <opaque_fragment>',`
    ${dm?`vec2 studioDoor=mat2(-.043986,-.999033,.999033,-.043986)*(stP.xz-vec2(74.18,84.15));
    if(studioDoor.x>2.5&&studioDoor.x<19.&&studioDoor.y>11.&&studioDoor.y<16.41&&stP.y<6.91&&stP.y>2.02){
     float panelLight=.65+.33*cos(stP.y*1.2-1.);
     outgoingLight+=diffuseColor.rgb*vec3(.44,.26,.132)*panelLight;
    }`:''}
    #include <opaque_fragment>`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 stGrit=vec3(sand.b-.5,sand.r-.5,run.b-.5);
    normal=normalize(normal+stDetail*stGain*(mat3(viewMatrix)*stGrit)*.29);`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+stGain*(broad.r-.5)*.38,.12,.96);`)
 }
}
