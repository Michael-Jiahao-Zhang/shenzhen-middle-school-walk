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

南天桥采用 [OpenStreetMap 桥跨](https://www.openstreetmap.org/way/493104725)与[原文体楼](https://www.openstreetmap.org/way/493104705)相接的西北角作为定位依据。泥岗校园布局参考[校方规划解读](https://www.shenzhong.net/textnewslist_24/5072.html)、[设计院实景及总平面](https://www.archina.com/index.php?a=show&g=works&id=7280&m=index)和 Esri World Imagery。[南桥操场侧](https://shenzhen-middle-school-walk.jiahao-zhang.chatgpt.site/walk.html#dm/view/dmSouthBridge)补齐了[运动场边界](https://www.openstreetmap.org/way/493104719)上原先缺失的两段围栏。平台和楼梯下方的实墙依据回忆复原，墙体尺寸、表面处理及围栏样式未经现场核实。南桥梯段及笔架山河连廊的局部衔接是模型推定，不能作为实地通行指引。

`src/campusFit.js` applies the bridge, riverbank, plaza and roof corrections to the baked meshes before the viewer builds its navigation and lighting data. The high-flight depth settings and representative walking routes are checked by `test-bridge.mjs`. These changes affect the live viewer. The pre-rendered film is unchanged.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
The viewer uses [Three.js](https://threejs.org/) (MIT notice in `site/walk.html`), [hls.js](site/film/hls.LICENSE.txt) and [GitHub Octicons](site/octicons.LICENSE.txt).
