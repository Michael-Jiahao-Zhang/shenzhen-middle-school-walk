import * as T from 'three'
// Find actual quad bounds after mesh batching. Box faces and standalone panes
// use two indexed triangles with four shared vertices. Arches keep plain glass.
export function surveyPanes(geometry){
 const p=geometry.attributes.position,n=geometry.attributes.normal,ix=geometry.index.array
 const arr=new Float32Array(4*p.count),marks=new Float32Array(p.count*2)
 for(let i=0;i+5<ix.length;i+=3){
   let a=ix[i],u=n.getX(a),v=n.getZ(a)
   if(Math.abs(n.getY(a))>.01)continue
   let ids=new Set(ix.subarray(i,i+6))
   if(ids.size!==4)continue
   let x0=1e4,x1=-1e4,y0=1e4,y1=-1e4,bad=false
   const X=j=>p.getX(j)*v-p.getZ(j)*u
   for(let j of ids){
    let x=X(j),y=p.getY(j)
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
    if(u*n.getX(j)+v*n.getZ(j)<.999)bad=true
   }
   const w=x1-x0,h=y1-y0
   if(bad||w<.49||h<.62||y0<.02||h>7.6)continue
   for(let j of ids)if(Math.min(Math.abs(X(j)-x0),Math.abs(X(j)-x1))>.015)bad=true
   if(bad)continue
   let bays=Math.max(1,Math.round(w/3.85))
   for(let j of ids)arr.set([(X(j)-x0)*bays/w,(p.getY(j)-y0)/h,w/bays,h],j*4)
   // Store the exact bay key at vertices. Hashing a projected position in the
   // fragment stage produced occasional hue changes near a cell boundary.
   const off=p.getX(a)*u+p.getZ(a)*v
   const codeX=Math.round(x0*12+off*7+u*953)%127,codeY=Math.round(y0*11+off*5+v*29)%117
   for(let j of ids)marks.set([codeX,codeY],j*2)
   i+=3
 }
 geometry.setAttribute('roomOrigin',new T.BufferAttribute(marks,2))
 geometry.setAttribute('screenDim',new T.BufferAttribute(arr,4))
}
export function screenSource(shader){
 shader.vertexShader='attribute vec2 roomOrigin; attribute vec4 screenDim;varying vec4 bay; varying vec2 roomCode;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbay=screenDim;roomCode=roomOrigin;')
 shader.fragmentShader='varying vec4 bay; varying vec2 roomCode;\n'+shader.fragmentShader
}
export const screens=`
 // Adjacent panes receive a coherent room. Daylight and the evening volume
 // control separate interior transmittance and the reflected street image.
 if(bay.z>.4&&!(arts||science||dining)){
   vec2 dim=bay.zw;
   vec2 p=vec2(fract(bay.x),bay.y);
   vec2 key=floor(roomCode+.5)+floor(bay.x)*vec2(5.,-11.);
   float k=filmHash(key),f=filmHash(key+vec2(82.,31.)),g=filmHash(key+vec2(14.,92.));
   float split=filmHash(key+17.);
   float dusk=1.-smoothstep(.307,.398,giScale);
   float lit=smoothstep(.545,.815,k+.186*dusk);
   vec2 dv=vec2(dot(stepIn,vec3(face.z,0.,-face.x)),stepIn.y)/max(ndv,.145);
   vec2 q=clamp(p+dv*(.135+.085*g)/dim,.001,.999);
   float width=clamp(aa*1.36,.001,.113);
   float fades=1.-smoothstep(.021,.071,width);
   float exposed=(.56+.44*smoothstep(1.91,4.27,pos.y))*(1.-smoothstep(100.,185.,sightRange));
   float depth=(1.-smoothstep(47.,96.,sightRange))*smoothstep(.34,1.44,pos.y);
   float edge=min(min(p.x,1.-p.x)*dim.x,min(p.y,1.-p.y)*dim.y);
   float reveal=smoothstep(-.009,.158,edge);
   vec3 tintLight=mix(vec3(1.,.738,.417),vec3(.818,.923,1.),smoothstep(.26,.81,g));
   vec3 room=mix(vec3(.027,.033,.042),vec3(.059,.063,.061),split);
   room+=tintLight*lit*(.062+.065*dusk);
   if(sightRange<96. && dim.x>.8 && dim.y>.94){
     vec2 halfroom=vec2(max(1.75,.5*dim.x+.24),max(1.72,.5*dim.y+.30));
     vec2 ro=(p-.5)*dim+vec2(0.,.134);
     vec2 side=(halfroom-sign(dv)*ro)/max(abs(dv),vec2(.001));
     float rear=3.84+k*2.63;
     float z=min(min(side.x,side.y),rear);
     vec2 hit=ro+dv*z;
     float fw=clamp(width*(1.+.149*z),.004,.141);
     vec3 daylight=mix(vec3(.68,.83,1.),vec3(1.,.683,.404),dusk);
     vec3 lining=room;
     if(side.y<min(side.x,rear)){
       vec2 grid=abs(mod(vec2(hit.x,z)+.306,.612)-.306);
       if(dv.y>0.){
         float gap=smoothstep(.294-fw,.312+fw,max(grid.x,grid.y));
         float lane=abs(mod(z+.21,2.448)-1.224);
         float widen=abs(abs(hit.x)-.812);
         float lamp=foyerMark(vec2(widen,lane),vec2(.414,.087),fw);
         float aura=exp(-3.4*length(vec2(lane,widen*.46)));
         room=lining*(.75-.099*gap)+daylight*(.061*exp(-.86*z));
         room+=tintLight*(.49+.373*dusk)*lit*(lamp+.21*aura);
       }else{
         float trace=exp(-1.19*z);
         room=lining*.38+daylight*trace*.112*(.25+.75*smoothstep(.01,.35,halfroom.x-abs(hit.x)));
       }
     }else{
       bool back=side.x>rear;
       float u=back?hit.x+(g-.5)*.75:z-2.155;
       vec2 panel=vec2(u,hit.y-.08);
       float board=foyerMark(panel,vec2(1.305,.647),fw);
       float inner=foyerMark(panel,vec2(1.255,.59),fw);
       float poster=foyerMark(vec2(u+1.36,hit.y),vec2(.465,.625),fw);
       room=lining*(.831+(back?.17:.0))+daylight*.137*exp(-1.38*z);
       if(f>.47){
         room=mix(room,vec3(.212,.188,.14)*(.39+.62*lit),board);
         room=mix(room,vec3(.011,.032,.026),inner);
         float rail=foyerMark(panel+vec2(0.,.638),vec2(1.256,.028),fw);
         room+=vec3(.137)*rail;
       }else{
         float panelEdge=abs(mod(u+.28,.56)-.28);
         float wood=1.-smoothstep(.014-fw,.023+fw,panelEdge);
         room=mix(room,vec3(.115,.067,.039)*(.62+.677*lit)*(1.-.44*wood),board);
         room=mix(room,vec3(.185,.203,.191)*(.646+.32*lit),poster*.6);
       }
       room*=.503+.497*smoothstep(.02,.624,halfroom.y-abs(hit.y));
     }
     // The foreground furnishings have their own depth. The cut-off follows
     // the room walls, so oblique views do not project into the adjacent bay.
     if(sightRange<52.){
       vec3 origin=vec3(ro,0.),inv=vec3(1./(dv+mix(vec2(-.00001),vec2(.00001),step(vec2(0.),dv))),1.);
       vec4 layer=vec4(room,z);
       float deskY=.766-halfroom.y;
       float deskZ=1.34+.854*split;
       vec3 top=vec3(.163,.114,.074)*(.761+lit*.61);
       foyerSolid(origin,inv,vec3(.0,deskY,deskZ),vec3(halfroom.x*.83,.037,.361),top,layer);
       for(int j=0;j<2;j++){
         float seat=(float(j)-.5)*1.348+(g-.5)*.317;
         foyerSolid(origin,inv,vec3(seat,deskY+.032,deskZ-.536),vec3(.217,.151,.036),vec3(.034,.052,.056),layer);
         foyerSolid(origin,inv,vec3(seat,deskY-.411,deskZ),vec3(.031,.405,.228),vec3(.023,.025,.028),layer);
       }
       if(k>.47){
         vec3 stand=vec3((g-.5)*1.36,deskY+.278,deskZ);
         foyerSolid(origin,inv,stand,vec3(.323,.211,.047),vec3(.026,.031,.034),layer);
         foyerSolid(origin,inv,stand-vec3(0.,.204,0.),vec3(.027,.071,.026),vec3(.047),layer);
       }
       room=mix(layer.rgb,room,smoothstep(34.,52.,sightRange));
     }
   }
   // Folded cotton panels and roller shades have different edge, hem and
   // shadow profiles. Their positions are fixed to the building frame.
   float coverage=.035+.437*g*g;
   float hem=.093+.803*split;
   float l=coverage*(.43+1.165*f),r=coverage*(.141+1.04*k);
   float drawn=min(q.x-l,1.-r-q.x);
   float panel=max(1.-smoothstep(-width,width,drawn*dim.x),.0);
   float screen=smoothstep(-width,width,(q.y-hem)*dim.y);
   float roller=step(.561,f);
   float mask=mix(panel,screen,roller)*smoothstep(.06,.234,k);
   float linear=q.x*dim.x;
   float folds=linear*(23.5+4.7*f)+1.21*sin(linear*3.12)+.272*q.y+1.23*k;
   float muslin=.712+.311*sin(folds)+.054*cos(folds*1.92);
   float fine=1.-smoothstep(.007,.032,width);
   float blind=.824+.13*cos(q.y*dim.y*107.)*fine;
   float tape=1.-smoothstep(.014-width,.018+width,abs((q.y-hem)*dim.y));
   float weave=mix(muslin,blind-.45*tape,roller);
   vec3 fabric=mix(vec3(.11,.172,.169),vec3(.316,.268,.195),g);
   fabric*=mix(.831,weave,fades)*(.591+.52*k)*(.54+.46*reveal);
   vec3 opening=mix(room,fabric,mask*.94);
   opening*=.76+.24*reveal;
   inside=mix(inside,opening,(.36+.44*depth)*exposed);
   fres*=mix(1.,(.491+.43*f)*(1.-.596*mask),exposed*(1.-.65*fresnel));
   seen*=mix(vec3(1.),mix(vec3(.914,.968,.904),vec3(1.,.974,1.026),k),exposed);
 }
`
// Exterior-only parallax interiors. Evaluate in the building's continuous
// tangent frame, not per window, so crossing a mullion does not reset depth.
export const lobbyFunctions=`
float foyerMark(vec2 q,vec2 h,float a){
 vec2 t=abs(q)-h;
 return 1.-smoothstep(-a,a,max(t.x,t.y));
}
// Front-to-back slab intersections for furniture, in metres behind
// the glass. The alpha stores the nearest depth so solids overlap correctly.
void foyerSolid(vec3 ro,vec3 rdInv,vec3 core,vec3 halfSize,vec3 hue,inout vec4 layer){
 vec3 mid=(core-ro)*rdInv;
 vec3 radius=abs(rdInv)*halfSize;
 vec3 front=mid-radius,back=mid+radius;
 float z=max(front.z,max(front.x,front.y));
 if(z>=layer.w||z>=min(back.z,min(back.x,back.y)))return;
 float faceLight=front.y>front.x&&front.y>front.z?(rdInv.y<.0?1.19:.37):(front.x>front.z?.62:.85);
 layer=vec4(hue*faceLight,z);
}
vec3 foyerRoom(vec2 p,vec2 slope,float halfWidth,float H,float Z,
               bool dining,bool arts,float aa){
 // Intersection with the side walls, ceiling, floor or back wall.
 vec2 s=sign(slope);
 vec2 reach=(vec2(halfWidth,H*.5)-s*(p-vec2(0.,H*.5)))/max(abs(slope),vec2(.0001));
 float d=max(.01,min(Z,min(reach.x,reach.y)));
 vec3 q=vec3(p+slope*d,d);
 float fw=clamp(aa*(1.+d*.26),.006,.083);
 float sideDist=halfWidth-abs(q.x);
 vec3 warm=arts?vec3(1.,.624,.338):vec3(1.,.778,.47);
 vec3 tone=arts?vec3(.103,.043,.024):vec3(.097,.088,.071);
 vec3 col;
 vec2 lum=abs(mod(q.xz+vec2(.0,.1),vec2(2.96,2.5))-vec2(1.48,1.25));
 if(reach.y<Z&&reach.y<reach.x){
   vec2 tile=abs(fract(q.xz/.86)-.5)*.86;
   float gap=smoothstep(.422-fw*.5,.425+fw*.5,max(tile.x,tile.y));
   if(slope.y>0.){
    float strip=foyerMark(lum,dining?vec2(.65,.081):vec2(.22,.158),fw);
    float halo=exp(-3.6*length(lum*vec2(dining?.56:1.,1.)));
    float reveal=exp(-12.*min(sideDist,Z-d));
    col=tone*(.43+.35*halo-.055*gap)+warm*(.68*strip+.16*halo+.16*reveal);
   }else{
    float glaze=exp(-1.52*length(lum*vec2(.76,2.2)));
    float mat=foyerMark(vec2(q.x,q.z-.91),vec2(arts?5.3:2.68,.72),fw);
    col=(.044+.068*exp(-.44*d))*vec3(.83,.91,.99)*(1.-gap*.105)+warm*glaze*.079;
    if(!dining){
     // Soft shadows from the reception counter and the bench opposite it.
     vec2 off=abs(vec2(q.x-(arts?3.21:-3.92),q.z-3.55))-vec2(2.32,.49);
     float baseAO=exp(-3.15*length(max(vec2(.0),off)));
     vec2 bench=abs(vec2(q.x-(arts?-3.42:3.97),q.z-4.71))-vec2(1.726,.54);
     float seatAO=exp(-3.78*length(max(vec2(.0),bench)));
     col*=1.-.58*baseAO-.52*seatAO;
     col*=1.-.55*mat;
     col*=1.+.14*mat*max(.0,1.-fw*44.)*sin(q.z*152.);
     col+=warm*exp(-5.21*abs(off.y))*.034*baseAO;
   }else{
     col+=warm*exp(-.57*length(lum*vec2(.73,1.92)))*.042;
   }
    col*=smoothstep(-.14,.74,sideDist)*smoothstep(-.31,.80,Z-d);
   }
 }else{
   bool side=reach.x<Z;
   float u=side?q.z:q.x;
   vec2 uv=vec2(u,q.y);
   float module=mod(u+1.83,3.66)-1.83;
   float ceiling=exp(-abs(H-q.y)*2.6);
   float wallLamp=exp(-.73*abs(module)-.39*abs(q.y-2.73));
   float pilaster=1.-smoothstep(.069-fw,.07+fw,abs(module));
   float door=foyerMark(vec2(abs(module)-.84,q.y-1.38),vec2(.69,1.38),fw);
   float through=foyerMark(vec2(abs(module)-.84,q.y-1.52),vec2(.596,1.08),fw);
   float ridge=foyerMark(vec2(module,q.y-2.92),vec2(1.49,.021),fw);
   float wood=.52+.24*sin(uv.x*37.)*max(0.,1.-fw*13.);
   col=tone*(.47+.36*wood+.62*wallLamp)*(1.-.68*door-.45*pilaster);
   col+=warm*(.094*ceiling+.087*ridge+.036*wallLamp);
   col+=vec3(.033,.044,.048)*through;
   // A timber jamb, a low kick plate and a recessed warm slot above the door.
   float jamb=foyerMark(vec2(abs(module)-1.52,q.y-1.38),vec2(.024,1.39),fw);
   float kick=foyerMark(vec2(abs(module)-.84,q.y-.13),vec2(.61,.096),fw);
   float handle=foyerMark(vec2(abs(module)-.28,q.y-1.14),vec2(.024,.231),fw);
   float line=foyerMark(vec2(module,q.y-3.28),vec2(.974,.039),fw);
   col+=warm*(.093*kick+.168*jamb+.377*handle+.377*line+.069*wallLamp);
   col+=warm*.147*exp(-6.8*abs(q.y-3.28)-1.47*abs(module));
   col*=smoothstep(-.16,.39,q.y);
 }
 // A second row of vertical elements projects in front of the rear wall.
 vec2 pillar=p+slope*(Z*.64);
 float gate=1.-smoothstep(Z*.64-.03,Z*.64+.03,d);
 float r=abs(mod(pillar.x+2.945,5.89)-2.945);
 float post=1.-smoothstep(.19-fw,.19+fw,r);
 col=mix(col,tone*(.42+.68*smoothstep(.09,.22,r)),gate*post);
 if(post*gate>.5)d=min(d,Z*.64);
 // Thin pendants in the canteen and the foyer. Separate depths from the ceiling.
 vec2 lamp=p+slope*2.74;
 vec2 dp=vec2(mod(lamp.x+1.48,2.96)-1.48,lamp.y-H+.83);
 float valid=step(2.74,d);
 float cable=foyerMark(dp-vec2(0.,.44),vec2(.009,.36),fw);
 float shade=foyerMark(dp,vec2(dining?.46:.245,.076),fw);
 float lightEdge=foyerMark(dp+vec2(0.,.078),vec2(dining?.44:.231,.035),fw);
 col=mix(col,vec3(.022,.019,.017),valid*min(1.,cable+shade));
 col+=valid*warm*(lightEdge*.68+.092*exp(-3.*length(dp*vec2(.64,1.))));
 vec3 eyePlane=vec3(p,0.);
 vec3 invDir=vec3(1./(slope+mix(vec2(-.00001),vec2(.00001),step(vec2(0.),slope))),1.);
 vec4 layer=vec4(col,d);
 if(dining){
   for(int i=0;i<2;i++){
    float row=2.23+float(i)*2.76;
    vec2 a=p+slope*row;
    float x=floor((a.x+1.491)/2.982)*2.982;
    if(abs(x)>23.)continue;
    float k=filmHash(vec2(x,row));
    vec3 timber=mix(vec3(.113,.078,.043),vec3(.207,.155,.093),k);
    foyerSolid(eyePlane,invDir,vec3(x,.756,row),vec3(.975,.037,.478),timber,layer);
    float seating=filmHash(vec2(row+1.143,x+3.13));
    if(k>.49){
      float cup=x+(seating-.5)*1.217;
      foyerSolid(eyePlane,invDir,vec3(cup,.88,row-.132),vec3(.039,.087,.039),vec3(.303,.316,.281),layer);
      foyerSolid(eyePlane,invDir,vec3(cup,.977,row-.132),vec3(.04,.013,.04),vec3(.037,.041,.047),layer);
    }else if(k<.218){
      foyerSolid(eyePlane,invDir,vec3(x-.276,.802,row+.022),vec3(.246,.011,.166),vec3(.216,.151,.068),layer);
      foyerSolid(eyePlane,invDir,vec3(x-.276,.838,row+.022),vec3(.101,.024,.091),vec3(.394,.382,.371),layer);
    }
    for(int j=-1;j<=1;j+=2){
     float side=float(j);
     vec3 strut=vec3(.021,.023,.025);
     foyerSolid(eyePlane,invDir,vec3(x+side*.772,.375,row),vec3(.036,.375,.327),strut,layer);
     float pull=filmHash(vec2(side+seating,x*.751+row));
     if(pull<.105)continue;
     float seat=x+side*(.329+.278*pull);
     float pos=row-.389-.421*pull;
     vec3 hue=mix(vec3(.048,.063,.051),timber,k);
     hue=mix(hue,vec3(.046,.106,.101),smoothstep(.45,.74,seating));
     float lip=.01+.074*seating;
     foyerSolid(eyePlane,invDir,vec3(seat,.697+lip,pos-.186),vec3(.217,.11,.024),hue,layer);
     for(int q0=0;q0<2;q0++)foyerSolid(eyePlane,invDir,vec3(seat-.168+.336*float(q0),.554+lip,pos-.186),vec3(.017,.124,.018),strut,layer);
     foyerSolid(eyePlane,invDir,vec3(seat,.445,pos),vec3(.217,.031,.216),hue,layer);
     foyerSolid(eyePlane,invDir,vec3(seat-.17,.223,pos-.152),vec3(.019,.223,.019),strut,layer);
     foyerSolid(eyePlane,invDir,vec3(seat+.17,.223,pos-.152),vec3(.019,.223,.019),strut,layer);
    }
   }
   float floorRow=abs(mod(q.z-.85,2.76)-1.38);
   if(q.y<.001)layer.rgb*=.68+.32*smoothstep(.4,1.31,floorRow);
 }else{
   float off=arts?3.21:-3.92;
   foyerSolid(eyePlane,invDir,vec3(off,.47,3.55),vec3(2.337,.475,.491),vec3(.164,.083,.035),layer);
   if(layer.w<d){
    vec2 desk=p+slope*layer.w-vec2(off,.49);
    layer.rgb*=.837+.163*cos(desk.x*57.)*max(0.,1.-fw*13.);
    float slot=exp(-15.*abs(desk.y-.366));
    float lowLine=exp(-24.*abs(desk.y+.392));
    layer.rgb+=warm*(.132*slot+.283*lowLine);
    layer.rgb*=.46+.54*smoothstep(-.5,-.302,desk.y);
    float badge=foyerMark(desk-vec2(-.19,.077),vec2(.635,.159),fw);
    float accent=abs(length(desk-vec2(-.626,.077))-.099);
    layer.rgb=mix(layer.rgb,vec3(.072,.027,.014),badge);
    layer.rgb+=warm*.39*(1.-smoothstep(.012,.031+fw,accent));
    float ridges=foyerMark(desk-vec2(.002,.077),vec2(.327,.067),fw);
    layer.rgb+=warm*.24*ridges*(.6+.4*sin(desk.x*111.));
   }
   foyerSolid(eyePlane,invDir,vec3(off,.971,3.55),vec3(2.412,.041,.563),vec3(.177,.165,.151),layer);
   foyerSolid(eyePlane,invDir,vec3(off+.75,1.174,3.49),vec3(.026,.17,.026),vec3(.012,.017,.014),layer);
   foyerSolid(eyePlane,invDir,vec3(off+.75,1.351,3.49),vec3(.292,.167,.034),vec3(.019,.024,.028),layer);
   // Brass desk lamp, folded display stand and a waiting bench. These
   // intersections use the exact same depth test as the rest of the foyer.
   vec3 brass=vec3(.287,.188,.078);
   foyerSolid(eyePlane,invDir,vec3(off-1.31,1.036,3.33),vec3(.133,.024,.094),brass,layer);
   foyerSolid(eyePlane,invDir,vec3(off-1.31,1.272,3.33),vec3(.014,.221,.014),brass,layer);
   foyerSolid(eyePlane,invDir,vec3(off-1.31,1.545,3.33),vec3(.16,.106,.137),warm*.861,layer);
   foyerSolid(eyePlane,invDir,vec3(off-.74,1.101,3.21),vec3(.144,.089,.015),vec3(.272,.251,.21),layer);
   float bx=arts?-3.42:3.97;
   vec3 velour=arts?vec3(.142,.033,.028):vec3(.036,.092,.096);
   foyerSolid(eyePlane,invDir,vec3(bx,.269,4.788),vec3(1.601,.218,.348),vec3(.035,.025,.021),layer);
   for(int i=0;i<3;i++){
    float sx=bx+(float(i)-1.)*1.079;
    foyerSolid(eyePlane,invDir,vec3(sx,.449,4.67),vec3(.531,.083,.476),velour,layer);
    foyerSolid(eyePlane,invDir,vec3(sx,.713,5.017),vec3(.531,.28,.115),velour,layer);
   }
   // Two tall illuminated exhibition cases on independent plinths. Prints
   // are original graphic motifs, scaled in metres and filtered at distance.
   for(int i=0;i<2;i++){
     float side=i==0?-1.:1.;
     float px=side*(arts?5.64:4.73),pz=arts?2.251:2.689;
     foyerSolid(eyePlane,invDir,vec3(px,.062,pz),vec3(.469,.061,.26),vec3(.062,.057,.041),layer);
     foyerSolid(eyePlane,invDir,vec3(px,.289,pz),vec3(.057,.243,.059),brass,layer);
     foyerSolid(eyePlane,invDir,vec3(px,1.327,pz+.034),vec3(.582,.909,.063),vec3(.029,.025,.023),layer);
     float pd=pz-.030;
     if(pd<layer.w){
       vec2 u=p+slope*pd-vec2(px,1.327);
       float edge=foyerMark(u,vec2(.546,.861),fw);
       vec3 ink=arts?vec3(.271,.055,.029):vec3(.012,.121,.137);
       vec3 paper=vec3(.46,.331,.16);
       float disc=1.-smoothstep(.28-fw,.28+fw,length(u-vec2(.181*side,.38)));
       float motif=foyerMark(u-vec2(.0,.106),vec2(.479,.423),fw);
       float curve=arts?length(u-vec2(-.572,.228))*28.:
           (u.y+.79*u.x*side+.12*sin(7.43*u.x))*21.;
       float rhythm=smoothstep(.14,.58,cos(curve));
       float lines=foyerMark(u+vec2(.14,.552),vec2(.301,.068),fw);
       vec3 art=mix(ink,paper,clamp(.85*disc+motif*rhythm*.81+.57*lines,0.,1.));
       if(i==1){
         // A second print uses a stepped skyline with a gilt sun and a cool
         // reflected silhouette. Keep its coordinates attached to the case.
         vec3 navy=arts?vec3(.018,.057,.091):vec3(.108,.031,.019);
         float b=floor((u.x+.48)*8.1);
         float top=.24+.172*sin(b*2.49)+.061*cos(b*1.148);
         float lod=1.-smoothstep(.021,.077,fw);
         float slot=1.-smoothstep(.047-fw,.052+fw,abs(mod(u.x,.123)-.0615));
         float skyline=1.-smoothstep(top-fw,top+fw,abs(u.y+.035));
         float gild=1.-smoothstep(.177-fw,.177+fw,length(u-vec2(-.122,.362)));
         float rules=foyerMark(u-vec2(.0,-.575),vec2(.402,.016),fw);
         float waves=.61+.29*lod*sin(85.*u.y+sin(28.*u.x));
         art=mix(navy,vec3(.63,.341,.128),gild);
         art=mix(art,paper,skyline*mix(.88,slot,lod)*(u.y<-.035?waves:.88));
         art=mix(art,paper,rules*.68);
       }
       layer.rgb=mix(layer.rgb,art*(1.+.35*u.y),edge);
       if(edge>.99)layer.w=pd;
     }
   }
 }
 col=layer.rgb;
 return col;
}
`
export const lobby=`
 vec3 stepIn=normalize(pos-cameraPosition);
 vec3 artCoord=pos-vec3(74.18,0.,84.15);
 vec3 artX=vec3(-.0439858,0.,.9990322);
 vec3 artZ=vec3(-.9990322,0.,-.0439858);
 vec2 artXY=vec2(dot(artCoord,artX)-10.74,pos.y-2.0655);
 bool arts=abs(dot(artCoord,artZ)-16.3845)<.083&&abs(artXY.x)<8.17&&artXY.y<4.84&&artXY.y>-.07;
 bool science=abs(pos.z+91.757)<.028&&abs(pos.x)<7.17&&pos.y<4.91;
 bool dining=abs(abs(pos.z+18.7)-11.946)<.042&&abs(pos.x-130.9)<24.1&&pos.y<16.1;
 float sightRange=length(vViewPosition);
 float aa=clamp(.44*length(fwidth(sheet)),.001,.057);
 if((arts||science||dining)&&sightRange<85.){
   float available=1.-smoothstep(41.,85.,sightRange);
   vec2 uv=arts?artXY:(dining?vec2((pos.x-130.9)*sign(pos.z+18.7),mod(pos.y,5.29)-.083):vec2(pos.x,pos.y-.138));
   vec2 rate=vec2(dot(stepIn,vec3(face.z,0.,-face.x)),stepIn.y)/max(.076,ndv);
   float steel=arts?1.358333:(science?1.165:1.491);
   float edgeX=abs(mod(uv.x+.5*steel,steel)-.5*steel);
   float film=1.-smoothstep(.04,.169,edgeX);
   vec3 room=foyerRoom(uv,rate,dining?24.2:(arts?8.17:7.26),dining?4.37:4.86,dining?8.92:6.18,dining,arts,aa);
   float border=1.-smoothstep(.03,.235,uv.y);
   float dustBand=(.153+.64*film+.446*border)*(.47+.53*spots);
   float hand=abs(edgeX-(arts?.171:.158));
   float marks=exp(-32.*hand-2.86*abs(uv.y-1.22))*smoothstep(.35,.72,filmNoise(uv*53.12));
   float speck=filmNoise(uv*vec2(68.,112.));
   float droplet=smoothstep(.77,.937,speck)*(1.-smoothstep(.004,.026,aa));
   float grime=clamp(.127*dustBand+.038*marks+.077*droplet,.0,.31);
   vec3 filmColor=vec3(.136,.13,.116);
   room*=.99-.34*film-.28*border;
   room+=filmColor*grime;
   inside=mix(inside,room*vec3(.844,.927,1.),available*(science?.758:(dining?.699:.996)));
   fres=mix(fres,mix(dining?.278:(arts?.079:.229),.856,pow(1.-ndv,3.08))*(1.-grime*.7),available);
   if(arts){
     float upper=smoothstep(1.57,3.98,uv.y);
     float directView=smoothstep(.16,.72,ndv)*available;
     fres*=1.-available*(.133+.306*upper)*smoothstep(.08,.37,ndv);
     float intensity=dot(seen,vec3(.2126,.7152,.0722));
     seen/=1.+directView*intensity*(.69+.91*upper);
   }
   // Etched twin stripes and etched dots follow the door leaves, not the screen.
   float y=uv.y-(dining?1.25:1.20);
   float band=1.-smoothstep(.022-aa,.023+aa,abs(y));
   float pin=1.-smoothstep(.004-aa,.005+aa,abs(y+.037));
   float spots2=1.-smoothstep(.008-aa,.011+aa,length(vec2(mod(uv.x+.032,.064)-.032,y-.049)));
   float frit=clamp(band*.56+pin*.47+spots2*.54,0.,1.)*available*(1.-smoothstep(.016,.036,aa));
   frit*=smoothstep(.04,.103,edgeX)*(dining?.21:.862);
   inside=mix(inside,vec3(.33,.344,.319),frit);
   fres*=1.-frit*.72;
 }
`
