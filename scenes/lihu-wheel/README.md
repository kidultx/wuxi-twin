# 蠡湖摩天轮 · 太湖之星

在蠡湖北岸，从夜景倒影切换到滨水栈道、水上站台和高空座舱，或从蠡湖大桥回望整座摩天轮。选择「乘坐一圈」进入 01 号舱，拖动环顾，点击沿途节点或拖动进度条定位。晴昼、夕照和夜色均可在途中切换。

![太湖之星夜景](assets/view0.webp)

## 运行与验证

先在仓库根目录安装项目依赖，以下命令从本场景目录执行。查看器与天空、树木等资源由仓库共享。

```sh
node tools/models.mjs
node ../../scripts/capture.mjs lihu-wheel
node build.mjs
```

- 使用 Chrome 和 Playwright 生成六张预览图。日常浏览可直接打开本地 `dist/index.html`，无需联网。
- [models/star-of-taihu.glb](models/star-of-taihu.glb) 独立提供轮体、钢支架、轮毂、外缘、吊臂及 64 个座舱。动画 OneTurn 长 57 秒。节点 Rotor 旋转，Cabin01 至 Cabin64 反向补偿。生成工具从磁盘读回 GLB，校验索引、属性、全高和动画通道，并在一圈的 33 个时刻逐舱检查半径与竖直方向。
- 浏览器以 [src/wheel.js](src/wheel.js) 同源几何构建实例，合并重复扇区，按时间或游线进度计算吊点位置。水岸、船只、车流、天空、光效、窗内号牌和观察相机均属于网页场景。
- [src/scene.js](src/scene.js) 使眼高跟随悬轴，朝东南转向大桥，接近最高点时朝开阔湖面，再转向西侧园林。用户可在导览方向上左右转动各 50°，俯仰各 16°。普通观察时每圈 240 秒，乘坐体验将约 19 分钟压缩为 57 秒，约为 20 倍速，所有灯光、交通与运营均为模拟。

按 M 或点击右侧地图图标查看[定位图](src/plan.js)。自由观察时显示蠡湖平面与镜头方向，进入乘坐模式后切换至立面图，显示 01 号舱位置和视点距湖面的模拟高度。

## 空间基准与模型范围

采用 [OSM 节点 6435488242](https://www.openstreetmap.org/node/6435488242) 标注的 WGS84 位置 120.2609279°E、31.5208018°N 为原点。单位为米，X 朝东，Y 向上，Z 朝南，湖面 Y = 0。根据平台形状推定轮面所在方向约为真北顺时针 110°。岸线使用局部等距近似，纬度每度约 110878 米，经度每度约 94975 米。

[制造商泉阳兴业公布的规格](https://www.senyo.co.jp/ferriswheel/gw-cmt/) 为全高 115 米、转轮直径 107 米、每圈约 19 分钟、64 个 6 人座舱、轮胎摩擦驱动。模型以 53.5 米为吊点轨道半径，轮毂中心高 61.34 米，考虑顶部轴承外壳后全高约 115 米。桥梁轮廓另参照[蠡湖大桥影像](https://www.china-qiao.com/ql16/wxql/wxql091.htm)。网页图片仅作形态观察，未作为项目纹理。

六根支柱、32 组径向桁架、连接件、驱动轮、座舱和站房按可见形态估算。站台与岸线连接、桥体、滨水游乐区、栈道和蠡园一侧的亭廊做了简化。建筑使用部分开放楼宇轮廓的外接矩形与楼层信息，未覆盖的楼群、高度和外立面为示意。远山采用抽稀地形与轻微垂直夸张。项目面向游览体验，不用于工程、通航或安全判断。

## 数据与归属

- [assets/shore.json](assets/shore.json) 的湖岸、局部岛屿、公园水系、道路、建筑包络数据来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，衍生数据按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。主要地物为[蠡湖关系 10288096](https://www.openstreetmap.org/relation/10288096)、[蠡湖公园](https://www.openstreetmap.org/way/223846013)及[蠡湖大桥线路](https://www.openstreetmap.org/way/147964646)。2026-12-26 从 [OSM API 范围导出](https://api.openstreetmap.org/api/0.6/map?bbox=120.24,31.49,120.31,31.55)，覆盖范围外的岛屿和建筑可能缺失。
- [assets/ridge.bin](assets/ridge.bin) 由[鼋头渚场景](../yuantouzhu/README.md)的 15 米高程缓存降采样而来，栅格 211 × 161，间隔 75 米，西北角 X = −10500、Z = −4800。来源为 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)，SRTM、GMTED2010 由 USGS 提供，ETOPO1 由 NOAA 提供，见[上游署名](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。
- 可选重建需 Python 3 和 Shapely 2.1 或更新版本。执行 `python3 tools/shore.py /path/to/data.osm`，也可省略参数，从上述 OSM API 获取现时数据。重新生成的结果会随开放地图更新。
- 共享资源、Three.js 与字体许可见[全项目归属说明](../../docs/ATTRIBUTION.md)。
