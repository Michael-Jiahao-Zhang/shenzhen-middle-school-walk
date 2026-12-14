// World-space contact occlusion on the receiver itself, after the wet layer.
// All half-extents and distances are in metres. No extra quads across slat gaps.
// Anchors come from furniture.js, streetlife.js and dongmen.js.
const tools=`
vec2 inFrame(vec2 p,float a){
 float c=cos(a),s=sin(a);
 return mat2(c,s,-s,c)*p;
}
float bearingEdge(vec2 p,vec2 halfSize,float r){
 vec2 q=abs(p)-halfSize+r;
 return max(0.,length(max(q,0.))+min(0.,max(q.x,q.y))-r);
}
float tightShade(float d,float w){
 float t=max(d,0.)/w;
 return .82*exp2(-t*t)+.18*exp2(-.24*t*t);
}
float bearingShade(float d,float w){
 float t=max(0.,d)/w;
 return .57*exp2(-t*t)+.43*exp2(-.086*t*t);
}
`
const seating=`
 if(abs(giPoint.y-.507)<.005){
   bool right=giPoint.x>0.;
   bool rear=giPoint.z>72.;
   vec2 origin=right?vec2(14.3,36.):(rear?vec2(-14.3,105.):vec2(-11.25,-48.));
   vec2 p=inFrame(giPoint.xz-origin,right?-1.57:1.57);
   if(abs(p.x)<1.1&&abs(p.y)<.24){
    vec2 bag=inFrame(p-vec2(right?-.265:.33,.014),right?-.177:.076);
    vec2 book=inFrame(p-vec2(right?.196:-.15,.014),-.071);
    vec2 bottle=p-vec2(right?.512:-.368,.02);
    float w=length(bottle)-.0398;
    float shade=.84*bearingShade(w,.009)+.14*bearingShade(w,.033);
    float b=bearingEdge(book,vec2(.1335,.095),.0016);
    shade=max(shade,.82*bearingShade(b,.006)+.145*bearingShade(b,.018));
    vec2 topBook=inFrame(p-vec2(right?.214:-.132,.025),.21);
    shade=max(shade,.39*bearingShade(bearingEdge(topBook,vec2(.1335,.095),.004),.015));
    if(right||!rear){
      float r=bearingEdge(bag-vec2(0.,.004),vec2(.151,.092),.031);
      shade=max(shade,.62*tightShade(r,.011)+.12*tightShade(r,.026));
      shade=max(shade,.235*tightShade(bearingEdge(bag-vec2(.0,.094),vec2(.126,.032),.028),.018));
    }
    support=shade;
   }
 }
`
const bicycles=`
 if(abs(giPoint.y-.153)<.002){
  vec2 p=inFrame(giPoint.xz-vec2(33.4,110.3),-.04);
  if(abs(p.y-17.68)<1.22 && abs(p.x-30.43)<10.8){
    float first=p.x<30.?20.94:37.4;
    float x=p.x-first;
    float dx=x-.84*clamp(floor(x/.84+.5),0.,3.);
    float plate=length(vec2(dx,abs(p.y-17.735)-.345))-.075;
    support=.815*bearingShade(plate,.019);
    const vec3 frames[6]=vec3[6](
     vec3(21.164,17.649942,1.690728),vec3(22.844,17.527954,1.545394),vec3(23.684,17.654273,1.692106),
     vec3(37.624,17.562179,1.458665),vec3(39.304,17.579570,1.599707),vec3(40.144,17.647006,1.503574));
    for(int j=0;j<6;j++){
     vec3 f=frames[j];
     if(abs(p.x-f.x)>.61)continue;
     vec2 local=inFrame(p-f.xy,f.z);
     vec2 tyre=vec2(abs(local.x)-.54,local.y);
     float throat=length(tyre/vec2(.069,.019));
     float rubber=.66*exp2(-throat*throat)+.32*exp2(-dot(tyre*vec2(6.,13.),tyre*vec2(6.,13.)));
     float shoe=bearingEdge(local-vec2(-.281,.229),vec2(.029,.014),.003);
     float body=length(local*vec2(1.64,4.5));
     support=max(support,max(rubber,.89*bearingShade(shoe,.013))+.125*exp2(-body*body));
    }
  }
 }
`
const gateway=`
 if(abs(giPoint.y-.071)<.002){
   vec2 p=inFrame(giPoint.xz-vec2(33.4,110.3),-.04);
   float x=abs(p.x)-3.22;
   float post=length(vec2(x-1.14*clamp(floor(x/1.14+.5),0.,2.),p.y-3.6));
   float pillar=length(vec2(p.x-4.48,abs(p.y)-1.86));
   float boxFoot=bearingEdge(p-vec2(8.2,1.65),vec2(2.4,.515),.012);
   float gate=bearingEdge(vec2(abs(p.x)-3.04,p.y-1.35),vec2(.15,.235),.012);
   support=max(.60*tightShade(post-.159,.015),.81*bearingShade(pillar-.31,.058));
   support=max(support,.69*bearingShade(min(boxFoot,gate),.053));
 }
`
const hall=`
 if(abs(giPoint.y-2.0655)<.004){
   vec2 p=inFrame(giPoint.xz-vec2(74.18,84.15),-1.61479633);
   float dx=min(abs(p.x-3.52),min(abs(p.x-10.91),abs(p.x-18.16)));
   float edge=length(vec2(dx,p.y-18.45))-.62;
   float entry=abs(p.y-16.45);
   support=.49*tightShade(edge,.032)+.048*tightShade(edge,.104);
   if(abs(p.x-10.74)<8.17)support=max(support,.64*bearingShade(entry,.064));
 }
 if(abs(giPoint.y-1.12)<.003){
   vec2 p=inFrame(giPoint.xz-vec2(37.1,39.6),-.048);
   support=.76*bearingShade(bearingEdge(p,vec2(2.28,1.45),.021),.049);
 }
`
export function contactDetail(shader,kind,site){
 const code=site==='ng'?(kind==='wood'?seating:null):({stone:gateway,plaza:bicycles,walk:hall})[kind]
 if(!code)return
 shader.fragmentShader=tools+shader.fragmentShader.replace('#include <opaque_fragment>',`
 if(giN.y>.66&&length(vViewPosition)<42.){
  float support=0.;
  ${code}
  outgoingLight*=1.-min(.958,support)*smoothstep(.66,.96,giN.y)*(1.-smoothstep(19.,42.,length(vViewPosition)));
 }
 #include <opaque_fragment>`)
}
