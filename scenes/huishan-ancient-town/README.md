# 惠山古镇 · 横街、直街与龙头河

八处视点展示五里香塍、范文正公祠、古华山门、人杰地灵坊、龙头河、二泉书院、锡山龙光塔和古镇鸟瞰。前六处可以点标注查看构件、水岸与门楼细节。提供晴昼、夕照、灯夜和中英界面，离线静态模式保留横竖屏视点和细节图。

## 游览与尺度

- 在「开始漫游」中从绣嶂街北端出发，经东侧弯道进入直街，在横直街口转入秦园街，再沿龙头河南岸走到宝善桥。按 M 打开地图跳转，暂停后可环顾与缩放。沿线里程按地图平面折线计算，约 1023 米。按 1.4 米/秒约需 12 分钟，可切换 1×、4×、12× 和 32×。
- 绣嶂街、秦园街、龙头河分别取自开放街图 [232607145](https://www.openstreetmap.org/way/232607145)、[272338125](https://www.openstreetmap.org/way/272338125)、[221355137](https://www.openstreetmap.org/way/221355137)，折线长度约为 632、217 和 1401 米。街区以两街交点为原点，局部 +Z 方位角为 173.4°。总图定位在直街东口。
- 河道展现至下游，沿岸细节集中在龙头泉至宝善桥一带。模型并未覆盖景区内所有道路。院落、街宽、商铺、牌坊、步道衔接与岸线宽度为近似布置，历史街区地面局部平整。仅供浏览，不用于实地导航或测量。

## 实景参考

- [梁溪区人民政府：惠山古镇](https://www.wxlx.gov.cn/doc/2016/08/24/1956973.shtml)：古镇位于锡山与惠山东北坡麓，古祠堂群密集，具有水陆交通联系。
- [惠山古镇景区：古镇祠堂群](https://huishan.yywxc.com/tpl/bgt/bgt_23.html)：祠堂群沿惠山浜、秦园街、绣嶂街发展，建筑多见硬山式、砖木构造、粉墙黛瓦。
- [惠山古镇景区：祠堂游览攻略](https://huishan.yywxc.com/tpl/yjgl/yjgl_26.html)：横街、直街及寺塘泾（龙头河）的相对格局，秦园门、古华山门、五里香塍、人杰地灵坊等地标及其街巷关系。
- [太湖风景名胜区：惠山古镇景区游览线路](https://zyb.taihufengjing.com/Article?Id=c59df9db-cf28-43e0-b16b-e3b1e0558c72)：历史文化街区与文物古迹区的功能划分，以及主要古迹的游览关系。
- [OpenStreetMap：龙光塔](https://www.openstreetmap.org/way/689617064)、[惠山古镇](https://www.openstreetmap.org/way/298295071)、[惠山寺](https://www.openstreetmap.org/way/814825585)：用于核对地域方位。

## 数据与构建

高程及路线与[惠山场景](../huishan/README.md)共用。地图数据由 [Geofabrik 江苏摘录](https://download.geofabrik.de/asia/china/jiangsu.html)提取，© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，ODbL 1.0。地形源自 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)，USGS SRTM / GMTED2010。原创代码与模型采用 MIT 许可，其他许可见[项目署名](../../docs/ATTRIBUTION.md)。

在仓库根目录使用 Node 24 运行 `npm run build`，打开 `dist/scenes/huishan-ancient-town/index.html`。在本场景目录运行 `node tools/capture-webgl.mjs` 用本机 Chrome 更新横竖屏和近观图，`node tools/check.mjs` 校验几何、眼位通行、路线和离线图片。共享界面与构建逻辑位于 `shared/foothills`。
