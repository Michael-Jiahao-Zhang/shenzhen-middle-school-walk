// id, Chinese, English, model anchor, short descriptions, searchable aliases
export const names={ng:['泥岗校区','Nigang'],dm:['东门校区','Dongmen']}
export const library={
ng:[
 ['ng','校园全景','Campus overview',null,'从南面望向教学区，左边是运动场，右后方是跨河生活区。','Look north across the academic courts, with the track on the left and the residences across the river.','新校区 高中部 全校 鸟瞰'],
 ['gate','校名墙','School sign',[0,2,141],'沿校名墙两侧进入，正前方便是钟楼门廊。','Pass either side of the brick sign for a straight view of the clock.','深圳中学 泥岗西路1068号 正门 南门 main entrance'],
 ['clock','钟楼门廊','Clock court',[0,16,69],'从钟面下的门洞望去，可以看见中央草坪和远处的三角形入口。','Look through the portal beneath the clock to the lawn and the triangular entrance beyond.','正门 大钟 拱门 钟塔'],
 ['court','中央草坪','Central lawn',[0,1,24],'回望钟楼，两排树框住了门洞。左右两侧是教学楼的架空廊道。','Two rows of trees frame the clock court. Sheltered galleries line both sides of the lawn.','中庭 中心广场'],
 ['bridge','中央连廊','Central gallery',[0,12,-22],'穿过架空层，沿着校区中轴继续走向北庭。','Continue through the open ground floor to reach the north court.','图书馆 立心楼 成德楼 斯善楼 勤志楼 gallery'],
 ['steam','STEAM 中心','STEAM Centre',[0,25,-102],'上方的曲面砖屏向中间收拢，下方是三角形的玻璃入口。','A curved brick screen folds in above the triangular glass entrance.','活动中心 科创 科学 蝴蝶 创新'],
 ['library','图书馆外廊','Library arcade',[-21,10,27],'图书馆的连廊连接立心、成德、斯善和勤志四座教学楼。','The library links the Lixin, Chengde, Sishan and Qinzhi teaching buildings.','立心 成德 斯善 勤志 library'],
 ['roofgarden','椭圆天井','Oval lightwell',[-54,12,1],'天井里的横桥比屋顶花园低一层，从桥中间可以沿长梯上到花园。','A flight of stairs links the middle of the crossing to the roof garden one floor above.','屋顶花园 空中庭院 屋面 garden atrium'],
 ['eastcourt','东侧教学区','East court',[45,24,28],'沿草坪向东看，拱窗上方是一列细长的红砖立柱。','Look east across the lawn for the tall brick piers above the arched windows.','书院 学院 教学楼 东庭'],
 ['westcourt','西侧教学区','West court',[-47,24,20],'浅色腰线沿红砖墙一直延伸到阶梯形山墙。','Pale bands trace the brickwork to the stepped gables.','学院楼 西庭 教学楼'],
 ['promenade','风雨廊','Covered promenade',[-104,12,-7],'圆形天井把阳光引到廊下。往西看就是操场。','A circular opening brings sunlight into the covered courts beside the track.','体育 篮球场 攀岩 连廊 covered basketball'],
 ['track','田径场','Athletics field',[-164,1,-33],'红色跑道绕着天然草足球场，东边的风雨廊与跑道平行。','The running track encircles the football pitch beside the long covered promenade.','运动场 操场 足球 体育 跑道 football soccer'],
 ['pool','游泳池','Swimming pool',[-235,1,-71],'泳道沿西侧场地边界斜向布置。','The lanes follow the angled western edge of the grounds.','泳池 游泳馆 水上'],
 ['gym','文体中心','Sports centre',[-165,25,89],'从跑道上看，竖向砖肋遮住了文体楼的高窗。','Slender brick fins shade the tall windows overlooking the track.','文体楼 体育馆 stadium gymnasium'],
 ['gymEast','文体楼东入口','Sports entrance',[-119,11,93],'大台阶在成对的圆柱后折返，上方悬挑着玻璃雨棚。','Stairs double back behind paired columns and a projecting glass canopy.','体育馆 东入口 旋梯'],
 ['hoops','架空球场','Indoor-outdoor courts',[-148,2,89],'站在架空层里，顺着一排排柱子看向场地尽头。','Look down the column bays beneath the sports centre.','文体中心 篮球 篮筐'],
 ['tennis','屋顶网球场','Rooftop tennis',[-160,26,104],'四片蓝色球场并排铺在文体中心的屋顶。','Four blue tennis courts sit side by side above the sports centre.','网球 体育 屋顶'],
 ['river','笔架山河','Bijiashan River',[103,11,-62],'河上的圆窗连廊把两岸的生活区连在一起。','Round openings punctuate the gallery that links the two riverbanks.','河岸 桥 连廊 水岸'],
 ['residence','宿舍庭院','Residence court',[80,46,-121],'宿舍靠河排列，墙角的半圆形阳台与连廊的圆窗相呼应。','Curved balconies on the residence halls echo the round openings in the gallery.','生活区 韶园 宿舍 dormitory'],
 ['towers','生活区鸟瞰','Riverside residences',[146,49,-92],'四栋宿舍楼都有狭长的内院。从高处能看到河道如何穿过校园。','Each residential block wraps around a narrow court. From here you can follow the river across campus.','彬园 韶园 悦园 宜园 宿舍 高层'],
 ['dining','学生食堂','Dining hall',[133,16,-22],'树荫下的玻璃长窗面向河岸，西边是通往教学区的连廊。','Shaded windows face the river. A covered link leads west to the academic courts.','餐厅 饭堂 食堂'],
 ['ngRoad','泥岗西路','Nigang West Road',[4,.3,163.7],'从路沿往东看，浅色石板和盲道沿着校前树阵展开。','Look east along the curb and follow the tactile paving past the trees.','沥青 路面 道牙 盲道 井盖 近景 asphalt'],
 ['ngPaving','南门树阵','Entrance grove',[11,1,140],'方形树池沿两侧小路排列。沿右侧排水沟看去，尽头就是门廊。','Square tree pits line the path. The drain on the right leads your eye to the entrance.','近景 南门 绿化 门前树池'],
 ['ngLawn','草坪东侧步道','Lawn promenade',[13,1,33],'沿着深浅相间的铺地往北走，左边是草坪，右边是教学楼拱窗。','Follow the two-tone paving north between the lawn and the arched windows.','草坪拼花 铺地 近景'],
 ['ngGlass','三角玻璃门','Triangular entrance',[0,2,-91.8],'沿台阶左右移动，观察对面拱廊和树影怎样掠过玻璃。','Move sideways along the step to see the arcade and trees shift in the glass.','STEAM 中心 玻璃倒影 近景 反射 reflection doors']
],
dm:[
 ['dm','校园全景','Campus overview',null,'人民北路穿过两个片区之间。西边是运动场，东边是教学区。','Renmin Road North separates the playing field on the west from the classrooms on the east.','老校区 本部 东校区 全校 鸟瞰'],
 ['dmGate','深中街校门','Shenzhong Street gate',[33,5,113],'从深中街望进校门，左边是力行楼，右边是成美楼。','From Shenzhong Street, Lixing Hall stands on the left and Chengmei Hall on the right.','东门 南门 老校门 正门 深中街18号 人民北路'],
 ['dmStreet','凤凰木广场','Flame Tree Plaza',[35,2,65],'沿两排树向前走，穿过公告栏之间的通道便是雕塑。','Walk up the tree-lined axis toward the sculpture between the noticeboards.','凤凰广场 Fenghuang 校道 中轴 广场 main walk'],
 ['dmKey','钥匙妹','Knowledge',[37,6,40],'《知识》是大家熟悉的“钥匙妹”。中央人物高举一把银色钥匙，左侧人物手持书本，右侧人物托着球。','The sculpture is called Knowledge. Look for the key held aloft by the central figure.','雕塑 知识 雕像 钥匙妹妹 Key Girl statue'],
 ['dmXiude','立人楼','Liren Hall',[40,21,0],'中间的“智慧之阶”穿过楼体，通向后面的科学馆和教学楼。','The Steps of Wisdom rise through the centre of the building toward the science and teaching blocks.','B栋 B楼 Block B 修德楼 Xiude 综合楼 智慧之阶 大台阶'],
 ['dmScience','科学馆','Science Hall',[29,25,-56],'圆弧形转角上是一圈连续的窗。楼体围绕着中间的天井。','A band of windows wraps the curved corner of the courtyard building.','C栋 C楼 Block C 科技楼 科学楼 天井'],
 ['dmTeaching','求真楼','Qiuzhen Hall',[88,24,-45],'站在科学馆东侧，可以看到教学楼各翼之间的连廊。','Look east of Science Hall for the galleries that connect the classroom wings.','D栋 D楼 Block D 新教学楼 雍睦堂 Yongmu 教室 教学区'],
 ['dmChengmei','成美楼','Chengmei Hall',[74,21,84],'入口向后层层退进，深红色的门框正对着校道。','Layers of deep red masonry frame the recessed entrance facing the main walk.','艺术楼 礼堂 音乐厅 剧场 A楼 美术'],
 ['dmLixing','力行楼','Lixing Hall',[-13,23,81],'从街道看向体育馆，弧形大屋顶跨过整座建筑。','From the street, trace the sweep of the sports hall roof.','文体楼 体育馆 运动馆 gymnasium'],
 ['dmCourts','风雨操场','Rooftop courts',[-21,8,-26],'沿人民北路依次排开的球场，隔着街就能看见田径场。','The elevated courts overlook the track across Renmin Road North.','篮球场 球场 体育 天台 basketball'],
 ['dmBridge','人民北路天桥','Renmin Road North bridge',[-62,8,52],'沿南天桥向西走，到尽头的护栏前左转，顺楼梯下到田径场。','Head west along the south bridge. Turn left at the end railing and take the stairs down to the track.','南天桥 西校区 天桥 过街'],
 ['dmTrack','西侧田径场','West field',[-121,1,-12],'在球场边回望东侧，两座桥把操场与教学区连起来。','Turn east at the track to spot the two bridges leading back to the school.','体育场 操场 足球 运动会 running track'],
 ['dmDorm','东侧生活区','East residences',[139,26,6],'模型中，宿舍和餐厅位于教学楼东侧，连廊从楼群之间穿过。','The model shows covered links between the residences and dining hall east of the classrooms.','宿舍 和园 静园 Heyuan Jingyuan 食堂 餐厅 公寓'],
 ['dmStreetEdge','深中街街景','Shenzhong Street',[36,1,124],'从校门对面沿街望去，校牌、树阵和街角的高楼排成一线。','Look along the street from across the gate, past the school sign and trees to the towers beyond.','街景 近景 深中街 路面 街道'],
 ['dmCurb','校牌旁的人行道','Gate sidewalk',[48,1,115],'站在校牌东侧回望校门，能看到盲道起点、石质路缘和路旁的排水口。','From just east of the sign, look back at the tactile paving, stone curb and storm drain.','盲道 道牙 路面 近景 排水 沥青 curb'],
 ['dmFoyerB','成美楼门廊','Chengmei portico',[56,4,93],'站在红柱旁，玻璃里映着对街的树和力行楼。','From beside the red columns, look for the trees and Lixing Hall reflected in the doors.','倒影 玻璃 近景 反射 门廊 reflection'],
 ['dmCity','田径场外的街区','Beyond the track',[-170,31,-55],'从跑道上方向西北看，沿街楼群高低交错，平屋顶间穿插着几处坡屋顶。','Look northwest over the bend of the track to see pitched roofs among the terraces.','周边 城市 远景 窗户 楼群 屋顶 skyline']
]}
export const routes={
 ng:[['穿过钟楼','Through the clock court','gate clock court bridge steam'],['图书馆与四座主楼','Library and academic courts','eastcourt library roofgarden westcourt bridge'],['运动场的一圈','Around the playing field','promenade track pool gym gymEast hoops tennis'],['沿笔架山河','Along the Bijiashan River','steam residence river dining towers'],['近景 · 从路边到三角门','Up close · Street to STEAM','ngRoad ngPaving ngLawn ngGlass dining']],
 dm:[['从深中街到科学馆','From gate to Science Hall','dmGate dmStreet dmKey dmXiude dmScience dmTeaching'],['跨过人民北路','Across Renmin Road North','dmLixing dmCourts dmBridge dmTrack'],['艺术与校园生活','Arts and campus life','dmChengmei dmKey dmTeaching dmDorm'],['近景 · 沿深中街入校','Up close · Shenzhong Street','dmStreetEdge dmCurb dmFoyerB dmKey dmCity']]
}
export const highlights={ng:'gate clock steam roofgarden track gym residence',dm:'dmGate dmKey dmScience dmBridge dmTrack dmChengmei dmDorm'}
