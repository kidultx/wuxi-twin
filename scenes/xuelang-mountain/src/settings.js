import { CatmullRomCurve3, Vector3 } from 'three'
import { walkLine } from '../../../shared/walk-line.js'
import { detailViews } from './detail-views.js'
import { terrainY } from './terrain.js'
const eye = (x, z, h = 2.2) => [x, terrainY(x, z) + h, z]
const look = (x, z, h = 0) => [x, terrainY(x, z) + h, z]
// East (+X) and south (+Z) metres from the mapped peak locality.
// Views and scenic journey are model presets, not measured camera positions.
export const views = [
  {
    name: '御茶楼',
    nameEn: 'Tea Pavilion',
    note: '山顶御茶楼，五层宽展的木构楼阁与连绵山岭。',
    noteEn: 'A five-storey timber pavilion looking over the wooded hills.',
    eye: [4, 158, 36],
    target: look(-35, -25, 11),
    aerial: true,
    pin: [-48, -43]
  },
  {
    name: '薰衣草花海',
    nameEn: 'Lavender fields',
    note: '东麓紫色花带、田间小径与缓坡林海。',
    noteEn: 'Purple flower rows and paths at the eastern foothill.',
    eye: eye(565, 102, 2.55),
    target: look(553, 65, 2.35),
    pin: [555, 65]
  },
  {
    name: '横山寺',
    nameEn: 'Hengshan Temple',
    note: '山脚黄墙黛瓦寺院与石阶，掩映于山林。',
    noteEn: 'Ochre temple walls, grey tiled roofs and stone steps against the wooded hill.',
    eye: eye(446, -45, 4.4),
    target: look(440, -81, 4.3),
    pin: [440, -100]
  },
  {
    name: '雪浪贡茶园',
    nameEn: 'Imperial tribute tea garden',
    note: '依山就势的深绿茶垄，一行行沿坡展开。',
    noteEn: 'Rows of dark green tea bushes follow the contours of the hillside.',
    eye: eye(139, 146, 24),
    target: look(81, 110, 2.0),
    pin: [126, 111]
  },
  {
    name: '蒋子书院',
    nameEn: 'Jiangzi Academy',
    note: '白墙灰瓦的书院院落与林间蒋子阁。',
    noteEn: 'A whitewashed academy courtyard and a wooden tower set among trees.',
    eye: [-91, 114.4, 123],
    target: look(-74, 103, 4),
    pin: [-80, 110]
  },
  {
    name: '天空之境',
    nameEn: 'Mirror of the sky',
    note: '山顶镜面水池，远处城市与太湖山水相接。',
    noteEn: 'The summit reflecting pool frames the surrounding mountain-and-lake scenery.',
    eye: [47, 134, 29.8],
    target: [-32, 135, -23],
    pin: [32, 20]
  },
  {
    name: '雪浪山鸟瞰',
    nameEn: 'Mountain aerial',
    note: '从东麓上空看花田、寺院、贡茶园与雪浪山真实高程轮廓。',
    noteEn: 'View fields, temple, tea garden and DEM-derived mountain contours from above.',
    eye: [950, 554, 472],
    target: [311, 58, 14],
    aerial: true,
    pin: [160, -150]
  },
  {
    name: '太湖远眺',
    nameEn: 'Taihu panorama',
    note: '由山脊上空向西眺望太湖，湖岸线与连绵丘陵相接。',
    noteEn: 'Look west from above the ridge toward Taihu and its surrounding hills.',
    eye: [-2560, 865, 600],
    target: [-3620, 0, -1730],
    aerial: true,
    pin: [-110, 260]
  }
]
export const routeDuration = 82
// A compressed sightseeing flight, raised above terrain, with no claim of a walking trail.
export const route = [
  [0, 610, 144, 11],
  [0.1, 566, 82, 13],
  [0.17, 464, -40, 32],
  [0.26, 385, -45, 39],
  [0.38, 210, 116, 38],
  [0.47, 132, 170, 24],
  [0.56, -74, 160, 42],
  [0.64, -127, 77, 43],
  [0.74, -92, 11, 45],
  [0.82, -29, 34, 38],
  [0.89, 16, 51, 27],
  [0.96, 46, 44, 18],
  [1, 46, 30, 5]
]
export const paths = [
  [
    [690, 68],
    [618, 68],
    [570, 68],
    [510, 68],
    [478, 54],
    [457, 20],
    [440, -25],
    [440, -48]
  ],
  [
    [470, -30],
    [385, -15],
    [330, 38],
    [275, 100],
    [225, 153],
    [180, 186],
    [121, 184],
    [121, 115],
    [121, 51],
    [78, 33],
    [65, -10],
    [7, -50],
    [-55, -55]
  ],
  [
    [121, 184],
    [68, 208],
    [6, 192],
    [-48, 178],
    [-80, 160],
    [-80, 142]
  ],
  [
    [-80, 160],
    [-135, 110],
    [-154, 56],
    [-133, 10],
    [-102, -28],
    [-66, -49]
  ],
  [
    [7, -50],
    [30, -43],
    [57, -18],
    [59, 20],
    [56, 45],
    [32, 46],
    [-3, 46],
    [-25, 32],
    [-35, 12]
  ]
]
export const sceneId = 'xuelang-mountain',
  bearing = 180,
  previewWidth = 1200
