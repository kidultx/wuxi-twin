import * as T from 'three'
import { makeWorld } from '../../../shared/render.js'
import config from './config.js'
import { sampleRoute } from './route.js'
import { lighting, lights } from './lighting.js'
import { terrain, garden, Y } from './ground.js'
import { pagoda } from './carpentry.js'
import { town } from './town.js'
import { petals } from './flowers.js'
import { lake } from './lake.js'

export async function createScene({ renderer, scene, camera, target }) {
  const world = await makeWorld(renderer, scene, { lighting, lights, canal: true })
  world.uniforms.hazeDensity.value = 0.062
  world.uniforms.ripple.value = 0.68
  terrain(world)
  const tower = world.prep(pagoda())
  tower.position.y = Y + 0.036
  scene.add(tower)
  const plots = town(scene, world)
  garden(world, plots)
  petals(scene, world)
  const show = lake(scene, world)
  return {
    light: (i) => world.mode(i),
    constrain(view) {
      const eye = camera.position
      if (view === 2) return
      let limit = 1.95
      for (let [x, z, w, d] of plots) {
        if (Math.abs(x - eye.x) > w + 5 || Math.abs(z - eye.z) > d + 5) continue
        const outside = Math.max(0, Math.abs(x - eye.x) - w, Math.abs(z - eye.z) - d)
        limit = Math.max(limit, 11.7 - 2.13 * outside)
      }
      if (view === 0 || view === 4) {
        const a = T.MathUtils.smoothstep(Math.abs(eye.x), 3.15, 9.8)
        const b = T.MathUtils.smoothstep(Math.hypot(eye.x, eye.z), 11.3, 18.2)
        limit = Math.max(limit, 2.1 + 9.4 * b * (eye.z < 0 ? 1 : a))
      }
      eye.y = Math.max(eye.y, limit)
    },
    ride(p) {
      sampleRoute(p, camera.position, target)
    },
    draw({ time, progress }) {
      const t = progress === null ? time : progress * config.route.duration - 14
      show(t)
      world.draw(camera, target, camera.position.distanceTo(target), t)
    }
  }
}
