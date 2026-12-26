import { streetX } from './streets.js'
import * as T from 'three'
import { makeWorld } from '../../../shared/render.js'
import { V, clamp } from '../../../shared/math.js'
import { lighting, lights } from './lighting.js'
import { district } from './district.js'
import { buildBridge, buildBoat } from './landmarks.js'

import { views, path, progress } from './views.js'
export async function engine(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.065, 18000)
  const world = await makeWorld(renderer, scene, { canal: true, lighting, lights })
  const bridge = world.prep(buildBridge()),
    vessel = world.prep(buildBoat())
  vessel.traverse((o) => o.layers.disable(1))
  scene.add(bridge, vessel)
  const glints = district(scene, world)
  const focus = V()
  let mobile = false
  function size() {
    let w = innerWidth,
      h = innerHeight
    mobile = w / h < 0.82
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2560000 / (w * h))))
    renderer.setSize(w, h, false)
    glints.material.uniforms.scale.value = canvas.height
    camera.aspect = w / h
    camera.fov = clamp((2 * Math.atan(0.363 * Math.max(1, 1.61 / camera.aspect)) * 180) / Math.PI, 39.9, 80)
    camera.updateProjectionMatrix()
  }
  function preset(i) {
    const [, eye, target] = views[i]
    camera.position.fromArray(eye)
    focus.fromArray(target)
    if (mobile && i === 0) {
      camera.position.set(-4.3, 5.1, 40)
      focus.set(0, 3.85, 0)
    }
  }
  function draw(t, ride = null, walk = false) {
    const z = ride == null || walk ? ((169 + t * 0.59) % 320) - 160 : progress(ride)
    const p = path(z),
      dir = V(Math.sin(p.yaw), 0, Math.cos(p.yaw))
    vessel.position.set(p.x, 0.038 * Math.sin(1.58 * t), p.z)
    vessel.rotation.set(0, p.yaw, 0.008 * Math.sin(1.18 * t), 'YXZ')
    const u = world.uniforms
    u.wakes.value[0].set(p.x - dir.x * 5.5, z - dir.z * 5.5)
    u.bows.value[0].set(dir.x, dir.z)
    if (walk && ride != null) {
      const step = 54 - (107 * ride) / 36
      camera.position.set(streetX(step), 3.14 + 0.018 * Math.sin(ride * 9), step)
      focus.set(streetX(step - 14), 3.65, step - 14)
    } else if (ride != null) {
      camera.position.copy(vessel.position).addScaledVector(dir, 4.1)
      camera.position.y += 2.01
      focus.copy(camera.position).addScaledVector(dir, 22)
      focus.y += 0.84 + 1.03 * Math.exp(-((z + 14) ** 2) / 155)
    }
    camera.lookAt(focus)
    camera.updateMatrixWorld(true)
    world.draw(camera, focus, camera.position.distanceTo(focus), t)
  }
  // Test the nearest opaque object so the bridge cannot be selected behind a roof.
  function hit(x, y) {
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera)
    let o = ray.intersectObjects(scene.children.filter((o) => o.isMesh || o.isGroup))[0]?.object
    while (o) {
      if (o === bridge) return true
      o = o.parent
    }
    return false
  }
  size()
  preset(0)
  world.mode(2)
  return { camera, focus, world, draw, size, preset, hit, renderer, bridge, vessel }
}
