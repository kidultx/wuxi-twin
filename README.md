# 无锡漫游 · Wuxi Twin

从一张无锡地图进入三处可以自由观察的三维景区。项目以公开地形、岸线和建筑尺寸为参考，用 Three.js 生成场景。水面、光影、四季、行人和游船均为本地模拟。当前版本没有接入现场传感器或实时客流。

![无锡漫游总图，选择鼋头渚、灵山大佛或清名桥](docs/atlas.jpg)

| 景区 | 推荐体验 | 资料与源码 |
| --- | --- | --- |
| 鼋头渚 | 在长春桥切换四季，在小地图跟随太湖游船，测量地表距离 | [景区说明](scenes/yuantouzhu/README.md) · [地理数据](scenes/yuantouzhu/geo/README.md) |
| 灵山大佛 | 沿中轴走近大佛，切换高度标注，查看莲座和佛像手印 | [景区说明](scenes/lingshan/README.md) · [模型](scenes/lingshan/models/lingshan.glb) |
| 南长街 · 清名桥 | 在船头穿过石拱桥，或在南长街灯笼下步行。两条路线都可暂停、拖动和重播 | [景区说明](scenes/qingmingqiao/README.md) · [模型](scenes/qingmingqiao/models/) |

![清名桥夜色与画舫](docs/canal.jpg)

## 离线游览

解压离线包，保留 `scenes` 目录与首页的相对位置，双击 `index.html`。选中地图上的地标，再点「进入三维景区」。景区左上角的「无锡漫游」会回到对应的地图位置。首页的下载按钮可将选中景区另存为一个独立网页。

- 拖动地图平移，滚轮或双指缩放，点击指北针恢复总图。按左右方向键换景。
- 三维游览支持鼠标与触屏。建议使用支持 WebGL 2 和 DecompressionStream 的现代浏览器。禁用三维加速时，可浏览预先渲染的视图。
- 地图首页只包含地理数据、地标和封面。打开单景后才载入对应的三维程序。所有资源均来自本地，只有主动点击参考资料链接时才需要联网。

## 从源码运行

建议 Node.js 22 或 24。在仓库根目录执行下列命令。

```sh
npm ci
npm run build
```

直接打开 `dist/index.html`，或执行 `npm start` 在本机启动预览，默认地址为 [127.0.0.1:4173](http://127.0.0.1:4173/)。发布到静态站点时，上传 `dist/` 的全部内容即可。入口和站内链接均使用相对路径。

| 命令 | 功能 |
| --- | --- |
| `npm test` | 重新构建并用 Playwright 在离线状态下检查总图、三景进出、清名桥航行及步行、窄屏和静态降级 |
| `npm run capture` | 检验船身模型穿桥范围，更新清名桥六张视图。更新后再构建 |
| `npm run models` | 生成并回读校验三景的 12 个独立 GLB 模型，各自保存在 scenes 下的 models 目录 |
| `npm run markers` | 从矢量绘图脚本重新生成首批三个地标插图 |

截图和浏览器测试默认使用本机 Google Chrome。也可执行 `npx playwright install chromium`，然后设置环境变量 `BROWSER=chromium`。构建不依赖 Python 或在线地图库。地理数据的重新提取脚本和 Python 依赖见[总图数据说明](portal/geo/README.md)。

## 开发第四个景区

每个场景只需通过 `scene.json` 描述入口、封面、经纬度、坐标方向和数据来源。参见[贡献指南](CONTRIBUTING.md)与[最小可运行模板](templates/scene/)。建议下一站先实现惠山古镇的寄畅园，从锦汇漪、廊道和借景开始。

```text
portal/           总图、目录和地图绘制
scenes/           独立景区、数据、模型与构建脚本
shared/           共用水面、镜像、阴影、材质、图标和返回导航
templates/scene/  可旋转的亭台示例
scripts/          场景发现、打包、导出和测试
docs/             资产署名与预览
```

## 许可和数据边界

项目原创代码、手绘地标与原创参数模型采用 [MIT](LICENSE)。地图数据库来自 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，适用 ODbL 1.0。地形、天空、字体和第三方库分别保留其原有许可或署名，详见[素材清单](docs/ATTRIBUTION.md)。场景间的高度零点独立，建筑和河岸有近似处理，请勿用于导航、工程量测或通航判断。
