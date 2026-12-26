# 素材来源与许可

[MIT](../LICENSE) 适用于项目原创代码、原创地标插图、原创建筑、摩天轮及游船模型。仓库内的地图、地形、字体、天空和外部库保留各自的来源与许可。网页中的预览图是本项目渲染结果，沿用所含素材的署名。外部文章与照片仅作为建模参考，网页保留资料链接。

| 资源 | 来源和使用方式 |
| --- | --- |
| 城市总图、清名桥岸线 | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，来源为 [Geofabrik 江苏摘录](https://download.geofabrik.de/asia/china/jiangsu.html)。[地图数据库](../portal/geo/map.json)、[局部岸线](../scenes/qingmingqiao/assets/bridge.json)及其派生数据库采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。[提取与更新方法](../portal/geo/README.md) |
| 鼋头渚、灵山平面参考 | © OpenStreetMap contributors，ODbL 1.0。[鼋头渚水陆、航道和建筑](../scenes/yuantouzhu/geo/README.md)及衍生岸距场见该场景的数据说明。灵山的轴线和建筑布局参考 OSM，见[灵山说明](../scenes/lingshan/README.md) |
| 寄畅园平面 | [园界、岸线、园路与龙光塔位置](../scenes/jichang-garden/assets/plan.json)来自 © OpenStreetMap contributors，ODbL 1.0。见[地物清单和复原范围](../scenes/jichang-garden/README.md) |
| 蠡湖水岸 | [湖岸、道路和建筑包络](../scenes/lihu-wheel/assets/shore.json)来自 © OpenStreetMap contributors，ODbL 1.0。设备按[制造商规格](https://www.senyo.co.jp/ferriswheel/gw-cmt/)参数化建模，详见[蠡湖说明](../scenes/lihu-wheel/README.md) |
| 拈花湾地物 | [水系、岛屿与游径](../scenes/nianhuawan/assets/layout.json)来自 © OpenStreetMap contributors，ODbL 1.0。拈花塔与五灯湖的具体位置是估计值，详见[小镇说明](../scenes/nianhuawan/README.md) |
| 惠山古镇、惠山、南长街、雪浪山 | 四个新增场景使用 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 的公开地理位置作锚点，街巷、山体、水面、建筑和植被为本项目的程序化概念重建。位置与资料链接见各自的[惠山古镇说明](../scenes/huishan-ancient-town/README.md)、[惠山说明](../scenes/huishan/README.md)、[南长街说明](../scenes/nanchang-street/README.md)和[雪浪山说明](../scenes/xuelang-mountain/README.md) |
| 城市晕渲与景区高程 | [Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/)。SRTM、GMTED2010 数据由美国地质调查局 USGS 提供，ETOPO1 由 NOAA 提供。[上游署名](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。处理日期和方法见[概览](../portal/geo/README.md)、[灵山](../scenes/lingshan/assets/terrain.txt)、[鼋头渚](../scenes/yuantouzhu/README.md)、[蠡湖降采样高程](../scenes/lihu-wheel/README.md)和[拈花湾地形](../scenes/nianhuawan/README.md)。本项目于 2026-12-26 整理数据 |
| 树木图集 | 鼋头渚、清名桥、寄畅园、蠡湖与拈花湾共用 [foliage.webp](../shared/assets/foliage.webp)，由[植被脚本](../scenes/yuantouzhu/tools/foliage.mjs)生成。灵山沿用本地灵山场景的 [trees.webp](../scenes/lingshan/assets/trees.webp) 法线与遮光图集，原场景未包含独立图集生成脚本 |
| 天空 | [Belfast Sunset](https://polyhaven.com/a/belfast_sunset_puresky)、[Kloofendal](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)、[Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06_puresky)，Poly Haven，Dimitrios Savva、Greg Zaal、Jarod Guest，CC0。十景共用 shared/assets/sky*.webp |
| 题字 | [Ma Shan Zheng](https://github.com/googlefonts/mashanzheng) 字体子集，见 [OFL 1.1](../shared/assets/OFL.txt)。灵山标题采用 Noto Serif SC，见[字体许可](../scenes/lingshan/assets/OFL.txt)。店铺牌匾使用设备上的中文字体实时绘制 |
| 运行库 | [Three.js](https://github.com/mrdoob/three) 及其附加组件使用 MIT，许可文本随构建网页内嵌。总图和鼋头渚用 [fflate](https://github.com/101arrowz/fflate) 在缺少原生解压接口时解压数据，许可参见 [MIT](../shared/assets/fflate-LICENSE.txt)。构建和测试依赖由 npm 管理，不打包 node_modules |

[清名桥模型说明](../scenes/qingmingqiao/README.md)列出桥梁历史和尺寸依据。模型的桥面、屋顶、树木位置与店招等含有创作性补充。用其他数据替换这些资产时，请一并替换署名、精度说明和更新方法。
