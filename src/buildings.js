// Dates are publication dates. Short bilingual labels describe the scope of each link.
const evidence={
 contact:['lxwm_72','', '校区地址','Campus addresses'],
 plan:['24/5072','2018-04-12','泥岗校区规划设计解读','Nigang design brief'],
 library:['24/5374','2021-02-22','新校区图书馆与四座主楼','Library tour and four main halls'],
 visit:['24/5350','2020-09-27','从斯善楼看新校区','A visit to the new campus'],
 photo:['24/5391','2021-06-03','从校名石看校园','The school sign at the entrance'],
 principal:['24/5334','2020-06-10','校长谈迁校与新校区设施','The principal on campus history and facilities'],
 open:['24/16024','2023-02-26','开放日里的立心楼','Open Day at Lixin Hall'],
 b203:['24/17186','2026-03-30','新校区 B203 学术报告厅','Lecture Hall B203'],
 spectra:['24/16574','2024-11-18','博士讲堂谈光谱分析','A lecture on spectroscopy'],
 bit:['24/16374','2024-03-26','北理工与深中理工实验班','Beijing Institute of Technology partnership'],
 chem:['single_118','','化学科组实验室介绍','Chemistry department laboratories'],
 astro:['24/5389','2021-05-19','天文台竣工与航天周','Observatory opening and Space Week'],
 sport:['25/17287','2026-06-10','二类自主招生考核场地','Venues for arts and sports assessments'],
 opening:['24/16940','2025-08-31','新生入学典礼','Welcome ceremony for new students'],
 kitchen:['24/16722','2025-02-06','食堂里的蛋包饭故事','A story from the school kitchen'],
 food:['156/17247','2026-09-16','两校区食堂服务记录','Dining services at both campuses'],
 names:['25/15150','2017-11-29','楼名、楼栋编号与广场名称','Building names, letters and plaza name'],
 liren:['24/4712','2016-12-30','综合楼封顶与中轴改造','Rebuilding Block B and the central steps'],
 lab:['24/5332','2020-05-22','与清华物理系共建工作站','Physics partnership with Tsinghua University'],
 rebuild:['25/13373','2012-04-01','二期工程规划建设说明','Campus renewal, phases I and II'],
 art:['24/4194','2015-05-08','成美楼启用公告','Chengmei Hall opening announcement'],
 gala:['24/4366','2015-11-27','体育文化节开幕','Sports and Culture Festival'],
 welcome:['24/4911','2017-09-04','高中部新生入学典礼','Senior school welcome ceremony'],
 sci:['24/3310','2012-11-20','七大创新体验中心揭牌','Launch of seven innovation centres'],
 upkeep:['26/16770','2025-04-03','东门校舍修缮意向','Proposed works at Dongmen'],
 choir:['25/15311','2019-05-23','艺术团队考核地点','Performing arts assessment venues'],
 club:['intronewslist_133/11679','2017-10-31','社团招新大会','Student club fair'],
 fair:['25/14272','2014-12-21','游园会与球赛预告','School fair and football preview'],
 track:['24/4683','2016-12-06','西校区操场上的表彰大会','An awards assembly on the west field'],
 dorm:['24/5243','2019-05-10','校园开放日与新宿舍','Open Day and the new residences'],
 meal:['24/5189','2019-02-16','和园、静园餐厅启用','Opening of Heyuan and Jingyuan dining halls']
}
export const sources=Object.fromEntries(Object.entries(evidence).map(([k,[path,date,zh,en]])=>[k,{date,label:[zh,en],href:'https://www.shenzhong.net/'+(path.includes('_')?'':'textnewslist_')+path+'.html'}]))
export const entries=[],byId={},at={}
function record(site,id,stops,zh,en,cn,us,refs,related='',aliases='',scope=''){
 const [stop,...also]=stops.split(' ')
 const doc={site,id,stop,title:[zh,en],text:[cn,us],refs:refs.split(' '),links:related.split(' ').filter(Boolean),aliases,scope}
 entries.push(doc)
 byId[id]=doc
 for(const s of [stop,...also])at[s]??=doc
}
const ng=(...s)=>record('ng',...s),dm=(...s)=>record('dm',...s)
const four='lixin chengde sishan qinzhi'
ng('entrance','gate ngRoad ngPaving','泥岗校门与校名石','Nigang entrance',
 '泥岗西路 1068 号的校名石，是拍下校园中轴的好位置。2021 年，时任深圳市长覃伟中来访时，一下车就在这里举起手机拍了张校园照。越过校名石望去，门廊与中央庭院沿同一条轴线展开。',
 'At 1068 Nigang West Road, the school sign makes a natural spot for a photograph. On a visit in 2021, then mayor Qin Weizhong stopped here to photograph the campus with his phone. Look past the sign to see the entrance and central court line up.',
 'photo plan contact','clockcourt','校名墙 南门 front gate')
