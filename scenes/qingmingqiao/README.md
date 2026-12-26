# 南长街 · 清名桥

在仓库根目录执行 `npm ci` 和 `npm run build`。在总图选择清名桥，或直接打开该目录下的 `dist/index.html`。

![清名桥夜景与画舫](../../docs/canal.jpg)

## 两种游览方式

- 默认从古运河南侧看桥。点击「乘船穿桥」后进入画舫船头，36 秒从桥北驶到桥南。进度约一半时，镜头通过拱顶下方。可以暂停、拖动滑块、到达后重播。点叉号或按 Esc 返回。
- 点底部「南长街」，再点「沿街步行」。镜头沿约 107 米的步行路径经过店铺、灯笼、桌椅和路牌。店铺为示意，名称和位置不代表实际经营状况。
- 可选清名桥、桥上眺望、西岸回望、南下塘、运河鸟瞰、南长街六个视角。点击桥身或右上角信息按钮，查看历史与模型依据。选择晴昼、薄暮或灯夜可比较倒影。窄屏上的缩略图可以横向滑动。
- 拖动环顾，滚轮或捏合缩放。全景、鸟瞰还支持按住 Shift 拖动和双指平移。双击复位。自由视角没有完整的建筑碰撞检测。静态模式提供各视点的预览图。

## 重建范围

以清名桥为中心，精细表现两岸约 300 米的连续街景。以 [OSM 桥轴](https://www.openstreetmap.org/way/222606787) 为参考，桥中心采用 WGS 84 东经 120.3130734°、北纬 31.5578587°。X 沿桥向东北，Z 沿河向东南，Y 向上。河面 Y=0，街道基准 Y=1.5 米。后者是建模假设。主河道和伯渎港的岸线来源与简化方法见[地理数据说明](../../portal/geo/README.md)。

[无锡市档案史志馆](https://daj.wuxi.gov.cn/doc/2013/02/05/2426780.shtml)记载桥长 43.2 米、宽 5.5 米、高 8.5 米、拱跨 13.1 米，东西两侧分别有 46 级和 43 级石阶。模型按这些尺寸控制桥体，以半径 6.55 米的圆弧近似桥孔，桥面最高约 7.76 米。辅助台阶和桥下基础会扩展模型包围盒，不能以包围盒尺寸代替桥宽和桥高。

历史沿革参考[清名桥历史文化街区](https://daj.wuxi.gov.cn/doc/2012/10/15/2426733.shtml)。桥面与夜灯参考[白天](https://commons.wikimedia.org/wiki/File:Wuxi_Qingming_Qiao_2015.04.24_18-18-46.jpg)、[夜晚](https://commons.wikimedia.org/wiki/File:无锡清名桥夜景.jpg)的公开照片，桥上枝叶参考[桥缝中的石榴](https://www.xhby.net/content/s66bef7e4e4b0458dc38c4fb3.html)。照片仅供形态参考。民居开间、各户屋顶、街道、伯渎港桥及远景建筑均为程序化近似。水位、照明、船型和速度为模拟，无实时接入。

## 开发

| 文件 | 用途 |
| --- | --- |
| [landmarks.js](src/landmarks.js) | 石拱桥、画舫、灯具与题字几何 |
| [district.js](src/district.js)、[houses.js](src/houses.js)、[streets.js](src/streets.js) | 河岸、石阶、水巷民居、店铺与步行路径 |
| [views.js](src/views.js)、[engine.js](src/engine.js) | 相机预设、船位和行人视点 |
| [lighting.js](src/lighting.js)、[共享渲染器](../../shared/render.js) | 动态水面、平面镜像、日影与灯光 |

在仓库根目录执行 `npm run capture -- qingmingqiao` 重新生成缩略图。脚本每隔 5 厘米计算模型船身包围盒通过桥洞的剩余空间，并渲染五个航程时刻。检验仅用于动画防穿模，不可作为通航建议。修改后执行 `npm run build`。

`npm run models -- qingmingqiao` 导出并回读校验[清名桥](models/qingming-bridge.glb)、[画舫](models/canal-boat.glb)、[民居样例](models/waterfront-house.glb)。GLB 内含顶点色、普通表面和灯光分组，网页的环境灯、镜面倒影和动态效果由渲染器生成。
