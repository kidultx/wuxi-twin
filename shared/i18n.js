const COMMON = {
  无锡漫游: 'Wuxi Twin',
  太湖: 'Taihu',
  无锡: 'Wuxi',
  无锡全景数字孪生: 'Wuxi panoramic digital twin',
  滨湖区: 'Binhu District',
  梁溪区: 'Liangxi District',
  景区数字孪生地图: 'Digital twin map of Wuxi attractions',
  数字孪生景区: 'Digital twin scene',
  进入: 'Enter ', 选择: 'Select ', 查看: 'View ', 打开: 'Open ', 退出: 'Exit ',
  太湖山水: 'Taihu landscapes', 马山胜境: 'Mashan scenic area',
  晴昼: 'Daylight', 夕照: 'Sunset', 灯夜: 'Lantern night', 模拟游线: 'Simulated route',
  '游线进度': 'Route progress',
  'GitHub 项目源码': 'GitHub source code',
  '地图数据 ©': 'Map data ©',
  '地形来自': 'Terrain from',
  '数据快照 ': 'Data snapshot ',
  '（ODbL 1.0），由 Geofabrik 提供江苏省摘录。': '(ODbL 1.0), Jiangsu extract provided by Geofabrik.',
  '、USGS SRTM / GMTED2010 和 NOAA ETOPO1。题字使用 Ma Shan Zheng 字体（OFL 1.1）。': ', USGS SRTM / GMTED2010, and NOAA ETOPO1. Lettering uses the Ma Shan Zheng font (OFL 1.1).',
  '选择手绘地标，再点「进入三维景区」。按左右方向键切换目的地，点击指北针恢复全图。进入景区后，点「无锡漫游」旁的下箭头可直接换景。首页下载按钮可保存单景离线网页。': 'Choose a hand-drawn landmark and select “Enter 3D scene”. Use the arrow keys to change destinations, or the compass to reset the atlas. Inside a scene, use the arrow beside “Wuxi Twin” to switch attractions. The download button saves a standalone offline scene.',
  '首页采用 WGS 84': 'The atlas uses WGS 84',
  '经纬度，景区按局部米制坐标近似重建。季节、灯光、水面、船位和摩天轮运行均为模拟。地图已概化，仅供游览展示。': 'coordinates. Scenes are approximate reconstructions in local metric coordinates. Seasons, lighting, water, boats, and wheel operation are simulated. The map is generalized for exploration and display.',
  '这是面向游览和开源开发的数字孪生原型。地形、建筑、植被、光照与运行状态为近似模拟，定位数据参考开放地图，仅供游览展示。': 'This digital twin prototype is built for exploration and open-source development. Terrain, buildings, vegetation, lighting, and operating states are approximated. Location data references open maps and is for display only.',
  景区目录: 'Attractions',
  观看介绍视频: 'Watch video tour',
  十景短片: 'Video tour',
  无锡漫游介绍视频: 'Wuxi Twin video tour',
  横屏: 'Landscape',
  竖屏: 'Portrait',
  下载原片: 'Download MP4',
  '暂时无法播放，请检查网络或下载原片。': 'Playback failed. Check your connection or download the MP4.',
  关于无锡漫游: 'About Wuxi Twin',
  进入三维景区: 'Enter 3D scene',
  下载单景离线网页: 'Download standalone scene',
  上一个景区: 'Previous attraction',
  下一个景区: 'Next attraction',
  返回无锡漫游总图: 'Back to Wuxi atlas',
  返回无锡总图: 'Back to Wuxi atlas',
  切换景区: 'Switch attraction',
  关闭: 'Close',
  当前: 'Current',
  全屏: 'Fullscreen',
  退出全屏: 'Exit fullscreen',
  放大: 'Zoom in',
  缩小: 'Zoom out',
  还原视角: 'Reset view',
  还原推荐视角: 'Reset recommended view',
  隐藏界面: 'Hide interface',
  显示界面: 'Show interface',
  档案: 'Archive',
  景区档案: 'Scene archive',
  景区档案与操作: 'Scene archive and controls',
  景区档案与操作说明: 'Scene archive and controls',
  景区资料与操作说明: 'Scene information and controls',
  景区地图: 'Scene map',
  查看当前视点: 'View current viewpoint',
  查看视点定位图: 'View location map',
  视点定位: 'Viewpoint location',
  模拟视点定位: 'Simulated viewpoint location',
  推荐视点: 'Recommended viewpoints',
  推荐视角: 'Recommended views',
  预设视点: 'Preset viewpoints',
  景区视点: 'Scene viewpoints',
  场景控制: 'Scene controls',
  场景与信息: 'Scene and information',
  环境与视图: 'Environment and views',
  三维工具: '3D tools',
  控制视角: 'View controls',
  模拟光照: 'Simulated lighting',
  模拟季节: 'Simulated seasons',
  光照时段: 'Lighting period',
  场景图层: 'Scene layers',
  景点标注: 'Landmark labels',
  游船航线: 'Boat route',
  跟随模拟游船: 'Follow simulated boat',
  桥上游人: 'Visitors on bridge',
  场景动画: 'Scene animation',
  地表测距: 'Measure ground distance',
  撤销上一点: 'Undo last point',
  清空: 'Clear',
  退出测距: 'Exit measurement',
  当前视点: 'Current viewpoint',
  模拟游船: 'Simulated boat',
  自动巡游: 'Auto tour',
  暂停巡游: 'Pause tour',
  自动环绕: 'Auto orbit',
  暂停环绕: 'Pause orbit',
  结束游览: 'End tour',
  下船: 'Disembark',
  结束步行: 'End walk',
  结束跟随: 'Stop following',
  退出游览: 'Exit tour',
  乘船穿桥: 'Boat through bridge',
  沿街步行: 'Walk the street',
  沿线漫游: 'Guided route',
  游览方式: 'How to explore',
  关于模型: 'About the model',
  数据与素材来源: 'Data and assets',
  数据来源与许可: 'Data sources and licenses',
  'OpenStreetMap contributors': 'OpenStreetMap contributors',
  亮点: 'Highlights',
  当前设备显示静态预览: 'Static preview on this device',
  三维场景已就绪: '3D scene ready',
  '正在载入三维场景…': 'Loading 3D scene…',
  退出全屏观赏: 'Exit fullscreen',
  朝向正北: 'Point north',
  景点介绍: 'Landmark description',
  关闭景点介绍: 'Close landmark description',
  返回原视角: 'Return to previous view',
  '按模型估算平面距离，忽略树木和建筑': 'Planar distance estimated from the model. Trees and buildings are ignored.',
  语言: 'Language',
  中文: 'Chinese',
  英文: 'English',
  '近似重建 · 模拟运行': 'Approximate reconstruction · Simulated operation',
  '近似重建 · 模拟季相': 'Approximate reconstruction · Simulated seasonal changes',
  '近似重建 · 灯光模拟': 'Approximate reconstruction · Simulated lighting',
  '概念重建 · 程序模拟': 'Concept reconstruction · Procedural simulation',
  四季切换: 'Season switch', 太湖游船: 'Taihu boat ride',
  高度标注: 'Height labels', 环绕观景: 'Orbit views',
  五重塔亮灯: 'Five-story pagoda lights', 花街巡游: 'Flower Street tour', 莲灯喷泉: 'Lotus lantern fountain',
  湖心夜色: 'Night over the lake', 俯瞰蠡湖: 'Lihu panorama',
  借景锡山: 'Xishan borrowed scenery',
  '龙光塔借景': 'Longguang Pagoda borrowed scenery',
  '太湖远眺': 'Taihu panorama',
  '灯夜漫游': 'Lantern night walk'
}

