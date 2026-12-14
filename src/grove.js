import {understory} from './understory.js'
// Broadleaf trees. Branches and leaf groups have a stable local skeleton across LODs.
// Node scale is (crown radius, height / 3, crown radius) in metres.
const TAU=2*Math.PI,{sin,cos,sqrt,hypot}=Math
function rng(seed){
 let state=seed|0
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
}
function paper(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c.getContext('2d')
}
function paintFoliage(){
 const dim=512,c=paper(dim*3,dim*3),r=rng(1947)
 function twig(x,y,u,v,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
  c.lineWidth=w;c.strokeStyle='rgb(133,118,87)';c.stroke()
 }
 // Blade width, hanging angle and apex differ between the three species.
 function leaf(x,y,a,len,form,value){
  const half=len*([.204,.271,.138][form]+r()*.117),offset=(r()-.5)*half*.64
  c.save();c.translate(x,y);c.rotate(a)
  c.beginPath();c.moveTo(0,0)
  c.bezierCurveTo(-half,-len*.134,-half,-len*.681,offset,-len)
  c.bezierCurveTo(half*.78,-len*.703,half,-len*.27,0,0)
  c.closePath()
  const tint=18*(r()-.443),l=value*(.72+.28*r())
  c.fillStyle='rgb('+(l+tint)+','+l+','+(l-5-tint)+')';c.fill()
  c.beginPath();c.moveTo(0,0)
  c.bezierCurveTo(half,-len*.26,half*.78,-len*.71,offset,-len)
  c.lineTo(0,0);c.fillStyle='rgba(255,248,209,.295)';c.fill()
  if(len>21){
   c.beginPath();c.moveTo(0,0);c.lineTo(offset,-.917*len)
   for(let k=1;k<4;k++){
    const u=.165*k
    c.moveTo(u*offset,-u*len);c.lineTo(half*.55,-len*(u+.17))
    c.moveTo(u*offset,-u*len);c.lineTo(-half*.51,-len*(u+.152))
   }
   c.lineWidth=.61;c.strokeStyle='rgba(255,252,222,.58)';c.stroke()
  }
  c.restore()
 }
 for(let k=0;k<6;k++){
  c.save();c.translate(k%3*dim,Math.floor(k/3)*dim)
  c.beginPath();c.rect(7,7,498,498);c.clip()
  const far=k>=3,species=k%3,stems=far?18:13,veins=[]
  const bend=(r()-.5)*82
  function axis(t){return [256+bend*sin(t*4.7),502-t*427]}
  for(let j=0;j<9;j++)twig(...axis(j/9),...axis((j+1)/9),6-j*.51)
  for(let j=0;j<stems;j++){
   const s=j%2===0?-1:1,f=(j+r()*.47)/stems
   const [x,y]=axis(.06+.7*f)
   const u=256+s*(132+r()*78)*(.96-.57*f*f)
   const v=70+283*(1-f)**1.7+(r()-.5)*54
   const m=(x+u)*.5+s*(r()-.5)*48,h=(y+v)*.5+16*r()
   twig(x,y,m,h,3.3);twig(m,h,u,v,2.16)
   const sprays=far?7:5
   for(let b=0;b<sprays;b++){
    const e=(b+.48)/sprays
    const X=(1-e)**2*x+2*e*(1-e)*m+e*e*u,Y=(1-e)**2*y+2*e*(1-e)*h+e*e*v
    const angle=s*.7+(b%2===0?-1:1)*(.67+r()*.53)
    const xx=X+37*sin(angle),yy=Y-42*cos(angle)
    twig(X,Y,xx,yy,1.97)
    for(let q=0;q<(far?5:3);q++){
     const t=.33+.67*(q+1)/(far?5:3)
     veins.push([X*(1-t)+t*xx,Y*(1-t)+t*yy,angle+(q%2?1:-1)*(.51+1.04*r()),
                 (far?20+25*r():24+29*r())*(species===2?1.15:1),species,157+55*t+49*r()])
    }
   }
   veins.push([u,v,s*(.35+r()),far?34:48,species,228])
  }
  for(const l of veins)leaf(...l)
  c.restore()
 }
 // Retain a tiny alpha below cutoff for RGB dilation through a premultiplied canvas.
 // Bottom strip carries a full-resolution venation texture for individually
 // bent sun leaves. The fine midrib and waxy halves remain legible from below.
 for(let i=0;i<3;i++){
  c.save();c.translate(i*dim,dim*2)
  const grad=c.createLinearGradient(0,0,dim,0)
  for(let [t,v] of [[0,166],[.22,199],[.482,191],[.493,245],[.505,252],[.517,206],[.78,209],[1,179]])
    grad.addColorStop(t,'rgb('+(v+5)+','+v+','+(v-15)+')')
  c.fillStyle=grad;c.fillRect(0,0,dim,dim)
  for(let n=0;n<8;n++)for(let f of [-1,1]){
   const y=dim*(.982-n*.106)+r()*22
   c.beginPath();c.moveTo(256,y);c.quadraticCurveTo(256+147*f,y-75,256+263*f,y-171-r()*72)
   c.strokeStyle='rgba(246,245,194,.38)';c.lineWidth=2.16;c.stroke()
   for(let j=0;j<5;j++){
    const x=256+f*(j+1)*41
    c.beginPath();c.moveTo(x,y-(j+1)*21);c.lineTo(x+f*(42+r()*43),y-(j+1)*21+9)
    c.strokeStyle='rgba(245,245,187,.26)';c.lineWidth=1.3;c.stroke()
   }
  }
  for(let j=0;j<3100;j++){
   c.fillStyle=r()>.28?'rgba(74,64,28,.08)':'rgba(250,243,221,.18)'
   c.fillRect(dim*r(),dim*r(),2+r()*6,1+r()*5)
  }
  c.restore()
 }
 const b=c.getImageData(0,0,dim*3,dim*3)
 for(let i=0;i<b.data.length;i+=4)if(!b.data[i+3]){b.data[i]=177;b.data[i+1]=184;b.data[i+2]=161;b.data[i+3]=6}
 c.putImageData(b,0,0)
 c.fillStyle='rgb(224,233,204)';c.fillRect(0,0,6,6)
 return c.canvas
}
function paintBark(){
 // Periodic, warped furrows at multiple scales. The circumferential seam is
 // shared by the albedo and normal perturbation, including through branch bends.
 const w=512,h=1024,ctx=paper(w,h),buf=ctx.createImageData(w,h),rnd=rng(81740)
 const fields=[[8,8],[13,12],[32,16],[63,17],[93,41],[149,84],[234,204],[59,164]].map(([nx,ny])=>{
  const f=Float32Array.from({length:nx*ny},()=>rnd()*2-1)
  return (x,y)=>{
   x=(x+2)*nx;y=(y+2)*ny
   const a=(x|0)%nx,b=(y|0)%ny,c=(a+1)%nx,d=(b+1)%ny
   let u=x%1,v=y%1;u=u*u*(3-2*u);v=v*v*(3-2*v)
   return (f[a+nx*b]*(1-u)+f[c+nx*b]*u)*(1-v)+(f[a+nx*d]*(1-u)+f[c+nx*d]*u)*v
  }
 })
 const height=new Float32Array(w*h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=i/w,y=j/h,warp=fields[0](x,y),u=x+.018*warp+.004*fields[4](x,y)
  const a=fields[1](u,y),b=fields[2](u,y),c=fields[3](u,y),d=fields[4](u,y),e=fields[5](u,y)
  const plate=Math.min(1,Math.abs(b*.92+c*.64+d*.25+a*.62+e*.22)*3.22)
  const pit=fields[6](u,y),lichen=Math.max(0,fields[7](x,y)+a*.9-.49)
  height[i+j*w]=plate*.52+a*.23+b*.19+c*.13+e*.09+pit*.12
  const l=82+39*plate+a*8+b*10+c*9+d*9+e*12+pit*19+(rnd()+rnd()-1)*32+lichen*38
  const k=(i+j*w)*4;buf.data[k]=l+11-lichen*11;buf.data[k+1]=l+lichen*10;buf.data[k+2]=l-10-lichen*7;buf.data[k+3]=255
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=i+j*w
  const shading=38*(height[(i-1+w)%w+j*w]-height[(i+1)%w+j*w])
  for(let q=0;q<3;q++)buf.data[k*4+q]+=shading
 }
 ctx.putImageData(buf,0,0);return ctx.canvas
}
function geometrySet(T,variant,lod){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=V(0,1,0),east=V(1,0,0)
 const r=rng(19371+variant*523891),detail=rng(9314221+variant*281),tipR=rng(56103+variant*2259)
 const close=lod===0,mid=lod===1,far=lod===2
 const species=variant%3
 function buffer(){
  const pos=[],nrm=[],uv=[],col=[],idx=[]
  function vert(p,n,u,v,b,red=1,blue=1){
   pos.push(p.x,p.y,p.z);nrm.push(n.x,n.y,n.z);uv.push(u,v);col.push(b*red,b,b*blue)
   return pos.length/3-1
  }
  function finish(){
   const g=new T.BufferGeometry()
   for(let [name,arr,stride] of [['position',pos,3],['normal',nrm,3],['uv',uv,2],['color',col,3]])g.setAttribute(name,new T.Float32BufferAttribute(arr,stride))
   g.setIndex(idx);g.computeBoundingSphere();return g
  }
  return {vert,idx,finish}
 }
 const bark=buffer(),foliage=buffer()
 const lean=(r()-.5)*.282,tilt=(r()-.5)*.201,taper=[.048,.057,.041][species]*(.911+.167*r())
 const bias=r()*TAU
 const shape=rng(473+variant*307)
 const crook=(shape()-.5)*.139
 const center=h=>V(lean*h+.021*sin(h*3.78)+crook*sin(h*4.1),h,tilt*h+.024*(cos(h*4.7)-1)+crook*(1-cos(h*3.11))*.76)
 const sub=rng(51996+variant*49237)
 const shoot=rng(62117+variant*34693)
 const leafRoll=rng(26373+variant*2442)
 // Parallel transport joins successive rings, so no visible cuts at the joints.
 function wood(knots,radii,n,fluted=false,root=false){
  let prev,dist=0
  const drift=detail()
  for(let k=0;k<knots.length;k++){
   const p=knots[k],R=radii[k]
   const axis=knots[Math.min(k+1,knots.length-1)].clone().sub(knots[Math.max(0,k-1)]).normalize()
   const u=prev?prev.addScaledVector(axis,-prev.dot(axis)).normalize():axis.clone().cross(Math.abs(axis.y)>.98?east:up).normalize()
   prev=u.clone()
   const v=axis.clone().cross(u)
   if(k)dist+=p.distanceTo(knots[k-1])
   for(let j=0;j<=n;j++){
    const a=TAU*j/n,t=a+p.y*.733+bias
    const flare=fluted?Math.max(0,1-p.y*4.59):0
    const ribs=Math.max(0,cos(5*t)+.34*sin(t*7.0))
    const rad=R*(1+.061*sin(3*t)+.051*cos(7*t)+.028*sin(11*t)+.49*flare*ribs)
    const norm=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a))
    const point=p.clone().addScaledVector(norm,rad)
    if(root&&k<8){
     const radial=point.clone().sub(center(point.y));radial.y=.16*radial.length()
     norm.lerp(radial.normalize(),.82*(1-k/8))
    }
    norm.y+=flare*(.29+.39*ribs);norm.normalize()
    const shade=(.87+.117*cos(5*t))*(.31+.69*Math.min(1,Math.max(0,p.y)*6.8))*(1-.082*Math.min(2,p.y))
    const i=bark.vert(point,norm,j/n*(fluted?1:n>=7?.48:.27)+drift,dist*(fluted?1.86:1.52)+drift,shade,1.022,1.037)
    if(k&&j)bark.idx.push(i-n-2,i-n-1,i-1,i-n-1,i,i-1)
    if(k===knots.length-1&&n>=5&&j>=2&&j<n)bark.idx.push(i-j,i-1,i)
   }
  }
 }
 const levels=far?[[-.04,1.47],[.72,.91],[2.12,.33]]:[[-.076,1.68],[.04,1.39],[.138,1.113],[.286,1.018],[.52,.95],[.754,.94],[.91,.864],[1.28,.644],[1.65,.454],[2.12,.29],[2.53,.056]]
 if(close){
  const trunk=new T.CatmullRomCurve3(levels.map(([y])=>center(y)))
  const knots=trunk.getPoints(32)
  const radii=knots.map(p=>{
   let k=levels.findIndex(l=>p.y<=l[0])
   if(k<=0)return levels[k===0?0:levels.length-1][1]*taper
   let [h1,r1]=levels[k-1],[h2,r2]=levels[k]
   return (r1+(p.y-h1)/(h2-h1)*(r2-r1))*taper
  })
  wood(knots,radii,32,true)
 }else wood(levels.map(([y])=>center(y)),levels.map(([,z])=>z*taper),mid?8:4,true)
 if(close){
  // Uneven soil at the collar, descending below grade at the perimeter.
  const earth=rng(5088+variant*199)
  const mound=bark.vert(V(0,.052,0),up,.48,.52,.341,1.08,.79)
  for(let j=0;j<=26;j++){
   const angle=TAU*j/26,r1=.086+.027*earth(),r2=.138+.045*earth()
   const xx=sin(angle),zz=cos(angle)
   const ii=bark.vert(V(xx*r1,.022+earth()*.014,zz*r1),V(.21*xx,1,.21*zz).normalize(),.5+.36*xx,.5+.36*zz,.184+.194*earth(),1.16,.73)
   bark.vert(V(xx*r2,-.011,zz*r2),up,.5+.5*xx,.5+.5*zz,.285+.145*earth(),1.06,.73)
   if(j)bark.idx.push(mound,ii-2,ii,ii-2,ii-1,ii,ii,ii-1,ii+1)
  }
  for(let j=0;j<18;j++){
   const phi=TAU*earth(),r=.093+earth()*.073,cx=r*sin(phi),cz=r*cos(phi)
   const variety=earth(),size=.003+earth()*.007
   const k=bark.vert(V(cx,.023+earth()*.01,cz),up,.5,.5,.375+variety*.265,1.15,.744)
   for(let b=0;b<4;b++){
    const a=phi+b*TAU/4,dx=sin(a),dz=cos(a)
    bark.vert(V(cx+dx*size,.003,cz+dz*size),V(dx,.8,dz).normalize(),.5+dx*.034,.5+dz*.034,.223+variety*.122)
    bark.idx.push(k,k+b+1,k+(b+1)%4+1)
   }
  }
  const rootCount=5+Math.floor(detail()*3)
  for(let i=0;i<rootCount;i++){
   const t=i*TAU/rootCount+detail()*.52+bias,turn=(detail()-.5)*.82
   const reach=.147+.086*detail(),a=.018+.017*detail()
   const arc=(s,y)=>V(s*reach*sin(t+turn*s),y,s*reach*cos(t+turn*s))
   const path=new T.CatmullRomCurve3([center(.157+detail()*.069),arc(.215,.111),arc(.342,.064),arc(.51,.033),arc(.68,.017),arc(1,-.034)])
   const rootPath=path.getPoints(14)
   wood(rootPath,rootPath.map((_,j)=>a*(.026+1.46*(1-j/14)**1.35)),13,false,true)
   // Lateral roots start in the parent and trail gradually into the soil.
   const fork=(side,reach,idx,thick)=>{
    const pick=path.getPoint(idx),theta=t+turn*idx+side*.69
    const off=(s,h)=>V(pick.x+reach*s*sin(theta-.29*s*side),h,pick.z+reach*s*cos(theta-.29*s*side))
    const points=new T.CatmullRomCurve3([pick,off(.23,.017),off(.53,.009),off(.73,.004),off(.92,-.002),off(1,-.011)]).getPoints(11)
    wood(points,points.map((p,j)=>a*thick*(.058+(1-j/11)**1.47)),8)
   }
   fork(i%2?-1:1,.064+earth()*.047,.53+.06*earth(),.61)
   if(i%3===0)fork(i%2?1:-1,.069+.03*earth(),.58,.46)
  }
 }
 const curl=rng(1984+variant*31)
 const head=[1.98,1.96,2.047,1.966,2.02,2.17][variant]
 // Alternate phyllotaxy on a curved axis. Midrib follows a folded lanceolate
 // blade with a twisting tip. The medial crease catches light independently.
 function sprig(root,end,roll,light,tone,mature){
  const D=end.clone().sub(root),dir=D.clone().normalize()
  const P=dir.clone().cross(Math.abs(dir.y)>.97?east:up).normalize().applyAxisAngle(dir,roll)
  const k=leafRoll(),fresh=k<.159?1:0,burnished=leafRoll()<.033?1:0
  const hue=.77+.346*tone+.106*k
  const length=[.042,.037,.055][species]*(.835+.431*leafRoll())*mature
  const count=9+(leafRoll()*5|0)
  const lean=leafRoll()*1.24-.711
  for(let j=0;j<count;j++){
   const t=(j+1)/count*.897+.071
   const scale=length*(.78+leafRoll()*.497)*(1-.23*t)
   const base=root.clone().lerp(end,t)
   const F=P.clone().applyAxisAngle(dir,(j%2?1:-1)*1.476+lean*t+leafRoll()*.74)
   const along=F.clone().multiplyScalar(.74+leafRoll()*.48).addScaledVector(dir,j===count-1?2.24:.068+leafRoll()*.86).addScaledVector(up,(leafRoll()-.51)*1.09-.053).normalize()
   const W=along.clone().cross(Math.abs(along.y)>.962?east:up).normalize().applyAxisAngle(along,(leafRoll()-.54)*1.98)
   const N=W.clone().cross(along).normalize()
   if(N.y<0)N.negate()
   const width=scale*([.228,.263,.144][species]+.054*leafRoll()),curl=(leafRoll()-.68)*.251
   const mid=base.clone().addScaledVector(along,scale*.472).addScaledVector(N,scale*.094)
   const apex=base.clone().addScaledVector(along,scale).addScaledVector(N,scale*curl)
   const ambient=base.clone().sub(V(0,head-.132,0)).normalize()
   N.addScaledVector(ambient,.58).addScaledVector(up,.092).normalize()
   const shade=(.53+.31*t+.55*leafRoll())*light*(.838+.337*ambient.y+.259*fresh+.094*burnished)
   const red=hue+.209*fresh+1.11*burnished,blue=.796+.352*leafRoll()-.207*fresh-.21*burnished
   function node(p,dx,dy,lum){
    const norm=N.clone().addScaledVector(W,.41*dx).addScaledVector(along,.19-dy*curl*2.52).normalize()
    return foliage.vert(p,norm,(species+.5+.434*dx)/3,(.045+.909*dy)/3,shade*lum,red,blue)
   }
   const i=node(base,0,0,.517)
   // Broaden the shoulder near a short petiole rather than stretching
   // the mid-width directly to the branch. A twisted rim and drip tip
   // let near leaves be recognised against the bright sky.
   const flank=.689+.112*sin(j*2.17+k*7.31),twist=.161*cos(roll+j)
   for(let sign of [-1,1]){
    const w=flank*(1+sign*twist)
    const p=base.clone().lerp(mid,.523).addScaledVector(W,sign*w*width).addScaledVector(N,width*(.017-.43*sign*twist))
    node(p,sign*w,.242,.876)
   }
   node(mid.clone().addScaledVector(W,-width).addScaledVector(N,-.26*width),-1,.472,.93)
   node(mid,0,.472,1.09)
   node(mid.clone().addScaledVector(W,width).addScaledVector(N,-.21*width),1,.472,.847)
   for(let sign of [-1,1]){
    const w=(species===1?.692:.753)*(1-sign*.407*twist)
    const p=mid.clone().lerp(apex,.525).addScaledVector(N,width*(.022+sign*twist*.821)).addScaledVector(W,w*sign*width)
    node(p,sign*w,.748,1.046)
   }
   node(apex.addScaledVector(W,twist*width).addScaledVector(N,-width*.19),0,1,.98)
   foliage.idx.push(i,i+1,i+4,i,i+4,i+2,i+1,i+3,i+4,i+4,i+5,i+2,i+3,i+6,i+4,i+4,i+7,i+5,i+6,i+8,i+4,i+4,i+8,i+7)
  }
 }
 function fan(root,end,width,roll,light){
  const axis=end.clone().sub(root).normalize()
  const side=axis.clone().cross(Math.abs(axis.y)>.96?east:up).normalize().applyAxisAngle(axis,roll).multiplyScalar(width*.5)
  const tile=tipR()>.82?Math.floor(tipR()*3):species
  const uvx=tile/3,uvy=close?2/3:1/3
  const facet=side.clone().cross(axis).normalize()
  if(facet.dot(end.clone().sub(V(0,head,0)))<0)facet.negate()
  const tint=tipR()
  function pt(p,x,y){
   const n=V(p.x-lean*head,p.y-head+.29,p.z-tilt*head).normalize().addScaledVector(facet,.39).addScaledVector(axis,.253*y).normalize()
   const edge=Math.min(1,hypot(p.x-lean*head,p.z-tilt*head)+.27*Math.abs(p.y-head))
   const val=Math.max(.297,Math.min(1.61,(.311+.511*edge+.255*(p.y-1.31))*(.64+.47*y)*light))
   return foliage.vert(p,n,uvx+(.014+.972*x)/3,uvy+.0047+y*.324,val,.776+.368*tint,.809+.304*tint)
  }
  if(close){
   // Three bent sections per spray, with independently twisted edges.
   const curvature=(tipR()-.5)*.425,twist=(curl()-.5)*1.87
   for(let j=0;j<4;j++){
    const t=j/3
    const p=root.clone().lerp(end,t).addScaledVector(facet,width*curvature*sin(Math.PI*t))
    const wing=side.clone().applyAxisAngle(axis,twist*(t-.4)).multiplyScalar(.423+.41*sin(t*3.05)+.214*curl())
    const k=pt(p.clone().sub(wing),0,t)
    pt(p.clone().addScaledVector(facet,width*(curl()-.68)*.23),.5,t)
    pt(p.clone().add(wing),1,t)
    if(j)foliage.idx.push(k-3,k-2,k,k,k-2,k+1,k-2,k-1,k+1,k+1,k-1,k+2)
   }
   // Keep the terminal shoot physically connected to the woody skeleton.
   const endBud=end.clone().addScaledVector(axis,.017)
   wood([root.clone().lerp(end,-.078),endBud],[.0031,.00144],3)
   sprig(root.clone().lerp(end,.227),endBud,roll,light,tint,1)
   if(shoot()<.595){
    const origin=root.clone().lerp(end,.486)
    const fork=origin.clone().addScaledVector(axis,.054+shoot()*.04).addScaledVector(facet,(shoot()>.5?1:-1)*(.045+.047*shoot()))
    wood([origin,fork],[.0016,.00068],3)
    sprig(origin,fork,roll+.671,light,tint,.742)
   }
   return
  }
  if(mid)wood([root,end],[.0048,.0024],3)
  const turn=(curl()-.5)*1.55
  const wing=side.clone().applyAxisAngle(axis,turn).multiplyScalar(.76+.24*curl())
  const k=pt(root.clone().sub(side),0,0)
  pt(root.clone().add(side),1,0)
  const midBud=root.clone().lerp(end,.51).addScaledVector(facet,width*.154)
  pt(midBud.clone().sub(side),0,.51);pt(midBud.clone().add(side),1,.51)
  pt(end.clone().sub(wing),0,1);pt(end.clone().add(wing),1,1)
  foliage.idx.push(k,k+1,k+3,k,k+3,k+2,k+2,k+3,k+5,k+2,k+5,k+4)
 }
 // Distinct growth forms along the avenue: spreading, layered and upright.
 // Separate the lower spreading, bifurcated and narrow upright
 // silhouettes. Use one skeleton at all three distances.
 const growth=rng(5024821+variant*2123)
 const eastward=[.05,.163,-.114,-.091,.15,.066][variant]
 const lowest=[.638,.764,.592,.821,.555,.659][variant]
 const armCount=[15,16,17,17,18,14][variant]
 const umbrella=[.013,-.147,.154,-.089,-.118,.134][variant]
 const skirt=[-.01,-.023,.032,.069,-.009,.048][variant]
 const sweep=[1.03,1.14,.96,1.14,1.065,.842][variant]
 for(let j=0;j<armCount;j++){
  const f=(j+.37)/armCount,angle=j*2.39996+bias+.751*r()-.19,s=sin(angle),c=cos(angle)
  const ring=(.54+f*.444+.137*sin(f*5.42+1.51))*(1-Math.pow(f,2.19+variant*.172))**.592
  const vacancy=Math.cos(angle*3+bias-f*1.4)
  const vigor=.984+.128*vacancy+eastward*s
  const span=vigor*ring*(.767+.467*r())*sweep*(1+.12*cos(angle*2+bias))
  const y=head-.592+1.16*f+(r()-.5)*.51+skirt+umbrella*(2*f-1.3)+eastward*c*.86
  const whorl=variant===1||variant===4?Math.round(f*4.7)/4.7:f
  const branch=center(lowest+whorl*1.036+r()*.219+.041*species)
  const end=center(y).add(V(span*s,0,span*c))
  const drift=(r()-.5)*.557
  const waist=branch.clone().lerp(end,.30+.216*growth()).add(V(c*drift,-.14+r()*.272,-s*drift))
  const fore=waist.clone().lerp(end,.483).add(V((r()-.5)*.109,.014+.119*r(),(r()-.5)*.138))
  const thickness=taper*(.331+.272*r())*(1-.52*f)
  let line
  if(close){
   line=new T.CatmullRomCurve3([branch,branch.clone().lerp(waist,.416).add(V(-.025*c,.028,.027*s)),waist,fore,end])
   const sections=15
   wood(line.getSpacedPoints(sections),Array.from({length:sections+1},(_,k)=>{
    const t=k/sections
    return thickness*(.234+.905*(1-t)**.78+.303*Math.exp(-t*13))
   }),8)
  }
  else if(mid)wood([branch,waist,fore,end],[thickness*1.26,thickness*.76,thickness*.49,.006],5)
  else if(j<6)wood([branch,waist,end],[thickness*1.33,thickness*.711,.002],3)
  const parts=3+Math.floor(growth()*4)
  for(let l=0;l<parts;l++){
   const phase=angle+l*TAU/parts+1.23*r()
   const orbit=.069+.32*r()
   const delta=V(sin(phase)*orbit,(r()-.48)*.457,cos(phase)*orbit)
   const knot=end.clone().add(delta)
   const t=l%2===0?.19+.72*r():.12+.78*r()
   const start=close?line.getPoint(((l%2===0?2:3)+t)*.25):l%2===0?waist.clone().lerp(fore,t):fore.clone().lerp(end,t)
   const elbow=start.clone().lerp(knot,.63).add(V(.039*c,-.035+r()*.13,-.039*s))
   if(close){
    const twigLine=new T.QuadraticBezierCurve3(start,elbow,knot)
    wood(twigLine.getPoints(5),[.0103,.0087,.0068,.0048,.0031,.00172],5)
    // Unequal side shoots break the regular fan formed by equal-length tips.
    if(l===0||l===3){
     const take=twigLine.getPoint(.235+.26*sub()),bearing=phase+1.1+sub()*1.46
     const drop=V(sin(bearing)*.157,-.137-.143*sub(),cos(bearing)*.187)
     if(take.y+drop.y>.911){
      const unit=take.clone().addScaledVector(drop,.447).add(V(.042,.036,.021)),low=take.clone().add(drop)
      wood([take,unit,low],[.004,.0028,.00132],3)
      fan(unit,low,.19+sub()*.125,bearing,.758+.334*sub())
     }
    }
    const branches=3+l%2
    for(let b=0;b<branches;b++){
     const p=twigLine.getPoint(.337+.654*tipR())
     const alpha=phase+(b-(branches-1)*.5)*1.274+tipR()*.575
     const length=.172+.219*tipR()
     const dir=V(sin(alpha)*length,(tipR()-.58)*.384+.005+f*.094+skirt,cos(alpha)*length)
     const stem=p.clone().addScaledVector(dir,.383)
     wood([p,stem],[.0043,.0023],3)
     fan(p.clone().lerp(stem,.59),p.clone().add(dir),.236+.176*tipR(),TAU*tipR(),.811+tipR()*.6)
    }
    if(l%2===0){
     const stem=twigLine.getPoint(.277),end=knot.clone().add(V(.039,.149,.074))
     fan(stem,end,.438,TAU*tipR(),.93)
    }
   }else if(mid){
    wood([start,knot],[.009,.003],3)
    const tip=knot.clone().addScaledVector(delta,.77).add(V(s*.072,.086,c*.072))
    fan(start.clone().lerp(knot,.321),tip,.647+tipR()*.175,TAU*tipR(),1.024+tipR()*.277)
    if(l%2===0)fan(end.clone().sub(V(.044,.135,.032)),tip.clone().add(V(.082,.149,.065)),.688,TAU*tipR(),1.018)
   }
  }
  if(far){
   const p=end.clone().add(V(-s*.247,-.465,-c*.247))
   fan(p,end.clone().add(V(s*.47,.396,c*.47)),1.064,.37+tipR()*1.75,1.159)
   if(j%2===0)fan(end.clone().sub(V(.295,.26,.345)),end.clone().add(V(.351,.374,.303)),1.014,1.86+tipR(),1.132)
  }
 }
 const woodGeo=bark.finish();woodGeo.userData.spine=center;return [woodGeo,foliage.finish()]
}
export function grove(THREE,scene,trees,scanBark) {
  const T=THREE,beds=understory(T,scene,trees);
  const branchTex=new T.CanvasTexture(paintFoliage()),barkTex=new T.CanvasTexture(paintBark());
  branchTex.colorSpace=T.SRGBColorSpace;branchTex.anisotropy=6;
  barkTex.colorSpace=T.SRGBColorSpace;barkTex.wrapS=barkTex.wrapT=T.RepeatWrapping;barkTex.anisotropy=6;
  const bark=new T.MeshStandardMaterial({map:barkTex,vertexColors:true,roughness:.914})
  bark.userData.bark=true
  bark.onBeforeCompile=shader=>{
    shader.uniforms.scanBark={value:scanBark}
    shader.fragmentShader='uniform sampler2D scanBark;\n'+shader.fragmentShader
     .replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      vec2 coords=vMapUv*vec2(2.,1.);
      vec4 relief=texture2D(scanBark,coords);
      float reach=1.-smoothstep(8.,31.,length(vViewPosition));
      diffuseColor.rgb*=1.+reach*clamp(3.07*(relief.a-.431),-.691,1.16);
      roughnessFactor=clamp(mix(roughnessFactor,relief.b,reach),.55,.986);
      // Cotangent frame follows the actual local axis of roots and branches.
      vec3 x=-dFdx(vViewPosition),y=-dFdy(vViewPosition);
      vec3 bx=cross(y,normal),by=cross(normal,x);
      vec2 u=dFdx(coords),v=dFdy(coords);
      vec3 t=bx*u.x+by*v.x,b=bx*u.y+by*v.y;
      float q=inversesqrt(max(1e-16,max(dot(t,t),dot(b,b))));
      normal=normalize(normal+reach*1.89*q*(t*(relief.r-.5)+b*(relief.g-.5)));
     `)
  };
  const coverage=!matchMedia('(max-width:760px)').matches&&!(navigator.deviceMemory<6)
  const leafMaterials=[.262,.293,.189].map(alphaTest=>{
    const m=new T.MeshLambertMaterial({map:branchTex,alphaTest,alphaToCoverage:coverage,side:T.DoubleSide,vertexColors:true});
    // Use the normal of the crown instead of the individual card. A small diffuse
    // transmission term keeps leaf undersides translucent against the sky.
    m.onBeforeCompile=shader=>{
      const normal=T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;','');
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <normal_fragment_begin>',normal)
        .replace('#include <alphatest_fragment>',`
          #ifdef ALPHA_TO_COVERAGE
           float edgeWidth=clamp(.47*fwidth(diffuseColor.a),.085,.219);
           diffuseColor.a=smoothstep(alphaTest-edgeWidth,alphaTest+edgeWidth,diffuseColor.a);
           if(diffuseColor.a<.039)discard;
          #else
           #include <alphatest_fragment>
          #endif
         `)
        .replace('#include <lights_lambert_fragment>',`
          vec3 passLight=vec3(.126,.138,.097);
          #if NUM_DIR_LIGHTS > 0
            vec3 sunToView=directionalLights[0].direction;
            float against=max(0.,dot(-normalize(vViewPosition),sunToView));
            float thin=max(0.,-dot(normal,sunToView));
            passLight+=directionalLights[0].color*(.047+.189*against*against)*thin*vec3(1.1,1.,.49);
          #endif
          totalEmissiveRadiance+=passLight*diffuseColor.rgb;
          #include <lights_lambert_fragment>
         `);
    };
    return m;
  });
  const summer=[0x899d56,0x678854,0x82a252,0x629050,0x62814b,0x6b8655,0x788e45,0x719153,0x829344,0x58864c,0x6a8b3e,0x628459];
  const yellow=[0xddd059,0xd3ae38,0xe29932,0xddaa38,0xeeb745,0xe19829,0xcdb336];
  const buckets=Array.from({length:6},()=>[]);
  for(const tree of trees){
    const [x,y,z,h,radius,seed]=tree
    if(!Number.isFinite(h+radius+x+y+z)||h<=0||radius<=0)continue;
    const r=rng(seed*16691^Math.imul(Math.round(x*62),43991)^Math.imul(Math.round(z*37),49132)),i=seed%100;
    const variant=(h/radius>3.9&&r()<.6?2:Math.floor(r()*3))+(r()<.5?0:3);
    const palette=i<2?yellow:summer;
    const leafColor=new T.Color(palette[Math.floor(palette.length*r())]).multiplyScalar(.994+r()*.216);
    const woodColor=new T.Color([0xe3dbd3,0xbec0bc,0xe3d8c0,0xece5de,0xddd5ce,0xd4d4c9][variant]).multiplyScalar(.81+.31*r());
    const mat=new T.Matrix4().makeRotationY(TAU*r());
    const base=beds.base(x,z)
    // Navigation builds its tree cylinders from this same list after grove().
    if(base&&Math.hypot(base.x-x,base.z-z)>.05){tree[0]=base.x;tree[2]=base.z}
    const mass=rng((seed*9401)^Math.round(x*981+z*519))
    const ext=.882+.218*mass()
    mat.scale(new T.Vector3(radius*ext,h/3*(.94+mass()*.118),radius*(.811+r()*.297))).setPosition(base?.x??x,(base?.y??y)-.028,base?.z??z);
    // A smooth deformation above the fork is shared by bark and all foliage.
    // Matrix rotation and the local branch direction set a different silhouette per tree.
    const a=r()-.5,b=r()-.5
    mat.elements[4]+=radius*a*.188
    mat.elements[6]+=radius*b*.164
    buckets[variant].push({center:new T.Vector3(x,y+.56*h,z),bound:h*.554+radius*.38,mat,leafColor,woodColor});
  }
  const batches=buckets.map((bucket,j)=>{
    if(!bucket.length)return [];
    return [0,1,2].map(lod=>geometrySet(T,j,lod).map((geo,k)=>{
      const o=new T.InstancedMesh(geo,k?leafMaterials[lod]:bark,bucket.length);
      o.name='Arboretum • '+(k?'foliage':'branches')+' '+j+' / '+lod;
      o.count=0;o.frustumCulled=false;o.receiveShadow=lod!==2;o.castShadow=true;
      o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      o.setColorAt(0,new T.Color());o.instanceColor.setUsage(T.DynamicDrawUsage);
      scene.add(o);return o;
    }));
  });
  const clip=new T.Matrix4(),frustum=new T.Frustum(),sphere=new T.Sphere(),last=new T.Vector3(1e7,1e7,1e7),rotation=new T.Quaternion();
  let lastLow,projectionScale=0;
  function update(camera,low=false) {
    beds.update(camera,low)
    const cp=camera.position;
    if(lastLow===low&&cp.distanceToSquared(last)<3.24&&Math.abs(camera.quaternion.dot(rotation))>.99977&&projectionScale===camera.projectionMatrix.elements[5])return;
    last.copy(cp);rotation.copy(camera.quaternion);lastLow=low;projectionScale=camera.projectionMatrix.elements[5];
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(let j=0;j<buckets.length;j++){
      const bucket=buckets[j],bs=batches[j];if(!bucket.length)continue;
      const counts=[0,0,0];
      for(const tree of bucket){
        const {center,bound,mat,leafColor,woodColor}=tree;
        const dist=cp.distanceTo(center)-bound;
        if(cp.y<48 && dist>(low?1090:1640))continue;
        if(dist>(low?54:97)){
          sphere.center.copy(center);sphere.radius=bound+15+dist*.079;
          if(!frustum.intersectsSphere(sphere))continue;
        }
        const level=dist<(low?16:32)?0:dist<(low?86:147)?1:2;
        const [a,b]=bs[level],i=counts[level]++;
        a.setMatrixAt(i,mat);a.setColorAt(i,woodColor);
        b.setMatrixAt(i,mat);b.setColorAt(i,leafColor);
      }
      for(let l=0;l<3;l++)for(const m of bs[l]){
        m.count=counts[l];m.visible=m.count>0;
        if(m.visible){
          for(const attr of [m.instanceMatrix,m.instanceColor]) {
            attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*attr.itemSize);attr.needsUpdate=true;
          }
          m.boundingSphere=null;
        }
      }
    }
  }
  // Reconcile the static root collar with the leaning, wind-ready tree.
  function bindRoots(model){
   model.traverse(o=>{
    if(!o.isMesh||!o.userData.origin?.startsWith('Tree pit'))return
    const pos=o.geometry.attributes.position
    let selected,axis,best=Infinity
    for(let k=0;k<buckets.length;k++)for(const item of buckets[k]){
     const d=Math.hypot(item.center.x-pos.getX(0),item.center.z-pos.getZ(0))
     if(d<best){selected=item.mat;axis=batches[k][0][0].geometry.userData.spine;best=d}
    }
    if(!selected||best>1.6)return
    const m=selected.elements,ng=m[12]<30,x=ng?11.07:52.03,y=ng?.055:.164,z=ng?141.01:113.03
    for(let i=0;i<pos.count;i++){
     const h=pos.getY(i),a=T.MathUtils.smoothstep(h-y,.016,.255)
     const p=axis((h-m[13])/m[5]).applyMatrix4(selected)
     const u=T.MathUtils.lerp(pos.getX(i),p.x+(pos.getX(i)-x)*.34,a)
     const v=T.MathUtils.lerp(pos.getZ(i),p.z+(pos.getZ(i)-z)*.34,a)
     pos.setXYZ(i,u,h,v)
    }
    pos.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere()
   })
  }
  return {update,bindRoots};
}
