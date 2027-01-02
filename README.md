# 无锡漫游 · Wuxi Twin

**[English](README.en.md)**

**[打开在线地图](https://kidultx.github.io/wuxi-twin/)**　·　[观看十景短片](https://kidultx.github.io/wuxi-twin/#tour)　·　[离线游览](#离线游览)　·　[从源码运行](#从源码运行)　·　[添加景区](CONTRIBUTING.md)

从太湖边的长春桥出发，乘船穿过清名桥，或到蠡湖上空看夜景。无锡漫游用一张可缩放的城市地图连接十处三维景区。漫游所需的模型、地图、字体和纹理随网页加载，解压后就能离线使用。

[![十景总图，点击打开无锡漫游](docs/atlas.jpg)](https://kidultx.github.io/wuxi-twin/)

## 十景短片

<a href="https://kidultx.github.io/wuxi-twin/#tour"><img src="docs/tour.jpg" width="480" alt="播放无锡漫游十景短片，封面为鼋头渚长春桥"></a>

[在线播放](https://kidultx.github.io/wuxi-twin/#tour) · [下载电脑横屏版](https://github.com/kidultx/wuxi-twin/releases/download/tour-v1/Wuxi-Twin-PC.mp4) · [下载手机竖屏版](https://github.com/kidultx/wuxi-twin/releases/download/tour-v1/Wuxi-Twin-Mobile.mp4)

两版分别按横屏和竖屏取景，时长均为 52.5 秒，配有普通话童声解说。点击地图上的播放按钮可切换画幅。视频仅在打开播放器时联网加载，离线观看请先从 [GitHub Releases](https://github.com/kidultx/wuxi-twin/releases/tag/tour-v1) 下载 MP4。

## 先去哪里

| 景区说明 | 在线体验 | 单体模型或场景源码 |
| --- | --- | --- |
| [鼋头渚](scenes/yuantouzhu/README.md) | [进入](https://kidultx.github.io/wuxi-twin/scenes/yuantouzhu/index.html) · 在长春桥切换四季，跟随游船驶向太湖仙岛，试用地表测距 | [桥、楼、船等 8 件](scenes/yuantouzhu/models/) |
| [灵山大佛](scenes/lingshan/README.md) | [进入](https://kidultx.github.io/wuxi-twin/scenes/lingshan/index.html) · 沿中轴走近大佛，切到「瞻仰佛容」近看眉眼、唇线和螺发 | [佛身、莲座与基座](scenes/lingshan/models/lingshan.glb) |
| [清名桥](scenes/qingmingqiao/README.md) | [进入](https://kidultx.github.io/wuxi-twin/scenes/qingmingqiao/index.html) · 乘画舫穿过桥洞，或沿灯笼下的河街步行 | [石拱桥、画舫和民居](scenes/qingmingqiao/models/) |
| [寄畅园](scenes/jichang-garden/README.md) | [进入](https://kidultx.github.io/wuxi-twin/scenes/jichang-garden/index.html) · 从七星桥穿过月洞门，在「知鱼槛」轻点水面，看锦鲤游开 | [两座水榭、七星桥和龙光塔](scenes/jichang-garden/models/) |
| [蠡湖摩天轮](scenes/lihu-wheel/README.md) | [进入](https://kidultx.github.io/wuxi-twin/scenes/lihu-wheel/index.html) · 进入 01 号舱，打开定位图，随转轮上升、远眺蠡湖大桥 | [太湖之星与 64 个活动座舱](scenes/lihu-wheel/models/star-of-taihu.glb) |
| [拈花湾](scenes/nianhuawan/README.md) | [进入](https://kidultx.github.io/wuxi-twin/scenes/nianhuawan/index.html) · 沿香月花街看拈花塔逐层点亮，越过屋脊抵达五灯湖 | [拈花塔](scenes/nianhuawan/models/nianhua-pagoda.glb) |
| [惠山古镇](scenes/huishan-ancient-town/README.md) | [进入](https://kidultx.github.io/wuxi-twin/scenes/huishan-ancient-town/index.html) · 从直街转入秦园街，沿龙头河走到宝善桥，点标注近看祠堂与门楼 | [程序参数场景](scenes/huishan-ancient-town/) |
| [惠山](scenes/huishan/README.md) | [进入](https://kidultx.github.io/wuxi-twin/scenes/huishan/index.html) · 沿约 2.75 公里的模拟山径走过头茅峰、二茅峰和三茅峰 | [程序参数场景](scenes/huishan/) |
| [南长街](scenes/nanchang-street/README.md) | [进入](https://kidultx.github.io/wuxi-twin/scenes/nanchang-street/index.html) · 从跨塘桥走完约 1.32 公里的步行段，或从南长桥出发漫游约 5.23 公里的全街 | [程序参数场景](scenes/nanchang-street/) |
| [雪浪山](scenes/xuelang-mountain/README.md) | [进入](https://kidultx.github.io/wuxi-twin/scenes/xuelang-mountain/index.html) · 跟随 82 秒空中巡游看薰衣草花田和贡茶园，在「天空之境」看御茶楼倒影 | [程序参数场景](scenes/xuelang-mountain/) |

| [寄畅园](scenes/jichang-garden/assets/view0.webp) | [蠡湖摩天轮](scenes/lihu-wheel/assets/view0.webp) | [拈花湾](scenes/nianhuawan/assets/view0.webp) |
| --- | --- | --- |
| ![秋枫与锦汇漪](scenes/jichang-garden/assets/view0.webp) | ![水面上方的太湖之星](scenes/lihu-wheel/assets/view0.webp) | ![香月花街尽头的拈花塔](scenes/nianhuawan/assets/view0.webp) |

## 离线游览

解压离线包，再双击 `index.html`。请保留首页与 `scenes/` 的相对位置。浏览器需要 WebGL 2 才能实时渲染三维场景。无法使用三维加速时仍可浏览预渲染视点。

- **选景**　拖动总图，滚轮或双指缩放。地图圆点定位在景区经纬度，插图会避开相邻地标。点指北针恢复全图。
- **中英切换**　总图与十处三维景区页面右上角提供 `EN` / `中` 开关，选择会保存在浏览器中，并随页面切换继续使用。
- **进出景区**　点地标或「景区目录」，再点「进入三维景区」。左上角的「无锡漫游」返回地图，旁边的下箭头可以直接切换到其他景区。
- **带走单景**　在总图点进入按钮右侧的下载图标，保存当前景区的独立 HTML。单景文件无需其他目录，自动隐藏站内导航。
- **步行路线**　在南长街点「沿街漫步」，可在「步行段」和「全街」之间切换。在南长街、惠山和惠山古镇，按 M 打开地图，点站名跳转，也可将漫游速度调至 4×、12× 或 32×。
- **观察与漫游**　寄畅园、蠡湖摩天轮和拈花湾各有六个视点、三档光照和一条可暂停的游线。拖动画面环顾，双击复位。游线中可点击节点或拖动进度条，按 Esc 返回自由视角。
- **空间定位**　在这三景中按 M 或点右侧地图图标，查看镜头对应的模拟经纬度、相对水面的高度和朝向。摩天轮乘坐时定位图会换成立面图，显示座舱位置。

![乘摩天轮到达最高处时的同步舱位示意](docs/wheel-ride.jpg)

## 从源码运行

推荐 Node.js 22 或 24。

```sh
git clone https://github.com/kidultx/wuxi-twin.git
cd wuxi-twin
npm ci
npm run build
```

打开 `dist/index.html`，或运行 `npm start` 在 [127.0.0.1:4173](http://127.0.0.1:4173/) 预览。发布到静态服务器时，上传 `dist/` 全部内容，支持子路径部署。构建使用仓库内的数据和预览图，无需地图密钥、外部服务或 Python。

| 命令 | 功能 |
| --- | --- |
| `npm test` | 重建后检查地理坐标、HTTP 预览、独立模型、离线十景互跳、游线、手机布局、单景下载、无 WebGL 降级，以及寄畅园路径净空与鱼群交互 |
| `npm run test:tours` | 三条共享游线同时按实际播放速度运行，逐站核对进度、舱位高度与重播 |
| `npm run models` | 用场景的同源几何重建并回读校验 18 个 GLB。可用 `npm run models -- lihu-wheel` 单独更新 |
| `npm run models -- --check` | 只验证已有模型，检查变换、三角面索引、包围盒、动画和外部依赖 |
| `npm run capture -- nianhuawan` | 重绘指定场景的横屏及竖屏预览，并沿游线抽帧。修改预览后重新构建 |
| `npm run markers` | 重新绘制总图十个 SVG 地标 |
| `npm run release` | 重建并在 `release/` 生成离线包、模型包和 SHA-256 清单。在独立 Git 仓库中还会从 Git 已跟踪的工作区文件生成源码包 |

截图和端到端测试默认使用本机 Google Chrome。也可以执行 `npx playwright install chromium` 并设置 `BROWSER=chromium`。使用 `CHECK=./test-results npm test` 可保留检查图。单景的个别导出脚本详见各自的 README。

## 部署到 GitHub Pages

本项目把源码保存在 `main`，将网页发布到 `gh-pages` 分支。要部署到自己的仓库，先确认 `git remote -v` 中的 `origin` 指向你的仓库，并按上面的步骤安装依赖。

1. 运行 `npm run deploy`。脚本重新构建，把首页、各景区网页、许可和 `.nojekyll` 推送到 `origin/gh-pages`，不切换当前分支。
2. 首次发布时，在仓库的 **Settings → Pages** 选择 **Deploy from a branch**，指定 **gh-pages** 和 **/(root)**，保存后等待页面显示站点地址。
3. 后续更新时，单独推送源码，再运行 `npm run deploy`。如果网页内容相同，脚本会跳过发布。

## 项目结构

```text
portal/           城市总图、景区目录、地理图层与插图避让
scenes/           每个景区的代码、地物、预览、独立模型和数据说明
shared/           水面、阴影、材质、相机、坐标变换和导航
scripts/          场景发现、打包、导出、回读和浏览器测试
templates/scene/  可直接加入总图的最小示例
docs/             接口、署名与预览
```

增加景区请看[贡献指南](CONTRIBUTING.md)、[浏览器接口](docs/VIEWER.md)和[总图数据说明](portal/geo/README.md)。场景通过 `scene.json` 注册，首页和各景区的切换菜单自动更新。

## 数据边界与许可

这是面向游览和开源开发的数字孪生原型。三维场景参考公开地形、开放地图、公开尺寸和图文资料，部分建筑位置、形体与高度为推估。水面、季节、灯光、鱼群、游船、交通与设备运行由本地程序模拟。各景区高度基准独立，未接入现场传感器、客流或运营系统。地图和视点读数仅供展示，请勿用于导航、工程测量或通航判断。

原创代码、手绘地标和原创参数模型采用 [MIT](LICENSE)。地图数据库来自 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，适用 ODbL 1.0。地形、天空、字体及外部库各自保留来源和许可，详见[素材清单](docs/ATTRIBUTION.md)。