ng('clockcourt','clock court ngLawn','钟楼门廊与中央草坪','Clock court and central lawn',
 '从钟楼下穿过，视野一下子打开。校方把这条南北序列称为“精神轴”。从入口广场走进中心庭院，再向北经过 STEAM 中心前的广场，尽头就是河岸。从图书馆的三个方向都能望见这片草坪。',
 'The view opens up beneath the clock. The school calls this north–south route the spiritual axis of the campus. It leads from the entrance plaza through the central court, past the STEAM forecourt and on to the river. Readers in the library can look out over the lawn from three sides.',
 'library plan','entrance library steam','钟楼 校门 中庭 lawn')
ng('academics','bridge eastcourt westcourt','四座教学楼','Four academic halls',
 '立心、成德、斯善、勤志各有自己的院落和走廊。图书馆二层连廊串起四座主楼，成德楼的入口在一层，其余三座在二层。设计者把不少房间抬到楼上，让首层连成一片有顶的开放空间。下雨时，课间活动仍然可以延伸到室外。',
 'Lixin, Chengde, Sishan and Qinzhi have separate courtyards and galleries. The library’s upper gallery links all four halls. The entrance in Chengde is on Level 1. The other three are on Level 2. Moving rooms upstairs left a continuous sheltered space below, so students can still spend their breaks outdoors when it rains.',
 'library plan',four+' library','教学区 东庭 西庭 中央连廊 teaching blocks')
ng('library','library','图书馆','Library',
 '一面高高的书墙从 C 区延伸到 D 区，两侧分别有电子阅览区和临窗座位。走到连廊上，正好望见校门。据校方 2021 年的介绍，这座环绕中心花园的图书馆分两层，面积约 4,800 平方米。',
 'A tall wall of books runs between Zones C and D, with digital reading stations on one side and window seats on the other. The gallery looks straight towards the school gate. The school’s 2021 account describes a two-storey library of about 4,800 square metres around the central garden.',
 'library plan',four,'书库 阅读区 reading')
ng('lixin','library','立心楼 · A 栋','Lixin Hall · A',
 '从立心楼二层进入图书馆，首先到达 A 区阅读区。再向 D 区走，两区交接处就是咨询台。2023 年校园开放日，国际部四位老师在楼里的 A228 教室开体验课，等候的访客从门口排起了长队。',
 'The Level 2 entrance from Lixin leads into the reading area in Zone A. The library help desk sits where A meets D. On Open Day in 2023, visitors queued outside Room A228 for sample lessons with four teachers from the International Division.',
 'open library',four+' library','A栋 A楼 A228 Block A','academic')
ng('chengde','bridge','成德楼 · B 栋','Chengde Hall · B',
 '四座主楼中，只有成德楼通向图书馆的入口设在一层。顺着 B 区往上走，两层都是主书库。2024 年，化学老师在楼里的 B203 报告厅讲起了另一种“阅读”，教同学们看光谱、分析物质的成分。',
 'Of the four halls, only Chengde has its library entrance on Level 1. The main stacks occupy both levels of Zone B. In 2024, students in Lecture Hall B203 learned another kind of reading when a chemistry teacher showed how spectra can reveal what a substance contains.',
 'spectra b203 library',four+' library','B栋 B楼 B203 Block B','academic')