const SCENES = {
  yuantouzhu: {
    鼋头渚: 'Yuantouzhu', 太湖风景区: 'Taihu Scenic Area', 数字孪生: 'Digital twin',
    景区控制: 'Scene controls', 切换季节: 'Switch season', 光照时段: 'Lighting period',
    模拟季节: 'Simulated seasons', 场景图层: 'Scene layers', 标注: 'Labels',
    跟随模拟游船: 'Follow simulated boat', 景点地图: 'Scene map', 当前视点: 'Current viewpoint',
    模拟游船: 'Simulated boat', 游船航线: 'Boat route', 自动巡游: 'Auto tour',
    地表测距: 'Measure ground distance', 清空: 'Clear', 景区资料与操作说明: 'Scene information and controls',
    关闭地图: 'Close map', 关闭说明: 'Close guide', 退出测距: 'Exit measurement',
    恢复当前视角: 'Reset current view', 打开景区地图: 'Open scene map',
    长春桥: 'Changchun Bridge', 樱花谷: 'Cherry Blossom Valley', 赏樱楼: 'Cherry Blossom Tower',
    鼋渚灯塔: 'Yuanzhu Lighthouse', 太湖仙岛: 'Taihu Fairy Island', 灵霄宫: 'Lingxiao Palace',
    鹿顶山: 'Luding Mountain', 舒天阁: 'Shutian Pavilion', 景区鸟瞰: 'Scene aerial view',
    太湖帆影: 'Sails on Taihu', 游船码头: 'Boat pier', 航线跟随: 'Follow route',
    春樱: 'Spring cherry', 夏绿: 'Summer green', 秋色: 'Autumn colors', 冬雪: 'Winter snow',
    晨曦: 'Dawn', 晴昼: 'Daylight', 夕照: 'Sunset', 夜色: 'Night',
    换船: 'Change boat', 返回原视角: 'Return to previous view',
    '无锡鼋头渚': 'Wuxi Yuantouzhu', '景区游览线路': 'Scenic route',
    '半岛西端的岩石探入太湖，形似巨鼋昂首。沿长春桥赏樱，登鹿顶山远眺，也可以跟随湖上的游船，去往太湖仙岛。': 'Rocks at the western tip of the peninsula reach into Taihu like a turtle raising its head. See the cherry blossoms by Changchun Bridge, climb Luding Mountain, or follow a boat to Taihu Fairy Island.',
    '从长春桥下的一弯春水出发，穿过樱花谷，乘游船远望太湖仙岛。': 'Start from the spring water beneath Changchun Bridge, pass through Cherry Blossom Valley, and take a boat toward Taihu Fairy Island.',
    '环顾与缩放': 'Orbit and zoom', '平移视点': 'Pan the view', '景点与航线': 'Landmarks and routes', 快捷键: 'Keyboard shortcuts'
  },
  lingshan: {
    灵山大佛: 'Lingshan Buddha', 全景数字孪生: 'Panoramic digital twin', 景点标注: 'Landmark labels',
    自动环绕: 'Auto orbit', 标注: 'Labels', 测高: 'Measure height', 晨曦: 'Dawn', 晴昼: 'Daylight', 夕照: 'Sunset',
    大佛全景: 'Buddha panorama', 登云仰望: 'Looking up from Dengyun Road', 莲座近观: 'Lotus pedestal close-up',
    瞻仰佛容: 'Buddha face', 灵山鸟瞰: 'Lingshan aerial view', 中轴回望: 'Axis view',
    施无畏印: 'Abhaya mudra', 与愿印: 'Varada mudra', 莲花座: 'Lotus pedestal', 螺发: 'Usnisa curls',
    登云道: 'Dengyun Road', 祥符禅寺: 'Xiangfu Temple', 景区档案与操作说明: 'Scene archive and controls',
    如何游览: 'How to explore', '数据与素材来源': 'Data and assets',
    '当前浏览器无法启用 WebGL 2，已切换为六视图预览。': 'WebGL 2 is unavailable. Six-view preview enabled.',
    '含莲座高': 'Height including lotus', '连基座通高': 'Total height', '落成年份': 'Completed',
    '景区与信息': 'Scene and information',
    '沿登云道拾级而上，近看层叠莲瓣与佛像手印。转到高处，俯瞰灵山中轴。': 'Climb Dengyun Road to see layered lotus petals and the Buddha hand seals up close, then look down over the Lingshan axis from higher ground.'
  },
  qingmingqiao: {
    清名桥: 'Qingming Bridge', 古运河: 'Grand Canal', 南长街: 'Nanchang Street',
    清名桥档案: 'Qingming Bridge archive', 晴昼: 'Daylight', 薄暮: 'Dusk', 灯夜: 'Lantern night',
    乘船穿桥: 'Boat through bridge', 沿街步行: 'Walk the street', 南长街步行: 'Nanchang Street walk',
    模拟游船: 'Simulated boat', 下船: 'Disembark', 结束步行: 'End walk',
    清名桥三维场景预览: 'Qingming Bridge 3D preview', 推荐视角: 'Recommended views',
    桥长: 'Bridge length', 桥宽: 'Bridge width', 桥高: 'Bridge height', 拱跨: 'Arch span',
    '桥上眺望': 'Bridge view', 西岸回望: 'West bank view', 南下塘: 'Nanxiatang', 运河鸟瞰: 'Canal aerial view',
    '明万历年间，秦氏兄弟捐资造桥，各取名字中的一字，合称「清宁桥」。到清道光年间，因避讳改称清名桥。站在桥上向东南望去，能看到伯渎港汇入古运河。': 'During the Wanli era, the Qin brothers funded this bridge and named it Qingning Bridge. It was renamed Qingming Bridge during the Daoguang era. From the bridge, look southeast to see Bodu Harbor joining the Grand Canal.',
    '乘船穿桥从船头看两岸。选「南长街」可沿街步行。': 'Ride through the bridge from the bow. Choose Nanchang Street to walk along the canal.',
    '沿南长街看粉墙黛瓦，待两岸灯笼亮起，从船头望着石拱与倒影缓缓靠近。': 'Follow Nanchang Street past white walls and dark tiles. When the lanterns glow, watch the stone arch and its reflection draw closer from the bow.'
  },
  jichang: {
    寄畅园: 'Jichang Garden', 锦汇漪畔: 'By Jinhui Pond', 惠山古镇: 'Huishan Ancient Town',
    锦汇漪: 'Jinhui Pond', 七星桥: 'Seven Stars Bridge', 知鱼槛: 'Zhiyu Threshold', 郁盘回廊: 'Yupan Corridor',
    先月榭: 'Xianyue Pavilion', 全园俯瞰: 'Garden aerial view', 沿廊观鱼: 'Fish viewing walk',
    晴昼: 'Daylight', 夕照: 'Sunset', 晨雾: 'Morning mist', 始建: 'Founded', 别名: 'Also known as', 主池: 'Main pond',
    秦园: 'Qin Garden', 明代: 'Ming dynasty', '隔着锦汇漪看红枫掩映知鱼槛。': 'Look across Jinhui Pond toward Zhiyu Threshold framed by red maples.',
    '隔着锦汇漪看红枫掩映知鱼槛。过七星桥，沿廊走进画里，找一找远处的龙光塔。': 'Look across Jinhui Pond toward Zhiyu Threshold framed by red maples. Cross Seven Stars Bridge and follow the corridor into a garden painting, with Longguang Pagoda in the distance.'
  },
  lihu: {
    蠡湖摩天轮: 'Star of Taihu', 太湖之星: 'Star of Taihu', 水上光轮: 'Wheel over the water', 湖滨栈道: 'Lakeside boardwalk',
    水上站台: 'Water platform', 云端座舱: 'Cloud cabin', 蠡湖大桥: 'Lihu Bridge', 俯瞰蠡湖: 'Lihu aerial view',
    乘坐一圈: 'Ride one full rotation', 晴昼: 'Daylight', 夕照: 'Sunset', 夜色: 'Night',
    全高: 'Overall height', 轮径: 'Wheel diameter', 座舱: 'Cabins', 单舱: 'Per cabin',
    '115 米': '115 m', '107 米': '107 m', '64 个': '64', '6 人': '6 people',
    '从水上站台登舱，俯瞰蠡湖大桥和对岸的群山。入夜后，沿湖栈道映出彩色的轮廓。': 'Board from the water platform for a view of Lihu Bridge and the hills beyond. After dark, the lakeside boardwalk reflects the wheel in color.'
  },
  nianhuawan: {
    拈花湾: 'Nianhua Bay', 唐风小镇: 'Tang-style town', 拈花塔: 'Nianhua Pagoda', 塔刹金铃: 'Pagoda finial bells',
    香月花街: 'Xiangyue Flower Street', 五灯湖: 'Five Lantern Lake', 花街春色: 'Spring on Flower Street', 小镇全景: 'Town panorama',
    灯下漫游: 'Lantern-lit walk', 暖晴: 'Warm daylight', 薄暮: 'Dusk', 灯夜: 'Lantern night',
    塔型: 'Pagoda form', 主街: 'Main street', 位置: 'Location', 四方五层: 'Five-story square pagoda', 马山: 'Mashan',
    '穿过香月花街，抬头看五重檐逐层亮起。越过瓦顶，五灯湖上的莲灯随水波轻晃。': 'Walk through Xiangyue Flower Street as the five-tier eaves light up one by one. Beyond the roofs, lotus lanterns sway with the water on Five Lantern Lake.'
  },
  'huishan-ancient-town': {
    惠山古镇: 'Huishan Ancient Town', 古镇祠堂: 'Ancient town and ancestral halls', '横街　·　祠堂群': 'Cross Street · Ancestral halls',
    横街入口: 'Cross Street entrance', 祠堂照壁: 'Ancestral hall screen wall', 惠山门: 'Huishan Gate', 龙光塔借景: 'Longguang Pagoda view', 古镇鸟瞰: 'Ancient town aerial view',
    范文正公祠: 'Fan Wenzheng Shrine', 二泉书院: 'Erquan Academy', 祠堂群漫游: 'Ancestral hall walk', 惠山泥人: 'Huishan clay figurines',
    '概念重建 · 程序模拟': 'Concept reconstruction · Procedural simulation',
    '穿过横街与祠堂群，在惠山脚下寻找泥人、茶铺与龙光塔的借景。': 'Walk through Cross Street and the ancestral halls at the foot of Huishan, finding clay figurines, tea houses, and borrowed views of Longguang Pagoda.'
  },
  huishan: {
    惠山: 'Huishan Mountain', 山林泉脉: 'Forests and springs', '二茅峰　·　听松亭': 'Ermao Peak · Listening Pines Pavilion',
    山门: 'Mountain gate', 竹林石阶: 'Bamboo stone steps', 听松亭: 'Listening Pines Pavilion', 二茅峰: 'Ermao Peak', 惠山远眺: 'Huishan panorama',
    山径登高: 'Mountain trail ascent', 城市远眺: 'City panorama',
    '沿石阶登临惠山，经过二茅峰林线与听松亭，俯瞰太湖与无锡城。': 'Climb Huishan by stone steps, pass the Ermao Peak forest line and Listening Pines Pavilion, and look over Taihu and Wuxi.'
  },
  'nanchang-street': {
    南长街: 'Nanchang Street', 古运河夜游: 'Grand Canal night cruise', '古运河　·　灯影水巷': 'Grand Canal · Lantern waterways',
    牌楼入口: 'Paifang entrance', 水巷码头: 'Waterway pier', 清名桥外: 'Beyond Qingming Bridge', 灯影河街: 'Lantern river street', 运河鸟瞰: 'Canal aerial view',
    河街漫步: 'River street walk', 画舫码头: 'Painted-boat pier', 灯影夜游: 'Lantern night cruise',
    '沿南长街穿过灯影与水巷，在清名桥外寻找码头、牌楼和运河两岸的生活。': 'Follow Nanchang Street through lantern-lit waterways, finding piers, paifangs, and everyday life along the Grand Canal beyond Qingming Bridge.'
  },
  'xuelang-mountain': {
    花海茶山: 'Lavender and tea', '花海 · 贡茶 · 太湖': 'Flowers · Tribute tea · Taihu',
    '从东麓薰衣草花田飞越横山寺与雪浪贡茶园，在天空之境看御茶楼倒影，沿山脊远眺太湖。': 'Fly over lavender fields, Hengshan Temple and tea gardens. See the Tea Pavilion reflected in the summit pool and look out over Taihu.',
    雪浪山: 'Xuelang Mountain', 花海茶园: 'Flower fields and tea gardens', '茶园　·　花海观景台': 'Tea gardens · Flower overlook',
    山脚花田: 'Foothill flower fields', 茶园坡道: 'Tea garden slope', 观景台: 'Scenic overlook', 雪浪阁: 'Xuelang Pavilion', 太湖远眺: 'Taihu panorama',
    茶园漫步: 'Tea garden walk', 花海观景台: 'Flower field overlook',
    '在雪浪山的茶园与花田间上坡，登上观景台远望太湖，感受四季花海的色彩。': 'Climb through Xuelang Mountain tea gardens and flower fields to the overlook, with a wide view across Taihu in every season.'
  }
}

