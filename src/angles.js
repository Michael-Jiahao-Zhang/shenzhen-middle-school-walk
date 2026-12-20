export const extra={
 ng:[['ngGlassSun','三角门 · 暮色','STEAM at dusk'],['gateSun','南门 · 夕照','South gate at dusk'],['ngSun','东南侧斜俯视','Southeast panorama'],['ngCurtain','食堂玻璃长窗','Dining hall façade'],['ngCity','西侧高架与山林','Viaduct and hills'],['central','中轴北望','Looking north'],['axis','钟楼上空','Above the front court'],['stream','河岸仰视','From the riverbank']],
 dm:[['dmFoyer','成美楼红柱','Chengmei columns'],['dmWindow','校门西侧','West of the gate'],['dmClose','校名浮雕','Relief lettering'],['dmPaving','沿街步道','Street paving'],['dmStreetSun','深中街 · 夕照','Shenzhong Street at dusk'],['dmSun','东门 · 暮色','Dongmen at dusk']]
}
extra.ng.push(...[["ngBench", "草坪长椅", "Lawn bench"], ["ngRoot", "树池近看", "Under the canopy"], ["ngSeal", "校徽近看", "School emblem"], ["ngRoadWet", "雨后 · 西路", "West road after rain"], ["ngGlassWet", "雨后 · 三角门", "Entrance after rain"], ["gateSunWet", "雨后 · 校名墙", "Sign at sunset after rain"]])
extra.dm.push(...[["dmBoard", "校史展板", "Campus exhibition"], ["dmPost", "校门柱脚", "Bollard bases"], ["dmRamp", "凤凰木广场西坡道", "West ramp"], ["dmGateWet", "雨后 · 深中街校门", "Gate after rain"], ["dmPavingWet", "雨后 · 沿街步道", "Wet sidewalk"], ["dmStreetSunWet", "雨后 · 黄昏街道", "Street at sunset after rain"]])
export function shotSite(k){return extra.ng.some(row=>row[0]===k)?'ng':extra.dm.some(row=>row[0]===k)?'dm':null}

