# 景区查看器接口

寄畅园、蠡湖摩天轮和拈花湾共用 [shared/viewer](../shared/viewer/)。查看器管理相机、触屏、灯光按钮、漫游进度、定位图和无 WebGL 降级。景区负责几何、绘制与游线。

若需要一套独立于查看器的界面，可以照[最小示例](../templates/scene/)制作自包含 HTML。两种方式都使用[相同的场景清单](../CONTRIBUTING.md)。

## 接入顺序

1. 在 `scenes/<id>/` 放好 `scene.json` 和 `src/`，参考[寄畅园](../scenes/jichang-garden/)。封面路径填 `assets/view0.webp`。有手绘地标时再填写 symbol。
2. 在场景内的 `build.mjs` 写入 `import '../../shared/build-scene.mjs'`。按下文提供 `src/config.js` 与 `src/scene.js`。如需空间定位，再提供 `src/plan.js`。
3. 从项目根目录运行 `npm run capture -- <id>`。该命令直接调用场景和相机，首次执行无需已有预览。生成的 `viewN.webp` 用于总图、横屏和底部缩略图，`portraitN.webp` 用于手机加载和静态浏览。
4. 执行 `npm run build`，打开 `dist/index.html#<id>`。只检查某个景区时，可在它的目录运行 `node build.mjs` 后打开本地 `dist/index.html`。总图导航只注入完整分发版。
5. 运行 `npm test`，并在实际渲染画面中复核树冠遮挡、行进路线和近景裁剪。

## config.js

默认导出一个可由 Node.js 直接导入的配置对象。以下数值为示例。镜头和标注使用局部米制坐标，Y 轴向上。灯光和视点的下标从 0 开始。

```js
export default {
  subtitle: '江南园林',
  description: '从池畔与空中观察水榭。',
  basis: '示例几何和季节均为模拟。',
  credit: '景区资料',
  facts: [['主题', '园林'], ['坐标', '局部米制']],
  modes: [['晴昼', 'sun'], ['夕照', 'set'], ['夜色', 'moon']],
  initial: 0,
  startTime: 0,
  minY: 0.75,
  views: [
    {
      name: '池畔', eye: [6, 5, 40], target: [0, 4, 0],
      note: '从池边远望水榭。', pin: [0, 8, 0],
      fov: 42, mobileEye: [7, 6, 49], mobileTarget: [0, 5, 0],
      min: 5, max: 98, previewMode: 0
    },
    {
      name: '俯瞰', eye: [15, 33, -14], target: [0, 0, 0],
      note: '从空中观察岸线。', previewMode: 1
    }
  ],
  route: {
    name: '沿岸步行', icon: 'walk', duration: 40,
    look: [62, 22],
    stops: [[0, '入口'], [0.35, '转角'], [0.75, '水榭']]
  }
}
```

- `initial` 指定默认光照。模式图标可从 [icons.js](../shared/icons.js) 中选用。景区档案的主要资料链接来自 `scene.json` 的第一条来源。
- 每个场景至少有两个视点。第一个视点作为封面。设置 `pin` 后，可点画面中的地标查看该视点的 `note`。省略时仍可通过右上角的信息按钮查看。
- `fov` 为垂直视场角。画幅宽高比小于 0.82 时可用 `mobileEye`、`mobileTarget` 与 `mobileFov` 单独构图。近景用 `close: true` 设置小半径环顾并禁用平移。`min`、`max` 限制相机环绕半径。
- `previewTime` 和 `previewMode` 只控制预渲染图片。游线的 `duration` 和 `startTime` 的单位是秒。`stops` 按 0 至 1 的进度递增，首站为 0。`look` 是漫游时最大水平及垂直转角，单位为度。
- 只有真实观测数据才能标为实测。空间位置推估、时间压缩、灯光模拟等均应写入 `basis` 和场景说明。

## scene.js

导出异步或同步的 `createScene`。它接收 Three.js 的渲染器、场景、透视相机和可变的注视点，返回带有 `draw`、`ride` 两个方法的对象。不要自行启动另一个渲染循环。

```js
import { makeWorld } from '../../../shared/render.js'

export async function createScene({renderer, scene, camera, target}) {
  const world = await makeWorld(renderer, scene)
  // 在此添加地物和材质
  return {
    draw({time, progress, view, mode}) {
      world.draw(camera, target, camera.position.distanceTo(target), time)
    },
    ride(progress, time) {
      camera.position.set(6 - 12 * progress, 2, 30 - 16 * progress)
      target.set(0, 3, 0)
    },
    light(i) { world.mode(i) },
    constrain(view) {},
    resize({width, height, mobile}) {}
  }
}
```

- 自由观察时 `progress === null`。0 表示路线起点，1 表示终点。用户能任意跳转和重播，因此 `ride` 应按进度设置相机及目标点的绝对位置。定位图和三维机位尽量共用一条曲线。
- `time` 是本地模拟秒数，暂停后停止递增。需要与进度条同步的灯光和机构，例如摩天轮的座舱，应优先使用 `progress`。绘制前查看器已更新相机朝向与投影矩阵。
- `light`、`constrain`、`resize` 为可选方法，分别处理光照切换、用户移动相机后的避障、视口变化。参考[拈花湾的场景入口](../scenes/nianhuawan/src/scene.js)。

## 可选的 plan.js

默认导出 `{center, span, paint, trail, ridePaint}`。共享查看器负责右上角指北针、视线扇形、镜头高度和经纬度。平面图随相机更新。高度取自场景中的水面基准，经纬度由 [localFrame](../shared/geodesy.js) 按 `scene.json` 的 `origin`、`zBearing` 和 `metresPerDegree` 反算。

| 参数 | 作用 |
| --- | --- |
| `center`、`span` | 平面中心 [x, z] 与覆盖宽度，单位为米 |
| `paint(ctx, xy)` | 在 320 × 200 逻辑像素的 Canvas 上绘制静态底图。调用 `xy(x,z)` 获得画布坐标 [u,v]。图像会缓存 |
| `trail` | 可选。局部坐标数组，转为虚线叠加到平面图上。参考[寄畅园](../scenes/jichang-garden/src/plan.js) |
| `ridePaint(ctx, progress)` | 可选。游线期间替代平面图，按进度绘制立面或剖面。参考[蠡湖摩天轮](../scenes/lihu-wheel/src/plan.js) |

## 截图与模型

- `npm run capture -- --portraits` 只更新使用共享查看器的竖屏视图。
- `CHECK=./test-results VIEWS=0,2 ROUTE=0,0.5,1 npm run capture -- jichang-garden --quick` 在临时目录输出选定检查图，保留已有素材。可另设 WIDTH、HEIGHT 和 MODE。
- 建模代码放在景区的 `tools/models.mjs`，输出到本景区的 `models/`。使用 `npm run models -- <id>` 生成并校验文件。
