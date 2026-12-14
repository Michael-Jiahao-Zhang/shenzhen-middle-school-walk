import * as T from 'three'
export const bounds={ng:[160,192,[[-32,-100,64,144,0,0],[-32,44,64,136,64,0],[100,-52,96,44,0,144],[-180,48,32,112,128,0]]],dm:[120,196,[[-12,-56,120,196,0,0]]]}
import {mirrorCamera} from './glazing.js'
export async function courtLighting(R,scene,site,low){
 const [W,H,tiles]=bounds[site]
 const data=new Uint8Array(await window.campusBytes(site+'-contact'))
 if(data.length!==W*H*14*14*2)throw Error('Ground data mismatch')
 const ground=new T.DataTexture(data,W*14,H*14,T.RGFormat)
 ground.magFilter=ground.minFilter=T.LinearFilter;ground.needsUpdate=true
 const rt=new T.WebGLRenderTarget(16,16,{type:!low&&R.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 const dry=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1)
 dry.needsUpdate=true
 const mirror=new T.PerspectiveCamera(),vp=new T.Matrix4(),dim=new T.Vector2()
 const u={rainSeconds:{value:0},courtHeight:{value:ground},courtImage:{value:dry},courtVP:{value:vp},courtFilm:{value:0},courtLevel:{value:0}}
 const sheets=new Set(['asphalt','plaza','walk','stone','concrete','tile','plain','metal'])
 const patch=tiles.map(([x,z,w,h,tx,tz])=>`{
    vec2 p=giPoint.xz-vec2(${x}.,${z}.);
    vec2 margin=min(p,vec2(${w}.,${h}.)-p);
    float edge=min(margin.x,margin.y);
    if(edge>.08){
     vec2 field=textureLod(courtHeight,(p+vec2(${tx}.,${tz}.))/vec2(${W}.,${H}.),0.).rg;
     float distanceY=abs(giPoint.y-(field.g*255.-1.)/64.);
     float contact=1.-smoothstep(.045,.245,distanceY);
     float shade=1.-field.r;
     groundAO=max(groundAO,smoothstep(.08,.92,edge)*contact*shade);
    }
   }`).join('\n')
 // Highlights of a shallow film over stone and worn aggregate. The rain lies
 // on horizontal surfaces. Joints drain differently from flat faces.
 const wet=kind=>`
   float groundAO=0.;
   vec3 courtN=normalize((vec4(normal,0.)*viewMatrix).xyz);
   float courtUp=smoothstep(.62,.94,giN.y);
   if(courtUp>0.&&giPoint.y<3.6){
    ${patch}
    float block=clamp(groundAO*1.47,0.,.77)*courtUp;
    vec3 occluded=reflectedLight.indirectDiffuse+reflectedLight.indirectSpecular*mix(.2,.72,roughnessFactor);
    outgoingLight=max(vec3(0.),outgoingLight-block*occluded);
   }
   ${kind==='metal'?`
   // Rough cast iron has a wider, duller sky lobe than polished door trim.
   float castingMask=(1.-smoothstep(.102,.146,giPoint.y))*courtUp;
   float highIron=smoothstep(.012,.083,diffuseColor.g);
   vec3 matteIron=diffuseColor.rgb*vec3(.795,.785,.76);
   float oxidation=.759+.186*poolGrain(giPoint.xz*17.)+.123*poolGrain(giPoint.xz*184.);
   vec3 lobe=matteIron*oxidation*(.46+.54*highIron)*(1.-.48*groundAO);
   outgoingLight=mix(outgoingLight,outgoingLight*.84+lobe,castingMask);
   `:''}
   if(courtFilm>.01 && courtUp>.05 && abs(giPoint.y-courtLevel)<.25){
    float nearPatch=(1.-smoothstep(.095,.25,abs(giPoint.y-courtLevel)))*courtUp;
    vec2 xy=giPoint.xz;
    vec2 ripple=vec2(poolGrain(xy*vec2(14.,29.)),poolGrain(xy*vec2(31.,12.)))-.5;
    float grove=poolGrain(xy*.73+poolGrain(xy*1.031)*.46);
    float spill=.46*poolGrain(.217*xy)+.31*grove+.135*poolGrain(xy*3.02+grove)+.095*poolGrain(xy*9.32)+ripple.x*.041;
    vec2 aggregate=xy*vec2(28.4,31.9);
    float fissure=poolGrain(aggregate)*.67+poolGrain(aggregate.yx*2.7)*.33;
    spill+=(fissure-.5)*.086*(1.-smoothstep(5.,22.,length(vViewPosition)));
    float pool=smoothstep(${kind==='asphalt'?'.504,.621':'.556,.645'},spill);
    float brokenFilm=smoothstep(.24,.61,.58*poolGrain(xy*1.56)+.42*poolGrain(xy*.49+31.));
    float drainage=smoothstep(.26,.61,spill)*(1.-.63*groundAO)*(.24+.76*brokenFilm);
    nearPatch*=drainage*(1.-smoothstep(.027,.096,abs(giPoint.y-courtLevel)))*${kind==='metal'?'.37':'1.'};
    ${site==='ng'&&kind==='asphalt'?`
    float marginToDrain=5.12-abs(giPoint.z-165.501-.00243*giPoint.x);
    float drying=smoothstep(.34,.71,.73*poolGrain(xy*vec2(.72,1.21))+.27*grove);
    nearPatch*=1.-(1.-smoothstep(.08,.81,abs(marginToDrain)))*(.295+.68*drying);
    `:''}
    float water=nearPatch*clamp(.08+.47*spill+.42*pool,0.,1.);
    float angle=clamp(normalize(vViewPosition).y,-1.,1.);
    vec3 toEye=normalize(cameraPosition-giPoint);
    float edgePow=pow(1.-max(0.,toEye.y),4.6);
    float sunGlance=.083+edgePow*.81;
    vec4 tex=courtVP*vec4(giPoint,1.);
    vec2 uv=tex.xy/max(.001,tex.w)*.5+.5;
    float mask=(1.-smoothstep(.454,.498,max(abs(uv.x-.5),abs(uv.y-.5))))*step(.002,tex.w);
    vec2 wobble=(ripple*.48+courtN.xz*.63)*mix(.038,.009,pool);
    // Residual drips on wet paving. Fixed impact sites with independently
    // phased rings and decaying slopes in world space, attenuated before aliasing.
    float rings=0.;
    if(pool>.07&&length(vViewPosition)<22.){
      vec2 waterGrid=xy*1.28;
      vec2 seed=floor(waterGrid);
      float clock=rainSeconds*(.32+.14*poolSeed(seed+13.))+poolSeed(seed+6.);
      float age=fract(clock),cycle=floor(clock);
      vec2 centre=vec2(.29)+.42*vec2(poolSeed(seed+cycle*1.79),poolSeed(seed+cycle*2.54+3.8));
      vec2 dp=fract(waterGrid)-centre;
      float dist=length(dp);
      float rad=.273*pow(age,.716);
      float phase=dist-rad;
      float fade=(1.-smoothstep(.06,.58,age))*smoothstep(.001,.024,age);
      float roll=exp(-abs(phase)*48.)*fade;
      rings=sin(147.*phase)*roll*pool*(1.-smoothstep(4.,18.,length(vViewPosition)));
      wobble+=rings*.026*vec2(dp.x,dp.y*.68)/max(.02,dist);
    }
    float level=mix(4.21,.52,pool)+.37*ripple.x+.24*(fissure-.5);
    vec3 groundReflection=textureLod(courtImage,clamp(uv+wobble,.012,.988),level).rgb;
    float coat=clamp((.11+.86*pool)*sunGlance+.034*water,0.,.93)*nearPatch*mask;
    outgoingLight*=mix(vec3(1.),vec3(.348,.379,.427),water);
    outgoingLight=mix(outgoingLight,groundReflection*vec3(.952,.985,1.),coat);
    outgoingLight+=vec3(.124,.144,.171)*abs(rings)*nearPatch*mask;
   }
   `
 const lamps=site==='dm'?`
   if(giPoint.z>81.&&giPoint.z<105.&&giPoint.x>49.&&giPoint.x<63.&&giPoint.y<8.){
     vec2 porch=mat2(-.043986,-.999033,.999033,-.043986)*(giPoint.xz-vec2(74.18,84.15));
     vec3 nn=vec3(mat2(-.043986,-.999033,.999033,-.043986)*giN.xz,giN.y);
     float flux=0.;
     for(int i=0;i<6;i++){
       float x=float[6](5.31,7.45,9.56,12.48,14.781,16.644)[i];
       vec3 l=vec3(vec2(x,17.536)-porch,7.12-giPoint.y);
       float l2=dot(l,l);
       flux+=max(0.,dot(normalize(l),nn))*(.083+.917*pow(max(0.,normalize(l).z),3.4))/(.41+l2);
       flux+=.072*exp(-l2*1.41);
     }
     float bounce=exp(-.24*abs(giPoint.y-2.16))*smoothstep(13.,17.2,porch.y)*(1.-smoothstep(19.,21.,porch.y));
     vec3 paperLight=vec3(1.,.683,.401);
     outgoingLight+=diffuseColor.rgb*paperLight*(min(1.,flux*2.41)+.122*bounce);
     float threshold=1.-smoothstep(.06,.364,abs(porch.y-16.5));
     outgoingLight+=vec3(.067,.049,.031)*threshold*bounce*smoothstep(.53,.99,nn.z);
   }`:''
 const decl=`uniform sampler2D courtHeight,courtImage;
 uniform mat4 courtVP;uniform float rainSeconds,courtFilm,courtLevel;
 float poolSeed(vec2 p){vec3 h=fract(p.xyx*vec3(.1361,.1613,.1131));h+=dot(h,h.yzx+17.33);return fract((h.x+h.y)*h.z);}
 float poolGrain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(poolSeed(i),poolSeed(i+vec2(1,0)),f.x),mix(poolSeed(i+vec2(0,1)),poolSeed(i+1.),f.x),f.y);}
 `
 let rain=false,last=new T.Vector3(900,900,900),lastD=new T.Vector3(),d=new T.Vector3(),alt=0
 const plane={n:new T.Vector3(0,1,0),t:-.05,water:true}
 return {
  time:u.rainSeconds,
  inject(shader,material){
   const k=material.name
   if(!sheets.has(k)&&k!=='brick'&&k!=='terrain')return
   Object.assign(shader.uniforms,u)
   shader.fragmentShader=decl+shader.fragmentShader.replace('#include <opaque_fragment>',(sheets.has(k)?wet(k):'')+lamps+'\n#include <opaque_fragment>')
  },
  set(v){rain=v;last.set(900,900,900)},
  refresh(){last.set(900,900,900)},
  update(c){
   const p=c.position
   if(!rain||p.y>18||p.y<.41){u.courtFilm.value=0;u.courtImage.value=dry;return}
   R.getDrawingBufferSize(dim)
   const sc=Math.min(low?.57:.86,(low?792:1744)/Math.max(dim.x,dim.y))
   const w=Math.ceil(dim.x*sc),h=Math.ceil(dim.y*sc)
   c.getWorldDirection(d)
   const height=site==='dm'?(p.x>49&&p.x<65&&p.z>82&&p.z<106&&p.y>3.2?2.066:p.z<47&&p.z> -12&&p.x>15&&p.x<59&&p.y>2.38?1.12:.067):.047
   if(height===alt&&last.distanceToSquared(p)<.003&&lastD.dot(d)>.999&&rt.width===w&&rt.height===h&&u.courtFilm.value)return
   alt=height;plane.t=-height
   u.courtLevel.value=height;u.courtFilm.value=0;u.courtImage.value=dry
   if(!mirrorCamera(c,mirror,plane,vp))return
   last.copy(p);lastD.copy(d)
   const saved=R.getRenderTarget()
   rt.setSize(w,h)
   try{R.setRenderTarget(rt);R.render(scene,mirror)}finally{R.setRenderTarget(saved)}
   u.courtImage.value=rt.texture;u.courtFilm.value=1
  },
  dispose(){rt.dispose();dry.dispose();ground.dispose()}
 }
}
