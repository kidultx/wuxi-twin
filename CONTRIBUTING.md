# 贡献一个无锡景点

1. 在仓库根目录执行 `npm ci`。用 `cp -R templates/scene scenes/demo` 添加模板。运行 `npm run build`，打开 `dist/index.html#demo`，即可验证目录、地图、相机以及返回总图。模板中的位置是示例，正式提交时请改用真实景点。
2. 将目录改为稳定的小写英文 ID，并同步修改 scene.json 内的 id。例如 `meiyuan`。替换中英文名称、介绍、坐标和资产。删除未使用的示例文件。
3. 要复用相机、光照、定位图和游线控件，请按[浏览器接口](docs/VIEWER.md)增加场景文件。自定义查看器可沿用最小示例的打包方式，在景区目录中实现 `build.mjs`，输出一个自包含的 HTML。保留一个可定位的 `header` 让总图构建脚本注入返回按钮。按模板使用单个放在文末的 `<script>` 标签，离线下载时会在启动程序之前保存完整网页。不要在单景脚本中绑定主站域名、加载远程资源或写死相邻景区地址。图片、字体和地理数据可用 esbuild 内嵌。
4. 运行 `npm test`。在桌面和竖屏检查标注、返回、离线下载、禁用 WebGL 的退化视图。给新场景补充交互验收。提交时包含脚本、源数据处理说明、授权信息和预览图。

## scene.json 约定

| 字段 | 含义 |
| --- | --- |
| id、order | 文件夹名和数值排序，ID 仅用小写字母、数字和连字符 |
| name、en、district、theme | 中文简称、英文显示名、区县与主题。中文简称建议不超过五字 |
| intro、features | 一段游览提示和能力列表。简介建议控制在 36 个汉字左右 |
| cover、symbol | 场景相对路径。封面推荐横向 WebP。地图标记推荐透明 SVG，可省略 symbol 使用封面 |
| entry | 场景构建产物的相对路径，通常是 dist/index.html |
| anchor、origin | 都是 WGS 84 [经度, 纬度]，分别表示总图定位点和局部坐标零点。新点位超出总图时应先扩展底图 |
| zBearing、datum | 局部 +Z 轴相对真北的顺时针角度，以及 Y=0 的物理含义。米制、Y 轴朝上 |
| metresPerDegree | 可选的 [经度米数, 纬度米数]。定位图用它反算经纬度，请与地理数据脚本中的比例一致 |
| status、sources | 标注近似重建、模拟或实测状态，列出原始资料、许可证和处理记录 |

目前地图范围见 [portal/geo](portal/geo/README.md)。总图自动枚举 scenes 目录，无需修改首页列表。多个地标距离过近时应核对手机上的点位间距，目录始终可以切换景区。

## 坐标核对

以场景原点为基准，未指定 metresPerDegree 时，用每度经度约 94,975 米、纬度约 110,878 米估算东向距离 E 和北向距离 N。设 θ 为 zBearing 转换后的弧度，局部坐标近似为 `x = -E cos(θ) + N sin(θ)`，`z = E sin(θ) + N cos(θ)`。例如鼋头渚 θ 为 π，X 向东，Z 向南。已经处理成局部米制的数据不要再变换一次。不同场景的模型零高彼此独立。

## 合并检查

- 给图像、模型和地理数据附上可复查来源。区分自绘、测绘和第三方素材，按[署名清单](docs/ATTRIBUTION.md)补充许可和生成脚本。不要提交访问密钥、未经许可的街景照片或地图瓦片。
- 保留模型的真实尺度依据和推断部分。运行状态有模拟成分时，在界面上注明。接入实测数据时显示来源、观测时间和断连状态。
- 修改共享渲染器时复查所有引用它的场景。不要删除其他场景使用的着色器分支、字体或额外资产。
- `npm run models -- <id>` 会运行该景区的 `tools/models.mjs`，之后回读 `models/*.glb`。贴图、材质和动画都应随模型嵌入。工具启动时工作目录是该景区根目录。
- 更新首页题字时请检查 [Ma Shan Zheng](shared/assets/brush.woff2) 字体子集是否包含新增汉字。预览图由真实场景渲染，不采用无来源的景区照片。
- 打包源码之前先用 `git status --short` 核对文件。发布脚本只收入已被 Git 跟踪的文件，构建产物与缓存均不进源码包。

## 扩充标题字库

首页与共享查看器使用 Ma Shan Zheng 的 WOFF2 子集。新地名若出现字体混排，可从[字体项目](https://github.com/googlefonts/mashanzheng)取得原始字体，安装带 Brotli 支持的 FontTools，然后将新地名追加到下方文字列表中。请保留[字体授权文件](shared/assets/OFL.txt)。

```sh
pyftsubset MaShanZheng-Regular.ttf \
  --text=' 中佛南古名园国城大天太头寄山巷开惠拈摩无桥梁水江河清渚游湖湾源溪滨漫灵畅花苏蠡街轮运锡长马鼋' \
  --flavor=woff2 --output-file=shared/assets/brush.woff2
npm run build
```
