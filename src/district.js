// Dress the merged Luohu mesh in its original coordinate system. Every face in
// skyline.js is four indexed vertices ordered bottom-left, top-left, top-right,
// bottom-right. Its atlas carries an integer number of floors and window bays.
// All additions are scenic interpretations. No address or shop name is implied.
import * as T from 'three'
export function district(model,ng,low,beds){
 let shell,trim
 model.traverse(o=>{if(o.isMesh&&o.material.name==='cityFaces')shell=o})
 if(!shell)return
 trim=shell.parent.children.find(o=>o.material?.name==='plain')
 const steel=0x485356,stone=0xd5d1c3,dark=0x303941,alloy=0xa3a79f
 const palette=[0x597776,0x97745a,0xa6553c,0x637280,0x805248,0x45645f]
 const xyz=[],rgb=[],idx=[],C=new T.Color(),unit=new T.BoxGeometry()
 const points=unit.attributes.position
 let seed=19
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=q=>q[Math.floor(rand()*q.length)]
 function frame(x,z,c,s){
  // +u follows the façade, +v points out. Sloping boxes accept eave drop.
  return (u,y,v,w,h,d,tone,drop=0)=>{
   const n=xyz.length/3
   C.set(tone)
   for(let i=0;i<points.count;i++){
    const a=u+w*points.getX(i),b=v+d*points.getZ(i),t=points.getY(i)
    xyz.push(x+c*a+s*b,y+h*t-drop*points.getZ(i),z+s*a-c*b)
    const k=(.87+.26*t)*(y<.4?.76:1)
    rgb.push(C.r*k,C.g*k,C.b*k)
   }
   for(let i=0;i<36;i+=3)idx.push(n+unit.index.array[i],n+unit.index.array[i+2],n+unit.index.array[i+1])
  }
 }
 const {position:p,uv}=shell.geometry.attributes
 const wall=[]
 for(let i=0;i<p.count;i+=4){
  const x=p.getX(i),z=p.getZ(i),a=p.getX(i+2),b=p.getZ(i+2)
  let y=p.getY(i),top=p.getY(i+1)
  const w=Math.hypot(a-x,b-z)
  if(w<2.2||Math.hypot(x,z)>(low?320:422))continue
  const bays=Math.round(32*Math.abs(uv.getX(i+2)-uv.getX(i)))
  const levels=Math.round(32*Math.abs(uv.getY(i+2)-uv.getY(i)))
  const tile=Math.floor(uv.getX(i)*4)+4*Math.floor(uv.getY(i)*4)
  const last=wall.at(-1)
  if(last&&last.x===x&&last.z===z&&last.a===a&&last.b===b&&last.top===y){
   last.top=top;last.levels+=levels
  }else wall.push({x,z,a,b,w,y,top,tile,bays,levels})
 }
 let entryCount=0
 for(const side of wall){
  const {x,z,a,b,w,y,top,tile,bays,levels}=side
  const c=(a-x)/w,s=(b-z)/w,B=frame(x,z,c,s),cx=(x+a)/2,cz=(z+b)/2
  const end=!ng&&cx>111&&cx<227&&cz>74&&cz<212
  const close=ng?cx< -138&&cz<50&&cz> -300:cx< -156&&cz> -183&&cz<91||cx>105&&cx<180&&cz>18&&cz<117
  // The south wall opposite the footbridge consists of six five-bay
  // segments. Work in its own UV/level coordinates, preserving the atlas.
  const crossing=!ng&&cx>-191&&cx< -91&&cz>83&&cz<99&&s>.09&&c>.98&&tile===5
  if(!(end||close||crossing)||cx*s-cz*c>12&&!end&&!crossing)continue
  seed=Math.round((x+32)*47919+z*71231)>>>0
  const trim=pick(palette),lip=pick([stone,0xbaafa0,0xb9c1c3,0xc4ad92])
  if(tile===12||tile===13){
   if(w<4||top<2.68)continue
   const shops=Math.max(1,Math.round(w/(4.6+rand()*1.65))),L=w/shops
   const door=Math.floor(rand()*shops),H=Math.min(top-.91,3.01)
   for(let j=0;j<shops;j++){
    const u=L*(j+.5),d=door===j&&end,shut=!d&&rand()<.25
    const r=L-.51,col=rand()<.36?pick(palette):trim
    // Transoms, recessed shop lights, aluminium mullions, security shutters.
    B(u,H*.5,.23,r,H,.19,shut?0x828880:pick([0x4b6266,0x496371,0x566063,0x514d47]))
    B(u,.17,.398,r,.26,.2,steel)
    B(u,H+.26,.525,r+.24,.53,1.02,col)
    B(u,H+.013,1.05,r+.24,.064,.117,stone)
    B(u,H-.43,.39,r,.089,.166,dark)
    for(const f of [-1,1]){
     B(u+f*r*.5,H*.5,.427,.144,H,.75,d?lip:alloy)
     B(u+f*r*.206,H*.5,.362,.063,H,.099,shut?steel:alloy)
    }
    if(shut){
     for(let k=1;k<13;k++)B(u,k*H/13,.341,r-.13,.043,.042,k%4?0x626860:0xa6a698)
    }else{
     B(u,H*.426,.394,.064,H*.852,.094,alloy)
     B(u,H-.23,.343,r-.13,.127,.036,rand()<.42?0xf4d19a:0x8a9289)
     B(u,.087,.67,r+.13,.16,1.29,lip)
     if(end){
      B(u,H+.61,.975,r+.31,.145,1.95,d?lip:col,.143)
      for(const f of [-1,1]){
       B(u+f*r*.414,H+.82,1.216,.057,.061,1.43,steel,.561)
       B(u+.097*f,1.172,.539,.035,.685,.084,stone)
      }
      if(d){
       B(u,.043,1.521,r+.24,.08,.491,stone)
       B(u,1.81,1.74,.35,.34,.24,col)
       for(const f of [-1,1])B(u+f*r*.39,H*.5+.261,1.721,.153,H+.53,.21,steel)
       B(u,1.81,1.74,r*.81,.044,.044,steel)
      }
     }
    }
    entryCount++
   }
  }else if(tile<12&&levels>=2&&bays>=2&&w>6.25&&top>6){
   const dy=(top-y)/levels,W=w/bays
   if(dy<2.48||dy>4.4||W>5||W<2.4)continue
   if(crossing){
    const home=pick([0x889692,0xa69378,0x788889,0xb49d78]),span=pick([1,2,3])
    for(let j=0;j<bays;j++){
     const u=(j+.5)*W,balcony=j===span||j===4&&rand()<.7
     if(balcony)B(u-W*.42,(y+top)/2,.54,.128,top-y,1.19,lip)
     for(let k=1;k<levels;k++){
      const h=y+dy*k
      if(balcony){
       B(u,h+.12,.543,W*.837,.187,1.187,lip)
       B(u,h+.651,1.027,W*.814,.692,.156,rand()<.27?trim:home)
       B(u,h+1.121,1.068,W*.844,.065,.123,steel)
       for(const f of [-1,1])B(u+f*.363*W,h+.65,1.04,.052,.98,.064,steel)
       if(rand()<.4){
        B(u+.261,h+1,.81,1.3,.226,.45,0x96573b)
        B(u+.26,h+1.236,.81,1.375,.316,.418,pick([0x627737,0x3d563a]))
       }
      }else if(rand()<.31){
       B(u,h+dy-.484,.474,W*.815,.092,1.051,pick([home,trim,0x577169]),.321)
       B(u,h+dy-.69,.986,W*.815,.154,.053,steel)
      }else if(rand()<.47){
       B(u-.63,h+.506,.253,.962,.487,.511,stone)
       for(let i=0;i<3;i++)B(u-.63,h+.372+.124*i,.537,.854,.061,.08,steel)
      }
     }
    }
    continue
   }
   const office=tile>=8,rail=pick([steel,0x6e7168,0x72554a])
   const j=rand()<.49?0:bays-1,mid=W*(j+.5),edge=W*(j+.08)
   if([4,5,7].includes(tile)&&j===1)continue
   if(!office&&rand()<.74){
    const depth=.984+rand()*.46,wide=W*.89
    const start=y<0?1:0,Y=y+start*dy
    B(edge,(Y+top)/2,depth/2,.139,top-Y,depth+.16,lip)
    B(mid+.441*W,(Y+top)/2,.169,.112,top-Y,.347,rail)
    for(let k=start;k<levels;k++){
     const h=y+dy*k
     B(mid,h+.1,depth*.5,wide,.183,depth+.123,lip)
     const enclosed=rand()<.31
     if(enclosed){
      B(mid,h+dy*.5,depth-.136,wide,dy-.2,.132,pick([0x506369,0x83908e,0x626e73]))
      for(let i=-1;i<=1;i++)B(mid+i*wide*.31,h+dy*.5,depth-.047,.072,dy-.19,.071,alloy)
     }else{
      B(mid,h+.536,depth,wide,.656,.133,rand()<.64?lip:trim)
      for(let f of [-1,1])B(mid+f*wide*.458,h+.713,depth,.061,1.0,.075,rail)
      if(rand()<.54){
       B(mid,h+dy-.24,depth*.57,wide,.095,depth*1.14,rand()<.8?trim:0xc4996d,.374)
      }else if(rand()<.57){
       B(mid,h+.991,depth-.37,1.13,.224,.467,0x98664c)
       B(mid,h+1.224,depth-.365,1.18,.37,.505,pick([0x5e742d,0x465637]))
      }
     }
     B(mid,h+1.139,depth+.035,wide,.089,.089,rail)
    }
   }else{
    const k=rand(),l=pick([2,3,5])
    B(edge,(y+top)*.5,.327,.184,top-y,.663,trim)
    for(let n=1;n<levels;n++){
     const h=y+n*dy,deep=n%l===0
     B(w*.5,h-.052,deep?.391:.186,w-.14,deep?.31:.142,deep?.796:.496,deep?trim:lip)
     if(k<.7)B(mid,h+.281,.385,W-.27,.457,.244,rail)
    }
   }
  }
 }
 // Horizontal tops in the same batch define actual service-room bounds,
 // avoiding a second footprint approximation on concave buildings.
 if(trim){
  const p=trim.geometry.attributes.position
  for(let i=0;i<p.count;i+=4){
   const x=p.getX(i+2),z=p.getZ(i+2),h=p.getY(i+2)
   if(h<9||Math.hypot(x,z)>(low?317:425)||p.getY(i)!==h||p.getY(i+1)!==h||p.getY(i+3)!==h)continue
   const a=p.getX(i+1)-x,b=p.getZ(i+1)-z,w=Math.hypot(a,b),d=Math.hypot(p.getX(i+3)-x,p.getZ(i+3)-z)
   if(w<3.5||d<2.46||w>20||d>15||a*(p.getZ(i+3)-z)<b*(p.getX(i+3)-x))continue
   const B=frame(x,z,a/w,b/w)
   seed=Math.abs(Math.round(x*91079+z*11937))>>>0
   const metal=pick([0x77868a,0x7c7b74,0x655f57,0x657573])
   const high=.77+rand()*1.09
   const long=rand()<.59
   for(let f of [0,-d]){
    B(w*.5,h-.936,f,w*.82,1.38,.22,steel)
    for(let k=0;k<6;k++)B(w*.5,h-.378-k*.225,f,w*.847,.102,.414,metal)
    if(long||f===0){
     const L=w*(.61+rand()*.31)
     for(let u of [.188,L*.52,L-.189])B(u,h+high*.5,f+(f?.17:-.17),.097,high,.126,steel)
     for(let k=0;k<4;k++)B(L*.5,h+high*(k+.86)/4,f+(f?.17:-.17),L,.107,.115,metal)
    }
   }
   for(const u of [.23,.471]){
    B(u,h+.193,-d*.51,.106,.119,d-.1,alloy)
    B(u,h-1.05,-d+.074,.115,2.59,.14,alloy)
   }
   if(rand()<.345){
    B(w-.31,h+1.736,-.34,.094,3.51,.095,steel)
    for(let t of [2.52,2.97])B(w-.31,h+t,-.34,1.293,.062,.067,alloy)
   }
  }
 }
 // Operable louvres with a real sloped section, rail and end brackets.
 // The blind sits just outside a pane, inside the projecting mullion.
 function blind(B,u,top,v,w,count,tone,dir){
  const h=count*.095
  B(u,top,v,w+.018,.054,.077,steel)
  for(let i=0;i<count;i++)B(u,top-.061-i*.095,v,w,.021,.073,tone,.054*dir)
  B(u,top-h-.015,v,w+.009,.032,.055,alloy)
  for(const f of [-1,1])B(u+f*w*.353,top-h*.5,v+.038,.007,h,.009,steel)
 }
 // Corner returns, drip edges and fasteners on the two campus façades.
 if(ng){
  // Dining transoms, above the opening leaves and the interior sightline.
  for(const side of [-1,1]){
   const D=frame(130.9,-18.7+side*11.89,-side,0)
   for(let level=0;level<3;level++)for(let i=-16;i<16;i++){
    if((i+16)%4===0||(i+17)%4===0)continue
    const u=(i+.5)*1.491,y=level*5.29
    if((i+level*7+21)%5<3)blind(D,u,y+4.294,.119,1.328,3+(i+level*3+20)%7,0x92938b,1)
    D(u,y+3.064,.153,1.394,.025,.128,steel,.017)
   }
  }
  for(const f of [-1,1]){
   const B=frame(f*50.5*.353,(962-750)*.353,1,0),width=18.55*.353-1.53
   for(let j=0;j<10;j++){
    const y=3.18+2.034*j,z=-20*.353
    const ww=width-.286
    for(let l=1;l<6;l++){
     if((j*5+l+f+12)%7<2){
      const u=-f*.614+ww*((l+.5)/6-.5)
      blind(B,u,y+1.367,z+.194,ww/6-.069,3+(l+j*3)%6,0x8a989e,-1)
     }
    }
    B(-f*.765,y+1.401,z-.198,width+.065,.063,.133,steel)
    B(-f*.765,y+1.47,z-.228,width+.092,.082,.061,0xbcb09e)
    B(-f*(18.55*.353*.5),y+1.408,z+.932,.117,.096,2.29,steel)
    for(let k=0;k<=5;k++)B(-f*.765+width*(k/5-.5),y+1.468,z-.265,.029,.026,.021,dark)
   }
  }
 }else{
  const B=frame(74.18,84.15,.999032,.043986)
  for(let j=0;j<5;j++)for(let i=0;i<4;i++){
   const u=5.15*i,y=1.95+3.93*j
   B(u,y-1.414,-23.904,3.767,.064,.121,steel)
   B(u,y-1.367,-23.977,3.822,.063,.171,stone,-.029)
   for(let k=-1;k<=1;k++)if((3*i+j*5+k+1)%7<3)
    blind(B,u+1.107*k,y+.633,-23.611,1.022,3+(i+2*k+j*3+12)%12,0x999e95,-1)
  }
  for(let j=0;j<5;j++)for(let i=0;i<3;i++){
   const u=-9.23-i*6.37,y=1.95+j*3.93-1.302
   for(let bay=0;bay<4;bay++){
    const k=(7*j+bay*3+5*i)%11
    if(k<5)blind(B,u+1.215*(bay-1.5),y+1.931,-23.68,1.116,3+(i+bay+j*3)%13,[0x9ca19d,0x929c96,0xbbaf94][k%3],-1)
   }
   B(u,y,-23.61,5.12,.078,.477,alloy)
   B(u,y-.049,-23.835,5.14,.05,.068,steel)
   B(u,y-.112,-23.811,5.134,.074,.104,0x7a807b)
   B(u,y-.011,-23.924,5.17,.046,.168,stone,-.029)
   for(const f of [-1,1])B(u+f*1.739,y-.174,-23.709,.106,.263,.353,steel)
   for(const f of [-1,1])B(u+f*2.48,y+.085,-23.739,.076,.198,.256,steel)
  }
 }
 // Four existing trees along the northeast kerb of the side road.
 // Separate planter frames keep the tree collars and the path clear.
 if(!ng){
  const B=frame(120.54,127.72,.96095,.27672)
  for(let i=0;i<4;i++){
   const u=10.5*i
   B(u,.055,0,5.1,.11,1.95,0x594437)
   for(let f of [-1,1]){
    B(u,.196,f*.96,5.13,.391,.156,0xaea490)
    B(u+2.49*f,.196,0,.154,.391,1.91,0xaea490)
    for(let j of [.92,1.57,2.096])beds.push([120.54+.96095*(u+j*f),.54,127.72+.27672*(u+j*f),.868,.72,.82,-.28,0x697733,0])
   }
   for(let j of [-2,-1,0,1,2])B(u+j*.96,.425,-.977,.931,.079,.375,0x976442)
  }
  for(let i=0;i<=10;i++){
   let u=2.6*i
   B(u,.008,4.65,.088,.016,5.08,0xeae7da)
   if(i<10)B(u+1.3,.064,2.844,1.58,.128,.131,0x827863)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx);g.computeVertexNormals()
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:.114})
 m.name='streetscape'
 const mesh=new T.Mesh(g,m)
 mesh.name='Luohu • street fronts, balconies and plant'
 mesh.userData.fronts=entryCount;model.add(mesh)
 unit.dispose()
}
