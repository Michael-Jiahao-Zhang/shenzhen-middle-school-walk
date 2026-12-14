// Each chain follows the original directed road centrelines from one outer
// edge of the district to the other. No vehicle teleports inside the campus.
const routes=[
 [151,149,7,144],[161,146,145,89,58,84,147],
 [136,62,137,66,82],[148,67,108,75,134,133,132]
]
export function fleetPaths(T,roads,surface=false){
 const lanes=[]
 // Renmin North runs below the footbridges. Use the two existing one-way
 // ways, not Shenzhong Street where the tour starts in a traffic lane.
 const chains=surface?[[4,77,80],[79,87,78,108,106,75]]:routes
 for(const [i,ids] of chains.entries()){
  const path=ids.flatMap((k,n)=>roads[k][0].slice(n?1:0,surface&&k===4?-1:undefined))
  if(surface){
   // Replace the tight left turn at the southern junction with a smooth arc.
   for(let j=path.length-2;j>0;j--){
    const [x,z]=path[j]
    if(z<131||z>176)continue
    const A=path[j-1],B=path[j+1]
    const arc=[]
    for(const t of [.08,.35,.65,.92])arc.push([x+(A[0]-x)*.34*(1-t)**2+(B[0]-x)*.34*t*t,z+(A[1]-z)*.34*(1-t)**2+(B[1]-z)*.34*t*t])
    path.splice(j,1,...arc)
   }
  }
  const norm=path.slice(1).map(([x,z],j)=>{
   const [u,v]=path[j],len=Math.hypot(x-u,z-v)
   return [(v-z)/len,(x-u)/len]
  })
  for(const dx of (surface?[i===1?-2.08:1.74]:[-3.86,0,3.86])){
   let length=0
   const points=path.map(([x,z],j)=>{
    let [a,b]=norm[j]||norm[j-1],[u,v]=norm[j-1]||norm[j]
    const bend=surface&&i===1?T.MathUtils.smoothstep(z,125,143)*(1-T.MathUtils.smoothstep(z,159,184)):0
    let m=(dx+3.62*bend)/Math.max(.65,1+a*u+b*v)
    const h=surface?(z>=-98&&z<=107?.048:z>=-126&&z<=129?.04:Math.abs(z)>256?.021:.012):.08+(i<2?8.2*T.MathUtils.smoothstep(-x,119,260):14.9)
    return new T.Vector3(x+(a+u)*m,h,z+(b+v)*m)
   })
   const cumulative=points.map((p,k)=>{
    if(k)length+=p.distanceTo(points[k-1])
    return length
   })
   const at=(s,out)=>{
    let lo=0,hi=points.length-1
    while(hi-lo>1){
     const k=(lo+hi)>>1
     if(cumulative[k]>s)hi=k
     else lo=k
    }
    const t=(s-cumulative[lo])/(cumulative[hi]-cumulative[lo])
    out.lerpVectors(points[lo],points[hi],t)
    if(surface){
     const rise=out.z*.99495-(out.x+57.25)*.10033
     const span=Math.abs(rise-4.6)
     out.y=span<98?.048:span<125?.039:Math.abs(out.z)>256?.021:.012
     if(span>=98&&span<107)out.y=.048-.009*T.MathUtils.smoothstep(span,98,107)
     if(span>=125&&span<136)out.y=.039-.027*T.MathUtils.smoothstep(span,125,136)
     if(Math.abs(out.z)>249&&Math.abs(out.z)<267)out.y=.012+.009*T.MathUtils.smoothstep(Math.abs(out.z),249,267)
    }
    return out
   }
   lanes.push({length,at,i,dx})
  }
 }
 return lanes
}
// Cross sections are in x (forward), y (up), z (lateral). Colour white in the
// paint channel picks up the individual car's finish in the vertex shader.
function vehicle(T,k,detail){
 const truck=k===3,estate=k===1,bus=k===2
 const L=[2.242,2.37,2.648,3.55][k],W=[.91,.948,.98,1.087][k]
 const H=[1.46,1.66,1.94,2.25][k]
 const glass=0x314652,rubber=0x191c21,alloy=0x9ea7ac,trim=0x2f363c
 const pts=[],rgb=[],C=new T.Color(),masks=[]
 function tri(a,b,c,color){
  C.set(color??0xffffff)
  pts.push(...a,...b,...c)
  for(let i=0;i<3;i++){rgb.push(C.r,C.g,C.b);masks.push(color===undefined?1:color===glass?-1:0)}
 }
 function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
 function ring(l,r,z,h,b){
  const f=b*.58
  return [[l+b,h,-z],[l,h,-z+f],[l,h,z-f],[l+b,h,z],[r-b,h,z],[r,h,z-f],[r,h,-z+f],[r-b,h,-z]]
 }
 function box(x,y,z,w,h,d,col){
  const a=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>[x+u*w/2,y-h/2,z+v*d/2])
  const b=a.map(([u,v,w])=>[u,v+h,w])
  for(let j=0;j<4;j++)quad(a[j],a[(j+1)%4],b[(j+1)%4],b[j],col)
  quad(...b,col)
 }
 function band(a,b,col){
  for(let j=0;j<a.length;j++)quad(a[j],a[(j+1)%8],b[(j+1)%8],b[j],col)
 }
 function cap(a,col){for(let j=1;j<7;j++)tri(a[0],a[j],a[j+1],col)}
 const A=ring(-L+.069,L-.097,W-.034,.2,.22),B=ring(-L,L,W,.492,.211)
 const Y=truck?1.12:.887
 const D=ring(-L+.07,L-.117,W-.044,Y,.291)
 const back=truck?L-2.18:bus||estate?-L+.127:-L+.594
 const front=L-(truck?.158:bus?.61:1.188)
 const t0=back+(bus||estate||truck?.171:.706),t1=front-(truck?.278:bus?.578:.673)
 const F=ring(back,front,W-.074,Y+.076,.177)
 const G=ring(t0,t1,W-.2,H-.064,.212)
 band(A,B);band(B,D);band(D,F);band(F,G,glass)
 const K=ring(t0+.081,t1-.065,W-.262,H,.185)
 band(G,K);cap(K)
 if(truck){
  const len=L*2-2.48,mid=-L+len*.5
  box(mid,1.722,0,len,2.074,2.214,0xdedfd7)
  if(detail){
   box(mid,2.77,0,len+.014,.063,2.235,alloy)
   for(let f of [-1,1]){
    box(mid,.81,f*1.117,len,.047,.034,0x778e9b)
    box(mid,1.032,f*1.132,len,.129,.016,0x586e81)
    box(mid,2.685,f*1.125,len,.067,.018,0x818579)
    box(-L-.053,1.234,f*.388,.035,.075,.299,alloy)
    for(let j=0;j<8;j++)box(-L+.286+j*.57,.838,f*1.132,.24,.06,.018,j%2?0xaa4334:0xf4cf8f)
    for(const y of [1.013,1.74,2.52])box(-L-.038,y,f*.961,.04,.083,.219,alloy)
    for(let j=0;j<13;j++)box(-L+.063+j*(len-.126)/12,1.762,f*1.114,.023,1.91,.017,0xc7c8bf)
    box(-L-.022,1.67,f*.334,.037,1.947,.028,trim)
   }
  }
 }else if(k===1)box((t1+t0)/2,H+.006,0,(t1-t0)*.73,.014,1.135,0x394c55)
 if(detail&&!truck){
  box(-L+.004,.648,0,.053,.027,1.567,alloy)
  box(-L+.024,.332,0,.015,.058,1.558,rubber)
  box(L-.059,.642,0,.048,.063,.729,trim)
  box(L-.03,.65,0,.016,.055,.062,alloy)
  for(let h=0;h<3;h++)box(L+.024,.348+.048*h,0,.021,.013,1.192,alloy)
  box(t0+.186,H+.024,.0,.094,.055,.045,trim)
  if(bus||estate)for(let s of [-1,1])box((t0+t1)/2,H+.035,s*.554,(t1-t0)*.88,.044,.052,trim)
 }
 for(const sign of [-1,1]){
  const y0=Y+.076,y1=H-.064
  let cols=bus?4:truck?2:3
  for(let j=0;j<cols;j++){
   const t=j/(cols-1),l=back+.18+t*(front-back-.36),r=t0+.211+t*(t1-t0-.422)
   const a=sign*(W-.071),b=sign*(W-.196)
   quad([l-.04,y0,a],[l+.04,y0,a],[r+.04,y1,b],[r-.04,y1,b],j===0||j===cols-1?undefined:rubber)
  }
  const mask=sign*.61
  box(L-.05,.68,mask,.059,.096,.377,0xfff5c7)
  box(-L+.009,.67,mask,.115,.151,.379,0xbd241a)
  if(detail){
   box(front-.193,Y+.146,sign*(W+.031),.189,.142,.224)
   box(front-.176,Y+.157,sign*W,.061,.059,.214,trim)
   box(.0,.221,sign*(W-.018),2.68,.044,.03,trim)
   box(front-.878,Y-.087,sign*(W-.016),.153,.027,.038,alloy)
   if(!truck){
    box(-.91,Y-.088,sign*(W-.017),.153,.027,.04,alloy)
    box(0,Y+.072,sign*(W-.069),front-back-.474,.023,.029,alloy)
    box(-L-.019,.625,sign*.637,.032,.016,.216,0xfadfbc)
    box(-L-.027,.691,sign*.605,.031,.042,.373,0xe53922)
   }
   box(L-.021,.409,0,.072,.172,1.29,trim)
   box(sign*(L+.019),.49,0,.038,.124,.432,sign>0?0x438191:0x507a57)
  }
  for(const side of [-1,1]){
   const r0=truck?.397:bus?.367:.325
   const x=side*(L-(truck?1.10:.861)),z=sign*(W+.013)
   const point=(i,r,d)=>[x+r*Math.sin(i),r0+.006+r*Math.cos(i),z+d*sign]
   if(!detail){box(x,.267,sign*W,.598,.511,.065,rubber);continue}
   for(let j=0;j<14;j++){
    let a=2*Math.PI*j/14,b=2*Math.PI*(j+1)/14
    quad(point(a,r0,0),point(b,r0,0),point(b,r0,-.202),point(a,r0,-.202),rubber)
    tri(point(a,r0,0),point(b,r0,0),point(0,0,0),rubber)
    tri(point(a,r0*.625,.013),point(b,r0*.625,.013),point(0,0,.013),j%2?0xbdc4c7:0x5b6166)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setAttribute('paint',new T.Float32BufferAttribute(masks,1))
 geo.computeVertexNormals()
 return geo
}
function shadow(T,cast=false){
 const d=new Uint8Array(96*48*4)
 for(let i=0;i<96;i++)for(let j=0;j<48;j++){
  const a=Math.abs((i-47.5)/48),b=Math.abs((j-23.5)/24)
  const m=(a**5+b**5)**.2
  const byte=(j*96+i)*4
  d[byte]=7;d[byte+1]=12;d[byte+2]=16
  d[byte+3]=Math.round((cast?179:141)*(1-T.MathUtils.smoothstep(m,cast?.69:.48,.957)))
 }
 const tex=new T.DataTexture(d,96,48);tex.needsUpdate=true
 tex.magFilter=tex.minFilter=T.LinearFilter
 const pad=new T.PlaneGeometry(1,1);pad.rotateX(-Math.PI/2)
 const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 return [pad,mat]
}
export function traffic(T,scene,model,plan,site,low){
 const idle={update(){},dispose(){}}
 const surface=site==='dm'
 if(!plan?.roads)return idle
 const old=model.getObjectByName('MovingFleet')
 if(!old&&!surface)return idle
 if(old)old.visible=false
 let seed=2275
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const paint=[0xf0ede3,0xc4c6c7,0x2c333b,0xf5f5f5,0x9ea9b0,0x445970,0x30505a,0x513939,0xf2f1ea,0xbb453c,0x3d4550,0x676e6f,0xe3ded2,0xd2d5da,0xd9dae0,0xf8f6ee]
 const lanes=fleetPaths(T,plan.roads,surface)
 const fleet=[]
 for(let lane of lanes){
  const n=Math.floor(lane.length/(77+rnd()*23)),sep=lane.length/n,shift=rnd()
  for(let j=0;j<n;j++){
   const type=rnd()
   const k=type<.44?0:type<.79?1:type<.921||lane.dx<0?2:3
   fleet.push({lane,k,s:(j+shift+(rnd()-.5)*.63)*sep,speed:surface?7.57+lane.i*.53:16.8-lane.dx*.655+lane.i*.141,paint:new T.Color(paint[Math.floor(rnd()*paint.length)])})
  }
 }
 if(surface){
  for(const i of [0,2,3,5,8,9]){
   const u=2.6*(i+.5),v=4.78
   const lane={length:10,at(s,out){
    const offset=v+(s-5)*(i===5?-1:1)
    return out.set(120.54+.96095*u+.27672*offset,0,127.72+.27672*u-.96095*offset)
   }}
   fleet.push({lane,k:i%2,s:5,speed:0,paint:new T.Color(paint[i+1])})
  }
 }
 const group=new T.Group();group.name=surface?'Renmin North':'East and west flyovers';scene.add(group)
 const L=[2.242,2.37,2.648,3.55],S=[.91,.948,.98,1.087]
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.295,roughness:.317})
 mat.onBeforeCompile=s=>{
  s.vertexShader='attribute float paint; varying float pane;\n'+s.vertexShader.replace('#include <color_vertex>',T.ShaderChunk.color_vertex.replace('instanceColor.rgb','mix(vec3(1.),instanceColor.rgb,max(paint,0.))')+'\npane=max(0.,-paint);')
  s.fragmentShader='varying float pane;\n'+s.fragmentShader.replace('#include <opaque_fragment>',` 
    if(pane>.5){
      vec3 eye=normalize(vViewPosition);
      vec3 ray=(vec4(reflect(-eye,normal),0.)*viewMatrix).xyz;
      float shade=smoothstep(.025,.14,ray.y-.074*cos(ray.x*19.)+.036*sin(ray.z*14.));
      float edge=pow(1.-abs(dot(normal,eye)),3.);
      vec3 tint=mix(vec3(.038,.057,.066),vec3(.235,.364,.516),shade);
      outgoingLight=mix(outgoingLight*.51+reflectedLight.indirectSpecular*.77,tint,.31+.55*edge);
    }
    #include <opaque_fragment>`)
 }
 const batches=[]
 const build=(a,b)=>{
  const m=new T.InstancedMesh(a,b,fleet.length)
  group.add(m);m.frustumCulled=false;m.receiveShadow=true
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return m
 }
 for(let i=0;i<8;i++)batches.push(build(vehicle(T,i%4,i<4),mat))
 for(const batch of batches)batch.setColorAt(0,fleet[0].paint)
 const pad=build(...shadow(T))
 // Follow the road slope with the projection of the vehicle silhouette.
 const cast=build(...shadow(T,true));cast.material.opacity=.97
 const shadowCentre=new T.Vector3(),sunRay=new T.Vector3()
 const all=[...batches,pad,cast]
 const pos=new T.Vector3(),behind=new T.Vector3(),ahead=new T.Vector3(),dir=new T.Vector3()
 const matrix=new T.Matrix4(),yaw=new T.Euler(0,0,0,'YXZ'),casting=new T.Matrix4()
 function update(seconds,cam,warm){
  sunRay.set(...(warm?[-.82,.32,.46]:[.48,.90,.62]))
  for(const m of all)m.count=0
  for(const car of fleet){
   const {lane,k}=car
   const s=(car.s+lane.length+seconds*car.speed)%lane.length
   lane.at(s,pos)
   if(Math.max(Math.abs(pos.x),Math.abs(pos.z))>689)continue
   const dist=cam.position.distanceToSquared(pos)
   if(surface&&(pos.z>385||pos.z< -477))continue
   if(dist>1166400)continue
   lane.at(s-1.628,behind);lane.at(s+1.628,ahead)
   dir.subVectors(ahead,behind).normalize()
   yaw.y=-Math.atan2(dir.z,dir.x);yaw.z=Math.asin(dir.y)
   pos.y=(behind.y+ahead.y)*.5
   matrix.makeRotationFromEuler(yaw).setPosition(pos)
   const batch=batches[k+(dist<(low?8500:38025)?0:4)]
   batch.setMatrixAt(batch.count,matrix);batch.setColorAt(batch.count++,car.paint)
   const H=[1.46,1.66,1.94,2.79][k],e=matrix.elements
   const fall=H/Math.max(.21,sunRay.x*e[4]+sunRay.y*e[5]+sunRay.z*e[6])
   const dx=-fall*(sunRay.x*e[0]+sunRay.y*e[1]+sunRay.z*e[2])
   const dz=-fall*(sunRay.x*e[8]+sunRay.y*e[9]+sunRay.z*e[10])
   shadowCentre.set(dx*.59,.032,dz*.59).applyMatrix4(matrix)
   casting.copy(matrix).setPosition(shadowCentre).scale(dir.set(2.55*L[k]+Math.abs(dx),1,2.49*S[k]+Math.abs(dz)))
   cast.setMatrixAt(cast.count++,casting)
   matrix.multiply(casting.makeTranslation(0,.037,0)).scale(dir.set(L[k]*2.78,1,S[k]*3.11))
   pad.setMatrixAt(pad.count++,matrix)
  }
  for(const m of all){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
 function dispose(){
  scene.remove(group)
  for(const m of all){m.dispose();m.geometry.dispose()}
  pad.material.map.dispose();pad.material.dispose();cast.material.map.dispose();cast.material.dispose();mat.dispose()
 }
 return {update,dispose}
}