export const subtitle = '花海茶山 · 146 m'
export const intro =
  '从东麓薰衣草花田掠过横山寺，沿茶垄飞向蒋子书院，再登主峰，近看御茶楼与天空之境。全程为 82 秒模拟飞行。'
export const labels = {
  [subtitle]: 'Lavender & tea · 146 m',
  [intro]:
    'An 82-second scenic flight from the lavender fields past Hengshan Temple, the tea garden and Jiangzi Academy to the Tea Pavilion and summit reflecting pool.',
  雪浪山三维场景: 'Xuelang Mountain in 3D'
}
export const notes = [
  [-29, 135, -14.6],
  [560, terrainY(560, 85) + 0.65, 85],
  [444, 26.7, -72.7],
  [83, terrainY(83, 115) + 1, 115],
  [-76.9, 112.6, 104.6],
  [38, 130.79, 19]
].map((at, i) => {
  const d = detailViews[i]
  return { ...d, at, views: [i], side: i === 4 ? -1 : 1, text: d.note, translation: d.noteEn }
})

// Distance along the plan of a smooth flight, with the clearance supplied
// separately at each waypoint. Keep the camera above both trees and terraces.
const spline = new CatmullRomCurve3(route.map(([, x, z, h]) => new Vector3(x, terrainY(x, z) + h, z)))
const samples = spline.getPoints((route.length - 1) * 32)
const line = walkLine(samples.map((p) => [p.x, p.z]))
const heights = samples.map((p, i) =>
  Math.max(p.y, terrainY(p.x, p.z) + (i < 10 * 32 ? 18 : i < 11 * 32 ? 13 : 4))
)
function eyeAt(s) {
  const [x, z] = line.at(s)
  const j = Math.max(
    1,
    line.nodes.findIndex((n) => n[2] >= Math.min(s, line.length))
  )
  const a = line.nodes[j - 1][2],
    b = line.nodes[j][2]
  const t = Math.min(1, Math.max(0, (s - a) / (b - a)))
  return [x, heights[j - 1] + (heights[j] - heights[j - 1]) * t, z]
}
export const stops = [0, 2, 4, 6, 8, 12].map((k, i) => {
  const index = [1, 2, 3, 4, 0, 5][i],
    v = views[index]
  return [line.nodes[k * 32][2], v.name, v.nameEn, index]
})
export const routeSections = stops.map(([s, , , i]) => [s / line.length, i])
// Pan the gaze between the gardens and buildings as the flight passes
// beside them. Interpolate unit directions so distant stops cannot pull
// the camera abruptly away from a nearby landmark.
const shots = [
  [0, 554, 18, 65],
  [5, 500, 21, 14],
  [13, 440, 30, -84],
  [19, 440, 29, -92],
  [24, 352, 83, -117],
  [29, 200, 110, 17],
  [35, 144, 114, 124],
  [44, 62, 123, 99],
  [50, -25, 132, 45],
  [55, -80, 114, 108],
  [62, -79, 114, 108],
  [67, -35, 139, -25],
  [77, -35, 141, -25],
  [80, 17, 132, 9],
  [82, -31, 136, -23]
]
function gaze(s) {
  const p = new Vector3(...eyeAt(s)),
    t = (s / line.length) * routeDuration
  const j = Math.max(
    1,
    shots.findIndex(([time]) => time >= t)
  )
  const a = shots[j - 1],
    b = shots[j],
    u = (t - a[0]) / (b[0] - a[0])
  const dir = (shot) => new Vector3(...shot.slice(1)).sub(p).normalize()
  return dir(a)
    .lerp(dir(b), u * u * (3 - 2 * u))
    .normalize()
    .multiplyScalar(20)
    .add(p)
    .toArray()
}
export const tour = {
  ...line,
  speeds: [1, 2, 4, 8],
  pace: line.length / routeDuration,
  duration: routeDuration,
  eye: eyeAt,
  focus: gaze,
  readout: (s) => '△ ' + Math.round(eyeAt(s)[1] + 4) + ' m'
}

