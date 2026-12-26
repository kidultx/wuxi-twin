import * as T from 'three'
import { V, clamp } from '../math.js'

const deg = Math.PI / 180
const cameraLimits = [0.035, Math.PI - 0.035]

// Used by the interactive viewer and by the offline capture tool. The stage owns
// the camera and projection. Each scene is responsible for the actual draw pass.
export async function createStage(canvas, createScene, config) {
  const settings = { antialias: true, powerPreference: 'high-performance' }
  const context = canvas.getContext('webgl2', settings)
  if (!context) throw new Error('WebGL 2 unavailable')
  const renderer = new T.WebGLRenderer({ canvas, context, ...settings })
  const camera = new T.PerspectiveCamera(42, 1, config.near ?? 0.055, config.far ?? 20000)
  const scene = new T.Scene()
  const target = V()
  let width,
    height,
    mobile,
    mode = -1
  let stage

  function resize(w = innerWidth, h = innerHeight, dpr = devicePixelRatio) {
    width = w
    height = Math.max(h, 1)
    camera.aspect = width / height
    mobile = camera.aspect < 0.82
    renderer.setPixelRatio(Math.min(dpr, 2, Math.sqrt(3000000 / (width * height))))
    renderer.setSize(w, h, false)
    stage?.resize?.({ width, height, mobile })
  }
  function fieldOfView(index, ride = false) {
    const p = ride ? config.route : config.views[index]
    if (mobile && p.mobileFov) return p.mobileFov
    const fov = p.fov ?? (ride ? 52 : 42)
    return Math.min(82, (2 * Math.atan(Math.tan((fov * deg) / 2) * Math.max(1, 1.5 / camera.aspect))) / deg)
  }
  function pose(index) {
    const view = config.views[index]
    return {
      eye: V().fromArray((mobile && view.mobileEye) || view.eye),
      aim: V().fromArray((mobile && view.mobileTarget) || view.target),
      fov: fieldOfView(index)
    }
  }
  function preset(index) {
    // Each offscreen capture needs a fresh shadow map at its own target.
    // Otherwise it can inherit the previous view's light-space projection.
    mode = -1
    const { eye, aim, fov } = pose(index)
    camera.position.copy(eye)
    target.copy(aim)
    camera.fov = fov
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
  }
  function draw({
    time = config.startTime ?? 0,
    progress = null,
    view = 0,
    mode: light = config.initial ?? 0,
    yaw = 0,
    pitch = 0
  }) {
    if (mode !== light) {
      mode = light
      stage.light?.(mode)
    }
    if (progress !== null) {
      camera.fov = fieldOfView(view, true)
      stage.ride(progress, time)
      if (yaw || pitch) {
        const direction = new T.Spherical().setFromVector3(target.clone().sub(camera.position))
        direction.theta += yaw
        direction.phi = clamp(direction.phi + pitch, ...cameraLimits)
        target.setFromSpherical(direction).add(camera.position)
      }
    }
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    stage.draw({ time, progress, view, mode })
  }
  resize()
  preset(0)
  stage = await createScene({ scene, renderer, camera, target })
  if (typeof stage?.draw !== 'function' || typeof stage.ride !== 'function')
    throw new Error('Missing scene draw or ride')
  stage.resize?.({ width, height, mobile })
  return {
    canvas,
    scene,
    camera,
    target,
    renderer,
    resize,
    pose,
    preset,
    fieldOfView,
    draw,
    constrain: stage.constrain?.bind(stage)
  }
}
