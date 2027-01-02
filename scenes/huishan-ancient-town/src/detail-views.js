import { riverEye } from './streets.js'
// Close inspection poses are deliberately separate from the mapped views and
// tour. These are visual reconstructions, not measurements of the buildings.
export const detailViews = {
  0: {
    name: '牌坊檐下',
    en: 'Archway timberwork',
    note: '近看层叠的梁枋、瓦檐和雕饰。',
    noteEn: 'Inspect the layered beams, tiled eaves and relief ornament.',
    eye: [442.4, 6.15, -1.4],
    target: [435, 7.15, -1.4],
    at: [435, 7.1, 1.25],
    side: -1
  },
  1: {
    name: '祠堂门楣',
    en: 'Shrine entry',
    note: '观察木门、石门墩和门楣装饰。',
    noteEn: 'Look closely at the timber doors, stone bases and lintel.',
    eye: [120, 4.1, 0.65],
    target: [118, 4.25, -4.45],
    at: [120.5, 4.45, -4.5]
  },
  2: {
    name: '山门砖券',
    en: 'Masonry arch',
    note: '近看砖券、石砌门洞与黄色墙面。',
    noteEn: 'Examine the recessed masonry arch and ochre wall.',
    eye: [-76.5, 4.6, 0],
    target: [-87, 4.7, 0],
    at: [-87, 4.7, 2],
    side: -1
  },
  3: {
    name: '石坊雕饰',
    en: 'Stone arch details',
    note: '观察石坊的雕饰、柱脚和灰瓦层次。',
    noteEn: 'See sculpted ornament, column bases and layers of grey tile.',
    eye: [-17.6, 5.1, -70],
    target: [-11, 5.7, -70],
    at: [-11, 5.7, -72],
    side: -1
  },
  4: {
    name: '水街石岸',
    en: 'Canal stonework',
    note: '贴近青石铺装与水面，观察驳岸石块和倒影。',
    noteEn: 'Look closely at the paving, stone embankment and reflections.',
    eye: riverEye(231, 3.25, 7.8),
    target: riverEye(238, 1.2, 3.8),
    at: riverEye(236, 1.45, 5.1)
  },
  5: {
    name: '书院木窗',
    en: 'Academy woodwork',
    note: '近看黑瓦、木门窗和院落入口。',
    noteEn: 'Inspect dark tiles, wood lattice and the courtyard entrance.',
    eye: [-129.8, 4.1, -31],
    target: [-137.5, 4.3, -31],
    at: [-138, 5.1, -34]
  }
}