const project = (x, z) => [108 + x * 0.243, 81 + z * 0.243]
const svgLine = (points) => 'M' + points.map(([x, z]) => project(x, z).map(Math.round).join(' ')).join('L')
function relief() {
  const colors = ['#a3ac74', '#859e68', '#618961', '#477658', '#345b48']
  let out = ''
  for (let i = 0; i < colors.length; i++) {
    let d = ''
    for (let y = 0; y < 159; y += 3)
      for (let x = 0; x < 300; x += 3) {
        const h = terrainY((x - 108) / 0.243, (y - 81) / 0.243)
        if (Math.min(4, Math.floor(Math.max(0, h) / 30)) === i) d += 'M' + x + ' ' + y + 'h3v3h-3Z'
      }
    out += '<path d="' + d + '" fill="' + colors[i] + '"/>'
  }
  return out
}
export const map = {
  project,
  viewPins: true,
  features:
    relief() +
    '<path d="M217 76h58v44h-58Z" fill="#a58bc4"/><path d="M112 92h52v37h-52Z" fill="#8fb75e"/>' +
    paths
      .map((p) => '<path d="' + svgLine(p) + '" fill="none" stroke="#e6e5c9" stroke-width="1"/>')
      .join('') +
    '<path d="M16 144h48.6" stroke="white"/><text x="19" y="140" fill="white" font-size="10">200 m</text><text x="267" y="24" fill="white">N ↑</text>'
}
export const lights = `
 float summit=max(exp(-length((P.xz-vec2(-35.,-25.))*.034)),exp(-length((P.xz-vec2(32.,20.))*.049)));
 float temple=exp(-length((P.xz-vec2(440.,-100.))*.031));
 float academy=exp(-length((P.xz-vec2(-80.,110.))*.043));
 c+=lamps*base*vec3(1.,.69,.40)*(.05+.8*max(max(summit,temple),academy));
 #if defined(TEA) || defined(FLOWERS)
 // Break up smooth crop mounds with leaf and bloom sized patches.
 vec2 bed=P.xz+P.y*vec2(.82,.51);
 float bud=fbm(bed*13.);
 float cluster=fbm(bed*2.6);
 float leafTip=noise(bed*56.);
 c*=.60+.41*bud+.29*cluster+.12*leafTip;
 #ifdef TEA
   c*=mix(vec3(.78,.82,.92),vec3(1.1,1.07,1.),smoothstep(.24,.73,bud));
   c+=keyTint*vec3(.12,.13,.04)*smoothstep(.53,.82,bud)*vis;
 #else
   c=mix(c,vec3(.49,.33,.71)*lit,.16);
   c+=vec3(.16,.13,.18)*keyTint*smoothstep(.61,.84,bud)*vis;
 #endif
 #endif
 #ifdef GLOW
 c=mix(c,base*vec3(1.2,.8,.45)+vec3(.60,.32,.08),lamps);
 #endif
`
