import { walkCurve as curve } from './route.js'
import { makeWorld } from '../../../shared/render.js'
import { V, PI, clamp, smooth } from '../../../shared/math.js'
import { buildCourts } from './garden.js'
import { carp, fall, watchWater } from './pond.js'
import { landscape } from './landscape.js'

const lighting = [
  [[-0.73, 0.89, 0.42], [1.18, 1.036, 0.821], [1, 0.995, 1.077], [0.834, 0.904, 0.95], 1, 0.571, 0],
  [[-0.61, 0.377, -0.68], [1.33, 0.81, 0.379], [1.05, 0.837, 0.843], [1, 0.724, 0.506], 2, 0.625, 0.11],
  [[0.69, 0.438, 0.32], [1.28, 0.92, 0.72], [0.893, 0.979, 1.028], [0.932, 0.936, 0.889], 0, 0.515, 0.01]
]

const surface = `
  #if defined(STONE)
    float patina=fbm(P.xz*2.8+P.y*.79);
    c*=.66+.54*patina+.25*noise(p*13.);
    c*=.66+.34*smoothstep(.025,.4,P.y);
    c=mix(c,c*vec3(.55,.78,.33),.75*smoothstep(.51,.65,patina)*max(n.y,0.));
  #endif
  #if defined(SOLID)
    c+=base*vec3(.17,.117,.08)*(.94-.81*b);
  #endif
  #if defined(SIGN)
    c+=base*vec3(.18,.167,.143)*(.94-.81*b);
  #endif
  if(hazeDensity>.1){
    float mist=smoothstep(5.,46.,d)*(1.-smoothstep(1.,8.,P.y));
    c=mix(c,vec3(.839,.847,.839),mist*.32);
  }
  #if defined(BARK)
    c*=.76+.51*fbm((P.xz+.07*P.y)*34.);
    c=mix(c,c*vec3(.64,1.1,.65),.43*smoothstep(.2,.72,n.y));
  #endif
`

function route(camera, target) {
  const length = curve.getLength()
  return (t) => {
    const u = clamp(t / 0.953)
    const p = curve.getPointAt(u)
    const forward = curve.getPointAt(Math.min(1, u + 3.92 / length))
    const orientation = forward.sub(p)
    if (orientation.lengthSq() < 0.03) orientation.copy(curve.getTangentAt(u))
    orientation.normalize()
    const side = V(-orientation.z, 0, orientation.x)
    const gaze =
      0.77 * Math.exp(-((u - 0.166) ** 2) / 0.0033) -
      0.88 * Math.exp(-((u - 0.343) ** 2) / 0.0032) +
      0.64 * Math.exp(-((u - 0.697) ** 2) / 0.0096)
    const direction = orientation.multiplyScalar(Math.cos(gaze)).addScaledVector(side, Math.sin(gaze))
    camera.position.copy(p)
    camera.position.y = 2.351 + 0.165 * smooth(0.455, 0.548, u) + 0.024 * Math.sin(u * PI * 49)
    target.copy(camera.position).addScaledVector(direction, 5.35)
    target.y += 0.24 - 0.735 * Math.exp(-((u - 0.235) ** 2) / 0.014) - 3.651 * smooth(0.87, 1, t)
  }
}

export async function createScene({ renderer, scene, camera, target }) {
  const world = await makeWorld(renderer, scene, { canal: true, lighting, lights: surface })
  world.uniforms.ripple.value = 0.225
  // Tighten the shared water mesh to the pond. The default kilometres-wide
  // plane loses enough depth precision at grazing angles to cover small fish.
  const surfaceMesh = scene.children.find(
    (o) => o.geometry?.type === 'PlaneGeometry' && o.material?.defines?.CANAL
  )
  if (surfaceMesh) surfaceMesh.scale.setScalar(134 / surfaceMesh.geometry.parameters.width)
  landscape(world)
  buildCourts(scene, world)
  const drop = V(0, 0, -100)
  carp(scene, world, drop)
  fall(scene, world, drop)
  const watch = watchWater(renderer.domElement, camera, drop)
  const ride = route(camera, target)
  return {
    draw(state) {
      watch(state)
      world.draw(camera, target, camera.position.distanceTo(target), state.time)
    },
    ride,
    light(i) {
      world.mode(i)
      world.uniforms.hazeDensity.value = [0.012, 0.031, 0.215][i]
    }
  }
}
