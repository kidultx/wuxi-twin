import * as THREE from 'three'

// Canal front is +Z. Local origin is the centre of the threshold. Geometry
// is kept in two batches so a night shader can light all the panes and lamps
// without assigning an individual material or point light to each window.
const { sin, cos, abs, PI, min, max, round, ceil, hypot } = Math
const lerp = (a, b, t) => a + t * (b - a)
const ink = 0x292527,
  black = 0x262a31,
  brass = 0xd6a056,
  honey = 0xffcb71
const stone = 0x8c8880,
  joint = 0x686760
const colors = new Map()
function color(hex) {
  if (!colors.has(hex)) colors.set(hex, new THREE.Color(hex))
  return colors.get(hex)
}

class Facets {
  vertices = []
  colors = []
  indices = []
  // Rotate the roof's local frame when the gable faces the canal.
  perpendicular = false
  vertex([x, y, z], hex, brightness = 1) {
    if (this.perpendicular) this.vertices.push(z, y, -x)
    else this.vertices.push(x, y, z)
    const c = color(hex)
    this.colors.push(c.r * brightness, c.g * brightness, c.b * brightness)
    return this.vertices.length / 3 - 1
  }
  face(a, b, c, d, hex, brightness = 1) {
    const i = this.vertex(a, hex, brightness)
    this.vertex(b, hex, brightness)
    this.vertex(c, hex, brightness)
    this.indices.push(i, i + 1, i + 2)
    if (d) {
      this.vertex(d, hex, brightness)
      this.indices.push(i, i + 2, i + 3)
    }
  }
  // All rectangular parts are specified by horizontal centre and bottom Y.
  panel(x, y, z, w, h, hex, brightness = 1) {
    const l = x - w / 2,
      r = x + w / 2
    this.face([l, y, z], [r, y, z], [r, y + h, z], [l, y + h, z], hex, brightness)
  }
  box(x, y, z, w, h, d, hex) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      f = z + d / 2,
      t = y + h
    this.panel(x, y, f, w, h, hex)
    this.panel(x, y, b, -w, h, hex, 0.81)
    this.face([r, y, f], [r, y, b], [r, t, b], [r, t, f], hex, 0.85)
    this.face([l, y, b], [l, y, f], [l, t, f], [l, t, b], hex, 0.85)
    this.face([l, t, f], [r, t, f], [r, t, b], [l, t, b], hex)
    this.face([l, y, b], [r, y, b], [r, y, f], [l, y, f], hex, 0.65)
  }
  // A tapered painted stroke, also useful for fine latticework.
  stroke(x, y, x1, y1, z, r, hex, tip = r) {
    const dx = x1 - x,
      dy = y1 - y,
      l = hypot(dx, dy)
    const a = (dy / l) * 0.5,
      b = (-dx / l) * 0.5
    this.face(
      [x + a * r, y + b * r, z],
      [x1 + a * tip, y1 + b * tip, z],
      [x1 - a * tip, y1 - b * tip, z],
      [x - a * r, y - b * r, z],
      hex
    )
  }
  mesh(name, glow) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.vertices, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: glow ? 0.58 : 0.87
    })
    const object = new THREE.Mesh(g, material)
    object.name = name
    object.userData.glow = glow
    object.castShadow = !glow
    object.receiveShadow = true
    return object
  }
}

