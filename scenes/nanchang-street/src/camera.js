import { bearing } from './alignment.js'
import * as T from 'three'
const { clamp, degToRad, radToDeg } = T.MathUtils

// Keep the eye fixed in narrow alleys. Only the aerial view orbits a target.
export function createLook(canvas, invalidate) {
  const camera = new T.PerspectiveCamera(45, 1, 0.08, 18000)
  const target = new T.Vector3()
  const direction = new T.Vector3()
  const pivot = new T.Vector3()
  const pointers = new Map()
  let yaw = 0,
    pitch = 0,
    zoom = 1,
    radius = 0,
    walking = false
  function update() {
    direction.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
    if (radius) camera.position.copy(pivot).addScaledVector(direction, -radius)
    target.copy(camera.position).addScaledVector(direction, radius || 3)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    camera.aspect = innerWidth / innerHeight
    camera.fov = clamp(radToDeg(2 * Math.atan(0.385 * Math.max(1, 1.25 / camera.aspect))), 42, 81)
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    invalidate()
  }
  function pose({ eye, target: focus, aerial, scale = 1 }, ride = false) {
    camera.position.fromArray(eye)
    pivot.fromArray(focus)
    direction.subVectors(pivot, camera.position)
    radius = aerial ? direction.length() : 0
    direction.normalize()
    yaw = Math.atan2(direction.x, -direction.z)
    pitch = Math.asin(direction.y)
    zoom = scale
    walking = ride
    update()
  }
  function snapshot() {
    return { eye: camera.position.toArray(), target: target.toArray(), aerial: !!radius, scale: zoom }
  }
  function magnify(factor) {
    if (walking) return
    zoom = clamp(zoom * factor, 0.78, 3.6)
    update()
  }
  function north() {
    if (!walking) {
      yaw = degToRad(180 - bearing)
      update()
    }
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    magnify(Math.exp(-clamp(e.deltaY, -150, 150) * 0.0018))
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || walking) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, new T.Vector2(e.clientX, e.clientY))
  }
  canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId)
  canvas.onpointermove = (e) => {
    const prev = pointers.get(e.pointerId)
    if (!prev || walking) return
    const p = new T.Vector2(e.clientX, e.clientY)
    if (pointers.size === 2) {
      const other = [...pointers.values()].find((q) => q !== prev)
      magnify(p.distanceTo(other) / Math.max(1, prev.distanceTo(other)))
    } else if (pointers.size === 1) {
      const speed = degToRad(camera.getEffectiveFOV()) / innerHeight
      yaw -= (p.x - prev.x) * speed
      pitch = clamp(pitch + (p.y - prev.y) * speed, radius ? -1.48 : -1.31, radius ? -0.31 : 1.35)
      update()
    }
    prev.copy(p)
  }
  return {
    camera,
    target,
    pose,
    snapshot,
    magnify,
    north,
    resize: update,
    get heading() {
      return yaw
    }
  }
}