ng('sishan','eastcourt','斯善楼 · C 栋','Sishan Hall · C',
 '斯善楼二层的入口通向图书馆 C 区书库。学校曾带来访者登上六层，从上方看清连成一片的架空层和屋顶。2024 年，深圳中学与北京理工大学在这栋楼里为理工实验班揭牌。',
 'Sishan opens onto the library stacks in Zone C on Level 2. From Level 6, visiting groups have looked down over the roof terraces and open ground level. In 2024, the school and Beijing Institute of Technology inaugurated a joint science and engineering class here.',
 'bit visit library',four+' library','C栋 C楼 北理工 Block C','academic')
ng('qinzhi','westcourt','勤志楼 · D 栋','Qinzhi Hall · D',
 '勤志楼里的化学竞赛实验室配有能做大学化学实验的仪器。沿二层走进图书馆 D 区，学习方式又换了一种。校方介绍这一带时，特意提到展示电子书和有声书的空间。',
 'Qinzhi houses a chemistry competition laboratory equipped for university-level experiments. The Level 2 entrance takes students into Zone D of the library, where the school has set aside space to explore e-books and audiobooks.',
 'chem library',four+' library','D栋 D楼 化学实验室 Block D chemistry','academic')
ng('garden','roofgarden','天井与屋顶花园','Lightwells and roof gardens',
 '站在屋顶花园旁往下看，天井把几个高度的活动空间连在一起。规划把资源中心的屋面做成三层庭院。岭南建筑里常见的天井、骑楼和镬耳墙，也成了校园里开口、廊道和山墙的设计线索。',
 'Look down through a lightwell to see several levels of campus life at once. The design turns the roof of the resource centre into a garden on Level 3. The openings, arcades and stepped rooflines draw on the courtyards, sheltered walkways and distinctive gables of Lingnan architecture.',
 'plan','library academics','椭圆天井 roofgarden')
ng('steam','steam ngGlass','STEAM 活动中心','STEAM Centre',
 '在教学区中轴线北端，教学楼与沿河宿舍之间留出了一座活动中心。2018 年规划把它设想成学生在上课和回宿舍途中，可以停下来动手探索的地方。朝草坪一侧，三角形玻璃入口正对着连廊。',
 'The 2018 plan placed a STEAM centre at the north end of the academic axis, between the classrooms and riverside residences. Students could stop here to try out ideas on the way back from class. In the model, a triangular glass entrance faces the gallery across the lawn.',
 'plan','fuxin river','三角玻璃门 科创','plan')
ng('fuxin','ng','赋新楼 · E 栋','Fuxin Hall · E',
 '把天文课和天文观测分开看，就能记住两栋楼。2021 年天文台落成后，来宾参观了赋新楼的天文教室，观测圆顶则在宜园。2026 年招生简章还把管乐、围棋和部分民乐考核安排在赋新楼。',
 'Astronomy connects two different buildings here. In 2021, guests visited the astronomy classroom in Fuxin after the opening of the observatory on Yiyuan’s roof. The school’s 2026 admissions guide also lists Fuxin as a venue for wind instruments, Go and some of the traditional Chinese music auditions.',
 'sport astro','yiyuan steam','E栋 E楼 天文教室 Block E astronomy','campus')
ng('gym','gym gymEast hoops','文体楼 · 体育馆','Sports centre',
 '平时打球的地方，也能装下一场入学典礼。2025 级新生就在体育馆三楼迎来高中生活。2026 年招生简章中，三楼是羽毛球和乒乓球的考核场地，四楼有舞蹈考场，五楼则留给网球。',
 'In August 2025, new students gathered on Level 3 for their welcome ceremony. In June 2026, the admissions guide listed that same level for badminton and table tennis assessments, with dance on Level 4 and tennis on Level 5.',
 'sport opening plan','tennis shelter field','文体中心 体育中心 架空球场 篮球 badminton gymnasium basketball')
ng('tennis','tennis','屋顶网球场','Rooftop tennis courts',
 '校园西侧的运动场地从地面一直延伸到屋顶。2018 年的设计把文体楼底层架空，中间安排室内运动场地，再把露天网球场放到楼顶。2026 年的招生简章将网球考核安排在体育馆五楼。',
 'Sports facilities on the west side rise from ground level to the roof. The original design stacked indoor courts over a sheltered open floor and put outdoor tennis on top. The 2026 admissions guide lists Level 5 of the sports centre for tennis assessments.',
 'sport plan','gym field','天台 tennis')
