# 无锡鼋头渚 · 数字孪生景区

用浏览器打开 [dist/index.html](dist/index.html) 即可游览。脚本、地理数据、贴图、题字字体和备用视图均已嵌入单个网页，运行时无需联网、服务器或地图密钥。完整交互需要 WebGL 2 和支持 DecompressionStream 的现代浏览器。三维渲染无法初始化时可通过静态视图浏览景点。

本项目是基于公开地理数据的可视化原型。建筑、植被与岸边细节为近似重建，光照、季节、风浪、游人与船舶均为模拟。未接入现场测绘、实时客流、水位或船舶定位。地图坐标及量测结果仅供展示。

## 推荐游览方式

- 从长春桥出发，点下方缩略图飞往樱花谷、鼋渚灯塔、太湖仙岛、鹿顶山或景区鸟瞰。点击悬浮标注查看景点介绍和经纬度。
- 使用右上角的花朵、太阳切换春樱、夏绿、秋色、冬雪，以及晨曦、晴昼、夕照、夜色。预设缩略图保留春季晴昼外观。
- 打开左下角景区地图，可定位六处景点或码头。图上红点为当前观察中心，扇形表示视线方向，黄点为模拟游船。点「跟随模拟游船」可在三艘船间切换，查看方向与航程进度。点击关闭按钮返回原视点。
- 从图层菜单开关景点、航线、游人和动画。航线图层也会在长春桥视野内标出「太湖帆影」。点标注进入湖面视角。若设备偏好减少动态效果，默认暂停环境动画并即时切换视点。
- 右侧尺子开启地表测距。依次点击场景取点，可撤销或清空。工具将屏幕位置投射到地形或水面，累计各段的平面距离。桥面、建筑、树木不参与投射，不能用于工程测量。
- 「自动巡游」依次浏览六个主视点。手动操作可中断。眼睛按钮隐藏操作界面，按 Esc 或点击右上角眼睛恢复。

| 操作 | 鼠标与键盘 | 触控 |
| --- | --- | --- |
| 旋转 | 拖动、方向键 | 单指拖动 |
| 平移 | 右键拖动、Shift + 拖动或方向键 | 双指同向滑动 |
| 缩放 | 滚轮、加减号 | 双指捏合 |
| 恢复当前推荐视角 | 双击、Home | 点房屋按钮 |
| 朝北 | 点击罗盘 | 点击罗盘 |
| 自动巡游 | 空格或播放键 | 点击播放键 |
| 退出工具、跟随或净景 | Esc | 点击对应关闭按钮 |

## 项目文件与二次开发

| 位置 | 内容 |
| --- | --- |
| [src/engine.js](src/engine.js)、[shared/render.js](../../shared/render.js) | Three.js 相机、光照、深度阴影、湖面镜像、风浪与大气着色 |
| [src/terrain.js](src/terrain.js)、[geo/map.json](geo/map.json) | 分级地形网格、高程、岸线、道路、建筑轮廓和兴趣点 |
| [src/garden.js](src/garden.js)、[src/nature.js](src/nature.js)、[src/life.js](src/life.js) | 建筑布置、模拟游船、程序化植被、飞鸟、花瓣与飘雪 |
| [src/architecture.js](src/architecture.js)、[src/lake.js](src/lake.js) | 亭台楼阁、长春桥、帆船和游船的参数化模型 |
| [src/views.js](src/views.js)、[src/chart.js](src/chart.js)、[src/main.js](src/main.js) | 相机预设、二维联动地图、巡游、场景控制与交互测距 |

建议使用 Node.js 22 或更新版本。在无锡漫游仓库根目录执行下列命令即可构建全部网页。

```sh
npm ci
npm run build
```

以下命令在本场景目录（scenes/yuantouzhu）运行。保留根目录的 node_modules 供共享渲染器使用。如修改了三维场景，先执行 `npm run capture` 重新生成预设图片，再执行 `npm run build`。如需全部导出并回读校验独立模型，执行 `npm run models`。执行 `npm test` 会重新构建并用 Playwright 在本机 Chrome 测试桌面、窄屏、测距、跟船、全屏及 WebGL 不可用时的静态浏览。单独构建网页和导出模型无需 Chrome。

### 独立三维资产

