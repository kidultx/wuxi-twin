// Piecewise linear distance along a projected map line. Keep bends at constant walking speed.
export function walkLine(points) {
  let length = 0
  const nodes = points.map(([x, z], i) => {
    if (i) length += Math.hypot(x - points[i - 1][0], z - points[i - 1][1])
    return [x, z, length]
  })
  function at(s) {
    let a = 0,
      b = nodes.length - 1
    while (b - a > 1) {
      const i = (a + b) >> 1
      if (nodes[i][2] < s) a = i
      else b = i
    }
    const [x, z, d] = nodes[a],
      [X, Z, D] = nodes[b]
    const t = Math.max(0, Math.min(1, (s - d) / (D - d)))
    return [x + (X - x) * t, z + (Z - z) * t]
  }
  function nearest(x, z) {
    let best = Infinity,
      metres = 0
    for (let i = 1; i < nodes.length; i++) {
      const [a, b, d] = nodes[i - 1],
        [c, e, l] = nodes[i],
        dx = c - a,
        dz = e - b
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (l - d) ** 2))
      const r = (a + t * dx - x) ** 2 + (b + t * dz - z) ** 2
      if (r < best) {
        best = r
        metres = d + t * (l - d)
      }
    }
    return [metres, Math.sqrt(best)]
  }
  return { length, nodes, at, nearest }
}
