import {entries,byId,sources} from './buildings.js'
import {ico} from './icons.js'
import {covers} from './covers.js'
import {library,names} from './tour.js'
export const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·、.\-「」（）()]/g,'')
export function matching(site,q,full=false){
 q=normalize(q)
 const items=entries.filter(d=>d.site===site)
 const label=d=>normalize(d.title.join(' ')),rank=d=>label(d).startsWith(q)?0:label(d).includes(q)?1:normalize(d.aliases).includes(q)?2:3
 return q?items.filter(d=>rank(d)<3||full&&normalize(d.text.join(' ')).includes(q)).sort((a,b)=>rank(a)-rank(b)):items
}
const scopes={
 academic:['画面为教学区，尚未核准这栋楼的具体位置','Academic precinct view. Individual hall location unverified.'],
 residences:['模型展示彬园、韶园、悦园和宜园四座宿舍，未呈现天文台圆顶','The model shows Binyuan, Shaoyuan, Yueyuan and Yiyuan together. It omits the observatory dome.'],
 east:['画面为东侧生活区，楼位与外观为示意','East campus residences. Positions and exteriors are approximate.'],
 observatory:['画面为宿舍区，模型未呈现观测圆顶','Residence view. Observatory dome omitted from the model.'],
 campus:['画面为校区全景，尚未核准这栋楼的具体位置','Campus overview. Individual building location unverified.'],
 plan:['规划名称，画面为模型示意','Design name and illustrative model view']
}
const lang=i=>i?'en':'zh-CN'
const seq=n=>String(n).padStart(2,'0')
const safeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
export function showGuide(root,{site,en,id,onVisit,onChange,book=false}){
 const t=(a,b)=>en?b:a
 const all=entries.filter(d=>d.site===site)
 let active=byId[id]?.site===site?byId[id]:all[0]
 const get=k=>root.querySelector('#'+k)
 const hint=t('搜索楼名、用途或故事','Search names, uses or stories')
 root.innerHTML='<div class="guideGrid"><aside class="guideAside"><label class="gSearch">'+ico('search')+'<input autocomplete="off" type="search" id="gQuery" aria-label="'+hint+'" placeholder="'+hint+'"></label><div id="gList"></div></aside><article id="gPage" tabindex="-1"></article></div>'
 const list=get('gList'),input=get('gQuery'),page=get('gPage')
 input.placeholder=t('搜索楼名或用途','Search')
 function results(){
  const matches=matching(site,input.value,true)
  list.innerHTML=matches.map(d=>'<button data-doc="'+d.id+'" aria-current="'+(d===active)+'"><span>'+seq(all.indexOf(d)+1)+'</span><span><b lang="'+lang(en)+'">'+d.title[en]+'</b><small lang="'+lang(1-en)+'">'+d.title[1-en]+'</small></span></button>').join('')||'<p class="gEmpty">'+t('此校区没有匹配条目。','No matches on this campus.')+'</p>'
  const chosen=list.querySelector('[aria-current=true]')
  if(!chosen){list.scrollTop=list.scrollLeft=0;return}
  const box=chosen.getBoundingClientRect(),l=list.getBoundingClientRect()
  if(box.bottom>l.bottom||box.top<l.top)list.scrollTop+=box.top-l.top-12
  if(box.right>l.right||box.left<l.left)list.scrollLeft+=box.left-l.left-5
 }
 function select(d,first=false){
  active=d;results()
  const idx=all.indexOf(d),s=d.scope,view=library[site].find(e=>e[0]===d.stop)
  const scoped=scopes[s]?.[en],prev=all[(idx+all.length-1)%all.length],next=all[(idx+1)%all.length]
  const heading='<h3 lang="'+lang(en)+'">'+d.title[en]+'</h3><div class="altName" lang="'+lang(1-en)+'">'+d.title[1-en]+'</div>'
  const area={academic:'前往教学区',east:'前往生活区',observatory:'前往宿舍区',residences:'前往宿舍区',campus:'查看全景'}[s]
  const visit=t(area||'前往此处',area?'Area view':'View in 3D')+ico('next')
  const action=book?'<a class="gVisit" href="Shenzhen-Middle-School.html#'+d.site+'/'+d.id+(en?'/en':'')+'" target="_blank" rel="noopener">'+visit+'</a>':'<button class="gVisit">'+visit+'</button>'
  const above=['academics','library','lixin','chengde','qinzhi','sishan','eastlife','housing'].includes(d.id)
  const related=d.links.filter(k=>k!==d.id).map(k=>'<button data-doc="'+k+'">'+byId[k].title[en].split(' · ')[0]+'</button>').join('')
  const text=[en,1-en].map(i=>'<p class="copy" lang="'+lang(i)+'">'+d.text[i]+'</p>').join('')
  const cites=d.refs.map(k=>sources[k]).sort((a,b)=>b.date.localeCompare(a.date)).map(a=>'<a class="src" href="'+a.href+'" target="_blank" rel="noreferrer noopener" title="'+safeText(a.label[1-en])+'"><span>'+a.label[en]+' ↗</span><time>'+(a.date||t('未署期','Undated'))+'</time></a>').join('')
  page.innerHTML='<div class="gCover"><img src="'+covers[d.stop]+'" alt="'+view[1+en]+'"><span>'+names[site][en]+'　/　'+seq(idx+1)+'　·　'+seq(all.length)+'</span><div>'+t('模型视角','Model view')+'　·　'+view[1+en]+'</div></div>'+
  '<div class="gBody"><div class="gHeading"><div>'+heading+'</div>'+action+'</div>'+
  (scoped?'<div class="gScope">'+scoped+'</div>':'')+
  (above?'<div class="gRelated">'+related+'</div>':'')+
  '<div class="gText" aria-live="polite">'+text+'</div>'+
  '<div class="gSources"><b>'+t('深圳中学官网','School sources')+'</b>'+cites+'</div>'+
  (!above?'<div class="gRelated">'+related+'</div>':'')+
  '<div class="gNote">'+t('2026.12.12 核对　·　据校方资料编写，英文为导览译文。','Checked 12 Dec 2026 · Based on school publications. English translations are unofficial.')+'</div>'+
  '<div class="gEnds"><button data-doc="'+prev.id+'">'+ico('prev')+prev.title[en]+'</button><button data-doc="'+next.id+'">'+next.title[en]+ico('next')+'</button></div></div>'
  page.scrollTop=0
  if(!book)page.querySelector('.gVisit').onclick=()=>onVisit(d)
  onChange?.(d)
  if(!first&&root.contains(document.activeElement)===false)page.focus({preventScroll:true})
 }
 list.onclick=page.onclick=e=>{
  const btn=e.target.closest('[data-doc]')
  if(btn){if(page.contains(btn))input.value='';select(byId[btn.dataset.doc])}
 }
 input.oninput=results
 input.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'){e.preventDefault();const b=list.querySelector('button');if(b){input.blur();b.click()}}}
 select(active,true)
 return {get id(){return active.id}}
}
