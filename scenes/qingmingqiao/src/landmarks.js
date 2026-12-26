// Local metres, with the canal water at Y=0, east bank +X and vessel bow +Z.
// Wuxi Archives measurements: https://daj.wuxi.gov.cn/doc/2013/02/05/2426780.shtml
// West approach and stonework: https://commons.wikimedia.org/wiki/Category:Qingming_Bridge
import * as THREE from 'three'

const { sin, cos, PI, max, min, sqrt, abs } = Math
const sides = [-1, 1]
const mix = (a, b, t) => a + (b - a) * t
const clamp = (t) => max(0, min(1, t))

// One buffer per material. Coordinates can include a fourth value for local
// discoloration or baked contact shadows on old granite and the wooden cabin.
function parts() {
  const vertices = [],
    indices = [],
    colors = []
  const paint = new THREE.Color()
  function face(a, b, c, d, color, gain = 1) {
    const first = vertices.length / 3
    indices.push(first, first + 1, first + 2)
    if (d) indices.push(first, first + 2, first + 3)
    paint.setHex(color)
    for (const p of d ? [a, b, c, d] : [a, b, c]) {
      vertices.push(p[0], p[1], p[2])
      const value = gain * (p[3] ?? 1)
      colors.push(paint.r * value, paint.g * value, paint.b * value)
    }
  }
  function block(a, b, c, d, z0, z1, color, gain = 1) {
    const q = [a, b, c, d].map(([x, y]) => [x, y, z1])
    const p = [a, b, c, d].map(([x, y]) => [x, y, z0])
    face(...q, color, gain)
    face(...p, color, gain)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face(p[i], p[j], q[j], q[i], color, gain * [0.7, 0.94, 1, 0.94][i])
    }
  }
  function box(x, y, z, w, h, d, color, gain) {
    const l = x - w * 0.5,
      r = x + w * 0.5,
      b = y - h * 0.5,
      t = y + h * 0.5
    block([l, b], [r, b], [r, t], [l, t], z - d * 0.5, z + d * 0.5, color, gain)
  }
  function rod(a, b, r, color, r1 = r, count = 6) {
    const axis = new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a)).normalize()
    const u = abs(axis.x) > 0.85 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)
    const v = new THREE.Vector3().crossVectors(axis, u).normalize()
    u.crossVectors(v, axis)
    let p, q
    for (let i = 0; i <= count; i++) {
      const k = ((i + 0.5) * PI * 2) / count
      const offset = u.clone().multiplyScalar(cos(k)).addScaledVector(v, sin(k)).toArray()
      const s = a.map((value, j) => value + offset[j] * r)
      const t = b.map((value, j) => value + offset[j] * r1)
      if (i) face(p, s, t, r1 === 0 ? null : q, color)
      p = s
      q = t
    }
  }
  function globe(x, y, z, rx, ry, rz, color, n = 8) {
    function point(j, k) {
      const a = (2 * PI * j) / n,
        b = (PI * k) / 5
      return [x + rx * cos(a) * sin(b), y + ry * cos(b), z + rz * sin(a) * sin(b), 1 - (0.28 * k) / 5]
    }
    for (let j = 0; j < n; j++) {
      face(point(j, 0), point(j, 1), point(j + 1, 1), null, color)
      for (let k = 1; k < 4; k++)
        face(point(j, k), point(j, k + 1), point(j + 1, k + 1), point(j + 1, k), color)
      face(point(j, 4), point(j, 5), point(j + 1, 4), null, color)
    }
  }
  function mesh(name, glow = false) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.84
    })
    const model = new THREE.Mesh(geometry, mat)
    model.name = name
    model.userData.glow = glow
    model.castShadow = model.receiveShadow = !glow
    return model
  }
  return { face, block, box, rod, globe, mesh }
}

function group(name, body, lights) {
  const result = new THREE.Group()
  result.name = name
  result.add(body.mesh(name), lights.mesh(name + ' · 灯光', true))
  return result
}

const crown = 7.76,
  crest = 1.48,
  street = 1.5,
  landing = 3.54,
  radius = 6.55
const deck = (x) =>
  x < -crest
    ? mix(crown, landing, (-x - crest) / (18.6 - crest))
    : x > crest
      ? mix(crown, street, (x - crest) / (21.6 - crest))
      : crown
const granite = 0xa19989,
  warm = 0xb3a18d,
  pale = 0xc5b5a3,
  base = 0x524c46
const trim = 0x897a6c,
  bronze = 0x44352a,
  shine = 0xffd889
function seeded() {
  let seed = 1669
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
}

