import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { discover, scenePath } from './scenes.mjs'
import { checkModels } from './verify-models.mjs'

const compile = !process.argv.includes('--check')
const ids = process.argv.slice(2).filter((s) => !s.startsWith('--'))
const scenes = discover().filter((scene) => !ids.length || ids.includes(scene.id))
if (!scenes.length || ids.some((id) => !scenes.some((s) => s.id === id))) throw Error('Unknown scene ID')
if (compile)
  for (const { id } of scenes) {
    const script = scenePath(id, 'tools/models.mjs')
    const args = existsSync(script)
      ? [script]
      : id === 'lingshan'
        ? ['tools/model.mjs', 'models/lingshan.glb']
        : null
    if (!args) continue
    mkdirSync(scenePath(id, 'models'), { recursive: true })
    execFileSync(process.execPath, args, { cwd: scenePath(id), stdio: 'inherit' })
  }
const records = await checkModels(scenes)
console.log(
  records.length,
  'self-contained GLBs checked in',
  new Set(records.map((entry) => entry.id)).size,
  'scenes'
)
