# 无锡概览及清名桥河岸

[无锡概览](map.json)与[清名桥河岸](../../scenes/qingmingqiao/assets/bridge.json)是项目使用的离线地理数据库。© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，两份数据均按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。原始数据为 [Geofabrik 江苏省摘录](https://download.geofabrik.de/asia/china/jiangsu.html)，快照时间记在 `map.json` 的 `timestamp` 字段。

## 概览

顶点为 WGS84 经纬度 `[lon, lat]`。`bounds` 依次记录西、南、东、北边界。按无锡纬度绘制局部平面图时，可用每度经度约 94,975 米、每度纬度约 110,878 米折算。

| 图层 | 结构 | 说明 |
|---|---|---|
| `water` | 多边形数组 | 太湖、蠡湖及河道水面。岛屿保留为内环 |
| `forest`、`parks`、`urban` | 多边形数组 | 林地与灌木、公园与绿地、概化后的建成区 |
| `canals`、`waterways` | 折线数组 | 运河与主要河流、溪流及沟渠。已移除开阔湖面上的航道 |
| `major`、`minor`、`local` | 折线数组 | 高速与主干道、次干道、部分支路与居民区道路 |
| `rail`、`tunnels` | 折线数组 | 铁路与单独分层的公路隧道 |
| `ancient` | 单条折线 | [古运河](https://www.openstreetmap.org/way/281808079)参考线 |

每条折线是顶点数组。每个多边形由一个外环和零个或多个内环构成，每个环首尾隐式相连。绘制时对单个多边形使用 Canvas 的 `fill('evenodd')`。提取脚本先合并同类水面或绿地，再简化几何。建成区经过缓冲和合并，部分细小图斑与短道路线段已舍去。图层用于城市尺度展示，勿用于测量、导航或判断用地范围。

## 清名桥

以[清名桥中心线](https://www.openstreetmap.org/way/222606787)的中点（东经 120.3130734°、北纬 31.5578587°）为原点。每个点为 `[x,z]`，以米为单位。正 X 沿桥指向东北，方位角约 45.17°。正 Z 指向东南，近似顺古运河走向。模型里的桥梁尺寸可参照[无锡市档案史志馆](https://daj.wuxi.gov.cn/doc/2013/02/05/2426780.shtml)。

- `west`、`east` 为[古运河](https://www.openstreetmap.org/relation/4245303)西、东两岸，依 Z 递增排序。
- `branchNorth`、`branchSouth` 为[伯渎港](https://www.openstreetmap.org/relation/4245304)北、南两岸，依 X 递增排序。两岸首点也是 `east` 上相邻的两个点，绘制驳岸时跳过这两个点之间的河口。

## 重建

项目已包含离线结果。需要更新时，在本目录执行以下命令。两份数据都从同一份省级文件中提取。上游重绘可能改变要素编号或顶点顺序，重建时请核对河岸接缝和投影原点。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install 'osmium>=4.2,<5' 'shapely>=2.1,<3' 'numpy>=2,<3'
curl -fsSL 'https://download.geofabrik.de/asia/china/jiangsu-latest.osm.pbf' -o jiangsu.osm.pbf
.venv/bin/python extract.py jiangsu.osm.pbf
.venv/bin/python bridge.py jiangsu.osm.pbf
```

## 地形晕渲

[relief.webp](relief.webp) 是一张 2048 × 1484 像素的透明地形图，北向上。西南角为东经 119.91°、北纬 31.33°，东北角为东经 120.49°、北纬 31.69°。图片边界对应 `map.json` 的 `bounds`，经度与纬度分别沿横、纵轴线性映射。建议叠加在绿地之上，再绘制水面和道路。

[生成脚本](relief.py)读取 140 张 Mapzen Terrarium 高程瓦片，层级为 13，横向编号 6824–6837，纵向编号 3335–3344。先以双线性插值重采样到约 26.9 米间距的网格，再综合局部坡向、山脊起伏和邻坡遮挡，模拟来自西北的光照。平滑高程从 16 米到 46 米逐渐显色，低地透明。较小的孤立高点经过过滤，避免将部分建筑渲染成山丘。色彩和高光经过艺术处理，图像不能用来反推精确海拔。

[Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) was accessed on 2026-12-26. SRTM and GMTED2010 data courtesy of the U.S. Geological Survey. ETOPO1 data courtesy of the U.S. National Oceanic and Atmospheric Administration. [数据来源及署名说明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)

在本目录已有的 Python 环境中执行以下命令即可重新生成晕渲图。下载高程瓦片需要联网，已生成的 WebP 可离线使用。

```sh
.venv/bin/python -m pip install 'numpy>=2,<3' 'scipy>=1.11,<2' 'Pillow>=10'
.venv/bin/python relief.py
```
