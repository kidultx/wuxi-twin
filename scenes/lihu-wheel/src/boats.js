import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { V, sin, cos } from '../../../shared/math.js'

const cream = 0xf8efdf,
  blue = 0x237ba6,
  wine = 0xb33229,
  wood = 0x8f4622,
  brass = 0xe2922e
const both = [-1, 1]
const rod = (b, p, q, r, col) => b.tube(p, q, r, r, col, 5)
function vessel(world, sailing = false) {
  const hull = new Batch(),
    lamps = new Batch(),
    group = new T.Group()
  const skin = [
    [-8, 0.26],
    [-6, 1.65],
    [-3, 1.91],
    [2, 1.97],
    [5, 1.71],
    [7, 1.05],
    [8, 0.045]
  ]
  function ring(level, scale) {
    return skin
      .map(([z, x]) => V(x * scale, level + 0.123 * Math.max(0, Math.abs(z) - 5), z))
      .concat(skin.map(([z, x]) => V(-x * scale, level + 0.123 * Math.max(0, Math.abs(z) - 5), z)).reverse())
  }
  const base = ring(-0.49, 0.73),
    middle = ring(0.37, 0.98),
    edge = ring(0.49, 1),
    deck = ring(0.94, 1)
  for (let i = 0; i < base.length; i++) {
    const j = (i + 1) % base.length
    const strip = (a, b, col) => hull.face(a[i], a[j], b[j], b[i], col)
    strip(base, middle, sailing ? cream : 0x3a3331)
    strip(middle, edge, sailing ? blue : brass)
    strip(edge, deck, sailing ? cream : wine)
    hull.face(deck[i], deck[j], V(0, 0.94, 0), null, 0x996139)
    const up = V(0, 0.54, 0)
    rod(hull, deck[i], deck[i].clone().add(up), 0.033, cream)
    rod(lamps, deck[i].clone().add(up), deck[j].clone().add(up), 0.047, 0xffbd4e)
  }
  if (sailing) {
    rod(hull, V(0, 0.96, 0.4), V(0, 16, 0.4), 0.084, 0xc5944a)
    for (const s of both) {
      const z = s < 0 ? -6.1 : 6.74,
        height = s < 0 ? 15.61 : 12.49
      const point = (a, u) =>
        V(
          Math.sin(a * Math.PI) * 1.06 * Math.sin(u * Math.PI) + 0.168 * s,
          2.02 + (height - 2.02) * u,
          0.4 + (z - 0.4) * a * (1 - u)
        )
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < 5; j++) {
          const a = i / 10,
            k = j * 0.2
          hull.face(
            point(k, a),
            point(k + 0.2, a),
            point(k + 0.2, a + 0.1),
            i === 9 ? null : point(k, a + 0.1),
            i === 6 || i === 7 ? (s > 0 ? 0xe8532e : 0xeaab3c) : cream
          )
        }
      rod(hull, V(0, 15.64, 0.4), V(0, 1.19, z), 0.031, 0xb0b9b6)
      rod(hull, V(0, 2, 0.4), V(0, 2, z), 0.069, wood)
    }
    lamps.block(0, 15.9, 0.4, 0.21, 0.21, 0.21, 0, 0xffad32)
  } else {
    hull.block(0, 1, -0.42, 3.16, 0.6, 9.93, 0, 0xb8682e)
    hull.block(0, 1.6, -0.42, 3.11, 1.6, 9.82, 0, 0x385673)
    for (const s of both) {
      for (let i = 0; i < 8; i++) {
        const z = i * 1.24 - 5.13
        hull.block(s * 1.61, 1.44, z, 0.147, 1.93, 0.158, 0, wine)
        if (i < 7) lamps.block(s * 1.584, 2.15, z + 0.62, 0.036, 0.76, 0.839, 0, 0xffb442)
        lamps.block(1.89 * s, 2.82, z, 0.308, 0.48, 0.307, 0, 0xff511c)
      }
      hull.face(
        V(0, 4.23, -6.21),
        V(0, 4.23, 5.41),
        V(s * 2.06, 3.23, 5.41),
        V(s * 2.06, 3.23, -6.21),
        0x30726b
      )
      rod(lamps, V(s * 2.06, 3.23, -6.21), V(s * 2.06, 3.23, 5.41), 0.095, 0xffdd89)
      for (const f of both) {
        const z = -0.4 + 5.81 * f
        hull.face(V(0, 4.23, z), V(s * 2.06, 3.23, z), V(0, 3.23, z), null, wine)
        rod(lamps, V(0, 4.23, z), V(s * 2.06, 3.23, z), 0.061, 0xffc873)
      }
    }
    rod(lamps, V(0, 4.29, -6.21), V(0, 4.29, 5.41), 0.072, 0xffdda3)
  }
  for (const [b, k] of [
    [hull, 'SOLID'],
    [lamps, 'Lamp']
  ])
    group.add(new T.Mesh(b.build(), world.material(k)))
  return group
}

export function excursions(world, scene) {
  const launch = vessel(world),
    sail = vessel(world, true)
  const paths = [
    [launch, -23, 113, 88, 52, 0.032, 1.75, 1],
    [launch.clone(), 250, 255, 146, 69, -0.021, 2.97, 1.21],
    [sail, -303, 335, 130, 108, 0.023, 1.26, 1.2],
    [sail.clone(), 153, 394, 109, 63, 0.021, 0.5, 1.07],
    [sail.clone(), 85, 453, 136, 71, 0.022, 1, 1.25],
    [launch.clone(), -427, 639, 301, 104, 0.013, 0.44, 1.84]
  ]
  for (const [obj, , , , , , , s] of paths) {
    scene.add(obj)
    obj.scale.setScalar(s)
  }
  return (time) => {
    paths.forEach(([obj, x, z, a, b, speed, offset], i) => {
      const t = time * speed + offset,
        dx = -a * sin(t) * speed,
        dz = b * cos(t) * speed
      const yaw = Math.atan2(dx, dz)
      obj.position.set(x + a * cos(t), 0.043 * sin(1.42 * time + i), z + b * sin(t))
      obj.rotation.set(0.02 * cos(0.75 * time + i), yaw, 0.025 * sin(0.86 * time + i), 'YXZ')
      if (i < 3) {
        world.uniforms.wakes.value[i].set(obj.position.x - 7 * sin(yaw), obj.position.z - 7 * cos(yaw))
        world.uniforms.bows.value[i].set(sin(yaw), cos(yaw))
      }
    })
  }
}
