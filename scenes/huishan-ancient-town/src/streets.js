import { ways } from '../../huishan/src/terrain.js'
import { walkLine } from '../../../shared/walk-line.js'
export const angle = (6.6 * Math.PI) / 180,
  c = Math.cos(angle),
  s = Math.sin(angle)
export const origin = ways[272338125][0]
export const local = ([x, z]) => [
  c * (x - origin[0]) - s * (z - origin[1]),
  s * (x - origin[0]) + c * (z - origin[1])
]
export const region = (x, z) => [origin[0] + c * x + s * z, origin[1] - s * x + c * z]
export const straight = walkLine(ways[232607145].map(local))
export const cross = walkLine(ways[272338125].map(local))
export const water = walkLine(ways[221355137].map(local))
export const west = walkLine(ways[298343278].map(local))
export const riverStart = 0,
  riverEnd = water.nodes[4][2] + 46,
  riverHalf = 4.15,
  bridgeX = water.nodes[4][2]
export function riverAt(m, offset = 0) {
  const [x, z] = water.at(m),
    [a, b] = water.at(m - 5),
    [u, v] = water.at(m + 5)
  const norm = offset / Math.hypot(u - a, v - b)
  return [x + (b - v) * norm, z + (u - a) * norm]
}
export const riverEye = (m, y, offset) => {
  const [x, z] = riverAt(m, offset)
  return [x, y, z]
}
export function axis(line, x) {
  for (let i = 1; i < line.nodes.length; i++) {
    const [a, b] = line.nodes[i - 1],
      [u, v] = line.nodes[i]
    if (x >= Math.min(a, u) && x <= Math.max(a, u)) return b + ((v - b) * (x - a)) / (u - a)
  }
  return 0
}
const shopFront = { nodes: straight.nodes.slice(6) }
export const streetZ = (x) => axis(shopFront, x)
const stop = cross.nodes[3][2]
const walk = [
  ...straight.nodes,
  ...cross.nodes.slice(1, 3),
  cross.at(stop - 18),
  [-25, -69],
  [-14, -70],
  [5, -71],
  riverAt(0, 8.2)
]
for (let m = 2; m < bridgeX; m += 2) walk.push(riverAt(m, 8.2))
walk.push(riverAt(bridgeX, 8.2))
const path = walkLine(walk)
export const tour = {
  ...path,
  pace: 1.4,
  duration: path.length / 1.4,
  eye: (d) => {
    const [x, z] = path.at(d)
    return [x, 3.34, z]
  },
  readout: (d) => Math.round(d) + ' m'
}