export const closeViews=[["ngTurf", "草坪近景", "Grass by the gallery", "沿树根望向外廊。折叶、枯梢和低矮的三叶草分别建模。"], ["ngClose", "贴地看草叶", "At blade level", "机位高约 19 厘米。观察草叶叶脉、弯折的尖端和缝隙里的地表。"], ["ngPark", "树下望钟楼", "Clock tower from the lawn", "从草地回看钟楼，检查近处草叶和中段草色的衔接。"], ["ngBag", "长椅静物", "Beside the school bag", "从正面查看拉链、木板拼接和学习用品。物件为示意布置。"], ["ngArc", "拱窗与讲台", "Arcade windows", "拱窗有不同的遮帘与内侧墙面，横移可对比室内与庭院倒影。"], ["ngWindow", "食堂窗边", "Along the dining windows", "从近处看餐桌、隔断、吊灯和玻璃上的河岸树影。"], ["dmMeadow", "树下小径", "Path under the trees", "从草丛望向小径，从路边检查草叶和泥土有没有盖住步道。"], ["dmPitch", "球场草皮", "Football pitch", "从较低视点观察修剪过的草皮和草坪远端的过渡。"], ["dmEntry", "门厅近看", "Chengmei threshold", "玻璃上有对楼和红柱的倒影，门后的灯具和展陈为场景设计。"], ["dmTree", "盲道与树池", "Tree pit and tactile paving", "沿着盲道的凸条看向树池与围墙，留意路缘的磨损。"], ["dmWing", "临街窗列", "Street-facing windows", "沿着深中街观察不同楼层里的窗帘、灯光和室内明暗。"], ["dmLowSunWet", "雨后 · 门前低视角", "Low angle after rain", "从湿润的路面仰看校门，切换日光和夕照对比反光。"]]
const tips=["Look across the roots toward the arcade. Spot the curled blades, dry tips and clover.", "The lens is about 19 cm off the ground. Look for creases in the blades and gaps in the turf.", "Look past the tree trunk toward the clock tower. Notice how the blades thin out in the middle distance.", "Look for fabric seams, the zipper and the grain of the timber. The school supplies are illustrative.", "Step sideways to separate the curtains, the interior walls and the reflection of the courtyard.", "Look for dining tables and pendant lamps behind the reflections of trees on the riverbank.", "Follow the grass verge to the path. Look for the narrow edge of soil near the roots.", "Look along the mown grass toward the far side of the pitch.", "Reflections of the opposite building and the red columns overlay an imagined exhibition inside.", "Follow the raised ribs toward the tree pit. Look for wear on the kerb.", "Compare blinds and lighting across the storeys facing Shenzhong Street.", "Look up at the gate from the wet street and switch between daylight and sunset."]
closeViews.forEach(([key,zh,en,desc],i)=>extra[key.slice(0,2)].push([key,zh,en,desc,tips[i]]))
extra.ng.push(["ngLiving", "宿舍窗外", "Outside the residence", "从半空观察栏板、帘幕与生活物品。局部陈设为示意，拖动可绕窗外观察。", "Orbit outside the windows to see the balustrades, screens and imagined household items."])
closeViews.push(["ngLiving", "宿舍窗外", "Outside the residence", "从半空观察栏板、帘幕与生活物品。局部陈设为示意，拖动可绕窗外观察。"])
extra.ng.push(["ngEnd", "河湾俯瞰", "River bend", "从上方看水岸和两侧种植带。河道模型末端的涵洞为推测性收口。", "Trace the planting beds along the bank. The culvert at the end of the modelled reach is illustrative."])
closeViews.push(["ngEnd", "河湾俯瞰", "River bend", "从上方看水岸和两侧种植带。河道模型末端的涵洞为推测性收口。"])
extra.dm.push(["dmLiving", "宿舍外廊", "Residence galleries", "外廊窗帘和栏板按层次排布，门窗开合与物件为示意。", "Look along the gallery at the varying blinds and parapets. Fixtures and furnishings are illustrative."])
closeViews.push(["dmLiving", "宿舍外廊", "Residence galleries", "外廊窗帘和栏板按层次排布，门窗开合与物件为示意。"])
extra.dm.push(["dmCitySun", "夕照下的街区", "District at sunset", "观察城市轮廓和低角度光照下的屋顶设备。校外建筑形体及楼高为估算。", "Look across the skyline and rooftops in low sunlight. Building forms and heights beyond the campus are estimates."])
closeViews.push(["dmCitySun", "夕照下的街区", "District at sunset", "观察城市轮廓和低角度光照下的屋顶设备。校外建筑形体及楼高为估算。"])
extra.ng.push(["ngSprint", "起跑线旁", "At the start", "低头看起跑器的钢轨、斜面脚垫和塑胶颗粒。训练器材为示意摆放。", "Inspect the footplates, notched rails and granules of the track. The training equipment is illustrative."])
closeViews.push(["ngSprint", "起跑线旁", "At the start", "低头看起跑器的钢轨、斜面脚垫和塑胶颗粒。训练器材为示意摆放。"])
extra.ng.push(["ngBank", "河岸花木", "Along the bank", "隔着草木看护栏和对岸水影。视线沿岸移动时留意高低交错的枝叶。", "Look across the shrubs at the rail and the reflections. Follow the bank to see how the planting varies."])
closeViews.push(["ngBank", "河岸花木", "Along the bank", "隔着草木看护栏和对岸水影。视线沿岸移动时留意高低交错的枝叶。"])
extra.dm.push(["dmBronze", "《知识》近看", "Knowledge in detail", "仰看铜像的衣褶和手部。人物与道具为参考照片的艺术化复原。", "Look up at the bronze folds and hands. The figure and props are artistic reconstructions."])
closeViews.push(["dmBronze", "《知识》近看", "Knowledge in detail", "仰看铜像的衣褶和手部。人物与道具为参考照片的艺术化复原。"])
extra.dm.push(["dmRoots", "街树根部", "Street tree roots", "留意根部的碎石、落叶和树池边石之间的接缝。", "Look for scattered grit, fallen leaves and joints in the stone edging at the foot of the tree."])
closeViews.push(["dmRoots", "街树根部", "Street tree roots", "留意根部的碎石、落叶和树池边石之间的接缝。"])
extra.ng.push(["ngFlow", "高架近看", "Above the viaduct", "观察高架不同车道的速度与转弯。车辆、方向和流量仅用于场景演示。", "Compare how vehicles turn and move along the viaduct. Traffic patterns and speeds are illustrative."])
closeViews.push(["ngFlow", "高架近看", "Above the viaduct", "观察高架不同车道的速度与转弯。车辆、方向和流量仅用于场景演示。"])
extra.ng.push(["ngDropWet", "雨后路面", "Puddles at the kerb", "从接近路面的视点观察水洼、补缝与井盖。桌面高画质可退出摄影看水面微动。", "Look at the puddles, patched asphalt and manhole. Leave photo mode on desktop to see small ripples."])
closeViews.push(["ngDropWet", "雨后路面", "Puddles at the kerb", "从接近路面的视点观察水洼、补缝与井盖。桌面高画质可退出摄影看水面微动。"])
extra.dm.push(["dmCycle", "自行车细节", "Bicycle details", "靠近停放点观察轮组、把手和脚踏。自行车及路边设施为示意布景。", "Look at the wheels, handlebars and pedals. Bicycles and street furniture are illustrative."])
closeViews.push(["dmCycle", "自行车细节", "Bicycle details", "靠近停放点观察轮组、把手和脚踏。自行车及路边设施为示意布景。"])
extra.dm.push(["dmRack", "街角停车架", "Street-side racks", "从街边观察车筐、支架和车身的前后关系。", "Look across the baskets and racks from the pavement to see how the bicycles are staggered."])
closeViews.push(["dmRack", "街角停车架", "Street-side racks", "从街边观察车筐、支架和车身的前后关系。"])
export const landmarks=[
 ['dmFace','举起的钥匙','The raised key','沿举起的双臂看向方形匙孔与向上的匙齿。正面五官和飘发按照片近似塑形。','Follow the raised arms to the squared opening and upward teeth. Hair and features are approximations.'],
 ['dmFold','翻页与衣褶','Pages in bronze','从侧面看下部书页翻起，边缘连续转入横带下方。不同层之间留有空隙。','Seen obliquely, the upturned pages reveal the spaces between their folded edges.'],
 ['dmStone','《知识》石座','The stone scroll','三颗四角星分布在回卷石座上。中间保留《知识》题名，无法辨清的落款与铭文留空。','Three four-pointed stars sit on the stone scroll. Only the title is reproduced on the plaques.'],
 ['dmMotto','立人楼校训','The school motto','从上到下读左柱的八个字。字体参考校方照片手工绘制，横屏的凤凰花为示意插画。','The eight characters run down the left pier. The lettering is an approximation and the floral screen is illustrative.'],
 ['ngDial','钟面近看','Clock dial','观察分钟圈、罗马数字和放射状金属纹。时间取自建筑竣工照。','The minute track, Roman numerals and radial metalwork follow the completion photograph. The hands stay still.'],
 ['ngLower','钟楼门楣','Below the clock','浅色英文校名在石材门楣上有实体厚度。视线穿过门廊，可以看到中央草坪。','Raised serif lettering casts shadows on the lintel. The central lawn is visible through the arcade.'],
 ['ngStair','转角窗里的钟','The reflected clock','看钟面如何映在楼梯间侧窗里。绕转视角时，两面玻璃反射不同方向的景物。','Orbit around the corner to see the clock in the return windows and the opposite buildings in the front panes.'],
 ['ngDialView','钟楼侧看','Clock from the side','从斜角观察外圈石材的拼缝、钟面层次和长短指针。','The oblique view reveals the stone joints, the dial layers and the depth of the hands.']
]
for(const row of landmarks){
 extra[row[0].slice(0,2)].push(row)
 closeViews.push(row.slice(0,4))
}
for(const row of [
 ['ngStone','仰看钟楼','Stone and sky','从侧下方看石环、金属压条和红砖拱券的接缝。','Look up at the stone segments, metal trim and brick arch.'],
 ['dmSky','迎光的钥匙','Into the light','从斜下方看《知识》的人物侧影与举过屋顶的钥匙。','From below, the key clears the roof of Liren Hall.']
]){
 extra[row[0].slice(0,2)].push(row);closeViews.push(row.slice(0,4))
}
extra.dm.push(['dmPortrait','铜像面部','Bronze portrait','观察眼睑、颧骨到嘴角间的转折。面部是参考雕像的近似塑形。','Look at the modeled lids, cheeks and mouth. The features are an interpretation of the sculpture.'])