// The arch is subdivided in eleven axial courses. A dark core remains visible
// between the radial stones. The edge lights are independent of the masonry.
function vault(body, lights, rand) {
  const { block, face } = body
  const polar = (a, r) => [r * cos(a), r * sin(a)]
  const steps = 66
  for (let i = 0; i < steps; i++) {
    const a = (i * PI) / steps,
      b = ((i + 1) * PI) / steps
    const x0 = radius * cos(a),
      x1 = radius * cos(b)
    block(
      polar(a, radius + 0.027),
      polar(b, radius + 0.027),
      [x1, deck(x1) - 0.185],
      [x0, deck(x0) - 0.185],
      -2.596,
      2.596,
      base
    )
    const l = a + (i % 6 === 0 ? 0.002 : 0),
      r = b - (i % 6 === 5 ? 0.002 : 0)
    for (let k = 0; k < 11; k++) {
      const z0 = -2.59 + k * 0.47,
        z1 = z0 + 0.449
      const wet = 0.66 + (0.23 * abs(k - 5)) / 5 + 0.14 * rand() - 0.21 * (k % 3 === 0)
      face(
        [...polar(l, radius), z0],
        [...polar(r, radius), z0],
        [...polar(r, radius), z1, 0.82],
        [...polar(l, radius), z1, 0.82],
        granite,
        wet
      )
    }
    for (const side of sides) {
      block(
        polar(l, radius),
        polar(r, radius),
        polar(r, 6.945),
        polar(l, 6.945),
        2.55 * side,
        2.677 * side,
        granite,
        0.68 + 0.26 * rand()
      )
      block(polar(l, 6.92), polar(r, 6.92), polar(r, 7.018), polar(l, 7.018), 2.59 * side, 2.718 * side, trim)
      block(
        polar(l, radius),
        polar(r, radius),
        polar(r, 6.66),
        polar(l, 6.66),
        2.595 * side,
        2.704 * side,
        bronze
      )
      lights.face(
        [...polar(a, 6.558), 2.71 * side],
        [...polar(b, 6.558), 2.71 * side],
        [...polar(b, 6.646), 2.71 * side],
        [...polar(a, 6.646), 2.71 * side],
        0xffe7b2
      )
    }
  }
  for (const s of sides) {
    const x = radius * s,
      edge = (s === 1 ? 21.6 : 18.6) * s
    block([x, -0.63], [edge, -0.63], [edge, deck(edge) - 0.18], [x, deck(x) - 0.18], -2.595, 2.595, base)
    body.box(s * 6.77, -0.304, 0, 0.44, 0.61, 5.36, granite, 0.59)
    body.box(s * 6.586, 0.101, 0, 0.12, 0.14, 5.42, bronze)
    lights.box(s * 6.532, 0.145, 0, 0.037, 0.061, 5.416, 0xffefdb)
  }
}

// Cut each irregular granite course to the slope of the parapet and the arch.
function clip(points, distance) {
  const result = []
  for (let i = 0; i < points.length; i++) {
    const p = points[i],
      q = points[(i + 1) % points.length]
    const u = distance(...p),
      v = distance(...q)
    if (u >= 0) result.push(p)
    if (u * v < 0) result.push([mix(p[0], q[0], u / (u - v)), mix(p[1], q[1], u / (u - v))])
  }
  return result
}
function masonry(body, rand) {
  const marks = [
    0.001, 0.51, 1.17, 1.72, 2.38, 2.96, 3.57, 4.07, 4.58, 5.16, 5.73, 6.22, 6.68, 7.03, 7.4, 7.61
  ]
  const left = (y) => sqrt(max(0, 6.961 ** 2 - y * y))
  const palette = [granite, granite, 0x998d83, 0xb0a192, 0xa59589, 0x999385, warm]
  for (const s of sides) {
    const extent = s < 0 ? 18.6 : 21.6
    for (let j = 1; j < marks.length; j++) {
      const low = marks[j - 1] + 0.008,
        high = marks[j] - 0.011
      for (let l = 0.002, r; l < extent; l = r + 0.018) {
        r = min(extent, l + 0.83 + rand() * 1.28)
        if (r <= left(high) || low >= deck(s * l) - 0.193) continue
        let points = [
          [l, low],
          [r, low],
          [r, high],
          [l, high]
        ]
        points = clip(points, (x, y) => x - mix(left(low), left(high), (y - low) / (high - low)))
        points = clip(points, (x, y) => mix(deck(s * l), deck(s * r), (x - l) / (r - l)) - 0.193 - y)
        if (points.length < 3) continue
        for (const t of sides) {
          const z = t * (2.618 + rand() * 0.032)
          const color = palette[Math.floor(rand() * palette.length)]
          const paint = points.map(([u, y]) => {
            const x = u * s
            const wet = 0.51 + 0.49 * clamp(y / 0.65)
            const shade = 0.62 + 0.38 * clamp((deck(x) - y - 0.26) / 0.94)
            const stains = 0.83 + 0.1 * sin(2.43 * x) + 0.08 * cos(5.72 * x + 0.17 * y)
            return [x, y, z, wet * shade * stains * (0.92 + 0.13 * rand())]
          })
          for (let k = 2; k < paint.length; k++) body.face(paint[0], paint[k - 1], paint[k], null, color)
          for (let k = 0; k < paint.length; k++) {
            const a = paint[k],
              b = paint[(k + 1) % paint.length]
            body.face(a, b, [b[0], b[1], 2.59 * t], [a[0], a[1], 2.59 * t], color, 0.68)
          }
        }
      }
    }
  }
}

