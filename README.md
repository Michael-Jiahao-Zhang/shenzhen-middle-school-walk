# 深中漫游 · Shenzhen Middle School Walk

[进入双校区漫游](https://shenzhen-middle-school-walk.jiahao-zhang.chatgpt.site/) · [观看《钟声之间》](https://shenzhen-middle-school-walk.jiahao-zhang.chatgpt.site/#film)

从东门晒布的钥匙妹广场走到泥岗的钟楼。观看短片时，点「漫游此景」就能进入当前镜头对应的三维场景。探索结束后，可以回到原进度继续观看。

[![东门晒布校区 · 钥匙妹广场](site/film/key.webp)](https://shenzhen-middle-school-walk.jiahao-zhang.chatgpt.site/)

Explore two campuses in a bilingual WebGL tour. Choose any of the 25 shots in *Between Bells*, enter the scene on foot or in flight, then resume the film where you left off.

## 在本地运行 / Run locally

仓库包含可直接运行的静态网站、两校区的模型分片、纹理和两档影片。下载约 253 MiB。使用支持 WebGL 2 的浏览器，首次进入漫游需要加载所选校区的资源。

```sh
git clone https://github.com/Michael-Jiahao-Zhang/shenzhen-middle-school-walk.git
cd shenzhen-middle-school-walk
python3 -m http.server 8000 --bind 127.0.0.1 --directory site
```

Open [localhost:8000](http://localhost:8000/). Serve the `site/` directory over HTTP so the browser can load the model chunks and HLS playlists. No build step or API key is needed to view the tour.

## 修改与构建 / Development

- `site/index.html`、`entry.css` 和 `entry.js` 控制首页、语言切换与影片播放。
- `site/walk.html` 是漫游入口。可编辑的相机、光照、建筑介绍、行人和场景代码在 `src/`。
- `src/cuts.mjs` 与 `src/reel.mjs` 将 81 秒的影片时间线映射到漫游机位。第 42 秒从东门晒布切到泥岗。
- `site/assets/` 存放分片模型、贴图和渲染程序。`site/film/` 提供 1080p 和 720p 两档视频。影片由 Blender Cycles 逐帧渲染，配乐为《放学路上》。

After editing the viewer in `src/`, use Node.js 22 or later to rebuild the browser bundle and shot list. The checks cover asset hashes, the timeline and both streaming variants.

```sh
npm ci
npm run build
npm test
```

## 说明 / Credits

独立制作的校园三维复原，非校方官方网站。建筑细节、植被与远景包含估算和艺术化处理，模拟人物与路线为虚构。建筑图册内附[深圳中学](https://www.shenzhong.net/)公开资料链接。此仓库提供网页和运行资源，未包含 Blender 工程或原始渲染序列。

[北天桥与屋顶球场](https://shenzhen-middle-school-walk.jiahao-zhang.chatgpt.site/walk.html#dm/view/dmNorthBridge)的相对位置参考了 Esri World Imagery 和 OpenStreetMap 的[天桥](https://www.openstreetmap.org/way/493104726)与[东端楼梯](https://www.openstreetmap.org/way/1412141690)。[校方游园会公告](https://www.shenzhong.net/textnewslist_25/14272.html)提到可经天桥前往操场。楼梯分段、标高与围网为近似复原，现场是否另有通往屋顶的侧门尚未核实。

[北桥操场看台](https://shenzhen-middle-school-walk.jiahao-zhang.chatgpt.site/walk.html#dm/view/dmNorthStand)参考校方的[足球赛照片](https://www.shenzhong.net/uploads/ueditor/image/20171115/6364636408414352183467178.jpg)和[体育嘉年华照片](https://www.shenzhong.net/uploads/ueditor/image/20181217/6368066143474463341163627.png)，恢复了弧形黄色看台和白色中央梯。[北桥临街面](https://shenzhen-middle-school-walk.jiahao-zhang.chatgpt.site/walk.html#dm/view/dmNorthWall)依据人民北路的[转角街景](https://map.baidu.com/@12704700.8,2562301.52,21z,87t,174.87h#panoid=09005700122103201423582125A&panotype=street&heading=224&pitch=0&l=21&tn=B_NORMAL_MAP&sc=0&newmap=1&shareurl=1&pid=09005700122103201423582125A)和[桥底街景](https://map.baidu.com/@12704700.53,2562278.01,21z,87t,-177.87h#panoid=0900570012221205111258791GI&panotype=street&heading=270&pitch=0&l=21&tn=B_NORMAL_MAP&sc=0&newmap=1&shareurl=1&pid=0900570012221205111258791GI)复原了落地围护、门、深绿色饰带和独立圆柱。外观照片无法判定墙内结构和具体承重方式。

[看台下的出口](https://shenzhen-middle-school-walk.jiahao-zhang.chatgpt.site/walk#dm/view/dmStandExit)根据回忆补入。面向看台时，沿白梯左侧的通道可以走到临街一侧。街景仅能确认外门的位置和外观。操场侧入口的方位、门扇开启状态和走廊内部均为推定。此处更新适用于实时漫游，预渲染影片仍为上版看台。

[南桥操场侧](https://shenzhen-middle-school-walk.jiahao-zhang.chatgpt.site/walk.html#dm/view/dmSouthBridge)采用 [OpenStreetMap 桥跨](https://www.openstreetmap.org/way/493104725)与[原文体楼](https://www.openstreetmap.org/way/493104705)相接的西北角作为定位依据。结合对梯下实墙的回忆和[南桥街景](https://map.baidu.com/@12704684.89,2562111.58,21z,87t,176.95h#panoid=0900570012221129121725200GI&panotype=street&heading=23.62&pitch=10.87&l=21&tn=B_NORMAL_MAP&sc=0&newmap=1&shareurl=1&pid=0900570012221129121725200GI)，补上了四片错落的采光顶、支架、梯下封墙和[边界围栏](https://www.openstreetmap.org/way/493104719)。

泥岗布局参考[校方规划解读](https://www.shenzhong.net/textnewslist_24/5072.html)、[设计院实景及总平面](https://www.archina.com/index.php?a=show&g=works&id=7280&m=index)和 Esri World Imagery。根据教学区[二层平面](https://images.adsttc.com/media/images/5fbd/3132/63c0/17d6/2c00/0a37/large_jpg/%E6%95%99%E5%AD%A6%E5%8C%BA_2.jpg?1606234407)与[三层平面](https://images.adsttc.com/media/images/5fbd/3142/63c0/17dd/6300/079d/large_jpg/%E6%95%99%E5%AD%A6%E5%8C%BA_3.jpg?1606234423)还原了[椭圆天井](https://shenzhen-middle-school-walk.jiahao-zhang.chatgpt.site/walk.html#ng/view/roofgarden)的高差。[从横桥出发](https://shenzhen-middle-school-walk.jiahao-zhang.chatgpt.site/walk.html#ng/view/ngAtrium)沿楼梯可上屋顶花园。田径场东侧四座连桥也补上了门洞。开口、梯级、围栏和铺装尺寸为近似值，模型中的路线不能作为现场通行指引。

`src/campusFit.js` applies the bridge, riverbank, plaza and roof corrections before the viewer builds its navigation and lighting data. `test-bridge.mjs` checks the loaded meshes, including both ends of the north crossing, the south stair enclosure, five doorways on four footbridges, atrium headroom and the roof paths. Five Cycles shots were rendered again for the film, covering 34.50–45.00 s and 59.25–63.00 s. The other shots retain the original imagery.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
The viewer uses [Three.js](https://threejs.org/) (MIT notice in `site/walk.html`), [hls.js](site/film/hls.LICENSE.txt) and [GitHub Octicons](site/octicons.LICENSE.txt).
