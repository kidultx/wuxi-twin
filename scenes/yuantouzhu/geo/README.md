# 鼋头渚平面地理数据

[map.json](map.json) 是本项目使用的离线地理数据。© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，本数据按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。上游数据取自 [OpenStreetMap 地图 API](https://api.openstreetmap.org/api/0.6/map?bbox=120.18,31.48,120.255,31.56)。截取范围包括景区、太湖仙岛和部分远岸。远岸仅用于构造背景轮廓，资料不全。

采用 WGS84 经纬度，以东经 120.22°、北纬 31.52° 为原点，局部平面坐标以米为单位。每个点写作 `[x,z]`，向东为正 X，向南为正 Z。

```js
const x = (longitude - 120.22) * 94975
const z = (31.52 - latitude) * 110878
```

## 数据结构

多边形的首尾隐式相连。先填充 `land`，再扣除 `water`，最后填回 `islands`。图层范围 `bounds` 按最小 X、最小 Z、最大 X、最大 Z 排列。

| 字段 | 内容 |
|---|---|
| `land` | 以[太湖岸线](https://www.openstreetmap.org/way/4557604)为界的陆地和湖中岛屿。前三座岛从南侧主岛、北侧西鸭山到东侧小岛排列 |
| `water` | 蠡湖及 11 处内水面。索引 1 为[长春桥水池](https://www.openstreetmap.org/way/265208320) |
| `islands` | 内水面的 26 个内环，包含藕花深处的水中建筑基址 |
| `park`、`cherry`、`temple`、`summit` | [景区](https://www.openstreetmap.org/way/1047447526)、樱花谷、广福寺、舒天阁附近平台的范围 |
| `paths`、`piers` | 95 条道路与步道、16 段栈桥和浮码头。含 OSM 道路编号、折线点列、估算宽度，路径的 `bridge` 表示是否标为桥梁 |
| `buildings` | 141 个建筑轮廓，包含 OSM 编号、顶点和已知名称 |
| `pois` | 35 个参考点，按名称索引。面要素使用几何中心 |
| `ferry` | [渡船航线](https://www.openstreetmap.org/way/245979268)的 4 个折点，折线约 2.39 公里，未记录实际航行轨迹 |

[灯塔](https://www.openstreetmap.org/node/2708713017)使用地图中的灯塔节点。[长春桥](https://www.openstreetmap.org/way/742414434)取桥梁线段中点，[鼋渚春涛](https://www.openstreetmap.org/node/1709374994)取岬角观景点，景名参照[无锡市档案史志馆](https://daj.wuxi.gov.cn/doc/2013/01/22/2426756.shtml)。岛上部分建筑缺少轮廓，场景中的补建内容仅供展示。地图坐标存在误差，请勿用于测绘或导航。

## 更新数据

运行项目时无需联网或安装 Python。更新时在本目录使用 Python 3，安装 Shapely 2 并运行提取脚本。脚本会验证水陆关系、多边形有效性和航线，检查通过后写入 `map.json`。若上游要素被分拆或重绘，请核对脚本中的编号。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install 'shapely>=2,<3'
curl -fsSL 'https://api.openstreetmap.org/api/0.6/map?bbox=120.18,31.48,120.255,31.56' -o data.osm
.venv/bin/python extract.py data.osm
```