// Tiled slopes are continuous indexed strips with actual raised rows. A
// glazed drip edge follows the same lifted eave as the ends of the rafters.
function tiles(m, house, x0, x1, z0, z1, bottom, rise, up, awning = false) {
  const { tile, roll, wood, random } = house
  const nx = 2 * ceil((x1 - x0) / (awning ? 0.25 : 0.24))
  const rows = awning ? 2 : 4
  const pt = (u, t, dy = 0) => [
    lerp(x0, x1, u),
    bottom + dy + rise * t * (0.83 + 0.17 * t) + up * abs(2 * u - 1) ** 7 * (1 - 0.63 * t),
    lerp(z0, z1, t)
  ]
  const tones = Array.from({ length: nx + 1 }, () => 0.86 + 0.22 * random())
  for (let j = 0; j <= rows; j++) {
    const t = j / rows
    for (let i = 0; i <= nx; i++) {
      const v = m.vertex(pt(i / nx, t, (i % 2) * 0.038), i % 2 ? roll : tile, tones[i] * (1 - 0.18 * t ** 6))
      if (i && j) {
        const a = v - nx - 2
        if (z0 > z1) m.indices.push(a, a + 1, v, a, v, v - 1)
        else m.indices.push(a, v, a + 1, a, v - 1, v)
      }
    }
  }
  for (let i = 0; i < 12; i++) {
    const u = i / 12,
      v = (i + 1) / 12
    m.face(pt(u, 0, -0.17), pt(v, 0, -0.17), pt(v, 0, -0.075), pt(u, 0, -0.075), wood, 0.76)
    m.face(pt(u, 0, -0.075), pt(v, 0, -0.075), pt(v, 0, 0.02), pt(u, 0, 0.02), black)
    const end = awning ? 1 : 0.28
    m.face(pt(u, 0, -0.17), pt(u, end, -0.19), pt(v, end, -0.19), pt(v, 0, -0.17), wood, 0.64)
  }
  for (const u of [0, 1]) {
    m.face(pt(u, 0, -0.17), pt(u, 1, -0.2), pt(u, 1, 0.025), pt(u, 0, 0.025), black)
  }
}

function gable(m, house, x, front, back, peak, height, rise, stepped) {
  const { plaster, roll } = house
  // Traditional fire walls, either a simple ridge profile or stepped
  // horizontal caps. The cap plates are wider than the party wall itself.
  for (const end of [front, back]) {
    const span = peak - end
    if (!stepped) {
      m.face(
        [x, height - 0.1, end],
        [x, height - 0.1, peak],
        [x, height + rise + 0.03, peak],
        [x, height + 0.16, end],
        plaster
      )
      continue
    }
    const n = house.tiers
    let last = height
    for (let i = 0; i < n; i++) {
      const z = end + (span * i) / n,
        z1 = end + (span * (i + 1)) / n
      const y = height + (rise * (i + 1)) / n + 0.28
      for (const sx of [-0.08, 0.08]) {
        m.face(
          [x + sx, height - 0.08, z],
          [x + sx, height - 0.08, z1],
          [x + sx, y, z1],
          [x + sx, y, z],
          plaster
        )
      }
      m.panel(x, last - 0.075, z, 0.16, y - last + 0.08, plaster)
      m.box(x, y - 0.075, (z + z1) / 2, 0.21, 0.085, abs(z1 - z) + 0.08, 0x898681)
      m.box(x, y, (z + z1) / 2, 0.266, 0.11, abs(z1 - z) + 0.18, black)
      m.box(x, y + 0.11, (z + z1) / 2, 0.13, 0.064, abs(z1 - z) + 0.17, roll)
      if (i + 1 < n) m.box(x, y + 0.17, z, 0.14, 0.105, 0.105, black)
      last = y
    }
  }
}

