import {cuts} from './cuts.mjs'
import {library} from './tour.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const descriptions=[
['dmKey','钥匙妹','Key Girl'],['dm','东门晒布全景','Shaibu from above'],['dmGate','深中街校门','Shenzhong Street gate'],['dmStreet','凤凰木广场','Flame Tree Plaza'],['dmKey','钥匙妹广场','Key Girl Plaza'],
['dmChengmei','成美楼','Chengmei Hall'],['dmFoyerB','成美楼门廊','Chengmei entrance'],['dmScience','科学馆','Science Hall'],['dm','东门晒布鸟瞰','Shaibu aerial view'],['dmGate','校门夕照','Gate at sunset'],['dmBridge','人民北路天桥','Renmin North footbridge'],['dmTrack','西区暮色','West grounds at dusk'],['dmTrack','西侧田径场','West track'],
['track','泥岗田径场','Nigang track'],['gate','校名墙','School name wall'],['clock','钟楼门廊','Clock tower'],['clock','穿过门廊','Through the archway'],['court','中央草坪','Central lawn'],['clock','红砖窗影','Brick and glass'],['roofgarden','椭圆天井','Oval courtyard'],['steam','STEAM 中心','STEAM Center'],['river','笔架山河','Bijiashan River'],['pool','游泳池','Swimming pool'],['clock','钟面夕照','Clock in evening light'],['ng','泥岗全景','Nigang from above']]
let start=0
const shots=cuts.map(([name,duration,a,b,settings={}],i)=>{
 const [stop,cn,en]=descriptions[i],site=name.startsWith('dm')?'dm':'ng'
 assert(library[site].some(x=>x[0]===stop))
 const row={start,duration,site,stop,cn,en,id:settings.id||name,a,b,arc:settings.arc||[],time:settings.time||0,skip:settings.skip||[],sun:!!settings.sun,wet:!!settings.wet}
 start+=duration
 return row
})
assert.equal(start,81)
fs.writeFileSync(new URL('../site/reel.js',import.meta.url),'window.reel='+JSON.stringify(shots)+';\n')