function stairs(body, lights, rand) {
  const { block, box } = body
  // Flat centre, 46 east steps and 30 steps to the west landing. The final
  // 13 west steps split north and south to leave the street clear.
  for (let j = 0; j < 7; j++) {
    const z = (j - 3) * 0.706
    box(0, crown - 0.138, z, crest * 2, 0.276, 0.697, pale, 0.73 + rand() * 0.23)
  }
  for (const s of sides) {
    const n = s === 1 ? 46 : 30,
      edge = s === 1 ? 21.6 : -18.6
    const run = abs(edge) - crest
    for (let i = 0; i < n; i++) {
      const x = s * (crest + (run * (i + 0.5)) / n),
        y = deck(x + (s * run * 0.5) / n)
      box(x, y - 0.152, 0, run / n, 0.304, 4.967, trim, 0.79)
      for (let k = 0; k < 3; k++) {
        const width = k === 1 ? 2.24 : 1.354
        box(x, y - 0.027, (k - 1) * 1.803, run / n - 0.009, 0.06, width, pale, 0.76 + 0.19 * rand())
      }
    }
    for (const t of sides) {
      const z = t * 2.579
      const segment = (x0, x1, offset, width, thick, color, gain = 1) => {
        const y0 = deck(x0) + offset,
          y1 = deck(x1) + offset
        block(
          [x0, y0],
          [x1, y1],
          [x1, y1 + thick],
          [x0, y0 + thick],
          z - width * 0.5,
          z + width * 0.5,
          color,
          gain
        )
      }
      for (let k = 0; k < 9; k++) {
        const l = s * (crest + (run * k) / 9),
          r = s * (crest + (run * (k + 1)) / 9)
        segment(l, r, -0.276, 0.343, 0.232, granite)
        segment(l, r, -0.066, 0.366, 0.091, warm)
        if (s < 0 || k < 8) {
          segment(l + 0.007 * s, r - 0.007 * s, 0.012, 0.286, 0.518, pale, 0.87 + 0.11 * rand())
          segment(l + 0.007 * s, r - 0.007 * s, 0.529, 0.27, 0.017, pale)
          lights.rod([l, deck(l) - 0.008, t * 2.764], [r, deck(r) - 0.008, t * 2.764], 0.031, shine, 0.031, 5)
        }
      }
      // Square capstones are the only projections above the parapet.
      box(crest * s, crown + 0.289, z, 0.302, 0.718, 0.302, granite)
      box(crest * s, crown + 0.609, z, 0.275, 0.077, 0.275, trim)
      box(crest * s, crown + 0.679, z, 0.328, 0.122, 0.328, pale)
      if (s > 0) {
        box(18.59, 2.048, t * 2.77, 0.98, 1.36, 0.6, granite)
        box(18.59, 2.749, t * 2.77, 1.05, 0.118, 0.63, warm)
      }
    }
  }
  for (const t of sides) {
    box(0, crown - 0.101, t * 2.58, 2 * crest, 0.289, 0.34, granite)
    box(0, crown + 0.279, t * 2.58, 2 * crest, 0.532, 0.286, pale)
    box(0, crown + 0.246, t * 2.73, 1.615, 0.456, 0.07, warm)
    lights.box(0, crown - 0.009, t * 2.768, crest * 2, 0.052, 0.043, shine)
  }
}