function roof(m, light, house) {
  const { width: w, depth: d, top: y, endOn, random, stepped, roll, plaster } = house
  m.perpendicular = endOn
  const x0 = endOn ? (stepped ? -0.23 : -0.47) : -w / 2 + (stepped ? 0.117 : 0.025)
  const x1 = endOn ? d + (stepped ? 0.02 : 0.28) : w / 2 - (stepped ? 0.117 : 0.025)
  const front = endOn ? w / 2 - 0.022 : 0.64 + random() * 0.22
  const back = endOn ? -w / 2 + 0.022 : -d - 0.28
  const peak = endOn ? 0 : -d * (0.45 + random() * 0.09)
  const rise = min(2.87, (endOn ? w : d) * (0.177 + random() * 0.073))
  const up = 0.09 + random() * 0.18
  for (const end of [front, back]) tiles(m, house, x0, x1, end, peak, y, rise, up)
  for (const sign of [-1, 1]) {
    const x = endOn ? (sign === -1 ? -0.26 : d) : sign * (w / 2 - 0.143)
    gable(m, house, x, endOn ? front - 0.16 : 0.095, endOn ? back + 0.16 : -d, peak, y, rise, stepped)
  }
  // Ridge cap and the short swept returns at the ends.
  m.box((x0 + x1) / 2, y + rise - 0.045, peak, x1 - x0, 0.199, 0.28, black)
  m.box((x0 + x1) / 2, y + rise + 0.15, peak, x1 - x0, 0.073, 0.185, roll)
  if (!stepped) {
    for (const x of [x0 + 0.115, x1 - 0.115]) {
      m.box(x, y + rise + 0.16, peak, 0.225, 0.185, 0.272, black)
      m.box(x, y + rise + 0.34, peak, 0.12, 0.084, 0.15, roll)
    }
  }
  if (!endOn && random() < 0.34) {
    const x = (random() - 0.5) * w * 0.68,
      z = peak - 0.91
    m.box(x, y + rise - 0.9, z, 0.65, 1.39, 0.57, plaster)
    m.box(x, y + rise + 0.36, z, 0.73, 0.16, 0.66, black)
    m.box(x, y + rise + 0.52, z, 0.49, 0.19, 0.45, joint)
    m.box(x, y + rise + 0.71, z, 0.69, 0.115, 0.63, black)
  }
  m.perpendicular = false
  if (!endOn) {
    // A pair of small pierced ceramic attic vents in the party walls.
    const x = w / 2 - (stepped ? 0.053 : 0.136)
    for (const sign of [-1, 1])
      for (const dz of [-0.21, 0.21]) {
        const z = peak + dz,
          h = y + rise * 0.43,
          s = sign * x
        m.face(
          [s, h, z - 0.146],
          [s, h, z + 0.146],
          [s, h + 0.399, z + 0.146],
          [s, h + 0.399, z - 0.146],
          joint
        )
        m.face(
          [s + sign * 0.004, h + 0.05, z - 0.1],
          [s + sign * 0.004, h + 0.05, z + 0.1],
          [s + sign * 0.004, h + 0.349, z + 0.1],
          [s + sign * 0.004, h + 0.349, z - 0.1],
          ink
        )
      }
    // Narrow strips of bounced light under selected eaves.
    if (house.litEave) {
      for (let i = 0; i < 16; i++) {
        const a = i / 16,
          b = (i + 1) / 16,
          e = (u) => y - 0.175 + up * abs(2 * u - 1) ** 7
        light.stroke(lerp(x0, x1, a), e(a), lerp(x0, x1, b), e(b), front + 0.002, 0.031, 0x975023)
      }
    }
  }
  if (endOn) {
    // Attic opening in the canal-facing gable.
    const sill = y + rise * 0.3,
      h = rise * 0.38,
      z = stepped ? 0.37 : 0.282
    m.panel(0, sill, z, 1.22, h, ink)
    for (let i = -3; i <= 3; i++) m.panel(i * 0.163, sill, z + 0.018, 0.043, h, house.wood)
    m.box(0, sill - 0.07, z, 1.41, 0.09, 0.145, joint)
    m.box(0, sill + h, z, 1.36, 0.095, 0.16, house.wood)
  }
}

