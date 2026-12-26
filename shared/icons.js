export const icons = {
  walk: '<circle cx="13.6" cy="4.1" r="2.1"/><path d="m4 12 3.4-3.8 4-.2 4.2 5 4.4.5M11.4 8 10 14l4.5 2.4 1.9 5.4M10 14l-2 5.5-4 2"/>',
  wheel:
    '<circle cx="12" cy="10.7" r="8.4"/><path d="m6.5 22 5.5-11 5.5 11M12 2v8.6M4 8l8 2.6L20 8m-15 7 7-4.4 7 4.4M5 22h14"/><circle cx="12" cy="10.7" r="1.4"/>',
  restart: '<path d="M3.5 10A8.6 8.6 0 1 1 5 17M3.5 3.8V10H10"/>',
  locate:
    '<circle cx="12" cy="12" r="7.5"/><path d="M12 2v4m10 6h-4M2 12h4m6 10v-4"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>',
  chapter: '<path d="M3 4.5h6l3 2 3-2h6v14h-6l-3 2-3-2H3zM12 6.5v14"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  shrink: '<path d="M3 8h5V3m8 0v5h5M3 16h5v5m13-5h-5v5"/>',
  info: '<circle cx="12" cy="12" r="9.1"/><path d="M10.8 11h1.4v5.5h1.1M12 7.5h.01" stroke-width="2.1"/>',
  arrow: '<path d="m6 9 6 6 6-6"/>',
  go: '<path d="m10 6 6 6-6 6" stroke-width="2"/>',
  mini: '<path d="M14 4h6v6M4 14v6h6m9-15-5 5m-9 9 5-5"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 1.4V4m0 16v2.6M1.4 12H4m16 0h2.6M4.5 4.5l1.8 1.8m11.4 11.4 1.8 1.8m0-15-1.8 1.8M6.3 17.7l-1.8 1.8"/>',
  rise: '<path d="M2 17h20M5 20h14M7 14a5 5 0 0 1 10 0M2 14h2m16 0h2M4 7l2 2m12 0 2-2M12 6V1.8M9.5 4 12 1.8 14.5 4"/>',
  set: '<path d="M2 17h20M5 20h14M7 14a5 5 0 0 1 10 0M2 14h2m16 0h2M4 7l2 2m12 0 2-2M12 1v5M9.5 3.5 12 6l2.5-2.5"/>',
  moon: '<path d="M20.8 13.5a9 9 0 0 1-10.4-10.4A9 9 0 1 0 20.8 13.5Zm-3-11v6m-3-3h6"/>',
  cherry:
    Array.from(
      { length: 5 },
      (_, j) =>
        '<path fill="currentColor" stroke="none" transform="rotate(' +
        j * 72 +
        ' 12 12)" d="M12 11C7.3 7.6 7.3 3.5 10.9 1L12 3l1.1-2C16.7 3.5 16.7 7.6 12 11Z"/>'
    ).join('') + '<circle cx="12" cy="12" r="1" fill="currentColor"/>',
  leaf: '<path d="M4 17C.5 7 11 6 20 3c0 12-4 19-14 15m-4 3 12-11"/>',
  autumn:
    '<path d="m12 2 2.5 6.5L18 6l-.7 6 4.7-1-2 4 1 1-8 1.5L12 22l-1-4.5L3 16l1-1-2-4 4.7 1L6 6l3.5 2.5Z"/>',
  snow: Array.from(
    { length: 6 },
    (_, j) => '<path transform="rotate(' + j * 60 + ' 12 12)" d="M12 12V1.6M9 4l3 2.4L15 4"/>'
  ).join(''),
  layers: '<path d="m2.5 7 9.5-5 9.5 5-9.5 5zM2.5 12l9.5 5 9.5-5M2.5 17l9.5 5 9.5-5"/>',
  home: '<path d="m2.5 11 9.5-8 9.5 8M5 9.5V21h5v-7h4v7h5V9.5"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  minus: '<path d="M4 12h16"/>',
  eye: '<path d="M2 12Q12-4 22 12 12 28 2 12Z"/><circle cx="12" cy="12" r="3.5"/>',
  off: '<path d="M2 3 22 21M10 5q6-1 12 7l-3 4M6 7l-4 5q7 11 16 5M9 10a3.5 3.5 0 0 0 5 5"/>',
  play: '<path d="M6.5 4.5 19 12 6.5 19.5Z" fill="currentColor" stroke-width="2.3"/>',
  pause: '<path d="M8 6v12M16 6v12" stroke-width="3.5"/>',
  ruler: '<path d="m2 16 14-14 6 6-14 14ZM5 13l2.5 2.5M8 10l1.6 1.6M11 7l2.6 2.6M14 4l1.6 1.6"/>',
  pin: '<path d="M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 1 1 14 0Z"/><circle cx="12" cy="9" r="2.4"/>',
  arch: '<path d="M2 12c7-7 13-7 20 0M2 17v-2c6-6 14-6 20 0v2M2 19h6a4 4 0 0 1 8 0h6M4 9v4m4-7v4m4-6v5m4-3v4m4-1v4"/>',
  tower:
    '<path d="M12 2v2q-4 4-9 4l2 2h14l2-2q-5 0-9-4Zm-5 6v2m-2 0v3l-3 1 2 2h16l2-2-3-1v-3M6 16v5m4-5v5m4-5v5m4-5v5M3 21h18"/>',
  beacon: '<path d="M12 2 6 6h12ZM8 7v4m8-4v4M6 11h12M8 11 6 21h12l-2-10M3 8l-2 1m20-1 2 1"/>',
  boat: '<path d="M2 16h20l-3 4H5ZM12 3v10H4ZM15 6v7h5Z"/>',
  map: '<path d="m2 5 6-3 8 3 6-3v17l-6 3-8-3-6 3ZM8 2v17m8-14v17"/>',
  check: '<path d="m4 12 5 5L20 6" stroke-width="2.4"/>',
  undo: '<path d="m9 14-6-5 6-5M3 9h11q7 0 7 6.5T13 21"/>'
}
export const icon = (name) =>
  '<svg class="i ' + name + '" viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>'
