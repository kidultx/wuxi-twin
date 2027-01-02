import { trail, along, level } from './terrain.js'
export const sceneId = 'huishan',
  bearing = 180,
  subtitle = '惠山三峰 · 328.98 m'
export const intro = '沿山麓石阶登上头茅峰，经二茅峰走向三茅峰。模拟山径约 2.75 公里，三茅峰海拔 328.98 米。'
export const lights = `
 #ifdef GLOW
 c=mix(c,C*vec3(2.4,1.8,1.3),lamps);
 #endif
 float lanterns=exp(-length(P-vec3(-104.86,234.88,-33.8))*.62)+exp(-length(P-vec3(-110.06,234.88,-30.82))*.62);
 c+=lamps*base*vec3(2.8,1.43,.52)*lanterns;
 float litTrail=exp(-abs(P.y-cameraPosition.y)*.34)*exp(-length(P.xz-cameraPosition.xz)*.058);
 c+=lamps*base*vec3(.8,.57,.32)*litTrail;
`
export const labels = {
  [subtitle]: 'Three peaks · 328.98 m',
  [intro]:
    'A 2.75 km model trail leads from the foothills over Toumao and Ermao peaks to Sanmao Peak at 328.98 m.',
  惠山三维场景: 'Huishan in 3D'
}
export const views = [
  { name: '听松亭', nameEn: 'Pine pavilion', eye: [-96, 235.2, -16], target: [-109, 234.8, -35] },
  { name: '登山口', nameEn: 'Trailhead', eye: [530, 30.4, 45], target: along(12, 3.7) },
  { name: '林间石阶', nameEn: 'Forest steps', eye: along(430), target: along(443, 3.2) },
  { name: '锡惠索道', nameEn: 'Cableway', eye: [129, 188, 183], target: [221, 159, 151] },
  { name: '二茅峰', nameEn: 'Ermao Peak', eye: [-503, 391, -54], target: [-699, 373, -254], aerial: true },
  { name: '三茅峰', nameEn: 'Sanmao Peak', eye: [-1739, 335, -831], target: [-1719, 335.9, -856] },
  {
    name: '惠山远眺',
    nameEn: 'Ridge view',
    eye: [-2350, 663, -1560],
    target: [-805, 236, -340],
    aerial: true
  }
]
export const notes = [
  {
    name: '亭檐木构',
    en: 'Timber eaves',
    views: [0],
    at: [-106, 235.9, -33],
    side: 1,
    eye: [-104, 235.4, -27],
    target: [-107, 235.8, -32],
    text: '从石台拾级而上，檐角微翘。透过亭柱能看到山脊另一侧的林线。',
    translation:
      'Stone steps lead to a timber pavilion with swept eaves. The tree line is visible between the columns.'
  },
  {
    name: '山门',
    en: 'Mountain gate',
    views: [1],
    at: along(12, 4.9, 1.6),
    side: 1,
    eye: along(5, 4),
    target: along(12, 5.2),
    text: '木构山门标出模拟山径的起点。石阶顺山势转折，接上通往头茅峰的山道。',
    translation:
      'The timber gateway marks the start of the model trail. The steps turn up the hillside towards Toumao Peak.'
  },
  {
    name: '石阶与扶栏',
    en: 'Stone treads',
    views: [2],
    at: along(435, 1.2, -1.45),
    side: -1,
    eye: along(433, 1.42),
    target: along(436, 0.24),
    text: '石阶随坡度起伏，两侧为木色扶栏。沿路的里程按平面路线计算。',
    translation: 'Wooden rails follow the changing slope of the stone stairs. Distances are measured in plan.'
  },
  {
    name: '索道吊厢',
    en: 'Gondola',
    views: [3],
    at: [162.4, 173.6, 158],
    side: 1,
    eye: [152, 177, 167],
    target: [162.4, 173.6, 158],
    text: '锡惠索道连接锡山站与头茅峰站。缆绳垂度和吊厢间隔为模拟。',
    translation: 'The cableway links Xishan and Toumao Peak. Cable sag and cabin spacing are illustrative.'
  },
  {
    name: '电视塔',
    en: 'TV tower',
    views: [4],
    at: [-699, 381, -254],
    side: 1,
    eye: [-653, 383, -208],
    target: [-699, 383, -254],
    text: '二茅峰上的塔身由钢架组成，越往上越细。站在山脊上，可见它高出林冠。',
    translation: 'A tapering steel lattice rises above the forest canopy on Ermao Peak.'
  },
  {
    name: '老祖庙',
    en: 'Summit temple',
    views: [5],
    at: [-1718, 334, -848],
    side: 1,
    eye: [-1725, 333, -848],
    target: [-1722, 334, -852],
    text: '三茅峰是惠山最高峰，海拔 328.98 米。山顶庙宇按地图轮廓与传统木构形式近似重建。',
    translation:
      'At 328.98 m, Sanmao is the highest peak. The temple is an interpretation of the mapped footprint.'
  },
  {
    name: '三峰山脊',
    en: 'Three peaks',
    views: [6],
    at: [-747, 317, -260],
    side: 1,
    eye: [-2120, 705, -330],
    target: [-730, 278, -240],
    text: '头茅峰、二茅峰、三茅峰沿山脊依次展开。两峰之间的鞍部让山道先降后升。',
    translation:
      'The ridge links Toumao, Ermao and Sanmao. The trail dips through the saddle before the last climb.'
  }
]
export const tour = {
  ...trail,
  pace: 1,
  duration: trail.length,
  eye: (s) => along(s),
  readout: (s) => '△ ' + level(s).toFixed(2) + ' m'
}
export const stops = [
  [0, '登山口', 'Trailhead', 1],
  [430, '林间石阶', 'Forest steps', 2],
  [776, '头茅峰', 'Toumao Peak', 0],
  [1486, '二茅峰', 'Ermao Peak', 4],
  [2050, '山脊鞍部', 'Saddle', 6],
  [trail.length, '三茅峰', 'Sanmao Peak', 5]
]
export const map = {
  project: (x, z) => [222 + x * 0.111, 122 + z * 0.111],
  features:
    '<path d="M-10 0L36 0Q62 67 134 53T250 83L305 147L290 168L90 158Z" fill="#647f59"/><path d="M-5 9Q51 28 91 66T205 95L250 120L224 140L118 107L-5 87Z" fill="#849364"/><path d="M20 144h55" stroke="#fff"/><text x="24" y="139" fill="#fff" font-size="10">500 m</text><text x="270" y="24" fill="#fff">N ↑</text>'
}
