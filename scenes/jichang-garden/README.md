# 寄畅园 · 锦汇漪畔

在仓库根目录运行 `npm ci` 和 `npm run build`，从总图选择寄畅园，也可以打开本目录的 `dist/index.html`。运行时使用本地资源。浏览器需要 WebGL 2 才能实时游览，静态模式可浏览六张预览图。

## 游园

- **看借景**。默认从锦汇漪西岸隔水看知鱼槛。枫叶与飞檐之间露出的塔在锡山上。拖动环顾，滚轮或捏合缩放，双击返回预设构图。晴昼、夕照和晨雾下，塔影与山色的对比会改变。
- **穿月洞门**。选择「沿廊观鱼」，用 46 秒从七星桥西端走到知鱼槛。中段穿过题有「清响」二字的月洞门，进入东岸回廊。可点击节点跳转、拖动进度条、途中环顾或暂停，按 Esc 返回。
- **看游鱼**。在底部选择「知鱼槛」，轻点鱼群旁的水面，涟漪会从落点向外扩散，附近的锦鲤会游开再回来。轻点交互只在这个视点的自由浏览中生效。若系统启用了减少动态效果，可先按播放键。
- **辨认山池布局**。从郁盘回廊、先月榭和俯瞰视点观察池形、漏窗、六角亭和西侧假山。各个视点都能从右上角信息按钮查看说明。

在游线中按 M 或点地图图标，可以查看游线、镜头方向和模拟经纬度。定位图与行走相机共用 [路径曲线](src/route.js)。

## 坐标与取材

本景取 WGS 84 东经 120.26645°、北纬 31.58252° 为平面原点，以米为单位。X 向东，Z 向南，Y 向上，锦汇漪水面取 Y=0。局部等距近似按每经度 94,965 米、每纬度 110,878 米换算，坐标保留两位小数。

[assets/plan.json](assets/plan.json) 是本景使用的地物摘录。地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，遵循 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。

| 地物 | 在模型中的用途 |
| --- | --- |
| [园界](https://www.openstreetmap.org/way/227770264)、[锦汇漪](https://www.openstreetmap.org/way/987268616) | 园墙折线与水池边界。池岸以闭合 Catmull–Rom 曲线平滑并重采样，局部附加驳石和树根 |
| [园路](https://www.openstreetmap.org/way/1385329314)、[嘉树堂](https://www.openstreetmap.org/node/3021855344) | 选段生成石径，参考嘉树堂点位定位厅堂 |
| [龙光塔](https://www.openstreetmap.org/way/689617064) | 根据平面轮廓中心定位。模型中位于原点以东约 420 米、以南约 225 米 |

园史与山水布局参考[无锡市档案史志馆《寄畅园》](https://daj.wuxi.gov.cn/doc/2013/02/28/2426783.shtml)。池岸景物的顺序、亭廊形制、借景关系和七块石板桥参照陆琦[《无锡寄畅园》](https://gdylzz.ijournals.cn/gdyl/article/pdf/202204019)及无锡市总工会[《闲话寄畅园》](https://zgh.wuxi.gov.cn/doc/2025/04/17/4545666.shtml)。秋色与构图参考[无锡市英文网的秋游照片](https://en.wuxi.gov.cn/2024-12/05/c_1061849.htm)，栏杆、驳岸与亭桥比例参考[七星桥](https://commons.wikimedia.org/wiki/File:Jichang_Garden_2.jpg)及[涵碧亭](https://commons.wikimedia.org/wiki/File:Jichang_Garden_3.jpg)公开照片。照片只作形态参考。

龙光塔采用七层八角外观，参考[无锡市政府《锡城惠山情未了》](https://www.wuxi.gov.cn/doc/2024/08/05/4369781.shtml)和[同济大学的勘察介绍](https://tjfj.tongji.edu.cn/fe/21/c20567a196129/page.htm)。模型总高依据[中国江苏网的报道](https://jsnews.jschina.com.cn/wx/a/201810/t20181018_1977700.shtml)取 31.29 米。相对池面的塔基高度约 72 米，是借景构图用的估计。

模型重点表现主池及近岸。除上述控制线和参考点外，亭廊位置、开间、屋面、树木、山势和外围院落均按图文与可游览性近似构建，未做实地测绘。自由相机没有完整的碰撞约束。游线用于模拟观景，不能用于现场导航。日照、雾、水位、镜像、锦鲤与季相是模拟效果，无实时数据接入。

## 文件与复用

| 文件 | 用途 |
| --- | --- |
| [src/config.js](src/config.js)、[src/scene.js](src/scene.js) | 六个视点、三种光照、沿桥廊行走的相机曲线与场景生命周期 |
| [src/architecture.js](src/architecture.js)、[src/garden.js](src/garden.js) | 翼角、瓦垄、木作、石桥、八角塔、镂空花窗、楹额及其位置 |
| [src/landscape.js](src/landscape.js)、[src/canopy.js](src/canopy.js)、[src/undergrowth.js](src/undergrowth.js) | 池岸、山石、树冠图集、老树、竹影与草丛 |
| [src/pond.js](src/pond.js) | 鱼群、落叶、水纹着色器与轻点落点检测 |

在本目录执行 `node tools/models.mjs`，可导出并回读校验 [知鱼槛](models/zhiyu-pavilion.glb)、[涵碧亭](models/hanbi-pavilion.glb)、[七星桥](models/seven-star-bridge.glb) 和 [龙光塔](models/longguang-pagoda.glb)。四个 GLB 使用米制和 +Y 向上，内含线性顶点色与双面材质。两座亭的临水面朝 +Z，石桥沿 X 轴，三者以水面为 Y=0。塔以塔基为 Y=0。匾额文字依赖浏览器本地字体，动态光影、水面与文字由场景单独绘制。

在仓库根目录执行 `npm run capture -- jichang-garden` 重新生成六张场景预览并抽查游线，再执行 `npm run build`。如需从 OSM 更新地物摘录，可在本目录联网执行 `node tools/geometry.mjs`，需有 curl。更新后应重新核对园路分段、池岸接合与塔的视线。

在本目录执行 `node tools/check.mjs`，Playwright 将离线启动 Chrome，按 1,201 个时刻检查模拟相机离静态表面的间距和相邻帧转角，并核对轻点水面、拖动、双击、暂停和游览模式的交互。间距检查针对镜头位置，不包括树叶等朝向相机的实例，也不代表实际游览净空。