// The signs are drawn with strokes rather than fonts. Single-character
// trade marks on a hanging board remain available in a texture-free export.
const marks = [
  // 茶
  [
    [0, 8.6, 10, 8.6],
    [2.5, 10, 2.8, 7.3],
    [7.5, 10, 7.2, 7.3],
    [5, 7.9, 3.8, 6.3, 0.2, 4.65],
    [4.9, 7.5, 6.3, 6.2, 9.9, 4.95],
    [1.6, 4, 8.4, 4],
    [5, 5.8, 5, 0.08],
    [3.4, 3, 0.9, 0.54],
    [6.5, 3, 9.2, 0.85]
  ],
  // 酒
  [
    [0.5, 9.5, 2.1, 8.1],
    [0.1, 6.9, 1.7, 5.6],
    [0.4, 0.65, 2.4, 4.33],
    [3, 9.15, 9.9, 9.15],
    [3.4, 0.21, 3.4, 6.9, 9.48, 6.9, 9.48, 0.21],
    [5.38, 9, 5.3, 5.41, 4, 4.32],
    [7.3, 9, 7.22, 4.7, 9.3, 4.7],
    [3.6, 3.07, 9.2, 3.07],
    [3.4, 0.84, 9.4, 0.84]
  ],
  // 米
  [
    [5, 10, 4.9, 0],
    [1.4, 9.12, 3.3, 6.7],
    [8.51, 9.3, 6.58, 6.67],
    [0.15, 5.55, 9.83, 5.55],
    [4.91, 5.46, 3, 3.05, 0.3, 1.04],
    [5, 5.46, 7.2, 3.05, 9.9, 1.34]
  ],
  // 面
  [
    [0.2, 9.21, 9.7, 9.3],
    [4.7, 9, 3.8, 7.1],
    [1, 0.1, 1, 7, 9, 7, 9, 0.1],
    [3.34, 6.94, 3.34, 1],
    [6.64, 6.93, 6.64, 1],
    [3.31, 5, 6.62, 5],
    [3.34, 3, 6.61, 3],
    [1, 0.79, 9, 0.79]
  ],
  // 布
  [
    [0.1, 7.7, 9.8, 7.8],
    [4.4, 10, 2.65, 6, 0.06, 3.54],
    [2.32, 1.02, 2.32, 5.18, 9.04, 5.28, 9, 1.28, 8, 1.72],
    [5.6, 6.52, 5.62, 0.02]
  ],
  // 香
  [
    [8, 9.88, 5, 9.2, 1.3, 8.84],
    [0.4, 7, 9.6, 7],
    [5, 9.21, 5, 4.3],
    [4.4, 6.87, 2.7, 5.45, 0.11, 4.31],
    [5.69, 6.9, 7.3, 5.46, 9.94, 4.63],
    [2.38, 0.13, 2.38, 4.13, 7.74, 4.13, 7.74, 0.13],
    [2.4, 2.43, 7.63, 2.43],
    [2.36, 0.51, 7.63, 0.51]
  ]
]

function sign(m, x, y, z, index, red) {
  const w = 0.84
  m.box(x, y, z, w, 0.92, 0.117, red ? 0x8a271b : 0x292323)
  for (const s of [-1, 1]) {
    m.panel(x + s * 0.37, y + 0.06, z + 0.062, 0.022, 0.8, brass)
    m.panel(x, y + 0.46 + s * 0.39, z + 0.063, 0.75, 0.022, brass)
  }
  for (const path of marks[index]) {
    for (let i = 2; i < path.length; i += 2)
      m.stroke(
        x + (path[i - 2] - 5) * 0.057,
        y + 0.166 + path[i - 1] * 0.059,
        x + (path[i] - 5) * 0.057,
        y + 0.166 + path[i + 1] * 0.059,
        z + 0.068,
        0.058,
        honey,
        0.039
      )
  }
}

function lamp(m, light, x, top, z, size, stretch) {
  const r = size * 0.48,
    h = size * stretch,
    bottom = top - 0.17 - h
  m.box(x, top - 0.22, z, 0.031, 0.31, 0.031, ink)
  m.box(x, top - 0.2, z, size * 0.51, 0.075, size * 0.51, brass)
  m.box(x, bottom - 0.043, z, size * 0.48, 0.066, size * 0.48, brass)
  m.box(x, bottom - 0.28, z, 0.035, 0.24, 0.035, 0x9a2e17)
  m.box(x, bottom - 0.32, z, 0.069, 0.17, 0.069, 0xe4471a)
  const profile = [
    [0, 0.53, 0xac1712],
    [0.14, 0.89, 0xee2a0f],
    [0.52, 1, 0xff5014],
    [0.86, 0.89, 0xeb3017],
    [1, 0.53, 0x941612]
  ]
  for (let row = 0; row < profile.length; row++) {
    const [v, radius, col] = profile[row]
    for (let j = 0; j <= 12; j++) {
      const t = (PI * j) / 6
      const a = light.vertex(
        [x + sin(t) * r * radius, bottom + v * h, z + cos(t) * r * radius],
        col,
        j % 2 ? 0.75 : 1
      )
      if (j && row) light.indices.push(a - 14, a - 13, a, a - 14, a, a - 1)
    }
  }
}

