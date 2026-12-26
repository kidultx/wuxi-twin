# 拈花湾 · 唐风小镇

![从香月花街望向亮灯的拈花塔](assets/view0.webp)

拈花湾位于无锡马山。这里取香月花街、拈花塔和五灯湖一带做近似重建。打开构建后的 `dist/index.html`，选择「灯夜」下的「灯下漫游」。镜头先经过茶摊和灯笼，在第 11 秒左右抵达塔前，五层灯光从下往上依次亮起。随后视线从檐下升到塔刹旁，越过街巷，落到湖心莲灯和喷泉前。整段约 55 秒，可以拖动进度条或点击游览节点。

[塔刹金铃](assets/view1.webp) · [香月花街](assets/view2.webp) · [五灯湖](assets/view3.webp) · [花街春色](assets/view4.webp) · [小镇全景](assets/view5.webp)

按 M 或点击右侧地图图标查看[小镇定位图](src/plan.js)。虚线与三维镜头共用[游线控制点](src/route.js)，指北针已考虑局部坐标轴的旋转。

## 模型和精度

- [拈花塔 GLB](models/nianhua-pagoda.glb) 以米为单位，Y 轴向上，原点在须弥座底面中心。含四面石阶、木柱窗棂、斗拱、曲面瓦顶、风铎、相轮和四根刹链。导出为两个带顶点色的网格，分别对应主体与灯火。GLB 保留模型本身，逐层亮灯效果由浏览器材质控制。
- [中国旅游报《拈花一笑》](https://www.ctnews.com.cn/xczm/content/2024-06/25/content_161716.html) 描述了四方五层的木塔、建筑细部、主街和亮塔仪式。塔顶高度按[公开游记中的记载](https://gs.ctrip.com/html5/you/travels/10/4092846.html)取 27.98 米，其中塔身 21.28 米，塔刹 6.70 米。该尺寸未获工程图纸核验。平面宽度、各层比例和构件数量均为估算。
- 五灯湖的表演参考了[花开五叶喷泉的记述](https://jiangsu.sina.cn/zmt/2019-12-31/zimeiti-iihnzahk1123147.d.html)和[中外文化和旅游交流中心的游览资料](https://www.cice.org.cn/pubinfo/2024/03/27/500005002038005002/ff6c302ae38a4c5d88a02bf2a9353ecd.html)。程序用五组花瓣状水幕、抛物线水滴和漂浮灯盏表现水上夜游。灯光动作、喷泉编排、临湖亭廊、民居、店招、植被和游线均为艺术化模拟。画面不反映现场营业情况或演出时间。
- 本场景用于视觉展示。园区道路及水岸有概化和简化，不适合测量、现场导航或工程设计。

## 空间与数据

[景区位置](https://www.openstreetmap.org/node/9482627579)和路网来自 OpenStreetMap。原始地物中没有找到可直接定位拈花塔和五灯湖的标注。参照[游览示意图](https://m.wx.bendibao.com/tour/71942.shtm)、街道走向与湖岸关系，将拈花塔中心**估计**在东经 120.06906°、北纬 31.41956°，取西北侧的宽水面布置五灯湖。图文只作参考，不打包外部照片或导览图。

场景以塔心为平面原点，正 X 方位角约 110°，正 Z 方位角约 200°。湖面 Y 为 0 米，广场基面 Y 为 1.30 米。经纬度按 WGS84 近似变换到本地平面，位置单位为米。

```text
E = (lon - 120.06906) × 95085
S = (31.41956 - lat) × 110875
X =  E × cos(20°) + S × sin(20°)
Z = -E × sin(20°) + S × cos(20°)
```

- [layout.json](assets/layout.json) 的 `water` 和 `islands` 记录水体外环和内环，`paths` 记录道路折线。每个点为 `[x, z]`。湖岸由 OSM 要素 [1027306738](https://www.openstreetmap.org/way/1027306738)、[1027306739](https://www.openstreetmap.org/way/1027306739)、[1188432541](https://www.openstreetmap.org/way/1188432541) 等合成，溪流按中心线向两侧各扩展 2.2 米。主街铺装和园路另按场景布置。
- 本地地理数据库 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。上游采用 [Geofabrik 江苏省数据](https://download.geofabrik.de/asia/china/jiangsu.html)，快照为 2026-12-25 21:21:35 UTC。
- [elevation.bin](assets/elevation.bin) 是 257 × 257 的无符号 8 位高程网格，按行存储，单位为米。首点为 `[-3072, -3072]`，列向正 X、行向正 Z，间距 24 米。先从[城市总图高程源](../../portal/geo/README.md)双线性重采样，绘制时平整中央街区、平滑衔接外围并略微增强远山起伏。
- [Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) was accessed on 2026-12-26. SRTM and GMTED2010 data courtesy of the U.S. Geological Survey. ETOPO1 data courtesy of the U.S. National Oceanic and Atmospheric Administration. [上游署名说明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)
- 原创建模代码及塔身 GLB 采用项目 [MIT 许可](../../LICENSE)。共享天空、树木图集、字体和依赖的来源见[项目署名](../../docs/ATTRIBUTION.md)。匾额和布幡由浏览器调用本地中文字体绘制。

## 构建和校验

常规构建直接读取项目内的场景与离线资源。先在仓库根目录安装 npm 依赖，然后在本目录执行以下命令。重新生成预览图需要本机 Chrome。

```sh
node tools/models.mjs
node ../../scripts/capture.mjs nianhuawan
node build.mjs
```

[建模脚本](tools/models.mjs)与网页共用 [carpentry.js](src/carpentry.js)，导出后回读 GLB 并检查高度、基座、网格数量、索引、颜色与数值有效性。网页直接调用几何生成函数，支持离线打开。[场景入口](src/scene.js)控制镜头、简单避障和动画时间，[灯光](src/lighting.js)管理亮灯顺序，[街景](src/town.js)布置房屋，[五灯湖](src/lake.js)控制莲灯与喷泉。

仅在更新地理文件时需要 Python 和联网下载。下列命令假定已有江苏省 PBF。地理要素可能随上游更新改变，替换前请核对水系编号和原点。已有总图高程数组时可传 `python tools/terrain.py terrain.npy`，省去重新下载高程瓦片。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install 'osmium>=4.2,<5' 'shapely>=2.1,<3' 'numpy>=2,<3' 'scipy>=1.11,<2' 'Pillow>=10'
.venv/bin/python tools/site.py /path/to/jiangsu.osm.pbf
.venv/bin/python tools/terrain.py
```