function addPairs(target, source) {
  if (!source || typeof source !== 'object') return
  for (const [zh, en] of Object.entries(source)) if (typeof en === 'string') target[zh] = en
}

function collectConfig(target, config) {
  if (!config) return
  const direct = [
    ['subtitle', 'subtitleEn'], ['description', 'descriptionEn'], ['basis', 'basisEn'],
    ['credit', 'creditEn'], ['guide', 'guideEn']
  ]
  for (const [zhKey, enKey] of direct) if (config[zhKey] && config[enKey]) target[config[zhKey]] = config[enKey]
  for (const [key, values] of [['facts', config.factsEn], ['modes', config.modesEn]]) {
    if (!Array.isArray(values) || !Array.isArray(config[key])) continue
    config[key].forEach((pair, i) => { if (values[i]) { if (pair[0] && values[i][0]) target[pair[0]] = values[i][0]; if (pair[1] && values[i][1]) target[pair[1]] = values[i][1] } })
  }
  if (config.route?.name && config.route.nameEn) target[config.route.name] = config.route.nameEn
  if (config.route?.stopsEn && config.route.stops) config.route.stops.forEach((stop, i) => { if (config.route.stopsEn[i]) target[stop[1]] = config.route.stopsEn[i] })
  for (const view of config.views || []) {
    if (view.name && view.nameEn) target[view.name] = view.nameEn
    if (view.note && view.noteEn) target[view.note] = view.noteEn
    if (view.label && view.labelEn) target[view.label] = view.labelEn
  }
}

