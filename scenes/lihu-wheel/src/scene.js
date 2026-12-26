import { excursions } from './boats.js'
import { makePier } from './pier.js'
import { makeWorld } from '../../../shared/render.js'
import { sin, cos, TAU, smooth } from '../../../shared/math.js'
import { wheelModel, worldPos, CABIN_DROP, HUB, R } from './wheel.js'
import { lighting, lights, luminous } from './light.js'
import { makeLake } from './lake.js'

export async function createScene({ renderer, scene, camera, target }) {
  const world = await makeWorld(renderer, scene, { lights, lighting })
  world.uniforms.ripple.value = 0.69
  const wheel = wheelModel(world)
  scene.add(wheel.root)
  const bulbs = luminous(world, scene, wheel.rotor)
  const traffic = makeLake(world, bulbs, scene)
  makePier(world, bulbs)
  world.uniforms.hazeDensity.value = -0.057
  bulbs.add()
  const navigate = excursions(world, scene)
  let shadowAngle = Infinity
  return {
    draw({ time, progress }) {
      navigate(time)
      traffic(time)
      const angle = (progress === null ? time / 240 : progress) * TAU
      wheel.spin(angle)
      // Moving gondolas land on different shadow texels even when the user
      // holds the camera still. Limit shadow passes to meaningful motion.
      const moved = Math.abs(angle - shadowAngle) > (progress === null ? 0.0022 : 0.0064)
      if (moved) shadowAngle = angle
      world.draw(camera, target, camera.position.distanceTo(target), time, moved)
    },
    light(i) {
      world.mode(i)
    },
    ride(progress) {
      const a = progress * TAU
      const lift = 0.5 - 0.5 * cos(a)
      const yaw =
        0.47 * cos(a) * (1 - lift) +
        (sin(a) > 0 ? 1.344 : 1.183) * sin(a) ** 3 +
        0.147 * (smooth(0.12, 0.22, progress) - smooth(0.29, 0.4, progress))
      const dip =
        0.055 + 0.182 * lift + 0.131 * smooth(0.64, 0.78, progress) * (1 - smooth(0.81, 0.94, progress))
      camera.position.copy(
        worldPos(R * sin(a) + 0.253 * sin(yaw), HUB - R * cos(a) - CABIN_DROP, 0.247 * cos(yaw))
      )
      target.copy(worldPos(60 * sin(yaw), -60 * dip, 60 * cos(yaw))).add(camera.position)
    }
  }
}