for(const site of ['ng','dm']){
 extra[site].unshift(
  [site+'Class','结伴同行','Between classes','顺着步道走，留意学生的校服、书包和步伐。','Follow the pairs along the walk and look for variations in uniforms and backpacks.'],
  [site+'Chat','课间交谈','Recess','同伴在路边交谈。按 P 可暂停动作，拉近观察。','Classmates pause beside the path. Press P to freeze the scene.'],
  [site+'Run','田径训练','Track practice','沿弯道看不同道次的学生跑过直道。','Watch runners round the bend in separate lanes.'])
}
extra.dm.splice(2,0,['dmRead','课间阅读','Reading','深中街旁，一位学生正翻开笔记。','A student reads an open notebook beside Shenzhong Street.'])
extra.dm.push(['dmNorthBridge','北天桥与屋顶球场','North bridge and rooftop courts','天桥东端的楼梯沿球场北侧下行。台阶、平台和围网细节为示意。','The eastern stairs run beside the north end of the courts. Stair geometry and fence details are approximate.'])
extra.dm.push(['dmSouthBridge','南天桥 · 操场一侧','South bridge by the track','从跑道看向人民北路。桥头有落地实墙，路面上方是四片错开的采光顶。尺寸及饰面为示意。','Looking from the track toward Renmin Road North. Four staggered roof lights cover the crossing. The stair enclosure and finishes are approximate.'])
extra.dm.push(['dmNorthStand','北天桥 · 操场看台','North bridge and stands','从跑道望向北天桥。白梯通往桥面，左边的通道从看台下穿过。','Take the white steps up to the bridge or follow the passage on the left beneath the stands.'])
extra.dm.push(['dmNorthWall','北天桥 · 人民北路','North bridge from the street','街景里能看到浅色外墙、门和独立圆柱。墙内结构未核实。','Street photos show a pale tiled enclosure, doors and separate round piers. The internal structure is unknown.'])
extra.ng.push(['ngAtrium','图书馆 · 天井横桥','Library atrium crossing','从横桥沿长梯登上屋顶花园。转身可见下行的短梯和两侧弧梯。','Climb from the crossing to the roof garden. Turn around to see the shorter flight and curved stairs below.'])
extra.dm.push(['dmStandExit','看台下的出口','Under the stands','向前走，穿过看台到人民北路。入口据回忆复原，位置和内部布局为推测。','Walk through the stands toward Renmin Road North. The passage is based on a recollection. Its position and layout are approximate.'])
