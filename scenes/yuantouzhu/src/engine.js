import { lights } from './lighting.js'
import { details } from './life.js'
import * as T from 'three'
import { V, PI, cos, sin, min, max, clamp, smooth, abs, hypot } from './math.js'
import { initGround, terrain, ground } from './terrain.js'
import { makeWorld } from '../../../shared/render.js'
import { buildGarden } from './garden.js'
import { plant } from './nature.js'
export async function engine(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.14, 19900)
  const [world] = await Promise.all([makeWorld(renderer, scene, { lights }), initGround()])
  terrain(world)
  const animate = buildGarden(world, scene)
  plant(world)
  const life = details(world, scene)
  function size(w = innerWidth, h = innerHeight, dpr = devicePixelRatio) {
    renderer.setPixelRatio(min(dpr, 2, Math.sqrt(3300000 / (w * h))))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = clamp(
      (2 * Math.atan(Math.tan((19 * PI) / 180) * max(1, 1.38 / camera.aspect)) * 180) / PI,
      38,
      79
    )
    camera.updateProjectionMatrix()
  }
  size()
  function render([x, y, z, angle, elev, r], time = 0) {
    const target = V(x, y, z),
      a = (angle * PI) / 180
    // Lift the camera over the two flowered embankments when looking down
    // the length of the bridge. A side view stays at the chosen water angle.
    const lift =
      (1 - smooth(4, 13, hypot(x + 780.25, z + 950.6))) *
      smooth(0.59, 0.97, abs(cos(a + 0.214))) *
      smooth(8, 21, r)
    const e = (max(elev, 34 * lift) * PI) / 180
    camera.position.copy(target).add(V(sin(a) * cos(e), sin(e), cos(a) * cos(e)).multiplyScalar(r))
    camera.position.y = max(camera.position.y, 1.3, ground(camera.position.x, camera.position.z) + 1.72)
    camera.near = clamp(r * 0.002, 0.096, 3)
    camera.updateProjectionMatrix()
    camera.lookAt(target)
    camera.updateMatrixWorld(true)
    animate(time)
    life.update(time, (canvas.height * 38) / camera.fov)
    world.draw(camera, target, r, time)
  }
  return { size, render, camera, world, renderer, life, animate }
}