function sash(m, light, house, x, y, z, w, h, door, lit, curtain) {
  const { wood, trim, pattern, random } = house
  const sill = door ? 0.1 : 0.67
  const frame = y + sill
  const paneH = h - sill - 0.345
  const lower = door ? 1.02 : 0.13
  const panels = max(2, round(w / 0.59))
  const step = w / panels
  m.box(x, frame, z, w, paneH, 0.13, wood)
  m.box(x, frame - 0.08, z + 0.04, w + 0.17, 0.135, 0.23, door ? stone : trim)
  m.box(x, frame + paneH - 0.03, z + 0.04, w + 0.13, 0.103, 0.202, wood)
  for (let i = 0; i < panels; i++) {
    const u = x - w / 2 + (i + 0.5) * step
    const ww = step - 0.075,
      hh = paneH - lower - 0.075,
      b = frame + lower
    if (lit && (random() > 0.14 || door)) {
      const tint = [0xc77d3e, 0xbc6d36, 0xd48a49, 0xe3a261][curtain]
      // More light spills through the top of the paper than at sill height.
      const gain = 0.48 + random() * 0.48,
        a = u - ww / 2,
        c = u + ww / 2,
        d = z + 0.079
      const j = light.vertex([a, b, d], tint, gain * 0.53)
      light.vertex([c, b, d], tint, gain * 0.53)
      light.vertex([c, b + hh, d], tint, gain)
      light.vertex([a, b + hh, d], tint, gain)
      light.indices.push(j, j + 1, j + 2, j, j + 2, j + 3)
    } else m.panel(u, b, z + 0.078, ww, hh, random() < 0.6 ? 0x2b3639 : 0x343436)
    // Narrow sash divisions and shaped lattice transom above each panel.
    const transom = b + hh * 0.74
    m.panel(u, transom, z + 0.09, ww, 0.052, trim)
    m.panel(u, b, z + 0.096, 0.036, transom - b, wood)
    if (pattern === 0) {
      m.panel(u, b + hh * 0.29, z + 0.095, ww, 0.032, wood)
      for (const sign of [-1, 1]) m.panel(u + sign * ww * 0.25, transom, z + 0.092, 0.04, hh * 0.26, wood)
    } else if (pattern === 1) {
      for (const s of [-1, 1])
        m.stroke(u + s * ww * 0.45, transom + 0.04, u - s * ww * 0.45, b + hh - 0.015, z + 0.095, 0.046, wood)
    } else {
      for (const sign of [-1, 1]) m.panel(u + sign * ww * 0.25, b, z + 0.092, 0.033, hh, wood)
      m.panel(u, transom + hh * 0.13, z + 0.095, ww, 0.03, trim)
    }
    if (door) {
      m.panel(u, frame + 0.105, z + 0.072, ww - 0.04, 0.715, trim)
      m.panel(u, frame + 0.15, z + 0.081, ww - 0.11, 0.62, wood, 0.72)
      m.panel(u, frame + 0.875, z + 0.081, ww - 0.03, 0.046, trim)
    }
  }
  if (door) {
    for (const s of [-1, 1]) m.box(x + s * 0.096, y + 1, z + 0.105, 0.049, 0.21, 0.053, brass)
  }
}