// Shallow V-cut characters in the stone name panels. Outlines are in local
// brush units so the inscriptions survive offline export without a font file.
const strokes = [
  [
    '0709 1816 2225',
    '0435 1342 1847',
    '0888 1680 2858',
    '3619 9617',
    '4232 9130',
    '3046 9943',
    '6604 6644',
    '4253 4296',
    '4254 9052 9094 7890',
    '4267 9066',
    '4280 9079'
  ],
  ['4704 3720 1835', '3918 8416 6535 3852 0365', '3330 4942', '2961 3096', '3161 9059 8995', '3091 8990'],
  [
    '0129 3527',
    '2004 1996',
    '1929 1152 0166',
    '1937 3352',
    '8305 7110 4113',
    '3322 9820',
    '6111 5622 4735 3143',
    '7222 8332 9939',
    '5036 5051 8250 8236 5136',
    '3958 3996',
    '4059 9658 9595 8592',
    '5569 5584 7983 7969 5569'
  ]
]
function inscription(body, center, dir, size, spacing) {
  const world = (u, v) => [center[0] + u * dir[0], center[1] + v, center[2] + u * dir[1]]
  for (let i = 0; i < 3; i++) {
    for (const line of strokes[i]) {
      const pts = line
        .split(' ')
        .map((code) => [
          (i - 1) * spacing + (code.slice(0, 2) * 0.01 - 0.5) * size,
          (0.49 - code.slice(2) * 0.01) * size
        ])
      for (let j = 1; j < pts.length; j++) {
        const [a, b] = pts[j - 1],
          [c, d] = pts[j]
        const k = (0.027 * size) / Math.hypot(d - b, c - a)
        const u = k * (b - d),
          v = k * (c - a)
        body.face(
          world(a - u, b - v),
          world(c - u, d - v),
          world(c + u, d + v),
          world(a + u, b + v),
          0x453729
        )
      }
    }
  }
}
function guardian(body, z) {
  const { box, globe } = body
  const x = -21.29,
    y = landing + 0.54
  box(x, y - 0.23, z, 0.393, 0.65, 0.392, granite)
  box(x, y + 0.084, z, 0.404, 0.091, 0.398, warm)
  globe(x + 0.023, y + 0.343, z, 0.148, 0.25, 0.162, granite)
  globe(x - 0.056, y + 0.554, z, 0.181, 0.171, 0.175, warm)
  globe(x - 0.178, y + 0.514, z, 0.097, 0.067, 0.103, granite)
  globe(x + 0.15, y + 0.223, z, 0.078, 0.088, 0.103, granite)
  for (const s of sides) {
    globe(x - 0.091, y + 0.27, z + 0.09 * s, 0.053, 0.164, 0.052, granite, 6)
    globe(x - 0.127, y + 0.153, z + 0.091 * s, 0.084, 0.043, 0.06, pale, 6)
    globe(x - 0.206, y + 0.577, z + 0.081 * s, 0.028, 0.026, 0.03, trim, 6)
    globe(x - 0.01, y + 0.688, z + 0.115 * s, 0.073, 0.061, 0.072, trim, 6)
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 4
      globe(
        x + 0.076 + 0.062 * sin(a),
        y + 0.545 + 0.143 * cos(a),
        z + 0.124 * s,
        0.052,
        0.052,
        0.054,
        granite,
        5
      )
    }
  }
}
function west(body, rand) {
  const { face, box, rod } = body
  box(-20.062, landing - 0.96, 0, 2.98, 1.916, 5.48, trim)
  for (let j = 0; j < 7; j++)
    box(-20.056, landing - 0.065, (j - 3) * 0.78, 3.012, 0.136, 0.769, pale, 0.7 + rand() * 0.18)
  box(-21.41, landing + 0.193, 0, 0.28, 0.393, 5.484, warm)
  box(-21.548, landing + 0.2, 0, 0.065, 0.362, 1.36, pale)
  inscription(body, [-21.586, landing + 0.2, 0], [0, 1], 0.242, 0.338)
  for (let j = 0; j < 6; j++) {
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * 1.365 + (j % 2 ? 0.27 : 0)
      const z1 = min(2.74, z + 0.672),
        z0 = i === 0 ? -2.74 : z - 0.676
      box(
        -21.563,
        street + 0.17 + 0.339 * j,
        (z0 + z1) * 0.5,
        0.074,
        0.324,
        z1 - z0,
        granite,
        0.74 + rand() * 0.3
      )
    }
  }
  for (const s of sides) {
    guardian(body, 2.545 * s)
    for (let j = 0; j < 13; j++) {
      const z = (2.742 + (5.058 * (j + 0.5)) / 13) * s
      const y = mix(landing, street, (j + 1) / 13)
      box(-20.096, (street - 0.21 + y) * 0.5, z, 2.82, y - street + 0.21, 0.394, granite)
      box(-20.063, y - 0.031, z, 2.867, 0.071, 0.383, warm, 0.76 + rand() * 0.24)
    }
    for (const x of [-21.46, -18.743]) {
      const side = x < -20 ? -1 : 1
      const point = (z, y) => [x + 0.138 * side, y, z * s]
      face(
        point(2.74, street - 0.15),
        point(7.8, street - 0.15),
        point(7.8, street),
        point(2.74, landing),
        granite
      )
      for (let j = 0; j < 3; j++) {
        const z = mix(2.74, 7.8, j / 3) * s,
          y = mix(landing, street, j / 3)
        const a = [x, y + 0.034, z],
          b = [x, y - 0.646, z + 1.687 * s]
        rod(a, b, 0.188, warm, 0.188, 4)
        rod([x, y + 0.473, z], [x, y - 0.207, z + 1.687 * s], 0.154, warm, 0.154, 4)
        box(x, y + 0.252, z, 0.251, 0.613, 0.252, granite)
        box(x, y + 0.57, z, 0.265, 0.126, 0.266, pale)
      }
      box(x, street + 0.242, 7.66 * s, 0.267, 0.591, 0.264, warm)
    }
  }
}

