import { tour, straight, cross, water, west, riverEye, bridgeX } from './streets.js'
import { detailViews } from './detail-views.js'
export { tour }
export const bearing = 173.4,
  sceneId = 'huishan-ancient-town',
  subtitle = '横街 · 直街 · 龙头河'
export const intro =
  '沿绣嶂街步行约 632 米，在街口转入秦园街，穿过人杰地灵坊，沿龙头河南岸走到宝善桥。全程约 1.02 公里。'
export const labels = {
  [subtitle]: 'Streets of the old town',
  [intro]:
    'Walk 632 m along Xiuzhang Street, turn into Qinyuan Street, and continue along the Longtou River to Baoshan Bridge. The route covers about 1.02 km.',
  惠山古镇三维场景: 'Huishan Ancient Town in 3D'
}
export const views = [
  { name: '五里香塍', nameEn: 'East arch', eye: [452.5, 3.75, -1.55], target: [435, 6.68, -1.45] },
  { name: '范文正公祠', nameEn: 'Fan Shrine', eye: [122, 3.5, 3.8], target: [118, 4.35, -5.1] },
  { name: '古华山门', nameEn: 'Guhua Gate', eye: [-66, 3.55, 0], target: [-87, 5, 0] },
  { name: '人杰地灵坊', nameEn: 'Stone arch', eye: [-24, 3.55, -70], target: [-10, 5.55, -70] },
  { name: '龙头河', nameEn: 'Longtou River', eye: riverEye(223, 3.45, 5.6), target: riverEye(261, 2.65, 0) },
  { name: '二泉书院', nameEn: 'Erquan Academy', eye: [-120, 3.55, -31], target: [-138, 4.8, -31] },
  { name: '锡山龙光塔', nameEn: 'Longguang Pagoda', eye: [264, 98, 129], target: [317, 82, 192] },
  { name: '古镇鸟瞰', nameEn: 'Old town aerial', eye: [393, 184, -311], target: [171, 11, -56], aerial: true }
]
export const notes = Object.entries(detailViews).map(([i, d]) => ({
  ...d,
  views: [Number(i)],
  at: d.at || d.target,
  text: d.note,
  translation: d.noteEn,
  side: d.side || 1
}))
export const stops = [
  [0, '绣嶂街北端', 'Xiuzhang Street', 0],
  [straight.length - 435, '五里香塍', 'East arch', 0],
  [straight.length - 118, '范文正公祠', 'Fan Shrine', 1],
  [straight.length, '横直街口', 'Street junction', 2],
  [tour.nearest(-11, -70)[0], '人杰地灵坊', 'Stone arch', 3],
  [tour.nearest(...water.at(0))[0], '龙头河', 'Longtou River', 4],
  [tour.length, '宝善桥', 'Baoshan Bridge', 4]
]
const project = (x, z) => [63 + x * 0.414, 128 + z * 0.414]
const line = (l, col, w) =>
  '<path d="M' +
  l.nodes.map(([x, z]) => project(x, z).join(' ')).join('L') +
  '" fill="none" stroke="' +
  col +
  '" stroke-width="' +
  w +
  '"/>'
export const map = {
  project,
  features:
    '<path d="M0 0H82L34 90L19 160H0ZM160 160Q200 114 260 160" fill="#708756"/>' +
    line(cross, '#b1aca0', 3) +
    line(west, '#b1aca0', 3) +
    line(water, '#85bdd0', 5) +
    '<path d="M15 145h41" stroke="#fff"/><text x="17" y="140" fill="#fff" font-size="10">100 m</text><text x="266" y="24" fill="#fff">N ↑</text>'
}
export const routeDuration = tour.duration,
  routeHeight = () => 3.34
export const route = tour.nodes.map(([x, z, d]) => [d / tour.length, x, z])
export const routeSections = stops.map(([m, , , i]) => [m / tour.length, i])
export const lights = `
 float street=1.-smoothstep(5.,17.,abs(P.z));
 float warm=max(street,1.-smoothstep(4.,17.,abs(P.z+P.x*.79+60.)))*exp(-abs(P.y-4.)*.30);
 c+=lamps*base*vec3(1.,.62,.31)*(.19+.66*warm)*(.6+.4*noise(P.xz*.25));
 #ifdef GLOW
 c=mix(c,base*vec3(1.35,1.22,1.05)+vec3(.25,.12,.025),lamps);
 #endif
`
