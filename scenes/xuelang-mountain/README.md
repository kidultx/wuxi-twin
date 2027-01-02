# 雪浪山 · 无锡漫游

雪浪山场景由独立离线三维模块实现。以开放地图山顶附近的 WGS84 坐标 120.25617°E、31.45892°N 为局部原点，东向 +X、南向 +Z。它替换了旧版的通用山丘、“雪浪阁”和不准确的落点。

- **地形**：复用鼋头渚场景的 Mapzen Terrain Tiles 高程栅格（以 SRTM 为主，15 米重采样）和总图的 OpenStreetMap 水域多边形；近场加密网格，在峰顶附近 55 米范围内对 DEM 高点平滑补偿约 2 米，按主峰标称海拔 146 米校准。地标基座局部平整，远景超出高程栅格处平坦化。地理原始数据精度不会因加密而提高。
- **地标**：参考公开资料重建御茶楼（五层宽展楼阁）、横山寺、蒋子书院与蒋子阁、雪浪贡茶园、东麓薰衣草花田及山顶镜面观景平台“天空之境”。具体建筑边界、规模、园林布局、植被、城市轮廓均为近似程序化表达。
- **精修**：花田与贡茶园近处按地块加载立体花穗和叶芽，远处使用连续的作物表面。天空之境在镜池水面单独计算御茶楼、山林和天空的倒影。
- **交互**：八个推荐视点、六处三维及离线近观、三种模拟光照、地形示意图、82 秒压缩飞行巡游及全屏；无法启动 WebGL 时显示从同场景生成的横屏、竖屏及近观预览图。
- 模型及模拟飞行路线仅供展示，不用于测绘、现实路线导航或开放状态判断。

## 资料与数据许可

- [无锡市档案史志馆 · 主峰海拔](https://daj.wuxi.gov.cn/doc/2013/01/22/2426774.shtml)
- [滨湖区政府 · 雪浪山简介](https://www.wxbh.gov.cn/doc/2024/03/13/4197204.shtml)
- [滨湖区政府 · 天空之境](https://www.wxbh.gov.cn/doc/2025/07/15/4612667.shtml)
- [御茶楼参考资料](https://www.ouhua.info/2025/0517/56459.html)
- [花田航拍参考](https://news.jstv.com/a/20170617/1497681218709.shtml)
- [开放地图山顶参考位置](https://mapcarta.com/28999956) · [横山寺](https://mapcarta.com/N2883146572) · [薰衣草园](https://mapcarta.com/N7977584200)
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0；总图使用 Geofabrik 提供的江苏摘录。
- Mapzen Terrain Tiles on AWS: https://registry.opendata.aws/terrain-tiles/ . SRTM and GMTED2010 data courtesy of USGS. [Attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). 原栅格及来源见 [鼋头渚说明](../yuantouzhu/README.md)。

## 构建

从仓库根目录运行 `npm run build`，输出 `dist/scenes/xuelang-mountain/index.html`。
在本场景目录运行 `python3 tools/terrain.py` 可从本地数据重新裁切高程。在 Node 22 或更新版本中运行 `node tools/previews.mjs`，使用 Chrome 离线生成 8 张横屏、8 张竖屏和 6 张近观预览图。运行 `node tools/check.mjs` 检查模型、飞行轨迹、视点和图片。原有软件光栅化脚本仅供无 WebGL 的环境调试粗略构图，可用 `CAPTURE_DIR=/tmp/xuelang-preview node tools/capture.mjs` 单独输出。
