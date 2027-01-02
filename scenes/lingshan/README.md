# 无锡灵山大佛 · 全景数字孪生

用浏览器直接打开 `dist/index.html`。HTML 内嵌脚本、地形、字体和全部贴图，可在断网时使用。完整三维交互需要 WebGL 2，不支持时可浏览六张静态视图。

## 游览

- 拖动旋转，滚轮或双指捏合缩放。按住 Shift 拖动或用鼠标右键拖动可上下移动观察中心。
- 下方六个视点可在大佛全景、登云仰望、莲座近观、瞻仰佛容、灵山鸟瞰和中轴回望之间切换。双击画面或按 Home 回到全景。
- 点击标注查看局部造型。“测高”按公开尺寸显示高度。点击罗盘使视线朝北。空格键切换自动环绕。
- 点击右侧眼睛图标隐藏界面。再次点击右上角的眼睛或按 Esc 恢复。

## 模型依据

[江苏省一带一路网](https://ydyl.jiangsu.gov.cn/art/2023/4/7/art_76472_10856191.html) 和 [无锡马拉松景点介绍](https://wuxi.marathon.org.cn/post-101.html) 记载大佛含莲座高 88 米，连三层基座通高 101.5 米。模型以基座底面为 0 米，莲座底面为 13.5 米。栏杆高出平台，佛像顶点位于 101.5 米。四层莲瓣各 22 瓣。造型参考 [维基共享资源](https://commons.wikimedia.org/wiki/Category:Grand_Buddha_at_Ling_Shan) 的公开照片，采用参数曲面重建。佛容依据 [PHAN013 的正面照](https://commons.wikimedia.org/wiki/File:无锡灵山大佛.jpg) 和 [gdczjkk 的仰视照](https://commons.wikimedia.org/wiki/File:Grand_Buddha_at_Ling_Shan,_China.jpg) 调整眉眼、鼻唇、下颌和螺发的相对位置。

景区布局参考 [祥符禅寺介绍](https://www.xiangfusi.com/ViewMenu.aspx?MenuID=5) 和 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。[地形说明](assets/terrain.txt) 记录 Mapzen 高程数据来源、取样间距和处理方式。地形以 31.43194° N、120.09139° E 为参考中心，局部坐标的 +Z 沿景区中轴线向南偏东约 30°，+Y 向上。周边建筑为简化模型，局部场地做了平整，植被、光照和大气为模拟场景。未接入实地测绘、点云扫描和实时传感器数据。请勿用于工程测量或导航。

## 本地开发

建议使用 Node.js 22 或更新版本，在无锡漫游仓库根目录执行以下命令。

```sh
npm ci
npm run build
```

在本场景目录（scenes/lingshan）中，若修改了佛像或莲座的网格，先执行 `node tools/bake.mjs` 重新计算顶点遮光。再执行 `node tools/capture.mjs` 更新六个视点的预览图。用 `node tools/model.mjs models/lingshan.glb` 导出单体模型，文件中包含佛身、莲花座和三层基座三个独立网格。导出脚本会回读文件，测试索引、分组及垂向尺寸。GLB 使用米为单位、Y 轴朝上、正面朝 +Z，适合展示和二次编辑，未针对实体打印进行封闭性处理。

## 素材

三维引擎采用 Three.js（MIT）。Noto Serif SC 字体子集遵循 [SIL OFL 1.1](assets/OFL.txt)。天空环境贴图为 [Belfast Sunset](https://polyhaven.com/a/belfast_sunset_puresky)、[Kloofendal](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) 及 [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06_puresky)，来自 Poly Haven（CC0），摄影和制作人员为 Dimitrios Savva、Greg Zaal 和 Jarod Guest。网页档案内也列出了主要来源。
