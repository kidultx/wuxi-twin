// Original miniature landmark drawings for the city map. All units are SVG viewBox units.
import { landmarks } from './landmarks.mjs'
import { writeFileSync } from 'node:fs'
let seed = 1149
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const n = (x) => Math.round(x * 10) / 10
const row = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('')
const ink = '#253f3f',
  gold = '#cf9452',
  ivory = '#fff8df',
  pine = '#2c6055'
const path = (d, c = 'none', stroke = ink, w = 1) =>
  '<path d="' + d + '" fill="' + c + '" stroke="' + stroke + '" stroke-width="' + w + '"/>'
const oval = (x, y, w, h, c) =>
  '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(w) + '" ry="' + n(h) + '" fill="' + c + '"/>'
const group = (x, y, k, a) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' + a + '</g>'
const mirror = (d) => d + '<g transform="translate(212) scale(-1 1)">' + d + '</g>'
function tree(x, y, s, pink = false) {
  const colors = Array.isArray(pink)
    ? pink
    : pink
      ? ['#b15351', '#d87b77', '#ec9894', '#f9b6aa', '#ffe0cc']
      : ['#254d43', '#28675a', '#488569', '#7d9d68', '#bdbe7b']
  const trunk =
    path('M-3 0Q-1-23-5-38L0-29 10-35 2-22 3 0Z', '#594734') +
    path('M1-8 -14-29 M0-10 16-27', 'none', '#584736', 2)
  return group(
    x,
    y,
    s,
    trunk +
      row(4, (i) => {
        let x = [-13, 13, -2, 3][i],
          y = [-24, -27, -34, -44][i]
        return (
          oval(x, y, 14, 10, colors[0]) +
          row(25, (k) => {
            let a = 6.28 * rnd(),
              r = 4 + rnd() * 10
            let dy = Math.sin(a) * r * 0.64 - k / 5
            return oval(
              x + r * Math.cos(a),
              y + dy,
              2 + rnd() * 6,
              2 + rnd() * 4,
              colors[Math.min(4, Math.max(0, Math.floor(1.6 - dy * 0.14 + rnd() * 1.2)))]
            )
          })
        )
      })
  )
}
function water() {
  return (
    oval(106, 119, 96, 8, '#79a9a0') +
    row(47, () => {
      let x = 34 + rnd() * 144,
        y = 112 + rnd() * 19
      return oval(
        x,
        y,
        rnd() * 23 + 2,
        0.42 + rnd() * 0.8,
        [ivory, '#c3e1d3', '#397975', '#6a9f95'][Math.floor(rnd() * 4)]
      )
    })
  )
}
const distant =
  path('M10 110Q38 68 46 78L64 59L87 77L117 60L130 66L153 44L186 85L198 110Z', '#8cad93', 'none') +
  path('M10 113L48 86L57 90L80 68L103 99L128 75L146 84L162 63L201 112Z', '#467967', 'none') +
  oval(151, 34, 16, 16, '#e99068') +
  path('M21 52q9-1 13 5 0-7 10-10m4-11q6 1 9 5 2-6 8-6')