ng('shelter','promenade','风雨连廊','Covered promenade',
 '沿着跑道东侧走，球场和步道都藏在长廊下。规划为这条风雨连廊留出了约 150 米的长度。运动区和宿舍区之间，还有一条串起台阶、天井与空中花园的“启智轴”。',
 'Walk along the eastern edge of the track and the path and courts slip under cover. The plans call for a sheltered promenade about 150 metres long. The east–west ‘Axis of Discovery’ links the sports grounds to the residences by way of broad steps, lightwells and roof gardens.',
 'plan','gym garden field','风雨廊 运动场 basketball')
ng('field','track','田径场与足球场','Track and football pitch',
 '在 2018 年的规划里，设计者把运动区放在校园西侧，借着场地的宽度减少车流噪声对教室的影响。400 米跑道沿南北方向展开。校长在新校区启用前的访谈中提到，足球场选用了“兰引三号”天然草。',
 'The school placed its sports grounds on the west to buffer classrooms from road noise. A 400-metre track runs north to south. In an interview before the campus opened, the principal identified the natural turf chosen for the football pitch as Lanyin No. 3.',
 'sport principal plan','pool shelter gym','运动场 操场 soccer field')
ng('pool','pool','游泳场馆','Swimming facilities',
 '在泥岗，游泳和球类运动同处校园西侧。早期设计把泳池和辅助用房一并纳入运动区。2026 年游泳专项考核的学生先在体育馆一楼候考，随后到游泳馆参加考核。',
 'The west side of Nigang brings swimming and ball sports together. The design included a pool and its supporting facilities. For the 2026 swimming assessment, candidates were to gather on Level 1 of the sports centre before going to the swimming venue.',
 'sport plan','gym field','游泳池 游泳馆 pool')
ng('river','river','笔架山河与连廊','Bijiashan River and walkway',
 '从中央庭院一路往北，原来笔直的校园中轴在河边转为弯曲的水岸。宿舍沿河排开。新校区启用时，来访者曾在宿舍楼下看到成群的小鱼游过清浅的河水。',
 'Follow the straight campus axis north from the central court and it gives way to the bends of the river. The residences follow the water’s edge. In a report from the campus’s opening year, visitors spotted shoals of fish in the shallows below the dormitories.',
 'visit principal plan','housing dining','水岸 桥 Bijia River')
ng('housing','residence towers','沿河宿舍群','Riverside residences',
 '从空中看，宿舍中间留有细长的天井。规划把四栋高层宿舍布置在教学区以北和以东，在平面上留出开口，让风能从南面穿到北面。校方记载，宜园楼顶还设有天文台。',
 'From above, narrow courtyards appear inside the residences. The plan set four towers north and east of the academic precinct. Gaps and lightwells admit a breeze from south to north. One residence, Yiyuan, also hosts the school observatory on its roof.',
 'astro principal plan','yiyuan river dining','彬园 韶园 悦园 宿舍庭院 生活区 dormitory Binyuan Shaoyuan Yueyuan','residences')
ng('yiyuan','towers','宜园与天文台','Yiyuan and the observatory',
 '2021 年 5 月，宜园楼顶的天文台竣工。这座直径 4 米的圆顶可以完全打开，观测不同方向的天空时无需让圆顶跟着望远镜转。天文教室则设在另一栋楼里，名叫赋新楼。',
 'The observatory on the roof of Yiyuan was completed in May 2021. Its four-metre dome opens completely, so it need not rotate with the telescope as observers look across the sky. The astronomy classroom is in a separate building, Fuxin Hall.',
 'astro','fuxin housing','宜园宿舍 天文圆顶 astronomy','observatory')
ng('dining','dining','泥岗学生食堂','Nigang dining hall',
 '一份蛋包饭也能看出食堂和学生的关系。2025 年，食堂员工武娟回忆，听了同学的建议，她把蛋皮摊得更薄，又添了肉松和海苔。学生送来的小礼物里，甚至有一张手绘奖状。',
 'A plate of omelette rice tells a story about the school kitchen. In a 2025 account published by the school, kitchen worker Wu Juan recalled making the omelette thinner and adding meat floss and seaweed after listening to students. Among the gifts they gave her was a hand-drawn award.',
 'kitchen food','housing river','饭堂 餐厅 canteen cafeteria')