[models](models/) 下有八个自包含的 glTF 2.0 二进制文件。单位为米，Y 轴向上。建筑以基座底面为零，正面朝 +Z。船和桥以湖面为零，船首朝 +Z，桥沿 X 轴跨水。下列尺寸为模型包围盒，便于导入后核对缩放。

| 文件 | 对象 | X × Y × Z（米） |
| --- | --- | --- |
| [changchun-bridge.glb](models/changchun-bridge.glb) | 长春桥 | 18.00 × 5.33 × 3.47 |
| [cherry-tower.glb](models/cherry-tower.glb) | 赏樱楼 | 26.72 × 24.55 × 26.72 |
| [island-palace.glb](models/island-palace.glb) | 灵霄宫 | 28.34 × 42.00 × 28.34 |
| [luding-tower.glb](models/luding-tower.glb) | 舒天阁 | 23.72 × 24.00 × 23.72 |
| [pavilion.glb](models/pavilion.glb) | 水榭 | 9.44 × 8.98 × 9.44 |
| [hall.glb](models/hall.glb) | 江南厅堂 | 16.51 × 7.09 × 10.38 |
| [sailboat.glb](models/sailboat.glb) | 帆船 | 4.41 × 15.13 × 13.12 |
| [ferry.glb](models/ferry.glb) | 游船 | 7.06 × 9.67 × 27.43 |

模型采用顶点色和标准材质，适合三维展示和二次编辑。单体模型保留匾额框，中文题字由网页在运行时绘制。湖面、灯光、地形、动画及景点标注属于网页场景。模型未经实体打印的封闭性处理。

## 空间基准与数据来源

- 局部坐标原点为东经 120.22°、北纬 31.52°，X 向东，Z 向南，Y 为模型湖面以上的高度。地图按 WGS 84 经纬度局部近似换算，公式和数据更新方法见[地理数据说明](geo/README.md)。
- 平面地图来自 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。[map.json](geo/map.json) 及其衍生的岸距栅格 [coast.bin](assets/coast.bin) 适用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。[岸线脚本](tools/coast.py) 生成四级有符号距离场，桥下水口为匹配桥台略作扩展。岛上缺少建筑轮廓的区域按地势与资料估计摆放。游船沿地图折线平滑插值，两端在近岸折返。船速、船数和航程均为演示设置。
- [高程数据](assets/elevation.bin) 为 1401 × 1401 的无符号 8 位米制栅格，北向上，覆盖 21 × 21 千米。由 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 的 36 张 Terrarium 瓦片重采样至 15 米网格，原始数据以 SRTM 为主。重采样无法增加原始测量精度。数值裁切到 0–255 米，场景将建筑基座平整、局部岸坡过渡并略加强远山起伏。下载与处理流程见 [elevation.py](tools/elevation.py)。
- Terrain Tiles was accessed on 2026-12-26 from https://registry.opendata.aws/terrain-tiles/. Mapzen Terrain Tiles on AWS. SRTM and GMTED2010 data courtesy of the U.S. Geological Survey. [Attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- 地形再生成需要安装 NumPy、SciPy、Pillow、Requests 和 Shapely 2。依次执行 `python3 tools/elevation.py`、`python3 tools/coast.py`。修改植被形态后执行 `node tools/foliage.mjs`。这些步骤仅在更新对应资产时需要。
- 景观资料参考[无锡市档案史志馆](https://daj.wuxi.gov.cn/doc/2013/01/22/2426756.shtml)、[鼋头渚景区的樱花谷介绍](https://en.ytz.com.cn/cymj/206.html)、[鹿顶迎晖](https://en.ytz.com.cn/cymj/198.html)、[太湖仙岛](https://jp.ytz.com.cn/cymj/201.html)和[游览线路](https://en.ytz.com.cn/jtcx/318.html)。模型按公开资料和照片近似塑造。

## 其他素材

三维引擎为 Three.js，MIT 许可文本随网页分发。题字使用 [Ma Shan Zheng](https://github.com/googlefonts/mashanzheng) 字体子集，详见 [SIL OFL 1.1](assets/OFL.txt)。天空采用 Poly Haven 的 [Belfast Sunset](https://polyhaven.com/a/belfast_sunset_puresky)、[Kloofendal](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) 及 [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06_puresky)，由 Dimitrios Savva、Greg Zaal 和 Jarod Guest 制作，按 CC0 提供。场景缩略图由本项目的三维渲染器生成。
