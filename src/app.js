
const manifest={"ng":[["assets/ng-406c3ebfc1db92.bin",6291456],["assets/ng-0aac07486c0f0c.bin",6291456],["assets/ng-ab65680a219482.bin",6291456],["assets/ng-3201c60a788ed1.bin",6291456],["assets/ng-adacd5d484d9e0.bin",6291456],["assets/ng-d14ffa3687a7f1.bin",6291456],["assets/ng-92ffb43a37e0ed.bin",6291456],["assets/ng-8a8cd5817cd58c.bin",6291456],["assets/ng-8055e979c003db.bin",6291456],["assets/ng-f318958566eccd.bin",6291456],["assets/ng-b7805cf272699b.bin",6291456],["assets/ng-48208b474b3eb5.bin",5226991]],"dm":[["assets/dm-dfb2fdc350ccf1.bin",6291456],["assets/dm-a44bd6366c3a18.bin",6291456],["assets/dm-fa44390b646bf2.bin",6291456],["assets/dm-6cff221b74564a.bin",6291456],["assets/dm-8964147ae57693.bin",6291456],["assets/dm-6a80b3ad79c1df.bin",6291456],["assets/dm-3659b30fc616de.bin",6291456],["assets/dm-2aff3ed5d08462.bin",6291456],["assets/dm-bb663d2b3ae74b.bin",6291456],["assets/dm-bba54dff54ba9f.bin",6291456],["assets/dm-0a3f35a45ba7f4.bin",6291456],["assets/dm-d893f8b61ed534.bin",6291456],["assets/dm-98a7a89bdd1f63.bin",6291456],["assets/dm-3203386213851e.bin",3663649]],"sky":[["assets/sky-7d041ffbf6cd0f.bin",6291456],["assets/sky-59fef7f10d6d34.bin",1747190]],"ng-contact":[["assets/ng-contact-3261dc0dae1f3b.bin",1478789]],"dm-contact":[["assets/dm-contact-53d5792b3c397c.bin",1482007]],"ng-gi":[["assets/ng-gi-2f955340dececc.bin",6291456],["assets/ng-gi-8764a36605b70e.bin",3777681]],"dm-gi":[["assets/dm-gi-47e91905bb5e96.bin",6291456],["assets/dm-gi-79ac8ceb900d52.bin",4311503]]}
async function unpackCampus(k,fn){
 const ids=['sky',k+'-contact',k+'-gi',k]
 const jobs=ids.flatMap(id=>manifest[id])
 const loaded=new Map(),payload=new Map()
 const total=jobs.reduce((n,j)=>n+j[1],0)
 let done=0
 async function worker(){
  while(jobs.length){
   const [url,size]=jobs.shift()
   for(let i=0;i<3;i++){
    try{
     const r=await fetch(url,{signal:AbortSignal.timeout(90000)})
     if(!r.ok)throw Error('HTTP '+r.status)
     const part=await r.blob()
     if(part.size!==size)throw Error('Incomplete download')
     loaded.set(url,part);done+=size;fn(.04+.75*done/total)
     break
    }catch(e){
     if(i===2)throw e
     await new Promise(res=>setTimeout(res,600*(i+1)))
    }
   }
  }
 }
 await Promise.all(Array.from({length:5},worker))
 for(const id of ids)payload.set(id,new Blob(manifest[id].map(([url])=>loaded.get(url))))
 window.campusBytes=async id=>new Response(payload.get(id).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 return window.campusBytes(k)
}
import {extra,shotSite} from './angles.js'
import {byId,at} from './buildings.js'
import {showGuide,matching} from './guide.js'
let populated=true,shooting=false,autoPhoto=false
const nearLinks={dmCourts:'dmNorthBridge',dmBridge:'dmSouthBridge',ngCity:'ngFlow',ngRoadWet:'ngDropWet',dmStreetEdge:'dmCycle',dmCycle:'dmRack',track:'ngSprint',stream:'ngBank',dmKey:'dmBronze',dmTree:'dmRoots',residence:'ngLiving',river:'ngEnd',dmDorm:'dmLiving',dmCity:'dmCitySun',court:'ngTurf',ngLawn:'ngTurf',library:'ngArc',ngBench:'ngBag',ngTurf:'ngClose',ngClose:'ngPark',dining:'ngWindow',dmRamp:'dmMeadow',dmTrack:'dmPitch',dmPitch:'dmNorthStand',dmNorthStand:'dmStandExit',dmStandExit:'dmNorthWall',dmNorthWall:'dmNorthBridge',roofgarden:'ngAtrium',dmBronze:'dmFace',dmFace:'dmFold',dmFold:'dmStone',dmStone:'dmMotto',dmXiude:'dmMotto',clock:'ngDial',ngDial:'ngDialView',ngDialView:'ngLower',ngLower:'ngStair',dmFoyerB:'dmEntry',dmGate:'dmLowSunWet',dmCurb:'dmTree',dmRack:'dmWing'}
let chosen=null,reader=null,returnFocus=null
import {create} from './world.js'
import {library,routes,highlights,names} from './tour.js'
import {ico} from './icons.js'
import {atlas} from './atlas.js'
import {images,plans} from './assets.js'
import camera from './camera.json'
const $=id=>document.getElementById(id),t=(a,b)=>en?b:a,title=e=>e[en+1],tip=e=>e[en+4],body=document.body
let en=0,site='ng',curr,world,state,busy=false,visible=true,warm=false,rain=false,modal='',sheet,route=null,index=0,timer=null,openStrip=false,guidePins=[],canvas
const find=k=>library[site].find(v=>v[0]===k)
const wait=()=>new Promise(r=>requestAnimationFrame(r))
const label=(el,text)=>{el.title=text;el.setAttribute('aria-label',text)}
function icon(id,name,text,long=false){
 let b=$(id);b.innerHTML=ico(name)+(long?text:'');label(b,text)
}
function showStrip(f){
 openStrip=f;body.classList.toggle('opened',f);$('tray').hidden=!f
 $('galleryBtn').setAttribute('aria-expanded',f)
 if(f)scrollToCard()
 if(state)markers(state)
}
function scrollToCard(){
 let a=$('strip').querySelector('.on')
 if(a)$('strip').scrollLeft=a.offsetLeft-$('strip').clientWidth*.5+a.clientWidth*.5
}
function photoControls(){
 const flag=$('photography')
 icon('photography','camera',shooting?t('退出摄影 · P','Leave photo mode · P'):t('摄影 · P','Photo mode · P'))
 flag.setAttribute('aria-pressed',shooting)
 $('photobar').hidden=!shooting
 $('lens').hidden=!world?.optical
 $('saveFrame').textContent=t('保存照片','Save PNG')
 label($('lens'),t('对焦距离','Focus distance'))
 $('lens').options[0].text=t('自动对焦','Auto focus')
 $('lens').options[4].text=t('全景深','Deep focus')
 label($('exitPhoto'),t('退出摄影','Leave photo mode'))
}
function togglePhoto(on,automatic=false){
 autoPhoto=automatic
 shooting=on;world.still(on)
 if(on){stop();if(openStrip)showStrip(false)}
 else{$('lens').value=0;world.focus(0)}
 photoControls()
}
function tools(){
 document.documentElement.lang=en?'en':'zh-CN'
 $('brand').querySelector('strong').textContent=t('深中漫游','Shenzhen Middle School')
 $('brand').querySelector('small').textContent=t('Shenzhen Middle School','Campus Walk  ·  Luohu')
 label($('brand'),t('返回全景','Reset view'))
 document.querySelectorAll('[data-site]').forEach(b=>{b.textContent=names[b.dataset.site][en];b.setAttribute('aria-pressed',b.dataset.site===site)})
 icon('air','air',t('飞行','Fly'),true);icon('fly','fly',t('鸟瞰','Aerial'),true);icon('walk','walk',t('步行','Walk'),true)
 label($('air'),t('自由飞行 · F','Free flight · F'))
 icon('rise','rise',t('上升 · 空格或 E','Rise · Space / E'));icon('sink','sink',t('下降 · Q 或 C','Descend · Q / C'))
 icon('level','level',t('恢复水平视角 · X','Level camera · X'))
 $('returnFilm').textContent=t('← 继续观影','← Resume film')
 if(!$('returnFilm').hidden){
  const url=new URL($('returnFilm').href)
  if(en)url.searchParams.set('lang','en')
  else url.searchParams.delete('lang')
  $('returnFilm').href=url.href
 }
 icon('map','map',t('地图','Map'),true);icon('routes','routes',t('导览','Tours'),true)
 icon('guide','book',t('建筑','Buildings'),true);label($('guide'),t('建筑图册','Building guide'))
 photoControls()
 icon('crowd',populated?'people':'empty',populated?t('隐藏行人 · N','Hide people · N'):t('显示行人 · N','Show people · N'))
 $('crowd').setAttribute('aria-pressed',populated)
 icon('rain','rain',rain?t('恢复干燥地面 · R','Dry surfaces · R'):t('雨后积水与倒影 · R','After rain · R'))
 $('rain').setAttribute('aria-pressed',rain)
 icon('light',warm?'dusk':'sun',warm?t('切换至日光','Daylight'):t('切换至夕阳','Sunset'))
 $('language').textContent=t('EN','中文');label($('language'),t('English','简体中文'))
 icon('help','help',t('操作说明','Controls'));icon('fullscreen','fullscreen',t('切换全屏','Toggle full screen'))
 icon('expand','hide',t('隐藏界面 · H','Hide controls · H'));icon('restore','restore',t('恢复界面','Show controls'))
 icon('north','north',t('指向正北','Face north'));icon('home','home',t('全校鸟瞰','Campus overview'))
 icon('in','in',t('拉近 / 前进','Zoom in / Forward'));icon('out','out',t('拉远 / 后退','Zoom out / Back'))
 icon('mark','pin',visible?t('隐藏地标','Hide pins'):t('显示地标','Show pins'))
 icon('prev','prev',t('向左翻页','Previous landmarks'));icon('next','next',t('向右翻页','More landmarks'))
 icon('close','close',t('关闭','Close'))
 $('mark').style.color=visible?'#b34e30':''
 $('galleryBtn').innerHTML='<img alt="" src="'+images[site==='ng'?'gate':'dmGate']+'">'+t('地标','Places')+'<small>'+ (library[site].length+extra[site].length)+'</small>'+ico('up')
 $('strip').innerHTML=library[site].map(e=>'<button class="card" data-go="'+e[0]+'"><img loading="lazy" alt="" src="'+images[e[0]]+'"><span>'+title(e)+'</span></button>').join('')
 $('strip').insertAdjacentHTML('beforeend',extra[site].map(e=>'<button class="card" data-shot="'+e[0]+'"><img loading="lazy" alt="" src="'+images[e[0]]+'"><span>'+title(e)+'</span></button>').join(''))
 // Put the two landmark sequences next to each panorama.
 const strip=$('strip')
 const line=site==='ng'?'gate ngClass ngChat ngRun ngSeal clock ngStone ngDial ngLower ngStair ngDialView ngLiving ngEnd ngSprint ngBank ngFlow ngDropWet':'dmKey dmClass dmChat dmRead dmRun dmSky dmPortrait dmBronze dmFace dmFold dmStone dmMotto dmXiude dmLiving dmCitySun dmRoots dmCycle dmRack'
 for(const id of line.split(' ').reverse()){
  const card=strip.querySelector('[data-go="'+id+'"],[data-shot="'+id+'"]')
  if(card)strip.insertBefore(card,strip.children[1])
 }
 $('pins').replaceChildren()
 guidePins=highlights[site].split(' ').map(k=>{
  const a=find(k),b=document.createElement('button');b.className='pin';b.textContent=title(a);b.dataset.go=k;b.hidden=true;$('pins').append(b)
  return [a,b]
 })
 info();if(state)markers(state)
}
function markMode(mode){
 for(const name of ['fly','air','walk']){
  const el=$(name),active=name===mode
  if(el.classList.contains('on')!==active)el.classList.toggle('on',active)
  if(el.getAttribute('aria-pressed')!==String(active))el.setAttribute('aria-pressed',active)
 }
}
function markers(s){
 state=s
 if(shooting)$('lens').hidden=!world?.optical
 markMode(world?.mode||s.mode)
 $('airPanel').hidden=s.mode!=='air'
 if(s.mode==='air'){
  const caption=t('高度 ','Alt ')+s.y.toFixed(1)+' m　'+t('俯仰 ','Pitch ')+Math.round(s.pitch*180/Math.PI)+'°'
  if($('altitude').textContent!==caption)$('altitude').textContent=caption
 }
 $('north').firstChild.style.transform='rotate('+((site==='ng'?.254:0)-s.angle)+'rad)'
 const ok=visible&&s.mode==='fly'&&s.dist>145&&!modal
 let occupied=[],mobile=innerWidth<760
 for(let [e,b] of guidePins){
  let xy=ok&&world?.project(...e[3])
  if(!xy){b.hidden=true;continue}
  let [x,y]=xy,H=mobile?23:27,W=(en?6.6:mobile?10:12)*title(e).length+22
  y-=H+17
  if(x<W/2+5||x>innerWidth-60-W/2||y<(mobile?103:78)||y>innerHeight-(openStrip?243:116)||occupied.some(([a,z,w])=>Math.abs(z-y)<H+17&&Math.abs(a-x)<(w+W)/2+7)){b.hidden=true;continue}
  occupied.push([x,y,W]);b.hidden=false;b.style.transform='translate(calc('+Math.round(x)+'px - 50%),'+Math.round(y)+'px)'
  b.classList.toggle('hot',e===curr)
 }
}
function info(){
 const e=curr,d=$('info')
 document.querySelectorAll('#strip button').forEach(b=>b.classList.toggle('on',(b.dataset.go||b.dataset.shot)===e[0]))
 if(openStrip)scrollToCard()
 const doc=chosen||at[e[0]]
 d.hidden=world?.mode==='air'||e[0]===site&&!chosen
 if(d.hidden)return
 let html=route?'<small>'+route[en]+'　'+(index+1)+' / '+route[3].length+'</small>':''
 html+='<div class="row"><h2>'+title(e)+'</h2><button class="i" id="clear" aria-label="'+t('关闭介绍','Dismiss')+'">'+ico('close')+'</button></div><p>'+tip(e)+'</p>'
 if(doc){
  const intro=doc.text[en].match(en?/^[^.]*\./:/^[^。]*。/)?.[0]||doc.text[en]
  if(chosen||['dmXiude','dmScience','dmChengmei','dmLixing','dmTeaching','dmDorm','residence','library','bridge','dining','gym','dmKey'].includes(e[0]))html=html.replace('<p>'+tip(e)+'</p>','<p>'+intro+'</p>')
  html+='<button id="readBuilding" data-same="'+doc.title[en].startsWith(title(e))+'">'+ico('book')+'<span class="gFull">'+doc.title[en]+'</span><span class="gShort">'+t('阅读介绍','Read guide')+'</span><em>'+t('中 / EN','EN / 中')+'</em>'+ico('next')+'</button>'
 }
 const nearId=nearLinks[e[0]],nextPhoto=extra[site].find(v=>v[0]===nearId)
 if(nextPhoto&&!route)html+='<button class="closer" data-shot="'+nearId+'">'+ico('camera')+title(nextPhoto)+ico('next')+'</button>'
 if(route)html+='<div id="pager" class="row"><button class="move" id="back" '+(index===0?'disabled':'')+'>'+ico('prev')+t('上一站','Back')+'</button><button class="move" id="forward">'+(index===route[3].length-1?t('结束','Finish'):t('下一站','Next'))+ico('next')+'</button><button id="play">'+ico(timer?'pause':'play')+(timer?t('暂停','Pause'):t('自动','Play'))+'</button></div>'
 d.innerHTML=html
 if(doc)$('readBuilding').onclick=()=>openPanel('guide',doc.id)
 $('clear').onclick=()=>{stop();route=null;d.hidden=true}
 if(route){
  $('back').onclick=()=>{stop();tour(index-1)}
  $('forward').onclick=()=>{stop();tour(index+1)}
  $('play').onclick=()=>{if(timer)stop();else timer=setInterval(()=>tour(index+1),9000);info()}
 }
}
function stop(){if(timer)clearInterval(timer);timer=null}
function tour(i){
 if(i>=route[3].length){stop();route=null;go(site);return}
 index=i;go(route[3][index],true)
}
function dismiss(){
 reader=null;document.querySelector('.chrome').inert=false;$('pins').inert=false
 if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true})
 returnFocus=null;modal='';sheet=null;$('layer').hidden=true;$('inner').replaceChildren()
 if(world)world.lock=false
 if(state)markers(state)
}
function go(k,keep=false,profile=null){
 if(busy||!world)return
 if(autoPhoto&&!(camera[k]?.[4]<1.16))togglePhoto(false)
 if(!keep){stop();route=null}
 if(modal)dismiss()
 chosen=profile;curr=find(k)||library[site][0]
 world.view(camera[k]||plans[site].views[k]||null,k)
 markMode(world.mode)
 if(openStrip)showStrip(false)
 info()
}
function photo(id){
 const k=id.replace(/Wet$/,''),row=extra[site].find(e=>e[0]===id)
 if(!row&&!find(id))return
 const wet=id.endsWith('Wet'),sun=k.endsWith('Sun')
 if(sun!==warm)world.light(warm=sun)
 if(wet!==rain)world.rain(rain=wet)
 go(k)
 if(row&&camera[k]?.[4]<1.16&&world.optical&&!shooting)togglePhoto(true,true)
 if(row){
  const txt=row.length>4?row.slice(3):['拖动环顾四周，点水滴切换干湿路面。','Drag to look around. Tap the raindrop to switch between wet and dry paving.']
  curr=[...row.slice(0,3),null,...txt]
 }
 tools()
}
function setMode(mode){
 if(!world||world.mode===mode)return
 stop();route=null;showStrip(false)
 if(mode==='walk'&&world.mode==='fly'&&state.dist>245){go(site==='ng'?'gate':'dmGate');return}
 if(autoPhoto)togglePhoto(false)
 world.switchMode(mode)
 markMode(world.mode)
 $('info').hidden=true
}
function focus(f){body.classList.toggle('focus',f);$('restore').hidden=!f}
function results(){
 const clean=s=>s.toLowerCase().replace(/[\s·.\-]/g,'')
 const q=clean($('query').value)
 let entries=library[site].filter(e=>clean(e[1]+e[2]+e[6]).includes(q))
 const hits=q?matching(site,q).map(d=>'<button class="item hit" data-article="'+d.id+'"><img alt="" src="'+images[d.stop]+'"><span><b>'+d.title[en]+'</b><small>'+t('建筑图册','Building guide')+' · '+d.title[1-en]+'</small></span></button>').join(''):''
 const placeRows=entries.map(e=>'<button class="item '+(e===curr?'on':'')+'" data-go="'+e[0]+'"><img loading="lazy" alt="" src="'+images[e[0]]+'"><span><b>'+title(e)+'</b><small>'+e[2-en]+'</small></span></button>').join('')
 const first=matching(site,q)[0]
 const exact=q&&first&&/^(lixin|sishan|chengde|qinzhi|yiyuan|heyuan|jingyuan|fuxin)$/.test(first.id)
 $('results').innerHTML=(exact?hits+placeRows:placeRows+hits)||'<p>'+t('本校区没有匹配地标。可切换校区后再搜索。','No match here. Try the other campus.')+'</p>'
}
function openPanel(kind,id){
 if(!world||busy)return
 if(timer){stop();info()}
 if(!modal)returnFocus=document.activeElement
 document.querySelector('.chrome').inert=true;$('pins').inert=true
 modal=kind;world.lock=true
 if(state)markers(state)
 const layer=$('layer'),inner=$('inner');layer.hidden=false;layer.className=kind
 $('title').innerHTML=$(kind).title+'<small>'+names[site][en]+'</small>'
 $('guideLang').hidden=kind!=='guide'
 $('close').focus({preventScroll:true})
 if(kind==='guide'){
  const start=id||chosen?.id||(curr[0]!==site?at[curr[0]]?.id:null)
  $('guideLang').textContent=t('EN','中文')
  label($('guideLang'),t('优先显示英文','Show Chinese first'))
  reader=showGuide(inner,{site,en,id:start,onVisit:d=>go(d.stop,false,d)})
 }else if(kind==='map'){
  inner.innerHTML='<div id="finder"><div id="aside"><div class="row" id="searchbox">'+ico('search')+'<input id="query" type="search" autocomplete="off" placeholder="'+t('搜索中英文地标','Search in Chinese or English')+'"></div><div id="results"></div></div><div id="atlas"><canvas id="sheetmap"></canvas><div id="mapNote">'+t('蓝色箭头为当前视点或鸟瞰中心','Blue arrow · camera or aerial focus')+'</div><div class="row glass" id="atlasBtns"><button id="plus"></button><button id="minus"></button><button id="locate"></button><button id="fit"></button></div></div></div>'
  icon('plus','in',t('放大','Zoom in'));icon('minus','out',t('缩小','Zoom out'));icon('locate','aim',t('当前位置','Locate'));icon('fit','fullscreen',t('适合窗口','Fit'))
  results()
  sheet=atlas($('sheetmap'),site,plans[site],library[site],en,go,curr[0],state,route?.[3])
  $('fit').onclick=sheet.fit;$('locate').onclick=sheet.locate;$('plus').onclick=()=>sheet.zoom(1.35);$('minus').onclick=()=>sheet.zoom(.74)
  $('query').oninput=results;$('query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('results').firstElementChild?.click()}}
  if(innerWidth>760)$('query').focus()
 }else if(kind==='routes'){
  inner.innerHTML='<div id="catalog">'+routes[site].map((r,i)=>{
   const ids=r[2].split(' ')
   return '<button class="lineBtn" data-route="'+i+'"><img alt="" src="'+images[ids[0]]+'"><span>'+ids.length+t(' 站',' stops')+'</span><h3>'+r[en]+ico('next')+'</h3><p>'+ids.map(k=>title(find(k))).join(' → ')+'</p></button>'
  }).join('')+'</div>'
 }else{
  const rows=t([
   ['鸟瞰','拖动旋转，滚轮或双指缩放。右键拖动平移，双击地面进入步行。'],
   ['步行','WASD 或方向键移动，按住 Shift 加速。拖动转头，双击锁定鼠标，Esc 释放。触屏用右下摇杆移动。'],
   ['自由飞行','空格或 E 原地升空，Q 或 C 下降。WASD 平移，Shift 加速，拖动或方向键转头，Alt 拖动环绕。X 转回水平。F 起飞或落地，也可双击地面落地。触屏按住升降箭头，右侧摇杆平移。飞行可穿过建筑，高度以校园基准面估算。'],
   ['快捷键','N 切换行人显示，M 打开地图，H 隐藏界面，Home 回全景。'],
   ['路线','选一条路线后逐站前进，或点自动播放。地图用虚线连接各站，表示参观顺序。'],
   ['建筑图册','单击主要建筑或按 B，阅读双语介绍。图册可搜索楼名和用途。点击来源可联网查看校方原文。'],
   ['摄影','按 P 或点相机暂停行人、风动、水纹和车流，保存不含界面的 PNG。桌面近景静止时会合成九次采样，可选焦平面距离。贴地机位自动进入摄影，默认全景深。起步或回到普通机位后恢复风动。'],
   ['光影','点太阳图标或按 L 切换日光和夕阳。点雨滴或按 R 开关雨后地面倒影。点定位图标开关鸟瞰标签。']
  ],[
   ['Aerial','Drag to orbit. Scroll or pinch to zoom. Right-drag to pan. Double-click the ground to walk.'],
   ['Walk','Use WASD or arrows, hold Shift to run. Drag to look, double-click to capture the mouse and press Esc to release it. Use the joystick on touch screens.'],
   ['Free flight','Hold Space or E to rise, Q or C to descend. Move with WASD or the joystick, Shift to speed up. Drag or use arrows to look, Alt-drag to orbit. X levels the camera. F takes off or lands. Double-click to land or hold the on-screen arrows to change height. Flight can pass through walls. Height is relative to the model datum.'],
   ['Shortcuts','N toggles people. M opens the map, H hides controls and Home resets the view.'],
   ['Tours','Step through the stops or press Play. Dashed lines on the map indicate the order of stops.'],
   ['Buildings','Click a main building or press B for the bilingual guide. Search by name or use. Source links open the school website online.'],
   ['Photography','Press P to pause people, foliage, ripples and traffic and save a clean PNG. Desktop close-ups use nine samples and adjustable focus. On desktop, low views start in deep focus. Walking or changing to a regular view ends automatic photo mode.'],
   ['Lighting','Select the sun or press L to switch between daylight and sunset. Use the raindrop or R to toggle wet paving. The pin toggles aerial labels.']
  ])
  inner.innerHTML='<div id="helpBody">'+rows.map(([k,v])=>'<p><b>'+k+'</b><span>'+v+'</span></p>').join('')+'<small>'+t('独立制作的室外复原。依据公开图纸、照片和地图建模，部分立面、高度、绿化及现状为估算，仅供虚拟参观。','An independent exterior reconstruction based on published plans, photographs and maps. Some façades, heights, planting and current conditions are estimated. For virtual visits only.')+'<br>Three.js　·　<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors · ODbL</a></small></div>'
 }
}
function wire(){
 document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(e.target===$('layer'))dismiss()
  if(!b||busy)return
  if(b.dataset.article)openPanel('guide',b.dataset.article)
  if(b.dataset.go)go(b.dataset.go)
  if(b.dataset.shot)photo(b.dataset.shot)
  if(b.dataset.site&&b.dataset.site!==site)load(b.dataset.site)
  if(b.dataset.route!==undefined){
   const a=routes[site][+b.dataset.route];route=[...a,a[2].split(' ')];tour(0)
  }
 })
 $('galleryBtn').onclick=()=>showStrip(!openStrip)
 for(let k of ['prev','next'])$(k).onclick=()=>$('strip').scrollBy({left:(k==='next'?1:-1)*$('strip').clientWidth*.76,behavior:'smooth'})
 $('strip').onwheel=e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();$('strip').scrollLeft+=e.deltaY}}
 for(let k of ['home','brand'])$(k).onclick=()=>go(site)
 for(let k of ['walk','air','fly'])$(k).onclick=()=>setMode(k)
 for(let k of ['map','routes','guide','help'])$(k).onclick=()=>openPanel(k)
 $('guideLang').onclick=()=>{
  const id=reader.id,query=$('gQuery').value
  en=1-en;tools();openPanel('guide',id)
  if(query){$('gQuery').value=query;$('gQuery').oninput()}
  $('guideLang').focus({preventScroll:true})
 }
 $('close').onclick=dismiss
 $('photography').onclick=()=>togglePhoto(!shooting)
 $('exitPhoto').onclick=()=>togglePhoto(false)
 $('lens').onchange=e=>{world.focus(+e.target.value);e.target.blur()}
 $('saveFrame').onclick=async()=>{
  const el=$('saveFrame');el.disabled=true
  try{
   const pic=await world.photograph()
   if(!pic)throw Error('PNG unavailable')
   const a=document.createElement('a');a.href=URL.createObjectURL(pic)
   a.download='SZMS-'+site+'-'+curr[0]+(warm?'-sunset':'')+(rain?'-rain':'')+'.png'
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  }finally{el.disabled=false}
 }
 $('crowd').onclick=()=>{world.crowd(populated=!populated);tools()}
 $('rain').onclick=()=>{world.rain(rain=!rain);tools()}
 $('light').onclick=()=>{world.light(warm=!warm);tools()}
 $('language').onclick=()=>{en=1-en;tools()}
 $('mark').onclick=()=>{visible=!visible;tools()}
 $('in').onclick=()=>world.zoom(-157);$('out').onclick=()=>world.zoom(157)
 $('north').onclick=()=>world.recenter()
 $('level').onclick=()=>world.level()
 for(const [id,sign] of [['rise',1],['sink',-1]]){
  const b=$(id)
  b.onpointerdown=e=>{
   if(!world||busy||modal)return
   b.setPointerCapture(e.pointerId)
   world.stick.lift=sign
  }
  b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>{if(world?.stick.lift===sign)world.stick.lift=0}
  b.onclick=e=>{if(e.detail===0)world?.lift(sign*3)}
 }
 $('expand').onclick=()=>focus(true);$('restore').onclick=()=>focus(false)
 $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{focus(true)}}
 const j=$('joy');let down=false
 function move(e){
  if(!down||!world)return
  let b=j.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,k=Math.max(27,Math.hypot(dx,dy))
  world.stick.x=dx/k;world.stick.y=dy/k
  j.firstChild.style.transform='translate('+dx/k*27+'px,'+dy/k*27+'px)'
 }
 j.onpointerdown=e=>{down=true;j.setPointerCapture(e.pointerId);move(e)}
 j.onpointermove=move
 j.onlostpointercapture=j.onpointerup=j.onpointercancel=()=>{down=false;if(world)world.stick.x=world.stick.y=0;j.firstChild.style.transform=''}
 window.addEventListener('resize',()=>sheet?.fit())
 window.addEventListener('keydown',e=>{
  if(busy||!world||e.repeat||e.ctrlKey||e.metaKey)return
  if(e.key==='Escape'){if(modal)dismiss();else focus(false);return}
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return
  if(e.code==='KeyB'){if(!modal)openPanel('guide');else if(modal==='guide')dismiss();return}
  if(e.code==='KeyM'){modal?dismiss():openPanel('map');return}
  if(modal)return
  if(e.code==='KeyP')togglePhoto(!shooting)
  if(e.code==='KeyN')$('crowd').click()
  if(e.code==='KeyR')$('rain').click()
  if(e.code==='KeyL')$('light').click()
  if(e.code==='KeyH')focus($('restore').hidden)
  if(e.code==='Home')go(site)
  if(['Space','KeyE','KeyQ','KeyC'].includes(e.code)){
   e.preventDefault()
   if(world.mode!=='air')setMode('air')
  }
  if(e.code==='KeyF'){e.preventDefault();setMode(world.mode==='air'?'walk':'air')}
  if(e.code==='KeyX'&&world.mode==='air')world.level()
  if(world.mode==='air'&&e.code.startsWith('Arrow'))e.preventDefault()
  if(e.key==='?')openPanel('help')
  if(timer&&['KeyW','KeyS','KeyA','KeyD'].includes(e.code)){stop();info()}
 })
}
async function load(k,initial=null){
 if(autoPhoto&&world)togglePhoto(false)
 busy=true;stop();route=null;site=k;chosen=null
 const splash=$('splash')
 splash.hidden=false;splash.style.setProperty('--cover','url("'+images[k==='ng'?'gate':'dmGate']+'")')
 const progress=p=>{$('bar').style.width=(p*100)+'%';$('msg').textContent=names[k][en]+t(' · 正在加载 ',' · Loading ')+Math.round(p*100)+'%'}
 progress(.04);await wait()
 try{
  if(world){world.dispose();world=null;state=null}
  canvas=document.createElement('canvas');canvas.id='scene';$('viewport').replaceChildren(canvas)
  const data=await unpackCampus(k,progress)
  world=await create(canvas,data,p=>progress(.8+.19*p),k,plans[k])
  window.campusBytes=null
  world.inspect=id=>{if(!modal&&!busy&&!body.classList.contains('focus')&&byId[id]?.site===site)openPanel('guide',id)}
  curr=find(k);world.crowd(populated);world.still(shooting);world.focus(+$('lens').value);if(rain)world.rain(true);if(warm)world.light(true)
  world.onStride=()=>{if(autoPhoto)togglePhoto(false)};world.hook=markers;showStrip(false);tools();progress(1)
  await wait();await wait();splash.hidden=true;busy=false
  if(initial)go(initial.stop,false,initial)
 }catch(e){
  console.error(e);busy=false;document.getElementById("again").hidden=false;$('msg').textContent=t('请检查网络连接并使用支持 WebGL 2 的浏览器。','Load failed. Open in a recent browser with WebGL 2.')+' '+e.message
 }
}
document.getElementById('again').onclick=()=>location.reload()
wire()
async function fromHash(){
 const [k,id,lang]=location.hash.slice(1).split('/'),which=k==='dongmen'||k==='dm'?'dm':'ng'
 const initial=byId[id]?.site===which?byId[id]:null
 if(busy)return
 if(modal)dismiss()
 if(id==='shot'&&window.reel){
  const seconds=Math.min(80.999,Math.max(0,Number(lang)/1000||0))
  const shot=window.reel.findLast(s=>s.start<=seconds)
  if(shot&&shot.site===which){
   en=Number(location.hash.endsWith('/en'))
   if(!world||site!==which)await load(which)
   if(busy||!world)return
   stop();route=null;chosen=null;showStrip(false)
   curr=find(shot.stop)||find(site)
   const q=(seconds-shot.start)/shot.duration,k=q-Math.sin(2*Math.PI*q)*.27/(2*Math.PI)
   const pose=shot.a.map((v,i)=>v+(shot.b[i]-v)*k+Math.sin(k*Math.PI)*(shot.arc[i]||0))
   world.light(warm=shot.sun);world.rain(rain=shot.wet)
   world.matchShot(pose,shot.id,shot,seconds-shot.start)
   const resume=$('returnFilm')
   resume.href='./?t='+seconds+(en?'&lang=en':'')+'#film';resume.hidden=false
   tools();$('info').hidden=true;world.frame()
   return
  }
 }
 if(id==='view'&&(shotSite(lang)===which||library[which].some(e=>e[0]===lang))){
  if(!world||site!==which)await load(which)
  if(!busy)photo(lang)
  return
 }
 en=Number(lang==='en')
 if(!world||site!==which)load(which,initial)
 else{tools();go(initial?.stop||which,false,initial)}
}
window.addEventListener('hashchange',fromHash)
fromHash()