dm('gate','dmGate dmStreetEdge dmCurb','深中街校门','Shenzhong Street gate',
 '深中在 1955 年迁到晒布岭。今天，校方把老校区的地址写作人民北路深中街 18 号。从校门往里走，左边是力行楼的体育馆，右边是成美楼的剧场。',
 'The school moved to Shaibuling in 1955. Today its Dongmen campus is at 18 Shenzhong Street, off Renmin Road North. Walk through the gate with the sports hall in Lixing on your left and the Chengmei theatre on your right.',
 'contact principal welcome art','plaza lixing chengmei','东门校门 深中街18号 entrance')
dm('plaza','dmStreet dmKey','凤凰木广场与「钥匙妹」','Flame Tree Plaza and the Key Girl',
 '2017 年的社团招新会上，流行音乐社的同学就在“钥匙妹”下唱歌。B 栋改造时，校方特意保留了雕塑和两侧的宣传栏，把原先的楼前台阶往后移到楼下，延续沿校道拾级而上的感觉。',
 'At the 2017 club fair, members of the pop music society sang beneath the sculpture students call the Key Girl. When Block B was rebuilt, the school kept the sculpture and its noticeboards, moving the last flight of steps beneath the building so the uphill walk would continue.',
 'club liren names','liren chengmei','知识 雕塑 凤凰广场 key girl knowledge')
dm('liren','dmXiude','立人楼 · B 栋','Liren Hall · B',
 '沿雕塑后的台阶向上，穿过立人楼中央的门洞，就能望见科学馆。两侧连廊分别通往宿舍和科学馆。2020 年，深中和清华大学物理系就在楼里通过视频连线，为朱邦芬院士工作站揭牌。',
 'As you climb the steps behind the sculpture, the opening through Liren Hall frames Science Hall straight ahead. Covered galleries reach the residences and Science Hall. In 2020, the school and Tsinghua University’s Department of Physics held a virtual ceremony here to inaugurate the Zhu Bangfen Academician Workstation.',
 'lab liren names','science qiuzhen plaza','修德楼 Xiude 综合楼 B栋 B楼 Block B')
dm('science','dmScience','科学馆 · C 栋','Science Hall · C',
 '科学馆六楼的一角，曾经是学校合唱团借来排练的地方。那时新的艺术楼还在筹建。2012 年建校 65 周年时，一楼大厅又迎来另一场活动，学校在这里为七个创新体验中心揭牌。',
 'A corner of Level 6 once served as a rehearsal space for the school choir while a new arts building was being planned. Downstairs, the Level 1 lobby hosted the launch of seven innovation centres during the school’s 65th anniversary celebrations in 2012.',
 'sci rebuild liren upkeep','chengmei liren qiuzhen','C栋 C楼 科技楼 科学楼 Block C')
dm('qiuzhen','dmTeaching','求真楼 · D 栋','Qiuzhen Hall · D',
 '求真楼建在旧艺术楼一带，2008 年 9 月投入使用。艺术活动也曾回到这里。2019 年初中合唱团招生时，综合素养评估设在二楼 204 室，合唱初试设在地下一层的雍睦堂。',
 'Qiuzhen opened in September 2008 on the former arts building site. In 2019, students applying to the junior high school choir took a general assessment in Room 204 and auditioned in Yongmu Hall, one level below ground.',
 'choir rebuild names upkeep','science heyuan jingyuan','D栋 D楼 新教学楼 雍睦堂 Block D Yongmu')
dm('chengmei','dmChengmei dmFoyerB','成美楼','Chengmei Hall',
 '“成美”取自《论语》里“君子成人之美”。2015 年启用时，楼南侧的综合剧场设有 997 个座位，北侧的 14 间艺术教室围着中庭展开。演出前，离舞台近的教室还能临时变成化妆间和候场室。',
 'Chengmei takes its name from a passage in the Analects about helping others bring out their best. When it opened in 2015, the hall paired a 997-seat theatre to the south with 14 arts classrooms around an atrium to the north. Nearby classrooms could double as dressing rooms and backstage waiting areas.',
 'art choir','lixing science','艺术楼 门廊 音乐厅 剧场 theatre art')