function fixtures(body, lights) {
  const { box, rod } = body
  for (const t of sides) {
    inscription(body, [0, crown + 0.254, t * 2.771], [t, 0], 0.349, 0.445)
    for (const s of sides) {
      for (const [u, y] of [
        [7.92, 4.62],
        [4.7, 6.44]
      ]) {
        const x = s * u,
          z = t * 2.942
        if (u > 7) {
          box(x, 2.012, 2.681 * t, 0.393, 4.242, 0.211, trim)
          box(x, 2.013, 2.801 * t, 0.298, 4.248, 0.037, warm)
          box(x, 4.063, 2.838 * t, 0.543, 0.192, 0.468, granite)
        }
        box(x, y - 0.334, t * 2.875, 0.528, 0.183, 0.556, granite)
        box(x, y - 0.23, t * 2.879, 0.619, 0.065, 0.605, warm)
        box(x, y - 0.163, z, 0.215, 0.073, 0.218, bronze)
        lights.rod([x, y - 0.13, z], [x, y + 0.148, z], 0.109, 0xffdda4, 0.087, 9)
        for (let j = 0; j < 4; j++) {
          const a = PI * j * 0.5
          rod(
            [x + 0.113 * sin(a), y - 0.13, z + 0.113 * cos(a)],
            [x + 0.093 * sin(a), y + 0.15, z + 0.093 * cos(a)],
            0.011,
            bronze,
            0.011,
            4
          )
        }
        rod([x, y + 0.15, z], [x, y + 0.215, z], 0.14, bronze, 0.043, 8)
        rod([x, y + 0.21, z], [x, y + 0.283, z], 0.036, bronze, 0.012, 6)
      }
    }
  }
}

// A small pomegranate bush recalls the tree growing from the joints at the arch.
function pomegranate(body, rand) {
  const colors = [0x18371d, 0x385a2a, 0x264829, 0x3b6030]
  const root = [-1.84, 6.7, -2.645]
  for (let j = 0; j < 14; j++) {
    const x = (rand() - 0.5) * 1.55 - 1.85,
      z = -2.81,
      y = 7.097 - 0.147 * abs(x)
    const a = [x, y, z],
      b = [x + 0.56 * (rand() - 0.5), y + 0.114 + 0.266 * rand(), z - 0.084 - 0.21 * rand()]
    body.rod(root, a, 0.022, 0x382a20, 0.014, 4)
    body.rod(a, b, 0.014, 0x46321b, 0.008, 4)
    for (let k = 0; k < 4; k++) {
      const angle = rand() * PI * 2
      const dx = 0.163 * cos(angle),
        dy = 0.32 * (rand() - 0.45),
        dz = 0.173 * sin(angle)
      body.rod(b, [b[0] + dx, b[1] + dy, b[2] + dz], 0.006, 0x392d18, 0.004, 4)
      for (let i = 0; i < 11; i++) {
        const u = b[0] + (dx * i) / 10,
          v = b[1] + (dy * i) / 10,
          w = b[2] + (dz * i) / 10
        const d = 0.039 + 0.055 * rand(),
          s = rand() - 0.5,
          t = rand() * PI
        const vx = d * cos(t),
          vz = d * sin(t)
        body.face(
          [u - vx, v - d * s, w - vz],
          [u - vz * 0.28, v + 0.024, w + vx * 0.28],
          [u + vx, v + d * s, w + vz],
          [u + vz * 0.28, v - 0.022, w - vx * 0.28],
          colors[i % 4]
        )
      }
      if (rand() < 0.12) body.globe(b[0] + dx, b[1] + dy - 0.025, b[2] + dz, 0.033, 0.041, 0.033, 0xa42915, 5)
    }
  }
}

