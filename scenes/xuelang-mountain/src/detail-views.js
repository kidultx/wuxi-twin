import { terrainY } from './terrain.js'
const at = (x, z, h) => [x, terrainY(x, z) + h, z]
// Freely inspect modeled forms and foliage, not real-world navigation.
export const detailViews = {
  0: {
    name: '御茶楼斗拱',
    en: 'Tea pavilion eaves',
    note: '近观层叠的瓦檐、斗拱和木格窗。',
    noteEn: 'Inspect tiled eaves, timber brackets and latticed windows.',
    eye: [-24, 137, -2],
    target: [-35, 135, -14]
  },
  1: {
    name: '花穗近观',
    en: 'Lavender blossoms',
    note: '从田间小径看花穗、茎叶和低矮花垄。',
    noteEn: 'Observe flower spikes, stems and rows from the garden path.',
    eye: at(563, 86, 1.35),
    target: at(556, 69, 1.1)
  },
  2: {
    name: '横山寺山门',
    en: 'Temple gate detail',
    note: '近看三券门洞、匾额和瓦檐细节。',
    noteEn: 'Inspect the three arched openings, plaque and roof tiles.',
    eye: [440, 26.5, -58],
    target: [440, 27.5, -73]
  },
  3: {
    name: '茶树叶芽',
    en: 'Tea leaves',
    note: '走近茶垄，观察分层簇生的茶叶与新芽。',
    noteEn: 'Observe layered tea leaves and new shoots alongside the rows.',
    eye: at(93, 109, 1.55),
    target: at(84, 101, 1.35)
  },
  4: {
    name: '书院木构',
    en: 'Academy timberwork',
    note: '观察木格窗、窗棂和灰黑瓦檐。',
    noteEn: 'Examine the wooden lattice, framing and grey tiled eaves.',
    eye: [-79, 112.6, 113],
    target: [-83.8, 112.4, 104.5]
  },
  5: {
    name: '镜池边缘',
    en: 'Reflecting pool detail',
    note: '近看镜面水池、石材边缘和天空倒影。',
    noteEn: 'Observe the still water, stone edge and reflected sky.',
    eye: [42, 132.4, 28.8],
    target: [-25, 129, -23]
  }
}