dm('lixing','dmLixing','力行楼','Lixing Hall',
 '2015 年体育文化节在力行楼三楼开幕，老师和学生在篮球场上成了对手。两年后，2017 级高一新生和家长又坐到这座楼里，一起参加入学典礼。体育馆也成了师生集会的场所。',
 'The 2015 Sports and Culture Festival opened on Level 3 of Lixing with teachers and students facing off on the basketball court. Two years later, new students and their parents gathered here for the entrance ceremony. The sports hall also served as a place for the school to assemble.',
 'gala welcome','chengmei courts westfield','体育馆 运动馆 gymnasium sports')
dm('courts','dmCourts','风雨操场','Sheltered sports grounds',
 '东门的运动场地分布在人民北路两侧。2006 年的校园改造规划把风雨操场、人行天桥和艺术综合楼放在同一份方案里。站在模型中的高处球场，隔着街就能看见另一侧的环形跑道。',
 'The playing areas at Dongmen sit on opposite sides of Renmin Road North. The 2006 redevelopment plan included sheltered sports grounds, a footbridge and an arts building. From the elevated courts in the model you can see the oval track across the street.',
 'rebuild principal','footbridge westfield lixing','天台 球场 rooftop courts','plan')
dm('footbridge','dmBridge','人民北路天桥','Renmin Road North footbridge',
 '教学区和操场隔着一条人民北路。2014 年底的游园会预告里，学校特意告诉访客，可以从东校区走天桥去足球场，看深圳市高中生美式橄榄球联盟的“新人碗”决赛。',
 'Renmin Road North separates classrooms from the playing field. A school fair notice in late 2014 told visitors to take the footbridge from the east campus to the football pitch for the Rookie Bowl final organised by Shenzhen’s high school American football league.',
 'fair principal','courts westfield','过街人行桥 bridge')
dm('westfield','dmTrack dmCity','西侧田径场','West athletics field',
 '操场在街的另一边，学校的大型集会也会越过天桥来到这里。2016 年 12 月，高三全体师生就在西校区操场集合，为阶段测试中表现出色的同学颁奖。',
 'The track across the road has hosted more than sports. In December 2016, the whole graduating year and their teachers gathered on the west field to recognise students for their performance in the latest round of exams.',
 'track principal','footbridge courts','运动场 操场 跑道 track')
dm('eastlife','dmDorm','和园与静园','Heyuan and Jingyuan',
 '求真楼以东的生活区把住宿和用餐放在了一起。2019 年，校方在开放日介绍了新启用的和园、静园宿舍。两处餐厅在当年春季开餐，一处在求真楼东北侧，一处在东南侧。',
 'East of Qiuzhen, students could eat and live in the same part of campus. On Open Day in 2019 the school introduced the new Heyuan and Jingyuan residences. Their dining halls opened that spring, one northeast of Qiuzhen and the other southeast.',
 'dorm meal food','heyuan jingyuan qiuzhen','东侧生活区 宿舍 食堂 dormitory residences dining','east')
dm('heyuan','dmDorm','和园','Heyuan',
 '2019 年开餐时，和园一层的餐厅位于求真楼东北侧。校方给出的面积约为 1,500 平方米，学生席有 685 个，另有 90 个教职工席位。和园与静园也是同一年开放日里介绍的新宿舍。',
 'When it opened in 2019, Heyuan’s ground-floor dining hall stood northeast of Qiuzhen. The school recorded about 1,500 square metres, with seats for 685 students and 90 staff. Heyuan was also one of two new residences introduced at that year’s Open Day.',
 'meal dorm','jingyuan qiuzhen','和园食堂 和园宿舍','east')
dm('jingyuan','dmDorm','静园','Jingyuan',
 '静园在求真楼东南侧。2019 年学校介绍两处新餐厅时，静园是面积较大的一处。一层餐厅约 1,700 平方米，当时可供 865 名学生和 105 名教职工同时用餐。',
 'Jingyuan stands southeast of Qiuzhen. Of the two dining halls the school introduced in 2019, this was the larger. Its ground-floor dining room covered about 1,700 square metres and could seat 865 students and 105 staff at a time.',
 'meal dorm','heyuan qiuzhen','静园食堂 静园宿舍','east')
