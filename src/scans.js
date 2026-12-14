import bronzeURL from './bronzeMap.js'
import * as T from 'three'
import sources from './embeddedSurfaces.js'
// Pack Poly Haven's three image channels into one GPU sampler per substrate.
// XY = OpenGL normal, Z = linear roughness, W = diffuse luminance (sRGB).
// The original tint comes from the authored mesh, including the tactile paint.
async function load(key,low){
 const size=low?512:1024
 const c=document.createElement('canvas')
 c.width=c.height=size
 const ctx=c.getContext('2d',{willReadFrequently:true})
 const buffer=new Uint8Array(size*size*4)
 for(const [k,url] of sources[key].entries()){
  const img=new Image()
  img.src=url
  await img.decode()
  ctx.drawImage(img,0,0,size,size)
  const bytes=ctx.getImageData(0,0,size,size).data
  for(let i=0;i<bytes.length;i+=4){
   if(k===0)buffer[i+3]=Math.round(.25*bytes[i]+.62*bytes[i+1]+.13*bytes[i+2])
   else if(k===1){buffer[i]=bytes[i];buffer[i+1]=bytes[i+1]}
   else buffer[i+2]=bytes[i]
  }
 }
 c.width=c.height=1
 const tex=new T.DataTexture(buffer,size,size)
 tex.flipY=true
 tex.name=key
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 tex.anisotropy=low?4:12
 tex.needsUpdate=true
 return tex
}
async function metal(){
 const img=new Image()
 img.src=bronzeURL
 await img.decode()
 const t=new T.Texture(img)
 t.wrapS=t.wrapT=T.MirroredRepeatWrapping
 t.anisotropy=8;t.needsUpdate=true
 return t
}
export async function loadScans(low,site){
 const bronze=site==='dm'&&!low?await metal():null
 const [road,cast,wood]=await Promise.all(['worn_asphalt','concrete','bark_brown_01'].map(key=>load(key,low)))
 return {road,cast,wood,bronze,dispose(){bronze?.dispose();road.dispose();cast.dispose();wood.dispose()}}
}
export function scannedFinish(s,kind,scans,dm){
 const road=kind==='asphalt'
 if(!road&&kind!=='concrete')return
 s.uniforms.scanDetail={value:road?scans.road:scans.cast}
 // A second, rotated sample has matching slope vectors. All derivatives are
 // continuous and the texture repeats independently of the masonry pattern.
 s.fragmentShader='uniform sampler2D scanDetail;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec2 sampleUV=vMapUv*${road?'1.78':'3.81'};
   mat2 rotDetail=mat2(.8,.6,-.6,.8);
   vec4 gritA=texture2D(scanDetail,sampleUV);
   vec4 gritB=texture2D(scanDetail,(rotDetail*sampleUV)*.473+vec2(.37,.228));
   float inReach=1.-smoothstep(27.,94.,sight);
   float wt=.35+.36*patWide.r;
   vec2 tiltDetail=mix((gritB.xy-.5)*rotDetail,gritA.xy-.5,wt);
   float grainL=mix(gritB.a,gritA.a,wt)-${road?'.230':'.45'};
   float grainR=mix(gritB.z,gritA.z,wt)-${road?'.875':'.51'};
   // The decoded 1K scan has a mean luminance of .2296. Keep its high
   // frequencies but limit the negative lobe under dim evening illumination.
   float gainScan=grainL*${road?'3.99':'2.04'};
   ${road&&dm?`
   float duskScan=1.-smoothstep(.31,.395,giScale);
   gainScan+=duskScan*(-.011-.27*min(gainScan,0.));
   `:''}
   diffuseColor.rgb*=1.+inReach*clamp(gainScan,-.55,.87);
   roughnessFactor=clamp(roughnessFactor+inReach*(grainR*1.32-.068-grainL*.41),.284,.97);
   normal=normalize(normal+inReach*(tbn*vec3(tiltDetail,0.))*${road?'1.09':'1.57'});
   ${road?`
   float collar=patNear*smoothstep(.0493,.0499,surfPos.y)*(1.-smoothstep(.051,.0513,surfPos.y));
   diffuseColor.rgb*=1.+collar*(.31+.57*patSpeck.r+.34*patMid.r);
   `:`
   float kerbZone=patRoute*(1.-smoothstep(.17,.34,abs(patEdge)))*inReach;
   float guideZone=patRoute*smoothstep(.038,.14,diffuseColor.r-diffuseColor.b)*inReach;
   float chip=smoothstep(.54,.83,patSpeck.r+.18*(patMid.r-.5)+grainL);
   float stain=smoothstep(.41,.77,.56*patMid.g+.44*patWide.r+.27*grainL);
   diffuseColor.rgb*=1.-kerbZone*(.37*stain+.14*chip+.16*patWall);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.g*vec3(1.08,1.,.88),guideZone*chip*.61);
   diffuseColor.rgb*=1.-.26*guideZone*stain;
   ${dm?`
    vec2 plinth=mat2(.998848,-.047982,.047982,.998848)*(surfPos.xz-vec2(37.1,39.6));
    if(abs(plinth.x)<1.64&&abs(plinth.y)<.46&&surfPos.y>1.52&&surfPos.y<3.46){
     float recess=1.-smoothstep(.255,.371,abs(plinth.y));
     float lip=exp(-abs(surfPos.y-2.054)*19.)+exp(-abs(surfPos.y-1.925)*25.);
     diffuseColor.rgb*=1.-patWall*(.33*recess+.25*lip+.14*stain);
    }
   `:''}
   `}
 `)
}