export function createLanguageToggle({ sceneId = 'portal', info, config, scenes = [], root = document.body } = {}) {
  const dictionary = { ...COMMON, ...(SCENES[sceneId] || {}) }
  if (sceneId === 'portal') for (const values of Object.values(SCENES)) addPairs(dictionary, values)
  for (const scene of scenes) {
    if (scene?.name && scene.en) dictionary[scene.name] = scene.en
    if (scene?.district && scene.districtEn) dictionary[scene.district] = scene.districtEn
    if (scene?.theme && scene.themeEn) dictionary[scene.theme] = scene.themeEn
    if (scene?.intro && scene.introEn) dictionary[scene.intro] = scene.introEn
  }
  if (info?.name && info.en) dictionary[info.name] = info.en
  if (info?.district && info.districtEn) dictionary[info.district] = info.districtEn
  if (info?.theme && info.themeEn) dictionary[info.theme] = info.themeEn
  if (info?.intro && info.introEn) dictionary[info.intro] = info.introEn
  if (info?.status && info.statusEn) dictionary[info.status] = info.statusEn
  if (Array.isArray(info?.features) && Array.isArray(info?.featuresEn)) info.features.forEach((v, i) => { if (info.featuresEn[i]) dictionary[v] = info.featuresEn[i] })
  collectConfig(dictionary, config)
  for (let i = 1; i <= 12; i++) dictionary['亮点 ' + i] = 'Highlight ' + i
  const reverse = Object.fromEntries(Object.entries(dictionary).map(([zh, en]) => [en, zh]))
  let language = localStorage.getItem('wuxi-twin-language') === 'en' ? 'en' : 'zh'
  const textSources = new WeakMap(), attrSources = new WeakMap()
  const button = document.getElementById('language') || (() => {
    const node = document.createElement('button')
    node.id = 'language'
    node.className = 'glass language-toggle'
    node.type = 'button'
    node.dataset.i18nSkip = 'true'
    node.textContent = 'EN'
    const host = document.querySelector('header nav, header .top, .toptools, nav') || document.body
    host.append(node)
    return node
  })()
  button.classList.add('language-toggle')
  button.dataset.i18nSkip = 'true'
  function translateValue(value) {
    if (!value) return value
    const leading = value.match(/^\s*/)[0], trailing = value.match(/\s*$/)[0]
    const core = value.slice(leading.length, value.length - trailing.length)
    const source = reverse[core] || core
    const table = language === 'en' ? dictionary : reverse
    let translated = table[source] || source
    for (const [from, to] of Object.entries(table).sort((a, b) => b[0].length - a[0].length)) {
      if (from && translated.includes(from)) translated = translated.replaceAll(from, to)
    }
    return leading + translated + trailing
  }
  function translateText(node) {
    if (!node?.nodeValue || node.parentElement?.closest('[data-i18n-skip]')) return
    const source = textSources.get(node) || reverse[node.nodeValue.trim()] || node.nodeValue
    textSources.set(node, source)
    const next = translateValue(source)
    if (node.nodeValue !== next) node.nodeValue = next
  }
  function translateAttributes(element) {
    if (!element || element.closest?.('[data-i18n-skip]')) return
    const saved = attrSources.get(element) || {}
    for (const attr of ['title', 'aria-label', 'alt', 'placeholder', 'content']) {
      if (!element.hasAttribute(attr)) continue
      const current = element.getAttribute(attr)
      const previous = saved[attr]
      const source = previous && current === translateValue(previous) ? previous : reverse[current] || current
      saved[attr] = source
      const translated = translateValue(source)
      if (current !== translated) element.setAttribute(attr, translated)
    }
    attrSources.set(element, saved)
  }
  function apply() {
    document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN'
    button.textContent = language === 'en' ? '中' : 'EN'
    button.title = language === 'en' ? '切换到中文' : 'Switch to English'
    button.setAttribute('aria-label', button.title)
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) translateText(walker.currentNode)
    const headWalker = document.createTreeWalker(document.head, NodeFilter.SHOW_TEXT)
    while (headWalker.nextNode()) translateText(headWalker.currentNode)
    for (const element of root.querySelectorAll('*')) translateAttributes(element)
    for (const element of document.head.querySelectorAll('*')) translateAttributes(element)
  }
  button.onclick = () => {
    language = language === 'en' ? 'zh' : 'en'
    localStorage.setItem('wuxi-twin-language', language)
    apply()
  }
  const observer = new MutationObserver((records) => {
    if (language !== 'en') return
    for (const record of records) {
      if (record.type === 'attributes') {
        translateAttributes(record.target)
        continue
      }
      for (const node of record.addedNodes) {
        if (node.nodeType === Node.TEXT_NODE) translateText(node)
        else if (node.nodeType === Node.ELEMENT_NODE) {
          translateText(node.firstChild)
          translateAttributes(node)
          for (const child of node.querySelectorAll('*')) translateAttributes(child)
          const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
          while (walker.nextNode()) translateText(walker.currentNode)
        }
      }
    }
  })
  observer.observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['title', 'aria-label', 'alt', 'placeholder', 'content']
  })
  apply()
  return { get language() { return language }, apply }
}