export function buildBridge() {
  const body = parts(),
    lights = parts(),
    rand = seeded()
  vault(body, lights, rand)
  masonry(body, rand)
  stairs(body, lights, rand)
  west(body, rand)
  fixtures(body, lights)
  pomegranate(body, rand)
  return group('清名桥', body, lights)
}

const wood = 0x7d3322,
  lacquer = 0xad4e2c,
  ebony = 0x3e221e,
  gold = 0xd99b4f,
  slate = 0x31424b
function waterline(body, lights) {
  // Station coordinates are length, half beam, sheer and rake.
  const outline = [
    [-6, 0.93, 0.187, 0.76],
    [-5.47, 1.35, 0.063, 0.49],
    [-4.32, 1.515, 0.01, 0.21],
    [-3, 1.559, 0, 0.073],
    [2.61, 1.559, 0, -0.068],
    [3.86, 1.505, 0.028, -0.16],
    [4.76, 1.356, 0.095, -0.26],
    [5.61, 0.884, 0.199, -0.56],
    [6, 0.466, 0.32, -0.77]
  ]
  const bands = [
    [-0.57, 0.59],
    [0.06, 0.86, ebony],
    [0.13, 0.92, 0xaa4e35],
    [0.41, 1, wood],
    [0.47, 1, 0xda8b38],
    [0.603, 1.029, ebony],
    [0.666, 1.048, lacquer],
    [0.702, 1.046, gold]
  ]
  function point(i, j, t) {
    const [z, w, h, rake] = outline[i],
      [y, m] = bands[j]
    const s = (y + 0.57) / 1.272
    return [w * m * t, y + h * s, z + rake * (1 - s)]
  }
  for (let i = 0; i < outline.length; i++) {
    for (let k = 1; k < bands.length; k++) {
      if (i === 0 || i === outline.length - 1)
        body.face(point(i, k - 1, -1), point(i, k - 1, 1), point(i, k, 1), point(i, k, -1), bands[k][2])
      if (!i) continue
      for (const t of sides)
        body.face(point(i - 1, k - 1, t), point(i, k - 1, t), point(i, k, t), point(i - 1, k, t), bands[k][2])
    }
    if (i) body.face(point(i - 1, 7, -1), point(i - 1, 7, 1), point(i, 7, 1), point(i, 7, -1), 0x9d613d)
  }
  for (const t of sides) {
    for (let j = 1; j < outline.length; j++) {
      const [z0, w0, h0] = outline[j - 1],
        [z1, w1, h1] = outline[j]
      lights.rod(
        [w0 * t * 1.047, h0 + 0.652, z0],
        [w1 * t * 1.047, h1 + 0.652, z1],
        0.017,
        0xffab42,
        0.017,
        4
      )
      if (j > 2 && j < 6) continue
      for (const h of [0.94, 1.224])
        body.rod([w0 * t, h0 + h, z0], [w1 * t, h1 + h, z1], h > 1 ? 0.047 : 0.032, wood)
    }
    for (const [z, w, h] of outline) {
      if (z > -4.3 && z < 3.8) continue
      body.box(t * w, h + 0.996, z, 0.104, 0.6, 0.117, lacquer)
      // Bronze-capped rails are visible from the first-person bow camera.
      body.box(t * w, h + 1.297, z, 0.116, 0.034, 0.127, ebony)
      body.box(t * w, h + 1.312, z, 0.127, 0.011, 0.139, gold)
      body.rod([t * w, h + 1.317, z], [t * w, h + 1.352, z], 0.074, gold, 0.046, 8)
      body.rod([t * w, h + 1.352, z], [t * w, h + 1.37, z], 0.047, wood, 0.035, 8)
      body.globe(t * w, h + 1.384, z, 0.036, 0.033, 0.036, gold, 10)
      body.box(t * w, h + 1.239, z - 0.059, 0.057, 0.058, 0.009, ebony)
      body.box(t * w, h + 1.239, z - 0.066, 0.041, 0.043, 0.009, gold)
    }
  }
  for (const [z, w, h] of [outline[0], outline.at(-1)]) {
    body.box(0, h + 1.21, z, w * 2, 0.103, 0.093, lacquer)
    body.box(0, h + 0.959, z, w * 2, 0.065, 0.084, wood)
    body.box(0, h + 1.253, z, w * 2, 0.028, 0.102, lacquer)
    body.box(0, h + 1.24, z, w * 2, 0.009, 0.103, gold)
    body.box(0, h + 1.168, z, w * 2, 0.014, 0.096, ebony)
    for (const t of sides) {
      // A central lozenge flanked by meanders inlaid in the rail.
      for (const k of sides)
        body.rod(
          [0, h + 1.204 + k * 0.028, z - 0.049],
          [t * 0.049, h + 1.204, z - 0.049],
          0.0035,
          gold,
          0.0035,
          6
        )
      const motif = [
        [0.054, 1.204],
        [0.093, 1.221],
        [0.351, 1.221],
        [0.351, 1.186],
        [0.313, 1.186],
        [0.313, 1.204],
        [0.333, 1.204]
      ]
      for (let j = 1; j < motif.length; j++) {
        const [a, b] = motif[j - 1],
          [c, d] = motif[j]
        body.rod([t * a, b + h, z - 0.049], [t * c, d + h, z - 0.049], 0.0038, gold, 0.0038, 5)
      }
      body.box(t * 0.177, h + 1.186, z - 0.048, 0.239, 0.005, 0.009, gold)
      if (z > 0) body.rod([t * 0.466, h + 1.236, z], [t * 0.883, h + 1.116, z - 0.39], 0.01, gold, 0.01, 6)
    }
    body.box(0, h + 1.203, z - 0.051, 0.025, 0.013, 0.01, gold)
  }
}