function gallery(m, house, y, span, n) {
  const { width: w, wood, trim } = house
  m.box(0, y - 0.17, 0.348, w - 0.12, 0.18, 1.04, wood)
  m.box(0, y - 0.19, 0.857, w - 0.11, 0.08, 0.083, trim)
  m.box(0, y + 0.085, 0.775, span, 0.091, 0.076, wood)
  m.box(0, y + 0.807, 0.775, span, 0.113, 0.134, trim)
  m.box(0, y + 0.61, 0.775, span, 0.047, 0.083, wood)
  const pitch = span / n
  for (let i = 0; i <= n; i++) {
    const x = -span / 2 + i * pitch
    m.box(x, y - 0.27, 0.74, 0.146, 1.24, 0.15, wood)
    m.box(x, y + 0.955, 0.74, 0.175, 0.076, 0.175, trim)
    m.box(x, y - 0.26, 0.33, 0.166, 0.127, 1.12, wood)
    for (const sx of [x - 0.07, x + 0.07]) {
      m.face([sx, y - 0.97, 0.02], [sx, y - 0.23, 0.74], [sx, y - 0.16, 0.64], [sx, y - 0.79, 0.01], wood)
    }
    m.face(
      [x - 0.07, y - 0.97, 0.02],
      [x + 0.07, y - 0.97, 0.02],
      [x + 0.07, y - 0.23, 0.74],
      [x - 0.07, y - 0.23, 0.74],
      wood
    )
    if (i === n) break
    const posts = ceil(pitch / 0.25)
    for (let j = 1; j < posts; j++)
      m.box(x + (pitch * j) / posts, y + 0.165, 0.773, 0.054, j % 2 ? 0.64 : 0.45, 0.056, wood)
  }
  for (const sign of [-1, 1]) {
    m.box((sign * span) / 2, y + 0.807, 0.398, 0.108, 0.112, 0.78, trim)
    for (let i = 1; i <= 3; i++) m.box((sign * span) / 2, y, 0.172 * i, 0.059, 0.81, 0.065, wood)
  }
}

function shell(m, light, house, entry) {
  const { width: w, depth: d, top: y, plaster, heights, wood } = house
  m.box(0, 0, -d / 2, w - 0.265, y + 0.025, d, plaster)
  m.box(0, 0, -d / 2, w - 0.198, 0.48, d + 0.064, joint)
  m.box(0, 0.43, -d / 2, w - 0.14, 0.112, d + 0.113, stone)
  m.box(entry, 0, 0.27, 2.47, 0.145, 0.57, stone)
  m.box(entry, 0.14, 0.15, 2.24, 0.136, 0.36, 0xaca79b)
  // Rear walls and narrow side windows stay simple at street scale.
  for (let i = 0; i < heights.length - 1; i++) {
    const b = heights[i] + 0.89,
      h = heights[i + 1] - b - 0.76
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * w * 0.287
      m.panel(x, b, -d - 0.011, -w * 0.19, h, wood)
      m.panel(x, b + 0.056, -d - 0.023, -w * 0.17, h - 0.112, 0x394142)
      m.panel(x, b + 0.045, -d - 0.036, -0.084, h - 0.09, wood)
    }
    for (const sign of [-1, 1]) {
      const x = sign * (w / 2 - 0.105)
      for (const ratio of [0.29, 0.71]) {
        const z = -d * ratio
        const lit = sin(i * 26.75 + sign + ratio * 27 + w * 5) > 0.1
        const panes = lit ? light : m
        panes.face(
          [x, b, z - 0.58],
          [x, b, z + 0.58],
          [x, b + h, z + 0.58],
          [x, b + h, z - 0.58],
          lit ? 0xa7683d : ink
        )
        for (let k = -3; k <= 3; k++) {
          const u = z + k * 0.192
          const s = x + sign * 0.021,
            r = k % 3 ? 0.022 : 0.051
          m.face([s, b, u - r], [s, b, u + r], [s, b + h, u + r], [s, b + h, u - r], wood)
        }
        m.box(x, b - 0.07, z, 0.174, 0.099, 1.37, stone)
        m.box(x, b + h - 0.06, z, 0.145, 0.107, 1.35, wood)
        m.box(x, b + h * 0.68, z, 0.107, 0.056, 1.19, wood)
      }
    }
  }
}

