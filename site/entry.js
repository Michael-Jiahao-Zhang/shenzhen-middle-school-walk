'use strict'
const $=id=>document.getElementById(id)
const video=document.querySelector('video')
let english=false, run=0, hls=null, objectUrl=null, controller=null, loader=null
const label=(cn,en)=>english?en:cn
function language(){
 english=!english
 document.documentElement.lang=label('zh-CN','en')
 $('lang').textContent=label('EN','中文')
 $('lang').ariaLabel=label('English','中文')
 $('github').title=label('在 GitHub 查看源码','View source on GitHub')
 $('github').ariaLabel=$('github').title+label('（新标签页）',' (opens in a new tab)')
 for(const el of document.querySelectorAll('[data-alt]')){
  const previous=el.textContent
  el.textContent=el.dataset.alt
  el.dataset.alt=previous
 }
 for(const a of document.querySelectorAll('.tour'))a.href=label('walk.html','walk.html#ng//en')
}
$('lang').onclick=language
function notice(message=''){
 $('state').textContent=message
 $('state').hidden=!message
}
function playerLibrary(){
 if(window.Hls)return Promise.resolve()
 if(!loader)loader=new Promise((resolve,reject)=>{
  const tag=document.createElement('script')
  tag.src='film/hls.light.min.js'
  tag.onload=resolve
  tag.onerror=()=>{loader=null;reject(new Error('player'))}
  document.head.appendChild(tag)
 })
 return loader
}
function stop(){
 ++run
 controller?.abort()
 controller=null
 if(objectUrl)URL.revokeObjectURL(objectUrl)
 objectUrl=null
 video.onerror=null
 if(hls){hls.destroy();hls=null}
 video.pause()
 video.removeAttribute('src')
 video.load()
 notice()
}
function attempt(id){
 video.play().catch(e=>{
  if(id!==run||e.name==='AbortError')return
  if(e.name==='NotAllowedError'){notice(label('请点播放键开始观看','Press play to watch'));return}
  fallback(id)
 })
}
async function fallback(id){
 if(id!==run||$('cinema').hidden)return
 const at=video.currentTime
 stop()
 const current=run
 controller=new AbortController()
 const {signal}=controller
 const failed=()=>{
  if(run===current)notice(label('暂时无法播放，请返回重试或直接漫游','Playback unavailable. Go back to retry or explore now.'))
 }
 notice(label('正在载入兼容版本…','Loading compatible video…'))
 try{
  const files=['lite.mp4',...Array.from({length:27},(_,i)=>'light-'+String(i).padStart(2,'0')+'.m4s')]
  const parts=[]
  async function worker(){
   while(files.length){
    const file=files.shift(),i=27-files.length
    const r=await fetch('film/'+file,{signal})
    if(!r.ok)throw Error('Video unavailable')
    parts[i]=await r.blob()
   }
  }
  await Promise.all([worker(),worker(),worker()])
  if(current!==run)return
  objectUrl=URL.createObjectURL(new Blob(parts,{type:'video/mp4'}))
  video.onerror=failed
  video.src=objectUrl
  if(at>0)video.currentTime=at
  video.play().catch(()=>{if(current===run)notice(label('请点播放键开始观看','Press play to watch'))})
 }catch{failed()}
}
const params=new URLSearchParams(location.search)
let resumeAt=Math.min(80.8,Math.max(0,Number(params.get('t'))||0))
const explore=document.querySelector('.bar .tour')
let shotIndex=-1
function shotMenu(){
 $('shotSelect').replaceChildren(...window.reel.map((s,i)=>{
  const time=String(Math.floor(s.start/60)).padStart(2,'0')+':'+String(Math.floor(s.start%60)).padStart(2,'0')
  return new Option(time+'　'+label(s.cn,s.en),i)
 }))
 shotIndex=-1;syncScene()
}
function syncScene(){
 const t=Math.min(80.999,video.currentTime||0)
 const i=window.reel.findLastIndex(s=>s.start<=t)
 const s=window.reel[i]
 if(!s)return
 explore.href='walk.html#'+s.site+'/shot/'+Math.floor(t*1000)+(english?'/en':'')
 if(i===shotIndex)return
 shotIndex=i
 $('shotSelect').value=String(i)
 $('counter').textContent=String(i+1).padStart(2,'0')+' / '+window.reel.length
 $('shotName').textContent=label(s.cn,s.en)
 $('previousScene').disabled=i===0
 $('nextScene').disabled=i===window.reel.length-1
}
function seekShot(i){
 if(!window.reel[i])return
 video.currentTime=window.reel[i].start+.32
 syncScene()
}
$('shotSelect').onchange=e=>seekShot(+e.target.value)
$('previousScene').onclick=()=>seekShot(shotIndex-1)
$('nextScene').onclick=()=>seekShot(shotIndex+1)
explore.addEventListener('click',()=>{syncScene();video.pause()})
video.ontimeupdate=video.onseeked=syncScene
video.onloadedmetadata=()=>{
 if(resumeAt){video.currentTime=resumeAt;resumeAt=0}
 syncScene()
}
async function watch(){
 stop()
 const id=run
 $('home').hidden=true
 $('cinema').hidden=false
 $('scenes').hidden=false;shotMenu()
 $('end').hidden=true
 $('back').focus({preventScroll:true})
 notice(label('正在载入影片…','Loading film…'))
 video.onerror=()=>fallback(id)
 const light=navigator.connection?.saveData||['2g','slow-2g','3g'].includes(navigator.connection?.effectiveType)
 const url=light?'film/light.m3u8':'film/bells.m3u8'
 if(video.canPlayType('application/vnd.apple.mpegurl')){
  video.src=url
  attempt(id)
  return
 }
 try{
  await playerLibrary()
  if(id!==run)return
  if(!Hls.isSupported())return fallback(id)
  hls=new Hls({maxBufferLength:12,maxMaxBufferLength:18,backBufferLength:12,capLevelToPlayerSize:true})
  hls.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)fallback(id)})
  hls.loadSource(url)
  hls.attachMedia(video)
  attempt(id)
 }catch{fallback(id)}
}
video.onplaying=()=>notice()
video.onended=()=>{
 notice()
 $('scenes').hidden=true
 $('end').hidden=false
 $('end').querySelector('a').focus({preventScroll:true})
}
$('replay').onclick=()=>{
 $('end').hidden=true
 $('scenes').hidden=false
 video.currentTime=0
 video.focus({preventScroll:true})
 attempt(run)
}
function showHome(){
 stop()
 $('cinema').hidden=true
 $('home').hidden=false
 resumeAt=0
 $('play').focus({preventScroll:true})
}
$('play').onclick=()=>{
 history.pushState({movie:true},'','#film')
 watch()
}
function back(){
 if(history.state?.movie)history.back()
 else{history.replaceState(null,'',location.pathname+location.search);showHome()}
}
$('back').onclick=back
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('cinema').hidden&&!document.fullscreenElement&&!video.webkitDisplayingFullscreen)back()
})
addEventListener('hashchange',()=>{
 if(location.hash==='#film')watch()
 else if(!location.hash||location.hash==='#home')showHome()
 else landmark()
})
addEventListener('pagehide',()=>video.pause())
if(params.get('lang')==='en')language()
if(location.hash==='#film')watch()
