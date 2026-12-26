import layout from '../assets/layout.json' with { type: 'json' }
import { sampleRoute } from './route.js'
import { V } from '../../../shared/math.js'

// Local metres. The camera is sampled every 2% of the Catmull–Rom ride in route.js.
const center = [-33, -54]
const span = 460
const trail = Array.from({ length: 51 }, (_, i) => {
  const { x, z } = sampleRoute(i / 50, V())
  return [x, z]
})

// Secondary buildings from town.js, reduced to metre-rounded footprints.
const houses = [
  [-3, -192, 11, 12],
  [36, -191, 9, 14],
  [-1, -157, 10, 11],
  [164, -154, 9, 11],
  [184, -156, 14, 9],
  [-2, -139, 12, 11],
  [127, -137, 11, 11],
  [145, -137, 10, 11],
  [164, -138, 11, 9],
  [183, -138, 9, 14],
  [127, -118, 11, 13],
  [147, -118, 9, 11],
  [166, -117, 11, 11],
  [73, -100, 12, 10],
  [146, -101, 13, 11],
  [165, -101, 13, 10],
  [183, -99, 12, 11],
  [-39, -83, 10, 13],
  [35, -83, 10, 11],
  [73, -84, 14, 10],
  [108, -83, 9, 12],
  [182, -82, 11, 12],
  [-38, -67, 14, 8],
  [108, -65, 14, 11],
  [-38, -49, 13, 11],
  [36, -49, 11, 11],
  [71, -47, 14, 8],
  [92, -48, 10, 11],
  [165, -48, 8, 13],
  [72, -30, 9, 10],
  [-58, -12, 15, 9],
  [-39, -12, 11, 10],
  [71, -12, 9, 11],
  [-39, 6, 11, 14],
  [35, 6, 8, 11],
  [-58, 24, 14, 10],
  [-38, 24, 12, 11],
  [72, 23, 11, 8],
  [92, 23, 10, 12],
  [109, 24, 13, 10],
  [-57, 42, 13, 8],
  [35, 42, 9, 12],
  [90, 42, 12, 9],
  [109, 43, 11, 10],
  [-59, 62, 13, 10],
  [-39, 61, 12, 8],
  [71, 63, 11, 13],
  [91, 60, 12, 9],
  [108, 61, 9, 10],
  [-57, 80, 12, 11],
  [36, 79, 11, 10],
  [72, 78, 11, 10],
  [91, 78, 11, 9],
  [109, 78, 13, 8]
]
const walks = [
  [
    [-26, -7],
    [-28, -80],
    [-24, -131],
    [-20, -165],
    [-3, -211]
  ],
  [
    [0, -7],
    [0, -60],
    [27, -93],
    [30, -152]
  ],
  [
    [-37, -34],
    [32, -34]
  ],
  [
    [-39, -154],
    [-23, -154]
  ]
]

