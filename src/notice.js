// Ten independent, readable exhibition panels, printed directly from the
// bilingual guide. The graphic designs are interpretive, not archive photos.
import {byId} from './buildings.js'
const order=['gate','plaza','liren','science','qiuzhen','chengmei','lixing','courts','footbridge','westfield']
const palette=[['#135551','#e5ae56'],['#a44034','#edb14d'],['#1b4e69','#83beaf'],['#1d4265','#ef9c58'],['#733444','#d5a586'],['#602735','#e8a041'],['#115155','#e6b561'],['#30625f','#a9bd63'],['#214f6c','#ec993b'],['#9a452a','#ffc867']]
export function caseArt(i){
 const obj=byId[order[i%10]],[ink,sun]=palette[i%10],paper='#f9f3de'
 const canvas=document.createElement('canvas');canvas.width=1680;canvas.height=642
 const c=canvas.getContext('2d')
 const box=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)}
 const circle=(x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,6.284);c.fill()}
 const path=(p,f,w)=>{c.beginPath();p.forEach(([x,y])=>c.lineTo(x,y));c.strokeStyle=f;c.lineWidth=w;c.stroke()}
 function txt(t,x,y,h,f=ink,b=500){c.fillStyle=f;c.font=b+' '+h+'px "Helvetica Neue","PingFang SC","Microsoft YaHei",sans-serif';c.fillText(t,x,y)}
 function wrap(t,x,y,w,s,cn){
  for(let f=s;f>12;f--){
   c.font='500 '+f+'px "Helvetica Neue","PingFang SC","Microsoft YaHei",sans-serif'
   const lines=[];let l=''
   for(let a of cn?[...t]:t.split(' ')){
    const line=l+(l&&!cn?' ':'')+a
    if(c.measureText(line).width>w&&!/^[。，、！？]/.test(a)){lines.push(l);l=a}else l=line
   }
   lines.push(l)
   if(lines.length*f*1.38<=(cn?160:163)){
    lines.forEach((q,j)=>txt(q,x,y+j*f*1.38,f,cn?'#262d29':'#404849'));break
   }
  }
 }
 box(0,0,1680,642,'#766c59');box(8,8,1664,626,paper)
 let left=i%3!==0,x=left?682:71
 txt('深中   /   东门校园记忆       DONGMEN    •    CAMPUS ARCHIVE',x,69,22,ink,700)
 box(x,94,924,3,ink)
 txt(obj.title[0],x,171,obj.title[0].length>10?55:62,ink,700)
 txt(obj.title[1],x,216,32,ink,600)
 wrap(obj.text[0],x,278,920,30,true)
 box(x,423,66,5,sun)
 wrap(obj.text[1],x,471,920,25,false)
 c.save();c.translate(left?24:1050,24)
 c.beginPath();c.rect(0,0,606,594);c.clip();box(0,0,606,594,ink)
 circle(446,165,102,sun)
 if(i===1){
  for(let j=0;j<30;j++){let x=j*109%600,y=120+Math.sin(j*4.2)*69;circle(x,y,39+j%7*9,j%2?'#e9764c':sun)}
  path([[19,559],[180,418],[223,304],[272,221]],'#542d25',48)
  path([[206,347],[365,243],[501,197]],'#542d25',18)
  for(let x of [345,410,475,540]){
   circle(x,338-x*.165,16,paper)
   path([[x+14,338-x*.165],[x+14,417-x*.165]],paper,7)
   circle(x,416-x*.165,19,paper)
  }
 }else if([0,2,8].includes(i)){
  for(let y=0;y<(i===2?4:1);y++){
   let v=305+54*y
   box(30,v,555,24,paper)
   for(let j=0;j<13;j++)box(44+j*41,v+24,6,30,paper)
  }
  for(let j=0;j<2;j++)box(81+j*383,322,58,218,paper)
  if(i===8)for(let j=0;j<17;j++)box(423+j*10,353+j*11,85,9,sun)
  else {box(233,325,152,216,ink);for(let j=0;j<7;j++)box(235-j*10,472+j*10,148+j*20,6,sun)}
 }else if(i===3){
  c.translate(306,310);c.rotate(-.43)
  for(let q=0;q<3;q++){
   c.beginPath();c.ellipse(0,0,230,81,0,0,6.29);c.strokeStyle=paper;c.lineWidth=5;c.stroke()
   circle(-180,51,17,sun);c.rotate(Math.PI/3)
  }circle(0,0,46,paper)
 }else if(i===4||i===5){
  for(let y=243;y<430;y+=33)box(0,y,606,3,paper)
  for(let j=0;j<5;j++){let x=j*112+60,y=375-(j*(i+21))%128;circle(x,y,29,paper);box(x+21,y-110,8,110,paper)}
  for(let x=5;x<595;x+=44){box(x,452,40,117,paper);if(x%7>1)box(x+32,452,18,75,ink)}
 }else if(i===6){
  circle(268,323,183,sun)
  for(let a=0;a<3;a++){c.beginPath();c.arc(268,323,182,0,6.29);c.clip()
   path([[61,185+a*172],[258,260+a*67],[493,238+a*56]],ink,7)}
  path([[153,119],[270,319],[288,535]],ink,8)
 }else{
  for(let j=0;j<8;j++){
   c.beginPath();c.ellipse(330,530,396-j*32,251-j*20,-.53,0,6.284);c.strokeStyle=j%3?paper:sun;c.lineWidth=6;c.stroke()
  }
 }
 c.restore()
 txt(String(i+1).padStart(2,'0'),left?52:1078,111,74,paper,800)
 for(let x of [24,1656])for(let y of [26,616]){circle(x+1,y+3,8,'#0006');circle(x,y,7,'#c7c5b7');path([[x-4,y+1],[x+4,y-1]],'#565854',2)}
 return canvas
}
