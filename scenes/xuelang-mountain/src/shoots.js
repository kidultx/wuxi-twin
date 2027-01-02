import * as T from 'three'
import { Batch } from '../../../shared/batch.js'
import { TAU, random, cos, sin } from '../../../shared/math.js'

// Detailed shoots are grouped in plots. The underlying crop meshes keep the
// field continuous in the distance while out-of-range plots cost no triangles.
function plant(tea, rng) {
  const b = new Batch()
  const leaf = (root, a, l, w, h, color) => {
    const [x, y, z] = root,
      u = cos(a),
      v = sin(a)
    const tip = [x + u * l, y + h, z + v * l],
      m = [x + u * l * 0.46, y + h * 0.7, z + v * l * 0.46]
    for (const s of [-1, 1]) {
      const p = [m[0] - s * v * w, m[1] - 0.017, m[2] + s * u * w]
      b.face(root, p, tip, m, color, s === 1 ? 1.15 : 0.91)
    }
  }
  for (let j = 0; j < (tea ? 4 : 6); j++) {
    const a = (TAU * (j + rng() * 0.4)) / (tea ? 4 : 6),
      u = cos(a),
      v = sin(a)
    const h = tea ? 0.16 + rng() * 0.16 : 0.23 + rng() * 0.2
    const x = u * (0.08 + rng() * 0.22),
      z = v * (0.08 + rng() * 0.18)
    const root = [x * 0.45, -0.14, z * 0.45]
    b.face(root, [x + 0.006, h, z + 0.002], [x - 0.006, h, z - 0.002], null, 0x586f32)
    b.face(root, [x, h, z - 0.006], [x, h, z + 0.006], null, 0x83934f)
    if (tea) {
      for (let k = 0; k < 4; k++) {
        const t = 0.22 + 0.21 * k
        leaf(
          [x * (0.58 + 0.42 * t), -0.05 + h * t, z * (0.58 + 0.42 * t)],
          a + k * 2.38,
          0.09 + 0.08 * rng(),
          0.035 + 0.018 * rng(),
          0.035 + 0.085 * rng(),
          [0x37532a, 0x537532, 0x749138, 0x9bad4e][k]
        )
      }
    } else {
      leaf([x * 0.74, 0.01, z * 0.74], a, 0.13, 0.013, 0.14, 0x67825d)
      // The individual whorls narrow towards the top of the spike.
      const color = [0x7551ab, 0x9e76dd, 0x704199, 0xb295ed, 0x64398e][Math.floor(rng() * 5)]
      for (let k = 0; k < 4; k++) {
        const y = h - 0.03 * k,
          r = 0.014 + 0.002 * k,
          t = 1 - ((0.03 * k) / (h + 0.14)) * 0.55
        const p = [x * t, y - 0.021, z * t],
          tip = [x * t, y + 0.024, z * t]
        for (let n = 0; n < 3; n++) {
          const q = a + k * 0.69 + (n * TAU) / 3
          b.face(
            p,
            [p[0] + cos(q) * r, y, p[2] + sin(q) * r],
            tip,
            [p[0] + cos(q + 1.8) * r, y, p[2] + sin(q + 1.8) * r],
            color,
            1.13 - 0.07 * k
          )
        }
      }
    }
  }
  return b.build()
}
export function shootPlots(world, tea) {
  const rng = random(tea ? 1943 : 5531),
    plots = new Map()
  function seed(x, y, z) {
    if (!world.common) return
    const key = 1000 * Math.floor(x / 20) + Math.floor(z / 20)
    if (!plots.has(key)) plots.set(key, [])
    plots.get(key).push(x, y, z, rng() * TAU)
  }
  function add() {
    if (!plots.size) return
    const shape = plant(tea, rng)
    const material = new T.ShaderMaterial({
      uniforms: world.uniforms,
      side: T.DoubleSide,
      vertexShader: `
        attribute vec4 offset;
        attribute vec3 color;
        varying vec3 P,C;
        void main(){
          float r=offset.w;
          vec2 dir=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xz;
          float k=1.-smoothstep(14.,26.,distance(cameraPosition,offset.xyz));
          P=offset.xyz+vec3(dir.x,position.y*k-.32*(1.-k),dir.y);
          C=color*(.8+.22*sin(57.*r)+.29*position.y);
          gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
        }`,
      fragmentShader:
        world.common +
        `
        varying vec3 P,C;
        void main(){
          vec3 n=normalize(cross(dFdx(P),dFdy(P)));
          vec3 lit=fillTint*.54+keyTint*(.21+.47*abs(dot(n,sun)))*visibility(P+.12*sun,3.);
          gl_FragColor=vec4(finish(aerial(lit*C,P)),1.);
        }`
    })
    for (const points of plots.values()) {
      const g = new T.InstancedBufferGeometry()
      g.setIndex(shape.index)
      for (const key of ['position', 'color']) g.setAttribute(key, shape.getAttribute(key))
      const offsets = new T.InstancedBufferAttribute(new Float32Array(points), 4)
      g.setAttribute('offset', offsets)
      g.instanceCount = offsets.count
      const bounds = new T.Box3().setFromBufferAttribute(offsets).expandByScalar(1)
      g.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
      const m = world.mesh(g, 'SOLID', false)
      m.material = material
      // Move the entire plot out of the render list when outside the close range.
      const lod = new T.LOD()
      lod.position.copy(g.boundingSphere.center)
      lod.addLevel(m, 0)
      m.position.copy(lod.position).negate()
      lod.addLevel(new T.Group(), 26 + g.boundingSphere.radius)
      world.scene.add(lod)
    }
  }
  return { seed, add }
}