function paint(ctx, xy) {
  const scale = 320 / span
  const ink = '#254b42'
  const paper = '#f6f2e4'
  const cream = '#fff9e9'
  let seed = 1620
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function disc(x, y, r, colour) {
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * Math.PI)
    ctx.fill()
  }
  function pen(path, colour, width) {
    ctx.lineWidth = width
    ctx.strokeStyle = colour
    ctx.stroke(path)
  }
  function path(lines, close = false) {
    const p = new Path2D()
    for (const points of lines) {
      p.moveTo(...xy(...points[0]))
      for (let i = 1; i < points.length; i++) p.lineTo(...xy(...points[i]))
      if (close) p.closePath()
    }
    return p
  }
  function wash(x, y, r, colour) {
    const gradient = ctx.createRadialGradient(x, y, r * 0.15, x, y, r)
    gradient.addColorStop(0, colour)
    gradient.addColorStop(1, colour.slice(0, 7) + '00')
    disc(x, y, r, gradient)
  }

  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, 320, 200)
  ctx.clip()
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 320, 200)
  wash(25, 86, 132, '#99b598')
  wash(304, 114, 110, '#cdd9bd')
  wash(160, 26, 76, '#bdcdad')
  // The western side of the lake is wooded. Contour-like brush strokes
  // suggest the folds of the hillside without claiming surveyed heights.
  for (let j = 0; j < 13; j++) {
    const p = new Path2D()
    p.moveTo(13 + j * 6, -1)
    for (let y = 0; y <= 205; y += 2)
      p.lineTo(
        14 +
          j * 5.75 +
          14 * Math.sin(y * 0.043 - 2 + j * 0.04) +
          8 * Math.sin(y * 0.072 + 2) +
          0.8 * Math.sin(y * 0.23 - j * 0.6),
        y
      )
    pen(p, '#688c7238', 0.65)
  }
  function crown(x, y, r, pink = false) {
    const colour = pink ? '#da9784' : ['#4c7864', '#628e75', '#83a074', '#8baf8f'][Math.floor(4 * random())]
    disc(x + 0.4, y + 0.8, r, '#385a4c30')
    disc(x, y, r, colour + 'b9')
    disc(x - r * 0.37, y - r * 0.37, r * 0.65, pink ? '#ffceae' : '#f2f1c953')
  }
  for (let i = 0; i < 440; i++) {
    const x = random() * 94,
      y = random() * 208 - 4
    const edge = 70 - 23 * Math.cos(y * 0.029) - 12 * Math.cos(y * 0.049)
    if (x > edge) continue
    crown(x, y, 1.42 + 3.39 * random())
  }
  for (let [x, z, r] of [
    [-131, 9, 49],
    [-87, -46, 31],
    [-65, -195, 44],
    [-4, -124, 31],
    [76, -46, 30],
    [127, 14, 41],
    [162, -64, 37],
    [24, 61, 43]
  ]) {
    for (let j = 0; j < 28; j++)
      crown(
        ...xy(x + (random() - 0.5) * r * 2, z + (random() - 0.5) * r * 2),
        1.25 + random() * 1.86,
        j % 12 === 3
      )
  }

  // Brush-stroke pines break up the flatter mass of the hill on the west bank.
  for (const [x, y, h] of [
    [8, 35, 17],
    [19, 43, 22],
    [39, 46, 13],
    [38, 67, 18],
    [54, 73, 23],
    [23, 117, 19],
    [58, 113, 20],
    [69, 119, 15],
    [83, 142, 19],
    [94, 144, 16],
    [67, 171, 20],
    [33, 190, 17],
    [307, 104, 17],
    [292, 152, 13]
  ]) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(h / 20, h / 20)
    ctx.fillStyle = '#586a4a'
    ctx.fillRect(-0.65, -7, 1.3, 7)
    for (let j = 0; j < 3; j++) {
      ctx.translate(0, -3.8)
      ctx.scale(0.84, 0.88)
      ctx.fillStyle = ['#396954', '#508164', '#659174'][j]
      ctx.fill(
        new Path2D('M0 -11 Q-3 -4 -8 0 Q-5 .7 -3 .1 L-3.8 1.4 Q0 .6 3.5 1.5 L3 .2 Q6 1 8 0 Q3 -3 0 -11')
      )
    }
    ctx.restore()
  }

  const lake = path([...layout.water, ...layout.islands], true)
  pen(lake, '#e1dfbc', 3)
  ctx.fillStyle = '#8ac9c3'
  ctx.fill(lake, 'evenodd')
  ctx.save()
  ctx.clip(lake, 'evenodd')
  wash(...xy(-87, -135), 42, '#5baea8')
  pen(lake, '#5094848c', 2.7)
  pen(lake, '#fffbe0cf', 1.1)
  ctx.fillStyle = '#f7fff79c'
  for (let i = 0; i < 468; i++) ctx.fillRect(random() * 320, random() * 199, 2 + random() * 7, 0.56)
  ctx.restore()

  const roads = path([...layout.paths, ...walks])
  pen(roads, '#c5b997', 5.3)
  pen(roads, cream, 4.2)
  const street = path([
    [
      [0, 6],
      [0, 130]
    ]
  ])
  pen(street, '#d0ae7a', 10.3)
  pen(street, '#ffe7b3', 8.8)
  disc(...xy(0, 0), 13.25, '#dbb67b')
  disc(...xy(0, 0), 12.35, '#ffe9bd')

  // Pitched roofs, with the ridge parallel to the longer facade.
  function roof(x, z, w, d, angle = 0, main = false) {
    ctx.save()
    ctx.translate(...xy(x, z))
    ctx.rotate(angle + (w < d ? Math.PI * 0.5 : 0))
    const a = Math.max(w, d) * scale * 0.5,
      b = Math.min(w, d) * scale * 0.5
    ctx.fillStyle = main ? '#b5724b' : '#a49c83'
    ctx.fillRect(0.4 - a, 1 - b, 2 * a, 2 * b)
    ctx.fillStyle = main ? '#39494a' : '#65756e'
    ctx.fillRect(-a, -b, a * 2, b * 2)
    ctx.fillStyle = main ? '#697879' : '#94a298'
    ctx.fillRect(-a, -b, a * 2, b)
    ctx.fillStyle = main ? '#eac88f' : '#e4e2c6'
    ctx.fillRect(-a * 0.77, -0.26, a * 1.54, 0.52)
    ctx.restore()
  }
  for (const house of houses) roof(...house)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const z = 19.5 + i * 10.55
      roof(side * 11, z, 7.8, 9.6, 0, true)
      disc(...xy(side * 5.15, z), 0.95, '#c55a39')
    }
    for (let i = -1; i <= 1; i++) roof(side * 21.3, i * 10, 8.1, 9.5, 0, true)
    for (let i = 0; i < 3; i++) roof(side * (5.6 + 10.4 * i), -20.8, 9.4, 8.1, 0, true)
    for (let j = 0; j < 7; j++) crown(...xy(side * 15.5, -34 - j * 9.6), 2.35, j % 3 !== 1)
    for (let z of [-9, 9, 17.6, 41.3]) crown(...xy(side * (z <= 9 ? 13 : 7), z), 2.36, true)
  }
  const gallery = path([
    [
      [-121, -182],
      [-137, -138],
      [-122, -104]
    ]
  ])
  pen(gallery, '#cc975d', 5.2)
  pen(gallery, '#505e5a', 3.3)
  for (let [x, z, w, d, angle] of [
    [-137, -138, 23, 14, 1.69],
    [-121, -182, 16, 10, 1.02],
    [-122, -104, 16, 10, 2.3]
  ])
    roof(x, z, w, d, -angle, true)
  ctx.save()
  ctx.translate(...xy(-39, -148))
  ctx.fillStyle = '#a97950'
  ctx.fillRect(-4, -9, 8, 18)
  ctx.fillStyle = '#e9c48c'
  for (let j = 0; j < 8; j++) ctx.fillRect(-3.22, -8.2 + 2.1 * j, 6.85, 1.76)
  for (let y of [-7.25, 0, 7.25]) disc(-3.8, y, 0.84, '#ffefb8')
  ctx.restore()
  for (let z = -163; z <= -109; z += 8) crown(...xy(-30, z), 2.1, z % 3 === 0)

  // Lotus fountain and the five eaves are intentionally enlarged.
  ctx.save()
  ctx.translate(...xy(-83, -149))
  for (let i = 0; i < 10; i++) {
    ctx.rotate(Math.PI / 5)
    ctx.beginPath()
    ctx.ellipse(0, -4.3, 1.95, 4.1, 0, 0, Math.PI * 2)
    ctx.fillStyle = i % 2 ? '#cb6c64' : '#ee9a78'
    ctx.fill()
    ctx.strokeStyle = cream
    ctx.lineWidth = 0.73
    ctx.stroke()
  }
  disc(0, 0, 2.17, '#ffe196')
  ctx.restore()

  ctx.save()
  ctx.translate(...xy(0, 0))
  ctx.translate(0, 1.8)
  ctx.fillStyle = '#ba5131'
  ctx.fillRect(-0.69, -13.3, 1.38, 7)
  disc(0, -13.3, 1.03, '#bb7728')
  for (let i = 4; i >= 0; i--) {
    const w = 7 - i * 0.81,
      y = 2 - i * 3.09
    ctx.fillStyle = '#af502d'
    ctx.fillRect(-w * 0.62, y, w * 1.24, 2.89)
    ctx.fillStyle = '#ffdf8f'
    for (let k = -1; k <= 1; k++) ctx.fillRect(k * w * 0.34 - 0.41, y + 0.74, 0.82, 1.44)
    ctx.beginPath()
    ctx.moveTo(0, y - 2.34)
    ctx.quadraticCurveTo(w * 0.56, y, w, y - 0.81)
    ctx.quadraticCurveTo(w * 0.86, y + 1.08, 0, y + 0.86)
    ctx.quadraticCurveTo(-w * 0.86, y + 1.08, -w, y - 0.81)
    ctx.quadraticCurveTo(-w * 0.56, y, 0, y - 2.34)
    ctx.fillStyle = '#353f41'
    ctx.fill()
    ctx.strokeStyle = '#ffdc93'
    ctx.lineWidth = 0.61
    ctx.stroke()
  }
  ctx.restore()

  function label(x, z, text, colour, size = 13) {
    const [u, v] = xy(x, z)
    ctx.font = 'bold ' + size + 'px "Songti SC","STSong","Noto Serif CJK SC",serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 3.85
    ctx.strokeStyle = '#fffbea'
    ctx.strokeText(text, u, v)
    ctx.fillStyle = colour
    ctx.fillText(text, u, v)
  }
  for (let [x, z] of [
    [42, 0],
    [45, 49]
  ]) {
    const lead = path([
      [
        [25, z],
        [x - 4, z]
      ]
    ])
    pen(lead, '#fff9e7', 2.1)
    pen(lead, '#86552d', 0.85)
  }
  label(-83, -119, '五灯湖', '#1c6864')
  label(68, 0, '拈花塔', '#8d381e', 14)
  label(81, 49, '香月花街', ink)
  wash(308, 13, 45, '#f6f2e4ee')
  ctx.restore()
}

export default { center, span, paint, trail }
