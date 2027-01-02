// New scenic map illustrations share the lake, brush and tree primitives of the first edition.
// They are cartographic symbols. Geometry at actual scale lives in the scene directories.
export function landmarks({
  ink,
  ivory,
  gold,
  path,
  row,
  oval,
  group,
  mirror,
  tree,
  water,
  roof,
  houses,
  n
}) {
  const maple = ['#863729', '#b93e24', '#da5b2c', '#e88039', '#f6b85b']
  const ochre = ['#7b4728', '#a56e2f', '#d99026', '#ffb938', '#ffda80']
  const cedar = ['#203642', '#244852', '#32645b', '#4c8472', '#81a07a']
  const dusk = ['#1a3146', '#1d3855', '#284960', '#386882', '#588995']
  const stone = (x, y, s) =>
    group(
      x,
      y,
      s,
      path('M-13 1l5-9 -1-7 8-9 8 5 2 8 7 11Z', '#a49c81', '#4f5f58') +
        path('M-11-1l7-7 -2-7 5-6 2 7 -3 3 6 11Z', '#697665', 'none') +
        path('M7-16l-4 3 3 6 6 5M-6-16l5-6 5 3', 'none', '#ece1b9', 1.6)
    )
  const flying = path('M22 37q5 0 9 6 2-8 10-9M41 28q5 0 8 4 2-5 8-6', 'none', ink, 1.6)
  function garden() {
    // A white waterside gallery and red maples, with the pagoda beyond the pond.
    const ridge =
      oval(106, 90, 79, 27, '#b3cc9a') +
      path('M14 111Q53 62 86 60Q121 35 154 69L194 110Z', '#78998a', 'none') +
      group(
        123,
        25,
        0.65,
        path('M0-17V37M-6-4L-11 49H10L5-5Z', '#fae5ba', ink, 2) +
          row(6, (i) => group(0, i * 8, 0.23 + 0.031 * i, roof(0, 0, 1)))
      ) +
      path('M26 106Q83 38 123 61L157 77 199 112Z', '#65826b', 'none')
    const gallery = group(
      106,
      0,
      1,
      path('M-74 75H78V111H-74Z', '#fbf4df') +
        row(12, (i) =>
          group(
            i * 12 - 65,
            82,
            1,
            path('M-5 0H5V17H-5Z', '#485a4d', 'none') +
              path('M-4 1H4V15H-4Z M0 0V15', 'none', '#d7d9bc', 0.89)
          )
        ) +
        path('M-85 79Q-80 73-72 67H72L85 79Z', ink) +
        path('M-79 81H79', 'none', '#fffbeb', 3)
    )
    const pavilion = group(
      101,
      0,
      1,
      path('M-34 67H34V106H-34Z', '#544836') +
        path('M-44 63Q-24 65-16 49H14Q26 62 43 63Z', '#37484a') +
        row(13, (i) =>
          path('M' + (i * 2.6 - 16) + ' 50l' + n((i - 6) * 2.5) + ' 12', 'none', '#88958b', 1.3)
        ) +
        path('M-35 69H35V77H-35Z', '#feefd2', 'none') +
        row(5, (i) => path('M' + (i * 16 - 32) + ' 69v36', 'none', '#f5efdb', 3.7)) +
        row(4, (i) =>
          group(
            i * 16 - 24,
            88,
            1,
            path('M-6-8V8H6V-8Z', '#879881', 'none') + path('M-6-8L6-3M6-8L-6-3', 'none', '#546257', 1.6)
          )
        ) +
        path('M-52 58Q-38 67-20 64H21Q40 66 52 58L34 71H-33Z', ink) +
        path('M-53 55Q-47 66-22 64H24Q46 65 53 55M-18 48H18', 'none', ink, 3) +
        path('M-45 65Q0 71 45 65', 'none', '#8b9582', 1.25) +
        path('M-38 109V95H38V109Z M-38 91H38', ivory, '#425048', 2) +
        row(11, (i) => path('M' + (i * 7 - 35) + ' 94v11', 'none', '#5a5145', 2)) +
        path('M-44 107H44V111H-44ZM-32 112v5h5v-5M27 112v5h5v-5', ivory)
    )
    return (
      oval(75, 36, 22, 22, '#f9bc65') +
      ridge +
      flying +
      tree(47, 104, 1.17, ochre) +
      tree(145, 113, 1.1, cedar) +
      tree(176, 107, 1.19, maple) +
      tree(30, 112, 0.97, cedar) +
      gallery +
      water() +
      pavilion +
      tree(46, 109, 1.05, maple) +
      tree(17, 112, 0.57, ochre) +
      tree(164, 110, 0.76, ochre) +
      stone(169, 116, 1.02) +
      stone(187, 117, 0.57) +
      stone(34, 114, 0.7) +
      path('M79 117h53M65 120h16m44 0h19M94 123h31', 'none', '#fff5d2', 1.8)
    )
  }
  function ferris() {
    const point = (r, i) => [
      n(107 + Math.cos((i * Math.PI) / 16) * r),
      n(55 + Math.sin((i * Math.PI) / 16) * r)
    ]
    const skyline = row(14, (i) => {
      const x = 16 + i * 13,
        h = [24, 36, 29, 31, 14, 25, 25, 16, 36, 21, 29, 39, 32, 25][i]
      return group(
        x,
        106 - h,
        1,
        path('M-5 0H5V' + h + 'H-5Z', i % 2 ? '#80a8a7' : '#9bb6a9', 'none') +
          row(Math.floor(h / 5), (k) => path('M-3 ' + (k * 5 + 3) + 'h4', 'none', '#f1ebd6', 1.6))
      )
    })
    const cabins = row(32, (i) => {
      const [x, y] = point(50, i)
      return group(
        x,
        y,
        1,
        path('M0-2V2', 'none', ink, 1.4) +
          path(
            'M-3.7 1Q0-1 3.7 1V6Q0 8-3.7 6Z',
            ['#db593b', '#efb64d', '#4c9595', '#b84639'][i % 4],
            ink,
            0.93
          ) +
          path('M-2 2.8H2', 'none', '#fff2d1', 2)
      )
    })
    const rim = row(32, (i) => {
      const a = point(46, i),
        b = point(42, i + 0.5),
        c = point(46, i + 1)
      return path(
        'M107 55L' + a.join(' ') + 'L' + b.join(' ') + 'L' + c.join(' '),
        'none',
        i % 2 ? '#3c6972' : '#57797d',
        0.89
      )
    })
    return (
      oval(163, 43, 23, 23, '#f7a66a') +
      flying +
      skyline +
      mirror(tree(31, 112, 0.79, cedar) + tree(53, 114, 0.63)) +
      water() +
      path('M29 103H187L173 113H41Z', '#d5ddce', ink, 1.45) +
      oval(107, 55, 48, 48, '#d5e8e5') +
      '<circle cx="107" cy="55" r="46" fill="none" stroke="' +
      ink +
      '" stroke-width="4"/>' +
      '<circle cx="107" cy="55" r="46" fill="none" stroke="' +
      ivory +
      '" stroke-width="1.7"/>' +
      '<circle cx="107" cy="55" r="42" fill="none" stroke="#326278" stroke-width="1.6"/>' +
      rim +
      cabins +
      path('M82 110L107 55L132 110', 'none', ink, 7) +
      path('M82 110L107 55L132 110', 'none', '#fff1d2', 4) +
      oval(107, 55, 8.5, 8.5, ink) +
      oval(107, 55, 6, 6, ivory) +
      path('M107 49l1.5 4 4 .5-3.1 2.7.8 4.1-3.2-2.2-3.2 2.2.8-4.1-3.1-2.7 4-.5z', '#ca4a38', 'none') +
      path('M75 108H139V114H75Z', '#e5d8ac', ink, 1.4) +
      mirror(tree(60, 113, 0.41) + tree(31, 112, 0.56) + tree(15, 119, 0.4, cedar)) +
      path('M57 117H156M81 122H118M114 126H130', 'none', '#faf4de', 2)
    )
  }
  function town() {
    const night =
      path('M24 114C27 61 54 19 107 20Q181 20 192 114Z', '#294762', 'none') +
      oval(153, 47, 15, 15, '#ffe3a4') +
      path('M11 106Q33 71 61 73Q106 47 138 69Q173 63 199 106Z', '#416677', 'none') +
      row(12, (i) =>
        oval(52 + i * 8, 50 - 16 * Math.sin(i * 0.29) + 6 * Math.cos(i * 1.52), 0.85, 0.94, '#ffe5ac')
      )
    const pagoda = group(
      106,
      0,
      1,
      path('M0 3V31M-5 23H5', 'none', '#80482e', 3) +
        row(6, (i) => oval(0, 10 + i * 2.6, 2.1 + 0.43 * i, 0.9, '#ffca63')) +
        oval(0, 6, 2.2, 2.2, '#f39e45') +
        row(5, (i) =>
          group(
            0,
            33 + 16.4 * i,
            0.68 + i * 0.096,
            path('M-24 1H24V17H-24Z', '#793525', '#3b2733', 1.7) +
              row(7, (k) => path('M' + (k * 7 - 21) + ' 4v10', 'none', '#ffbd5b', 4.8)) +
              path('M-30 13H30M-31 10H31', 'none', '#b4622c', 2.7) +
              path('M-29 12H29', 'none', '#fed07a', 1.6) +
              path('M-43-4Q-18 0-12-8H12Q18 0 43-4L33 3Q0 5-33 3Z', '#182837', '#542b23', 1.6) +
              path('M-41-5Q-24-1-12-8H12Q19-2 41-5M-39-2Q0 5 39-2', 'none', '#f6b34c', 2.3) +
              path('M-33 3Q0 7 33 3', 'none', '#fff3af', 2.1) +
              oval(-38, 3, 1.4, 2.3, '#ffd277') +
              oval(38, 3, 1.4, 2.3, '#ffd277')
          )
        ) +
        path('M-34 111H34L42 118H-42Z', '#d79146') +
        path('M-38 115H38', 'none', '#ffefac', 2)
    )
    const lotus = group(
      63,
      118,
      0.79,
      path('M0 4Q-10 4-13-4Q-6-5 0 4M0 4Q-6-1 0-10Q6-1 0 4M0 4Q5-5 13-4Q10 4 0 4', '#ffcf76', '#ffd39a')
    )
    return (
      night +
      mirror(tree(57, 109, 0.83, dusk) + tree(30, 113, 0.69, cedar) + houses(48, 74, 0.69)) +
      water() +
      pagoda +
      mirror(tree(28, 116, 0.54, dusk) + tree(53, 111, 0.36, cedar) + lotus) +
      path('M77 121H134M88 125H125', 'none', '#ffdaa3', 2.7)
    )
  }
  function canalStreet() {
    const lamp = (x, y, s) =>
      group(
        x,
        y,
        s,
        path('M0-14V17', 'none', '#7b3828', 2.5) +
          oval(0, 0, 9.5, 10, '#aa3120') +
          oval(0, -1, 7, 9, '#f46026') +
          oval(0, -1, 4.5, 8, '#ffb44a') +
          path('M-4-10H4M-4 9H4', 'none', gold, 2.6)
      )
    const gate = group(
      100,
      51,
      1,
      path('M-39 1V56H-33V1M-22-9V55H-15V-9M15-9V55H22V-9M33 1V56H39V1', '#9e4126') +
        path('M-42 6H42V18H-42Z', '#b04a29') +
        path('M-43 8H43M-43 16H43M-36 12H36', 'none', '#fcd089', 1.8) +
        roof(-31, 4, 0.5) +
        roof(31, 4, 0.5) +
        path('M-24-9H24V10H-24Z', '#c26434') +
        roof(0, -10, 0.86) +
        path('M-15-5H15V8H-15Z', ink, gold, 2) +
        path(
          'M-12-2h7m-3-1v3m-3 5V0h6v5m-5-3h4m-2 0v3M-1-3v8l2-1M-3 1h6M2-3L0-1m0 2 3 4M6-3 4-1m2 1L4 2m1-1v4m2-7h3m-1-1v3M7 0h3M7 2h3m-1 0v2M7 4h3m1-6h2m-2 2h2m-1 0v5',
          'none',
          ivory,
          0.8
        ) +
        lamp(-28, 26, 0.58) +
        lamp(28, 26, 0.58)
    )
    const boat = group(
      117,
      116,
      1,
      path('M-37-6Q-6 0 38-7L31 1H-29Z', '#70361e', ink, 1.5) +
        path('M-22-6V-19H21V-6Z', '#ffba60') +
        row(6, (i) => path('M' + (i * 8 - 20) + '-18v13', 'none', '#752e22', 2.4)) +
        path('M-28-17Q-22-27-12-26H12Q22-27 27-17Z', ink) +
        path('M-26-17H26M-29-4H32', 'none', '#efa649', 1.6) +
        lamp(25, -10, 0.4)
    )
    return (
      oval(107, 72, 77, 56, '#335975') +
      oval(129, 37, 21, 21, '#ffdd93') +
      tree(54, 96, 1.05, dusk) +
      tree(165, 89, 1.26, cedar) +
      water() +
      path('M11 98L95 94 43 117 17 112ZM201 96L133 93 174 115 196 111Z', '#988677') +
      houses(152, 55, 0.82) +
      gate +
      houses(39, 51, 1) +
      houses(174, 70, 0.63) +
      tree(16, 107, 0.47, cedar) +
      tree(191, 104, 0.48, cedar) +
      path('M12 30Q46 58 90 23M152 28Q175 49 198 37', 'none', ink, 1.7) +
      lamp(23, 45, 0.89) +
      lamp(46, 49, 0.76) +
      lamp(68, 44, 0.61) +
      lamp(179, 49, 0.9) +
      boat +
      path('M81 122h49m-23 4h31M42 116h20', 'none', '#ffce76', 2.8)
    )
  }
  function xuelang() {
    const hall = row(5, (i) => {
      const y = 21 + 12 * i,
        k = 0.5 + 0.073 * i
      return group(
        92,
        y,
        k,
        path('M-30 1H30V19H-30Z', '#873e2a') +
          row(7, (j) => path('M' + (j * 8 - 24) + ' 4v11', 'none', '#ffd990', 3.8)) +
          path('M-37 12H37M-36 17H36', 'none', ink, 2.5) +
          roof(0, 0, 1) +
          path('M-28 9H28', 'none', gold, 1.3)
      )
    })
    const mill = group(
      151,
      82,
      0.95,
      path('M-13 15L-8-20H8L13 15Z', '#c95734') +
        path('M-13-19L0-34 13-19Z', ink) +
        path('M-4 13V3A4 4 0 0 1 4 3V13', ink) +
        row(
          4,
          (i) =>
            '<g transform="translate(0 -14) rotate(' +
            (i * 90 + 32) +
            ')">' +
            path('M0 0V-30L8-30V-8H0Z', ivory, ink, 1.2) +
            path('M0-14H8M0-21H8M0-27H8', 'none', '#a48664', 1.4) +
            '</g>'
        ) +
        oval(0, -14, 3.6, 3.6, gold)
    )
    const meadow = path('M8 101Q48 66 145 88Q195 88 205 105Q193 132 97 129Q35 128 8 101Z', '#536e48', 'none')
    const rows = row(9, (i) => {
      const x = 15 + i * 20,
        z = 63 + 10 * i
      const point = (t) => [
        n(z + (x - z) * t - 15 * Math.sin(t * Math.PI)),
        n(89 + 5 * ((i - 4) / 4) ** 2 + t * (37 - 20 * ((i - 4) / 4) ** 2))
      ]
      return (
        path('M' + point(0) + ' Q' + (x - 19) + ',99 ' + point(1), 'none', '#774f98', 9) +
        row(13, (j) => {
          const [u, v] = point(j / 13)
          return (
            oval(u, v, 4 + (3 * j) / 13, 2.6 + j / 9, ['#b293de', '#9d79c6', '#ceacec'][(i + j) % 3]) +
            oval(u - 2, v - 1, 1.6, 0.85, '#f4cdf3') +
            oval(u + 3, v + 1, 1.3, 1.3, '#68408a')
          )
        })
      )
    })
    return (
      oval(137, 32, 17, 17, '#f6a658') +
      flying +
      path('M11 99Q66 14 109 68Q153 39 199 98Z', '#84ad8d', 'none') +
      hall +
      path('M13 100Q64 46 133 84Q167 67 198 103Z', '#316354', 'none') +
      tree(45, 91, 0.7) +
      tree(71, 94, 0.48, cedar) +
      tree(177, 94, 0.65) +
      tree(123, 89, 0.41) +
      mill +
      meadow +
      rows
    )
  }
  return {
    'jichang-garden': garden(),
    'lihu-wheel': ferris(),
    nianhuawan: town(),
    'nanchang-street': canalStreet(),
    'xuelang-mountain': xuelang()
  }
}
