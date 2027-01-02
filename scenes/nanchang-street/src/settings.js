import { pedestrianStart, pedestrianEnd, gateZ, laneZ, dockZ, point, walk, full } from './alignment.js'
export const views = [
  { name: '牌楼入口', nameEn: 'Gateway', eye: point(-25, 3.34, gateZ - 14), target: point(-25, 4.95, gateZ) },
  {
    name: '灯影河街',
    nameEn: 'Lantern lane',
    eye: point(-26.25, 3.23, laneZ),
    target: point(-24.3, 4.1, laneZ + 14)
  },
  {
    name: '水巷码头',
    nameEn: 'Boat landing',
    eye: point(-13.8, 3.95, dockZ + 1.7),
    target: point(-4.2, 1.72, dockZ - 3)
  },
  {
    name: '古运河',
    nameEn: 'Grand Canal',
    eye: point(-6.7, 2.45, dockZ - 31),
    target: point(1.7, 3.68, dockZ - 5)
  },
  { name: '桥畔灯影', nameEn: 'Bridge lights', eye: point(-6.7, 4.4, -41), target: [0.65, 3.42, 0] },
  {
    name: '运河鸟瞰',
    nameEn: 'Aerial view',
    eye: point(-68, 68, 63),
    target: point(-9, 1, -24),
    aerial: true
  }
]
export const tours = [walk, full]
export const stops = [
  [full.zAt(0), '南长桥', 'Nanchang Bridge'],
  [pedestrianStart, '跨塘桥', 'Kuatang Bridge'],
  [laneZ, '灯影河街', 'Lantern lane'],
  [-396, '金塘桥', 'Jintang Bridge'],
  [-316, '大公桥', 'Dagong Bridge'],
  [dockZ, '水巷码头', 'Boat landing'],
  [0, '清名桥', 'Qingming Bridge'],
  [pedestrianEnd, '步行段南端', 'Pedestrian zone end'],
  [1250, '钢铁桥', 'Gangtie Bridge'],
  [2520, '新光路', 'Xinguang Road'],
  [full.zAt(full.length), '南长街南段', 'Southern end']
]
// Each anchor has a dedicated close-up. The boat anchor follows its world transform.
export const notes = [
  {
    name: '清名桥',
    en: 'Qingming Bridge',
    at: [-3.6, 6.7, -2.7],
    side: 1,
    views: [4, 5],
    eye: point(-5, 2.5, -17),
    target: [0, 4, 0],
    text: '桥面从两岸拾级而上，石块沿拱圈呈扇形排列。灯光勾出桥孔的弧线，水中倒影补成一个圆。',
    translation:
      'Stairs rise from both banks. Wedge-shaped stones form the arch, and a line of lights meets its reflection to complete the circle.'
  },
  {
    name: '画舫',
    en: 'Painted boat',
    boat: true,
    at: [0, 2.6, 0],
    side: -1,
    views: [3, 4, 5],
    text: '看船舱两侧的木格窗、檐下的小灯和翘起的屋角。船尾泛起的水纹会把沿岸灯影拉开。',
    translation:
      'Look for the lattice windows, small lamps and upturned eaves. The wake breaks the reflections of the riverside lights.'
  },
  {
    name: '临河民居',
    en: 'Canal houses',
    at: point(12.65, 7.2, -23),
    side: 1,
    views: [3, 4, 5],
    anchors: { 3: point(12.65, 6.4, dockZ - 1) },
    eye: point(1.6, 3.7, -30),
    target: point(13, 5, -23),
    text: '沿河的一排屋子临水开窗。抬头看，深色木栏和挑出的瓦檐在白墙上分出一层层阴影。',
    translation:
      'Windows open onto the canal. Dark balcony rails and overhanging tiled eaves cast layers of shadow on the whitewashed walls.'
  },
  {
    name: '街口牌楼',
    en: 'Plaque',
    at: point(-26.65, 6.48, gateZ - 0.5),
    side: 1,
    views: [0],
    eye: point(-24, 4.3, gateZ - 7),
    target: point(-25, 6.54, gateZ),
    text: '两根木柱托起横梁，金字匾额悬在瓦檐下。穿过牌楼，灯笼沿着石板路一直延伸到街巷深处。',
    translation:
      'Two timber columns carry the beam above the gilt sign. Beyond the gate, strings of lanterns trace the paved lane.'
  },
  {
    name: '灯笼长街',
    en: 'Lanterns',
    at: point(-23.36, 6.2, gateZ + 5.2),
    side: -1,
    views: [0, 1],
    anchors: { 1: point(-23.36, 6.27, laneZ + 13.2) },
    eye: point(-26, 4.25, gateZ),
    target: point(-25, 6.1, gateZ + 5.2),
    text: '横跨街巷的灯绳向中央微垂。靠近看，灯笼上下收口，细密的骨架撑起灯罩，下方缀着流苏。',
    translation:
      'Strings of lanterns dip towards the middle of the street. Look closely at the ribs, narrow caps and hanging tassels.'
  },
  {
    name: '沿街商铺',
    en: 'Shopfronts',
    at: point(-28.57, 4.35, laneZ + 10),
    side: -1,
    views: [1],
    eye: point(-22.9, 3.15, laneZ + 6),
    target: point(-29, 3.95, laneZ + 10),
    text: '木招牌挂在檐下，窗格透出暖光。沿着门前的盆栽和小桌走，街边留出一条通向运河的横巷。',
    translation:
      'Timber signs hang below the eaves. Past the potted plants and tables, a cross lane leads to the canal.'
  },
  {
    name: '石阶码头',
    en: 'Stone steps',
    at: point(-8.55, 1.32, dockZ - 0.6),
    side: -1,
    views: [2],
    eye: point(-3.9, 2.3, dockZ + 5.5),
    target: point(-9, 0.95, dockZ),
    text: '石阶从河街逐级降到水边，两侧木桩用来系船。顺着台阶向上望，能看到穿过两排民居的小巷。',
    translation:
      'Steps descend from the quay between wooden mooring posts. Look back up to see the lane between the houses.'
  },
  {
    name: '泊船',
    en: 'Moored boat',
    at: point(-4.2, 2.12, dockZ - 2.7),
    side: 1,
    views: [2, 3],
    eye: point(1.4, 2.1, dockZ - 8.5),
    target: point(-4.2, 1.22, dockZ - 2.7),
    text: '画舫停靠在石阶旁，两根缆绳把船身系在木桩上。从水面回看，可以看见船头翘起的弧线。',
    translation:
      'Two lines hold the boat alongside the stone steps. From the water you can see the upward sweep of the bow.'
  },
  {
    name: '南长街',
    en: 'Nanchang Street',
    at: point(-25, 5, -75),
    side: -1,
    views: [5],
    eye: point(-25, 12, -12),
    target: point(-25, 4, -48),
    text: '街道与运河平行，街与河之间的两排房屋背靠背。横巷穿过街坊，把商铺和临水码头连在一起。',
    translation:
      'The street runs parallel to the canal. Cross lanes cut through the back-to-back rows of houses, linking shops and landings.'
  }
]
export const labels = {
  步行段: 'Old street',
  全街: 'Full street',
  漫游范围: 'Route',
  播放速度: 'Speed',
  '街道中心线取自开放街图，全街约 5.23 公里，其中步行段约 1.32 公里。':
    'The street follows OpenStreetMap for approximately 5.23 km, including a 1.32 km pedestrian section.',
  '漫游默认沿步行段前行。切换到全街可从南长桥走到南段。按 M 打开地图，点站名跳转。':
    'The walk starts in the pedestrian zone. Choose Full street to start at Nanchang Bridge. Press M to open the map and jump to a stop.',
  '建筑、河岸、道路宽度与光照为模拟，不用于导航或测量。':
    'Buildings, riverbanks, street widths and lighting are simulated. Unsuitable for navigation or surveying.',

  '古运河水巷 · 5.23 km': 'Grand Canal · 5.23 km',
  标注: 'Labels',
  地图: 'Map',
  街区示意图: 'District map',
  游览路线: 'Walking route',
  沿街漫步: 'Street walk',
  暂停: 'Pause',
  继续: 'Resume',
  重播: 'Replay',
  静态预览: 'Static preview',
  南长街三维场景: 'Nanchang Street in 3D',
  回到全景: 'Return to overview',
  '拖动环顾，滚轮或双指缩放。点击标注近观，按 Esc 返回。双击画面或按 Home 回到全景。':
    'Drag to look around and scroll or pinch to zoom. Select a label for a close-up and press Esc to return. Double-click or press Home for the overview.',
  '当前设备仅支持静态预览，可在下方切换六处视点。':
    'This device shows still images. Choose one of the six views below.',
  无锡市档案史志馆: 'Wuxi Archives',
  清名桥资料: 'Qingming Bridge reference',
  地图参考: 'Map reference'
}
for (const [, zh, en] of stops) labels[zh] = en
for (const note of notes) {
  labels[note.name] = note.en
  labels[note.text] = note.translation
}
for (const v of views) labels[v.name] = v.nameEn
