import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import info from './scene.json'
import fallback from './example.svg'
document.querySelector('h1').textContent = document.title = info.name
const canvas = document.querySelector('canvas')
if (!canvas.getContext('webgl2', { antialias: true })) {
  canvas.hidden = true
  const img = document.querySelector('img')
  img.src = fallback
  img.hidden = false
} else {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 140)
  camera.position.set(7, 5, 9)
  scene.background = new T.Color(0xe8efdf)
  const controls = new OrbitControls(camera, canvas)
  controls.target.y = 2
  controls.minDistance = 5
  controls.maxDistance = 18
  controls.update()
  const sun = new T.DirectionalLight(0xffedd2, 2.45)
  sun.position.set(6, 8, 1)
  scene.add(sun, new T.HemisphereLight(0xfffbee, 0xd7e4ce, 1.34))
  function model(geometry, color, x, y, z) {
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }))
    mesh.position.set(x, y, z)
    scene.add(mesh)
    return mesh
  }
  model(new T.BoxGeometry(5, 0.3, 5), 0xa49b89, 0, 0.15, 0)
  for (let x of [-1.57, 1.57])
    for (let z of [-1.57, 1.57]) model(new T.CylinderGeometry(0.14, 0.16, 2.7, 16), 0x995336, x, 1.65, z)
  model(new T.ConeGeometry(3.85, 1.9, 4), 0x254e47, 0, 3.87, 0).rotation.y = Math.PI / 4
  const draw = () => renderer.render(scene, camera)
  controls.addEventListener('change', draw)
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.fov = T.MathUtils.radToDeg(
      2 * Math.atan(Math.tan(T.MathUtils.degToRad(21)) / Math.min(1, camera.aspect))
    )
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(innerWidth, innerHeight, false)
    draw()
  }
  addEventListener('resize', resize)
  resize()
}