function cabin(body, lights) {
  const { box, rod } = body
  const start = -4.23,
    end = 3.72,
    length = end - start
  box(0, 0.961, -0.255, 2.51, 0.56, length, wood)
  box(0, 1.219, -0.255, 2.611, 0.091, length + 0.08, gold)
  box(0, 2.578, -0.255, 2.675, 0.186, length + 0.22, wood)
  box(0, 2.694, -0.255, 2.859, 0.07, length + 0.421, gold)
  box(0, 2.758, -0.255, 2.999, 0.109, length + 0.542, ebony)
  for (const t of sides) {
    const x = 1.24 * t
    for (let j = 0; j <= 8; j++) {
      const z = mix(start, end, j / 8)
      box(x, 1.662, z, 0.153, 1.876, 0.134, lacquer)
      box(x, 2.375, z, 0.193, 0.139, 0.194, wood)
      box(x, 2.483, z, 0.268, 0.096, 0.272, gold)
      if (j === 8) continue
      const mid = z + length / 16
      lights.box(x, 1.882, mid, 0.034, 1.251, 0.904, j % 3 === 1 ? 0xe59855 : 0xf3a961)
      box(t * 1.28, 1.865, mid, 0.047, 1.218, 0.043, wood)
      box(t * 1.283, 2.201, mid, 0.052, 0.059, 0.969, wood)
      box(t * 1.283, 1.394, mid, 0.052, 0.047, 0.969, wood)
      for (const u of sides) box(t * 1.279, 2.355, mid + 0.238 * u, 0.05, 0.253, 0.039, wood)
      rod([t * 1.337, 2.549, z], [t * 1.532, 2.808, z], 0.048, lacquer, 0.067, 4)
      box(t * 1.267, 0.958, mid, 0.034, 0.275, 0.748, 0x5b291d)
      box(t * 1.293, 0.958, mid, 0.026, 0.211, 0.677, lacquer)
    }
    const z = t === 1 ? end : start
    for (let j = -1; j <= 1; j++) {
      const x = 0.794 * j
      lights.box(x, 1.875, z, 0.765, 1.24, 0.04, j === 0 ? 0xedab64 : 0xe89552)
      box(x, 2.246, z, 0.772, 0.069, 0.104, wood)
      for (const u of sides) {
        box(x + u * 0.192, 2.352, z, 0.041, 0.269, 0.067, wood)
        // Fretwork at the corners of each window above the sill.
        const h = j === 0 ? 1.78 : 1.31
        box(x + u * 0.294, (h + 2.17) / 2, z, 0.026, 2.18 - h, 0.081, wood)
        for (const k of [h, 2.161]) {
          box(x + u * 0.237, k, z, 0.236, 0.027, 0.081, wood)
          box(x + u * 0.148, k + (k === h ? 0.046 : -0.046), z, 0.027, 0.117, 0.081, wood)
        }
      }
      box(x, 1.875, z, 0.039, 0.994, 0.093, wood)
      box(x + 0.396, 1.85, z, 0.095, 1.312, 0.142, lacquer)
    }
    box(0, 1.237, z, 0.771, 1.03, 0.15, wood)
    box(0, 1.191, z, 0.63, 0.763, 0.164, lacquer)
  }
}
function roof(body, lights) {
  // A low floating roof with a raised ridge, curved corners and tiled ribs.
  const point = (u, v) => {
    const tip = abs(v) ** 6
    return [1.612 * u, 2.941 + 0.306 * (1 - abs(u)) ** 2 + 0.21 * tip * (0.566 + u * u), 4.51 * v - 0.247]
  }
  for (let j = 0; j < 12; j++) {
    const a = j / 6 - 1,
      b = (j + 1) / 6 - 1
    for (let i = 0; i < 10; i++) {
      const u = i / 5 - 1,
        v = (i + 1) / 5 - 1
      body.face(point(u, a), point(v, a), point(v, b), point(u, b), i % 2 ? slate : 0x384d54)
    }
    for (const s of sides) {
      const p = point(s, a),
        q = point(s, b)
      const m = [p[0], p[1] - 0.172, p[2]],
        n = [q[0], q[1] - 0.172, q[2]]
      body.face(p, q, n, m, wood)
      body.rod(p, q, 0.068, slate, 0.068, 6)
      lights.rod(m, n, 0.027, shine, 0.027, 5)
    }
    body.rod(point(0, a), point(0, b), 0.076, slate, 0.076, 6)
  }
  for (let i = 0; i <= 36; i++) {
    const v = i / 18 - 1
    for (const s of sides) {
      for (let j = 0; j < 3; j++) {
        const a = point((s * j) / 3, v),
          b = point((s * (j + 1)) / 3, v)
        body.rod(a, b, 0.032, i % 3 === 0 ? 0x577079 : 0x465962, 0.032, 4)
      }
    }
  }
  for (const t of sides) {
    for (let i = 0; i < 10; i++) {
      const p = point(i / 5 - 1, t),
        q = point((i + 1) / 5 - 1, t)
      body.face(p, q, [q[0], 2.733, q[2]], [p[0], 2.733, p[2]], wood)
      body.rod(p, q, 0.058, gold, 0.058)
    }
    const z = t * 4.51 - 0.247
    body.box(0, 2.835, z, 3.177, 0.095, 0.135, ebony)
    lights.box(0, 2.78, z, 3.144, 0.04, 0.094, shine)
    // Gilded scrolls and a central geometric rosette under the riding beam.
    const front = z + t * 0.026
    for (const s of sides) {
      for (const u of sides) {
        body.rod([0, 3.055 + u * 0.139, front], [0.167 * s, 3.055, front], 0.016, gold, 0.016, 4)
        body.rod([0, 3.055 + u * 0.083, front], [0.083 * s, 3.055, front], 0.013, gold, 0.013, 4)
      }
      const motif = [
        [0.192, 3.047],
        [0.492, 2.964],
        [0.878, 2.934],
        [1.195, 2.968],
        [1.391, 3.058]
      ]
      for (let i = 1; i < motif.length; i++) {
        const [x, y] = motif[i - 1],
          [a, b] = motif[i]
        body.rod([s * x, y, front], [s * a, b, front], 0.019, gold, 0.016, 4)
      }
    }
    for (const s of sides) {
      const p = point(s, t),
        q = [s * 1.65, p[1] + 0.152, p[2] + t * 0.176]
      body.rod(p, q, 0.084, slate, 0.017)
    }
  }
}

function lantern(body, lights, x, z) {
  const y = 2.36
  body.rod([x, y + 0.163, z], [x, 2.87, z], 0.011, bronze, 0.011, 4)
  lights.globe(x, y, z, 0.166, 0.172, 0.166, 0xff4016, 9)
  for (const s of sides) body.rod([x, y + s * 0.129, z], [x, y + s * 0.18, z], 0.105, gold, 0.074, 8)
  lights.rod([x, y - 0.168, z], [x, y - 0.341, z], 0.019, 0xff601b, 0.027, 5)
}
export function buildBoat() {
  const body = parts(),
    lights = parts()
  waterline(body, lights)
  cabin(body, lights)
  roof(body, lights)
  for (const s of sides) {
    for (let j = 0; j < 5; j++) lantern(body, lights, 1.503 * s, mix(-4.23, 3.72, j / 4))
    lantern(body, lights, 0.917 * s, 4.092)
  }
  return group('古运河画舫', body, lights)
}
