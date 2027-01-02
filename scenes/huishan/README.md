# 惠山 · 三峰山径

从山麓登山口沿石阶走向头茅峰、二茅峰和三茅峰。七个视点可近看听松亭、登山口、林间石阶、锡惠索道、电视塔和山顶庙宇，也可以从空中查看山脊走向。界面支持晴昼、夕照、灯夜、中英切换和离线预览。

## 使用

点「开始漫游」从山脚出发，按 M 打开地图，点击沿线站名可跳转。进度条显示当前模拟海拔、沿线里程和时间。默认每秒前进 1 米，约 46 分钟，倍速可选 1×、4×、12×、32×。暂停后可以拖动环顾，滚轮或双指缩放。左右方向键切换视点，Home 回到首页视点，Esc 返回。

## 尺度与资料

- 局部坐标以东经 120.26°、北纬 31.58° 为原点，X 向东、Z 向南、Y 向上，单位为米。总图定位在二茅峰。三茅峰海拔依据[无锡市政府地理环境介绍](https://www.wuxi.gov.cn/doc/2024/07/15/3846939.shtml)取 328.98 米。其余峰顶参照开放街图标高。
- 地形使用 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 的 Terrarium 高程。USGS SRTM / GMTED2010，[数据署名](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。近景 15 米、远景 60 米网格，16 位整数按分米存储。重采样不会提高原始测量精度。峰顶、台阶和建筑基座做了局部平整。
- 路网来自 [Geofabrik 江苏省摘录](https://download.geofabrik.de/asia/china/jiangsu.html)，© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，ODbL 1.0。时间、线路及原始要素编号见 `assets/paths.json`。山径依据多段台阶和步道衔接，二茅峰及鞍部等缺口以折线补齐，转角经过平滑。模拟路线的水平投影长约 2753 米，不能用作实地导航。亭、山门、峰顶标牌、建筑、缆车和周边城市为示意模型。
- 原创代码与模型使用 MIT 许可。其他素材及许可见[项目署名](../../docs/ATTRIBUTION.md)。

## 构建和校验

在仓库根目录用 Node 24 运行 `npm run build`，打开 `dist/scenes/huishan/index.html`。运行 `npm run capture -- huishan` 可用本机 Chrome 从 WebGL 场景重建横屏、竖屏和细节预览。运行 `node --test scenes/huishan/tools/check.mjs` 校验路线、视点、镜头路径与实体交叉和离线图片。

在本目录可用 `python3 tools/elevation.py` 重新采样高程，需 Pillow、curl 和网络。使用安装了 osmium 的 Python 运行 `python3 tools/paths.py /path/to/jiangsu.osm.pbf` 更新路网。惠山与惠山古镇共享这两份数据。上游要素变更后需核对折线次序、峰顶、站点与路线衔接，重新生成两个场景的预览。
