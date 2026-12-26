import { streets } from './streets.js'
import * as T from 'three'
import { V, TAU, PI, sin, cos, random, srgb, lerp, atan2, hypot } from '../../../shared/math.js'
import { Batch } from '../../../shared/batch.js'
import { buildHouse } from './houses.js'
import banks from '../assets/bridge.json' with { type: 'json' }

const { west, east, branchNorth, branchSouth } = banks
const sample = (line, t) => {
  let i = line.findIndex((p) => p[1] >= t)
  if (i <= 0) return line[i == 0 ? 0 : line.length - 1][0]
  let [x, z] = line[i - 1],
    [X, Z] = line[i]
  return lerp(x, X, (t - z) / (Z - z))
}
export const mid = (z) => 0.5 * (sample(west, z) + sample(east, z))
const top = 1.5
export function district(scene, world) {
  const rng = random(969),
    choose = (list) => list[Math.floor(rng() * list.length)]
  const stone = new Batch(),
    street = new Batch(),
    wood = new Batch(),
    emission = new Batch()
  const colors = [0xa8a392, 0x938e81, 0xb5af9f, 0xaca997, 0xb6b2a9, 0x938f85, 0xa49c90]
  const glow = []
  function land(points) {
    const triangles = T.ShapeUtils.triangulateShape(
      points.map(([x, z]) => new T.Vector2(x, z)),
      []
    )
    const start = street.p.length / 3
    for (let [x, z] of points) street.point([x, top, z], 0xb1aaa1, 1, x * 1.42, z * 2.73)
    for (let [a, b, c] of triangles) street.idx.push(start + c, start + b, start + a)
  }
  land([...west, [-390, 360], [-390, -375]])
  land([...east.filter((p) => p[1] < 40), ...branchNorth.slice(1), [390, 225], [390, -375]])
  land([...east.filter((p) => p[1] > 70), [390, 360], [390, 290], ...branchSouth.slice(1).reverse()])
  // Stone facing follows each measured straight segment. The inset edge is under the paving.
  function quay(line) {
    for (let k = 1; k < line.length; k++) {
      const [x, z] = line[k - 1],
        [X, Z] = line[k],
        len = hypot(X - x, Z - z),
        yaw = atan2(z - Z, X - x)
      stone.block((X + x) / 2, -0.52, (Z + z) / 2, len + 0.04, 1.988, 0.31, yaw, 0x55534d)
      for (let i = 0; i < 6; i++) {
        const n = Math.ceil(len / (0.82 + rng() * 0.43))
        for (let j = 0; j < n; j++) {
          let p = (j + 0.5) / n
          stone.block(
            lerp(x, X, p),
            -0.147 + 0.27 * i,
            lerp(z, Z, p),
            len / n - 0.017,
            0.258,
            i === 5 ? 0.67 : 0.45 + rng() * 0.06,
            yaw,
            choose(colors)
          )
        }
      }
      stone.block((X + x) / 2, 1.474, (Z + z) / 2, len + 0.024, 0.096, 0.71, yaw, 0xc2c0b5)
    }
  }
  quay(west)
  quay([...east.filter((p) => p[1] < 40), ...branchNorth.slice(1)])
  quay([...east.filter((p) => p[1] > 70).reverse(), ...branchSouth.slice(1)])
  const vegetation = { root: [], shape: [], tint: [] }
  function foliage(x, y, z, w, h, id, color, k) {
    vegetation.root.push(x, y, z)
    vegetation.shape.push(w * (rng() > 0.5 ? 1 : -1), h, id)
    vegetation.tint.push(...srgb(color, k))
  }
  function tree(x, z, h, willow = false) {
    const trunk = V(x, top, z),
      fork = V(x + 0.15, h * 0.32 + top, z + 0.15)
    wood.tube(trunk, fork, h * 0.034, h * 0.021, 0x42332a, 9)
    const col = choose(
      willow ? [0x989334, 0x87a14b, 0x94a34e] : [0x5c7a3a, 0x5e843a, 0x427347, 0x7b9337, 0x638545]
    )
    for (let i = 0; i < 9; i++) {
      const a = (i + 0.22 * rng()) * 2.4,
        d = (i + 1) / 10,
        r = h * (0.08 + 0.28 * d),
        end = V(x + r * sin(a), top + h * (0.81 - 0.17 * d + rng() * 0.13), z + r * cos(a))
      let branch = fork.clone().lerp(end, 0.52)
      branch.y -= h * 0.045
      wood.tube(fork, branch, h * 0.016, h * 0.011, 0x514236, 6)
      wood.tube(branch, end, h * 0.011, h * 0.004, 0x524738, 5)
      foliage(end.x, end.y, end.z, h * 0.54, h * 0.41, 6 + (i % 2), col, 1.11 - 0.22 * d)
      if (willow) {
        for (let j = 0; j < 9; j++) {
          const u = a + 1.35 * (rng() - 0.5),
            rad = r + h * (0.07 + 0.105 * rng()),
            l = h * (rng() * 0.36 + 0.13)
          let px = x + sin(u) * rad,
            pz = z + cos(u) * rad
          foliage(
            px,
            end.y - 0.33 * l,
            pz,
            0.3 + 0.35 * rng(),
            1.2 * l,
            6 + (j % 2),
            col,
            0.89 + 0.32 * rng()
          )
        }
      }
    }
  }
  function post(x, z) {
    stone.block(x, top, z, 0.38, 0.32, 0.38, 0, 0x73756e)
    wood.block(x, 1.76, z, 0.14, 2.14, 0.14, 0, 0x45342c)
    wood.block(x, 3.48, z, 0.19, 0.56, 0.19, 0, 0x957046)
    emission.block(x, 3.48, z, 0.348, 0.57, 0.348, 0, 0xffa735)
    for (let a of [-0.183, 0.183])
      for (let b of [-0.183, 0.183]) wood.block(x + a, 3.47, z + b, 0.035, 0.585, 0.035, 0, 0x38231f)
    for (let y of [3.42, 4.05]) wood.block(x, y, z, 0.46, 0.067, 0.46, 0, 0x332723)
    wood.block(x, 4.11, z, 0.32, 0.062, 0.32, 0, 0x372f2a)
    glow.push(x, 3.765, z)
  }
  const steps = [
    [-1, -41],
    [1, -21],
    [-1, 22],
    [1, 90],
    [-1, -103],
    [1, -77],
    [-1, 89]
  ]
  for (let sign of [-1, 1]) {
    const bank = sign === 1 ? east : west
    const at = (z) => sample(bank, z)
    // Low stone and timber guard rails break at the landings.
    let prev = null
    for (let z = -168; z < 165; z += 1.93) {
      if (
        Math.abs(z) < 3.2 ||
        (sign > 0 && z > 37 && z < 74) ||
        steps.some(([s, d]) => s === sign && Math.abs(z - d) < 2)
      ) {
        prev = null
        continue
      }
      let x = at(z) + sign * 0.26,
        pt = V(x, top, z)
      stone.block(x, top, z, 0.199, 0.85, 0.199, 0, 0xa5a095)
      stone.block(x, 2.35, z, 0.245, 0.075, 0.245, 0, 0xc5beaf)
      if (prev)
        for (let h of [0.36, 0.747])
          wood.tube(prev.clone().add(V(0, h, 0)), pt.clone().add(V(0, h, 0)), 0.051, 0.051, 0x70533f, 6)
      prev = pt
    }
    for (let z = -134; z < 155; z += 10 + rng() * 6) {
      if (
        Math.abs(z) < 7 ||
        (sign === 1 && z > 33 && z < 81) ||
        steps.some(([s, d]) => s === sign && Math.abs(z - d) < 3)
      )
        continue
      post(at(z) + sign * 0.71, z)
    }
    for (let [s, z] of steps)
      if (s === sign) {
        for (let i = 0; i < 10; i++) {
          stone.block(at(z) - s * (0.285 * i), -0.24, z, 0.52, 1.77 - 0.165 * i, 3.72, 0, choose(colors))
        }
        for (let a of [-1.97, 1.97]) {
          wood.tube(
            V(at(z) - s * 2.65, -0.3, z + a),
            V(at(z) - s * 2.65, 0.84, z + a),
            0.125,
            0.105,
            0x473828,
            8,
            true
          )
        }
      }
    // Waterfront houses. Keep the bridge landings and the Bodu junction open.
    for (let [from, to] of sign < 0
      ? [
          [-158, -10],
          [10, 160]
        ]
      : [
          [-163, -8],
          [7.4, 35],
          [80, 168]
        ]) {
      let count = Math.round((to - from) / 9.4),
        start = from
      for (let i = 0; i < count; i++) {
        let w = ((to - start) / (count - i)) * (i === count - 1 ? 1 : 0.79 + 0.4 * rng())
        let z = start + w * 0.5,
          x = at(z),
          yaw = -sign * PI * 0.5 + Math.atan((at(start + w) - at(start)) / w)
        const deep = rng() < 0.27,
          offset = deep ? 6.6 : 3.18 + rng() * 1.3
        const h = buildHouse(
          w - 0.12,
          8 + rng() * 4,
          rng() < 0.2 ? 1 : rng() > 0.88 ? 3 : 2,
          Math.floor(rng() * 1e6)
        )
        h.position.set(x + sign * offset, top, z)
        h.rotation.y = yaw
        scene.add(world.prep(h))
        if (deep) tree(x + sign * 1.48, z, 4.4 + rng() * 2.7, rng() < 0.5)
        start += w
      }
    }
  }
  for (const [x, z, h] of [
    [-12, -6.1, 8.8],
    [-14.5, 7, 6.4],
    [13, -5.65, 6.2],
    [17.3, 4.8, 8.7],
    [18.5, 36.2, 10],
    [11, 79, 6.2]
  ]) {
    tree(x, z, h, true)
    stone.block(x, top, z, 1.82, 0.35, 1.82, 0, 0x968f80)
    post(x + (x < 0 ? 1.4 : -1.4), z)
  }
  streets(scene, world, foliage)
  // Bodu Port crossing, simplified deck in the middle distance.
  const a = atan2(25.07, 15.5)
  stone.block(50.91, 2.9, 69.975, 35, 0.78, 6.2, a, 0xc7bfb2)
  for (let sign of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const d = (17.64 + 0.29 * i) * sign
      stone.block(50.91 + d * cos(a), 1.46, 69.975 - d * sin(a), 0.305, 2.22 * (1 - i / 13), 6.2, a, 0xaba69b)
    }
    stone.block(50.91 + sign * 12 * cos(a), -0.5, 69.975 - sign * 12 * sin(a), 3, 3.4, 6.2, a, 0x948b80)
    stone.block(
      50.91 + sign * 2.96 * sin(a),
      3.68,
      69.975 + sign * 2.96 * cos(a),
      35,
      0.87,
      0.28,
      a,
      0xc7bfb2
    )
  }
  street.add(world, 'PATH')
  stone.add(world)
  wood.add(world)

  const mesh = emission.add(world, 'GLOW')
  // Batch input uses sRGB. Model meshes, including these lamps, use linear colors.
  mesh.geometry.attributes.color.array.forEach((c, i, a) => (a[i] = c ** 2.2))
  const leaves = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1))
  for (const [k, v] of Object.entries(vegetation))
    leaves.setAttribute(k, new T.InstancedBufferAttribute(Float32Array.from(v), 3))
  leaves.instanceCount = vegetation.root.length / 3
  world.mesh(leaves, 'LEAF').frustumCulled = false
  for (let s of [-1, 1])
    for (let side of [-1, 1]) {
      glow.push(7.92 * s, 4.62, side * 3.11, 4.7 * s, 6.44, side * 3.11)
    }
  const lights = new T.BufferGeometry()
  lights.setAttribute('position', new T.Float32BufferAttribute(glow, 3))
  const glints = new T.Points(
    lights,
    new T.ShaderMaterial({
      uniforms: { ...world.uniforms, scale: { value: innerHeight } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float scale;
    void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    gl_PointSize=clamp(2.25*scale/gl_Position.w,1.,320.);
    gl_Position.z-=.47/gl_Position.w;}`,
      fragmentShader: `uniform float lamps;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(1.,.57,.22,lamps*(.58*exp(-r*5.)+.5*exp(-r*15.)));
    }`
    })
  )
  scene.add(glints)
  return glints
}
