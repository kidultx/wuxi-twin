import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'

mkdirSync('scenes/lingshan/models', { recursive: true })
for (const [id, ...args] of [
  ['lingshan', 'tools/model.mjs', 'models/lingshan.glb'],
  ['yuantouzhu', 'tools/models.mjs'],
  ['qingmingqiao', 'tools/models.mjs']
]) {
  execFileSync(process.execPath, args, { cwd: 'scenes/' + id, stdio: 'inherit' })
}