function roof(x, y, s) {
  return group(
    x,
    y,
    s,
    path('M-46-4Q-23 1-9-12H9Q23 1 46-4L38 3Q0 8-38 3Z', ink) +
      path('M-43-6Q-20-3-8-14H8Q20-3 43-6', 'none', ink, 2.6) +
      path('M-39 2Q0 6 39 2', 'none', gold, 1.6) +
      row(9, (i) => path('M' + (i * 4 - 16) + '-8 l' + (i - 4) * 3 + ' 9', 'none', '#7b9691', 0.85))
  )
}
function tower() {
  return (
    path('M106 6V31M103 16H109', 'none', ink, 2) +
    oval(106, 10, 2.6, 2.6, gold) +
    [0.68, 0.86, 1]
      .map((s, i) => {
        let y = 34 + 22 * i
        return (
          group(
            106,
            y,
            s,
            path('M-28 1H28V29H-28Z', '#b6482b') +
              row(7, (i) => path('M' + (i * 8 - 24) + ' 1v25', 'none', i % 2 ? '#fcdfad' : '#702d26', 4)) +
              path('M-35 25H35M-35 18H35', 'none', ink, 2) +
              row(11, (j) => path('M' + (j * 6.6 - 33) + ' 17v9', 'none', '#9c4220', 1.7))
          ) + roof(106, y, s)
        )
      })
      .join('')
  )
}
function arch(high) {
  let r = high ? 26 : 18,
    Y = high ? 80 : 95
  return (
    path('M16 116 Q106 ' + (Y * 2 - 125) + ' 196 116 Z', '#ded0af') +
    path('M16 116 Q106 ' + (Y * 2 - 125) + ' 196 116', 'none', '#594d40', 4) +
    path('M19 115 Q106 ' + (Y * 2 - 125) + ' 193 115', 'none', ivory, 2.5) +
    row(4, (i) =>
      path('M' + (62 + i * 9) + ' ' + (113 - 6 * i) + 'h' + (88 - i * 18), 'none', '#b4a485', 0.8)
    ) +
    path(
      'M' + (106 - r - 3) + ' 116a' + (r + 3) + ' ' + (r + 3) + ' 0 0 1 ' + (2 * r + 6) + ' 0Z',
      '#fbefd3'
    ) +
    path('M' + (106 - r) + ' 116a' + r + ' ' + r + ' 0 0 1 ' + 2 * r + ' 0Z', ink) +
    path('M' + (112 - r) + ' 116Q108 ' + (116 - 1.71 * r) + ' ' + (105 + r) + ' 116', '#90b8a8', 'none') +
    row(15, (i) => {
      let x = i * 10 - 70,
        y = Y - 4.5 + (120 - Y) * (x / 90) ** 2
      return path('M' + (x + 106) + ' ' + n(y - 5) + 'v5', 'none', '#504838', 1.25)
    }) +
    path('M29 104Q106 ' + (Y * 2 - 123) + ' 183 104', 'none', '#655441', 1.7)
  )
}
function houses(x, y, s) {
  return group(
    x,
    y,
    s,
    path('M-31 0H31V58H-31Z', ivory) +
      path('M-31 8H31V12H-31ZM-31 27H31V54H-31Z', ink) +
      row(
        5,
        (i) =>
          path('M' + (i * 12 - 24) + ' 15v10', 'none', '#55392f', 8) +
          path('M' + (i * 12 - 24) + ' 32v16', 'none', '#e89b56', 6)
      ) +
      roof(0, 31, 0.86) +
      roof(0, 5, 0.87) +
      row(3, (i) => oval(i * 23 - 23, 38, 3.4, 5.8, '#ce482b')) +
      path('M-36-1V-10L-26-11V-17H-22V4H-36Z', ivory)
  )
}
const statue =
  oval(106, 40, 28, 28, '#f8dfa1') +
  oval(106, 40, 25, 25, '#f3efc7') +
  path(
    'M83 106L87 76Q76 83 76 51L83 47L87 40L98 36L99 27L113 27L114 36L123 39Q132 40 134 68L131 88L124 90L126 106Z',
    'url(#bronze)'
  ) +
  path('M95 19q10-12 22 0l-2 10-7 6h-5l-7-6Z', '#edbb70') +
  path('M95 26Q90 11 101 9C102 3 112 4 112 10Q122 13 116 26L113 18Q106 20 98 18Z', '#403928') +
  path(
    'M98 23l5 1m6 0 4-1m-7 1-1 3h2m-4 2h6M97 35Q100 41 115 35M96 37Q100 55 121 39C113 66 90 58 93 40M95 59Q114 67 121 45L118 80L121 100M93 64Q106 76 116 58Q103 91 94 69L92 99M102 72L99 100M107 84L106 102M113 69V101M86 69Q92 61 86 45M125 43L122 62L131 65M124 53L130 59M78 55L85 52',
    'none',
    '#68462d',
    1.4
  ) +
  path('M77 52L74 43V33Q76 31 77 34V40L79 31H82L83 40L87 37L88 39L84 48L83 52Z', '#efbe75') +
  path('M124 65L131 66L130 77L128 82L124 80Z', '#dfaa65') +
  path('M67 118L73 106H139L145 118Z', '#d5bd92') +
  row(11, (i) => path('M' + (75 + 6 * i) + ' 109v6', 'none', '#604737', 2)) +
  row(9, (i) => oval(i * 7 + 78, 103, 5, 4, '#875a27') + oval(i * 7 + 78, 101, 4, 3.4, '#ffd38a'))
const base = mirror(tree(40, 112, 0.99) + tree(62, 103, 1.15))
const cliff = mirror(tree(30, 116, 0.81) + tree(56, 120, 0.61) + tree(16, 116, 0.45))
const drawings = {
  yuantouzhu:
    distant +
    base +
    tower() +
    water() +
    arch(false) +
    mirror(
      tree(38, 111, 1.04, true) + tree(62, 102, 0.72, true) + tree(21, 111, 0.6, true) + tree(34, 116, 0.34)
    ),
  lingshan:
    base +
    path('M10 106Q106 31 202 106L180 118H29Z', '#619672', 'none') +
    mirror(tree(61, 102, 1.09) + tree(37, 108, 0.83)) +
    water() +
    statue +
    cliff,
  qingmingqiao:
    distant +
    base +
    houses(60, 39, 1.22) +
    houses(26, 67, 0.74) +
    houses(145, 59, 0.84) +
    houses(174, 51, 1.1) +
    water() +
    arch(true) +
    mirror(tree(18, 115, 0.53)) +
    path('M115 117h44l-5 5h-33Z', '#6e4127') +
    path('M123 116Q136 99 151 116Z', '#80442d')
}
Object.assign(
  drawings,
  landmarks({ ink, ivory, gold, path, row, oval, group, mirror, tree, water, roof, houses, n })
)
for (const [id, body] of Object.entries(drawings))
  writeFileSync(
    'scenes/' + id + '/assets/marker.svg',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 212 136" stroke-linejoin="round" stroke-linecap="round"><defs><linearGradient id="bronze"><stop stop-color="#ba853f"/><stop offset=".35" stop-color="#fbdb94"/><stop offset=".68" stop-color="#a06931"/><stop offset="1" stop-color="#f0bd71"/></linearGradient></defs>' +
      body +
      '</svg>'
  )
