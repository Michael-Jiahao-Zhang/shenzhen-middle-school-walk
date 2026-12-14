// Vector plan for the current campus. Points and map use the same metre grid.
export function atlas(canvas,site,data,items,lang,pick,current,state,ids){
 const ctx=canvas.getContext('2d'),ng=site==='ng',D=Math.min(2,devicePixelRatio)
 let rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height,x,z,scale,base,points=[],drag=null
 const project=(u,v)=>[w/2+(u-x)*scale,h/2+(v-z)*scale]
 function path(points,c,pen,size=1,closed=true){
  if(!points?.length)return
  ctx.beginPath();for(let a of points)ctx.lineTo(...project(...a))
  if(closed)ctx.closePath()
  if(c){ctx.fillStyle=c;ctx.fill()}
  if(pen){ctx.strokeStyle=pen;ctx.lineWidth=size;ctx.stroke()}
 }
 function circle(x,y,r,c,stroke=null){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
  if(stroke){ctx.lineWidth=1.7;ctx.strokeStyle=stroke;ctx.stroke()}
 }
 function draw(){
  ctx.setTransform(D,0,0,D,0,0);ctx.lineJoin='round';ctx.lineCap='round'
  ctx.fillStyle='#e3e7df';ctx.fillRect(0,0,w,h)
  for(let [p,w] of data.roads)path(p,null,'#faf9f2',Math.max(2,scale*w),false)
  for(let p of data.boundary)path(p,'#f9f5e9','#b4bda5',1.6)
  if(ng){
   path(data.river,null,'#96c6d2',scale*15,false)
   path([[-74,120],[64,120],[64,155],[-74,155]],'#faf5eb')
   path([[-13,5],[13,5],[13,45],[-13,45]],'#b6c990')
  }else for(let p of [[[-84,50],[-25,53]],[[-72,-84],[-22,-81]]])path(p,null,'#bca992',6*scale,false)
  for(const [a,,b,,r] of data.trees)circle(...project(a,b),r*scale,'#9fba8390')
  let i=0
  for(let p of data.map){
   let sport=ng?i===0:i>=7
   path(p,sport?'#a7c29e':'#dbbaa2',sport?'#819c72':'#bf9980',.8);i++
  }
  if(ng){
   for(let p of [[[-75,-28],[-75,27],[-24,27],[-24,-28]],[[21,-28],[86,-28],[86,27],[21,27]],[[20,30],[62,30],[62,83],[20,83]],[[-77,31],[-25,31],[-25,80],[-77,80]]])path(p,'#e5c9b6')
   path([[11,-94],[67,-132]],null,'#ceac98',5*scale,false);path([[106,-25],[106,-98]],null,'#ceac98',7*scale,false)
  }
  if(ids?.length){
   ctx.setLineDash([5,4]);path(ids.map(k=>items.find(q=>q[0]===k)[3]).map(([u,_,v])=>[u,v]),null,'#a14a30',2,false);ctx.setLineDash([])
  }
  points=[];let occupied=[]
  for(let e of [...items].filter(i=>i[3]).sort((a,b)=>(a[0]!==current)-(b[0]!==current))){
   const [u,,v]=e[3],[a,b]=project(u,v)
   if(a<0||b<0||a>w||b>h)continue
   let label=e[1+lang],sel=e[0]===current,route=ids?.indexOf(e[0])??-1
   ctx.font=(sel?'bold ':'500 ')+(w<500?11:12)+'px -apple-system, sans-serif'
   let W=ctx.measureText(label).width+10
   const color=sel||route>=0?'#b34828':'#164d43'
   circle(a,b,route>=0?9:sel?7:4.7,color,'#fff')
   if(route>=0){ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(''+(route+1),a,b+3.6)}
   points.push([a-8,b-8,16,16,e[0]])
   for(let [l,t] of [[a-W/2,b-29],[a-W/2,b+10],[a+10,b-9],[a-W-10,b-9]]){
    if(l<1||t<1||l+W>w-1||t+19>h-2||occupied.some(([L,T,P])=>Math.abs(T-t)<22&&L<l+W+3&&l<L+P+3))continue
    ctx.fillStyle=sel?color:'#fffff8ee';ctx.beginPath();ctx.roundRect(l,t,W,19,4);ctx.fill()
    ctx.fillStyle=sel?'white':color;ctx.textAlign='center';ctx.fillText(label,l+W/2,t+13.5)
    occupied.push([l,t,W]);points.push([l,t,W,19,e[0]]);break
   }
  }
  if(state){
   let fly=state.mode==='fly',[px,py]=project(fly?state.tx:state.x,fly?state.tz:state.z)
   ctx.save();ctx.translate(px,py);ctx.rotate(state.angle)
   ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(6,6);ctx.lineTo(0,3);ctx.lineTo(-6,6);ctx.closePath();ctx.lineWidth=3;ctx.strokeStyle='white';ctx.stroke();ctx.fillStyle='#246cbe';ctx.fill();ctx.restore()
  }
  ctx.save();ctx.translate(w-26,33);ctx.rotate(ng?.254:0);ctx.fillStyle='#34584c';ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6,11);ctx.lineTo(0,7);ctx.lineTo(-6,11);ctx.closePath();ctx.fill();ctx.textAlign='center';ctx.font='bold 11px sans-serif';ctx.fillText('N',0,-12);ctx.restore()
 }
 function fit(){
  let rect=canvas.getBoundingClientRect();w=rect.width;h=rect.height;canvas.width=Math.round(w*D);canvas.height=Math.round(h*D)
  base=Math.min((w-30)/(ng?570:490),(h-44)/(ng?382:400));scale=base;x=ng?-12:25;z=ng?-13:-35;draw()
 }
 function zoom(s){scale=Math.max(base*.76,Math.min(base*5,scale*s));draw()}
 function locate(){if(state){x=state.mode==='fly'?state.tx:state.x;z=state.mode==='fly'?state.tz:state.z;scale=Math.max(scale,base*1.84);draw()}}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.offsetX,e.offsetY,x,z]}
 canvas.onpointermove=e=>{if(!drag)return;x=drag[2]-(e.offsetX-drag[0])/scale;z=drag[3]-(e.offsetY-drag[1])/scale;draw()}
 canvas.onpointerup=e=>{
  if(!drag)return
  if(Math.hypot(e.offsetX-drag[0],e.offsetY-drag[1])<5){
   let a=points.find(([x,y,w,h])=>x<=e.offsetX&&e.offsetX<x+w&&y<=e.offsetY&&e.offsetY<y+h)
   if(a)pick(a[4])
  }
  drag=null
 }
 canvas.onpointercancel=()=>drag=null
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-.002*e.deltaY))}
 fit()
 return {fit,zoom,locate}
}
