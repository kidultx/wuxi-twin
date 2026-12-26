import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { zipSync, unzipSync, strToU8 } from 'three/addons/libs/fflate.module.js'
import assert from 'node:assert/strict'
import { root, read, discover } from './scenes.mjs'
import { checkModels } from './verify-models.mjs'

process.chdir(root)
const scenes = discover()
const { version } = JSON.parse(read('package.json'))
const out = 'release'
mkdirSync(out, { recursive: true })
const hashes = []
const archive = (name, folder, files) => {
  const entries = {}
  for (const [path, data] of Object.entries(files)) {
    assert(!path.startsWith('/') && !path.split('/').includes('..'), path)
    entries[folder + '/' + path] = typeof data === 'string' ? strToU8(data) : data
  }
  const bytes = zipSync(entries, { level: 6, mtime: new Date(2026, 0, 1) })
  const decoded = unzipSync(bytes)
  assert.equal(Object.keys(entries).length, Object.keys(decoded).length)
  for (const [path, data] of Object.entries(entries)) assert(Buffer.from(decoded[path]).equals(data), path)
  const file = 'wuxi-twin-' + name + '.zip'
  const target = join(out, file)
  writeFileSync(target + '.tmp', bytes)
  renameSync(target + '.tmp', target)
  hashes.push(createHash('sha256').update(bytes).digest('hex') + '  ' + file)
  console.log(
    file,
    (bytes.byteLength / 1048576).toFixed(2),
    'MiB',
    Object.keys(entries).length,
    'verified files'
  )
}
const sourceFiles = {}
if (existsSync('.git')) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
  assert.equal(resolve(git('rev-parse', '--show-toplevel').trim()), resolve(root))
  // Package the tracked source tree as it currently appears on disk. Never
  // archive local credentials, build products, dependency folders or Git history.
  for (const name of git('ls-files', '-z').split('\0').filter(Boolean).sort()) {
    assert(!/(^|\/)(node_modules|dist|release|\.git|\.DS_Store|\.env[^/]*)(\/|$)/.test(name), name)
    sourceFiles[name] = readFileSync(name)
  }
  for (const { id } of scenes)
    assert(sourceFiles['scenes/' + id + '/scene.json'], 'Track the files for ' + id + ' before release')
  archive('source', 'wuxi-twin', sourceFiles)
} else {
  console.log('No project Git index. Creating the offline and model packages only.')
}

const credits = read('docs/ATTRIBUTION.md').replace(/\[([^\]]+)\]\((?!https?:)[^)]+\)/g, '$1')
const common = { LICENSE: read('LICENSE'), 'CREDITS.md': credits }
const offline = { ...common, 'index.html': readFileSync('dist/index.html') }
for (const { id } of scenes) {
  const file = 'scenes/' + id + '/index.html'
  offline[file] = readFileSync('dist/' + file)
}
offline['打开方式.txt'] =
  [
    '无锡漫游 · ' + version,
    '',
    '请先完整解压，再用浏览器打开 index.html。无需安装程序或登录。',
    '单击地标，选择「进入三维景区」。左上角可以返回总图，也可以点下箭头直接换景。',
    '在总图选中景区后，点「进入三维景区」右侧的下载按钮，即可保存独立网页。',
    '',
    ...scenes.map((s, i) => i + 1 + '. ' + s.name + '　' + s.features.join('、')),
    '',
    '在寄畅园、蠡湖摩天轮和拈花湾，按 M 查看视点定位，按 Esc 退出漫游。',
    '建议使用支持 WebGL 2 的现代浏览器。未启用三维加速时可浏览静态视点。',
    '',
    '场景及运行状态为近似模拟，仅供游览展示。许可和署名见 LICENSE 和 CREDITS.md。',
    'data 目录随附 © OpenStreetMap contributors 的派生数据库，适用 ODbL 1.0。'
  ].join('\n') + '\n'
// Keep the geographic databases reusable even when only the offline tour is distributed.
for (const path of [
  'portal/geo/map.json',
  'scenes/yuantouzhu/geo/map.json',
  'scenes/yuantouzhu/assets/coast.bin',
  'scenes/qingmingqiao/assets/bridge.json',
  'scenes/jichang-garden/assets/plan.json',
  'scenes/lihu-wheel/assets/shore.json',
  'scenes/nianhuawan/assets/layout.json'
])
  if (existsSync(path)) offline['data/' + path] = readFileSync(path)
for (const { id } of scenes)
  offline['data/scenes/' + id + '/scene.json'] = readFileSync('scenes/' + id + '/scene.json')
archive('offline', 'wuxi-twin-offline', offline)

const models = { ...common }
const records = await checkModels(scenes)
const modelNames = {
  'cherry-tower': '赏樱楼',
  'changchun-bridge': '长春桥',
  'island-palace': '灵霄宫',
  'luding-tower': '舒天阁',
  hall: '江南厅堂',
  sailboat: '太湖帆船',
  ferry: '太湖游船',
  pavilion: '水榭',
  lingshan: '灵山大佛与莲座',
  'canal-boat': '画舫',
  'qingming-bridge': '清名桥',
  'waterfront-house': '沿河民居',
  'hanbi-pavilion': '涵碧亭',
  'longguang-pagoda': '龙光塔',
  'seven-star-bridge': '七星桥',
  'zhiyu-pavilion': '知鱼槛',
  'star-of-taihu': '太湖之星摩天轮',
  'nianhua-pagoda': '拈花塔'
}
const table = []
for (const record of records) {
  const { id, name, file, size } = record
  const path = id + '/' + file
  models[path] = readFileSync('scenes/' + id + '/models/' + file)
  record.title = modelNames[file.replace(/\.glb$/, '')] || file
  table.push(
    '| ' +
      name +
      ' | [' +
      record.title +
      '](' +
      path +
      ') | ' +
      size.map((v) => v.toFixed(2)).join(' × ') +
      ' |'
  )
}
models['catalog.json'] = JSON.stringify({ version, units: 'm', axis: 'Y-up', records }, null, 2) + '\n'
models['README.md'] = [
  '# 无锡漫游 · 三维模型',
  '',
  '本包提供 ' +
    records.length +
    ' 个独立的 glTF 2.0 二进制模型。导入支持 GLB 的三维软件即可使用。单位为米，Y 轴向上。',
  '',
  '下表记录初始姿态下 X、Y、Z 三轴的包围盒尺寸，仅供核对模型缩放。各模型使用局部原点。',
  '',
  '| 所属景区 | 模型 | 尺寸（米） |',
  '| --- | --- | --- |',
  ...table,
  '',
  '摩天轮自带舱体保持竖直的旋转动画。水景、题字、游人、灯光秀等在网页中绘制。模型为近似重建，未作施工或测量用途的精度校验。',
  '',
  '原创参数模型采用 MIT 许可。详见 LICENSE 和 CREDITS.md。catalog.json 提供尺寸、三角面数和动画信息。',
  ''
].join('\n')
archive('models', 'wuxi-twin-models', models)
writeFileSync(join(out, 'SHA256SUMS'), hashes.join('\n') + '\n')
