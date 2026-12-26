import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'

// A broken scene must never remove a working offline atlas. Build everything
// beside the destination first, and restore the last build if a rename fails.
export async function writeDistribution(destination, build) {
  const work = mkdtempSync('.build-')
  const stage = join(work, 'stage')
  const previous = join(work, 'previous')
  mkdirSync(stage)
  try {
    await build(stage)
    if (existsSync(destination)) renameSync(destination, previous)
    try {
      renameSync(stage, destination)
    } catch (e) {
      if (existsSync(previous)) renameSync(previous, destination)
      throw e
    }
    rmSync(previous, { recursive: true, force: true })
  } finally {
    if (!existsSync(previous)) rmSync(work, { recursive: true, force: true })
  }
}