export function buildHouse(width, depth, stories, seed = 1) {
  let state = Number(seed) | 0
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const pick = (items) => items[Math.floor(random() * items.length)]
  // Decorrelation is important for rows seeded with successive integers.
  for (let i = 0; i < 4; i++) random()
  const endOn = random() < 0.21,
    stepped = random() < (endOn ? 0.53 : 0.44)
  const heights = [0.16, 3.29 + random() * 0.31]
  while (heights.length <= stories) heights.push(heights.at(-1) + 2.84 + random() * 0.34)
  const [tile, roll] = pick([
    [0x383e42, 0x595e5f],
    [0x35363b, 0x53545a],
    [0x32353b, 0x495257],
    [0x424341, 0x62625d]
  ])
  const [wood, trim] = pick([
    [0x583126, 0x844f34],
    [0x3b302a, 0x694939],
    [0x603427, 0x8c5034],
    [0x4d3029, 0x724331]
  ])
  const plaster = pick([0xe4dfd1, 0xe8e7dd, 0xf3ede1, 0xdad8d0, 0xecdfc9])
  const house = {
    width,
    depth,
    heights,
    top: heights.at(-1),
    wood,
    trim,
    tile,
    roll,
    plaster,
    stepped,
    endOn,
    random,
    tiers: random() < 0.5 ? 2 : 3,
    pattern: pick([0, 1, 2])
  }
  const m = new Facets(),
    light = new Facets()
  const n = max(2, round(width / (2.5 + 0.6 * random())))
  const span = width - 0.68,
    pitch = span / n
  const door = pick([Math.floor(n / 2), Math.floor((n - 1) / 2)])
  const entry = pitch * (door + 0.5 - n / 2)
  const shop = random() < 0.65,
    galleryFloor = stories > 1 && random() < 0.49 ? 1 : -1
  const timber = random() < 0.42,
    litChance = 0.24 + 0.57 * random()
  const pattern = pick([0, 1, 2, 3]),
    placard = shop && random() < 0.68
  house.litEave = shop || timber
  shell(m, light, house, entry)
  for (let i = 0; i < stories; i++) {
    const base = heights[i],
      top = heights[i + 1],
      h = top - base
    const galleryHere = i === galleryFloor
    const allWood = i === 0 ? shop : timber
    const bay = i > 0 && !galleryHere && random() < 0.45
    const z = bay ? 0.244 : 0.061
    if (allWood || bay) m.box(0, base + 0.09, 0, span + 0.16, h - 0.155, z * 1.8, wood)
    if (bay) m.box(0, base + 0.38, z - 0.03, span + 0.21, 0.136, 0.41, trim)
    m.box(0, top - 0.32, 0.046, span + 0.42, 0.245, 0.195, wood)
    m.box(0, top - 0.125, 0.141, span + 0.46, 0.072, 0.057, trim)
    for (let j = 0; j <= n; j++) {
      const x = -span / 2 + j * pitch
      if (allWood || i === 0 || galleryHere) {
        m.box(x, base, 0.08, 0.166, h, 0.202, wood)
        m.box(x, top - 0.43, 0.122, 0.276, 0.153, 0.294, trim)
        if (i === 0) m.box(x, 0, 0.127, 0.239, 0.324, 0.257, stone)
      }
      if (j === n) break
      const doorway = i === 0 && j === door
      const glass = doorway || allWood
      const windows = glass ? pitch - 0.24 : min(1.97, pitch - 0.53)
      sash(
        m,
        light,
        house,
        x + pitch / 2,
        base,
        z,
        windows,
        h,
        doorway || (shop && i === 0),
        random() < litChance || doorway,
        pattern
      )
    }
    if (galleryHere) {
      gallery(m, house, base, span, n)
      for (let j = 0; j <= n; j++) m.box(-span / 2 + j * pitch, base, 0.711, 0.127, h, 0.134, wood)
      m.box(0, top - 0.25, 0.712, span + 0.16, 0.25, 0.163, wood)
    }
    if ((i + 1 < stories && i + 1 !== galleryFloor) || (endOn && i === stories - 1)) {
      tiles(m, house, -width / 2 + 0.06, width / 2 - 0.06, 0.897, -0.079, top - 0.172, 0.42, 0.08, true)
    }
  }
  const signX = entry + (door > 0 ? -1 : 1) * pitch * 0.5
  if (placard) {
    sign(m, signX, heights[1] - 1.22, 0.273, Math.floor(6 * random()), random() < 0.38)
  }
  // Variable rhythms of lanterns. On quieter homes just one pair; larger
  // shops may place a second line of lamps above the gallery.
  const size = 0.337 + random() * 0.164,
    stretch = pick([1.07, 1.26, 1.61])
  const lampY = heights[1] - (galleryFloor === 1 ? 0.29 : 0.34)
  const line = shop && random() < 0.36
  for (let j = 0; j <= n; j++) {
    if (!line && j !== 0 && j !== n) continue
    const x = lerp(-span / 2 + 0.27, span / 2 - 0.27, j / n)
    if (!placard || abs(x - signX) > 0.51) lamp(m, light, x, lampY, 0.609, size, stretch)
  }
  if (stories > 1 && random() < 0.32) {
    for (const sign of [-1, 1]) lamp(m, light, sign * (span / 2 - 0.42), heights[2] - 0.24, 0.527, 0.33, 1.42)
  }
  // Rolled bamboo blinds and trailing window-box foliage vary the repeating
  // rhythm of timber shops from one floor to the next.
  if (stories > 1 && random() < 0.48) {
    const x = pitch * (Math.floor(n * random()) + 0.5 - n / 2)
    const length = min(2, pitch - 0.36),
      h = 0.28 + 0.62 * random(),
      base = heights[2] - 0.38 - h
    m.box(x, base, 0.404, length, h, 0.028, 0xb18659)
    m.box(x, base - 0.038, 0.405, length + 0.07, 0.088, 0.08, 0x845534)
    for (let j = 0; j < h - 0.07; j += 0.07) m.panel(x, base + j, 0.424, length, 0.011, 0x704a2a)
    for (const s of [-1, 1]) m.panel(x + s * length * 0.31, base, 0.432, 0.034, h + 0.12, 0x62402d)
  }
  if (stories > 1 && random() < 0.53) {
    const x = pitch * (Math.floor(n * random()) + 0.5 - n / 2)
    const y = heights[1] + (galleryFloor === 1 ? 0.85 : 0.56)
    const z = galleryFloor === 1 ? 0.622 : 0.301,
      length = min(1.46, pitch - 0.45)
    m.box(x, y - 0.19, z, length, 0.19, 0.37, 0x783d30)
    m.box(x, y - 0.05, z, length + 0.06, 0.067, 0.412, 0x965a42)
    for (let i = 0; i < 42; i++) {
      const u = x + (random() - 0.5) * length,
        v = z + random() * 0.233 - 0.115
      const dx = (random() - 0.5) * 0.32,
        dz = (random() - 0.5) * 0.217
      const t = y + 0.08 + random() * 0.23
      const tint = pick([0x3e613c, 0x628243, 0x7a9342, 0x466834])
      m.face(
        [u, y, v],
        [u + dx - 0.074, t - 0.09, v + dz],
        [u + dx, t, v + dz],
        [u + dx + 0.076, t - 0.086, v + dz - 0.054],
        tint
      )
      if (i % 4 === 0)
        m.panel(u + dx, t - 0.04, v + dz + 0.067, 0.062, 0.062, pick([0xec9177, 0xdd5b50, 0xeaa59c]))
    }
  }
  roof(m, light, house)
  const group = new THREE.Group()
  group.name = '江南水弄堂'
  group.add(m.mesh('粉墙黛瓦', false), light.mesh('窗灯与灯笼', true))
  return group
}
