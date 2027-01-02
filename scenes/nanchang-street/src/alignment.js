// Same projected metre frame as Qingming Bridge. +Z points southeast.
import alignment from '../assets/street.json' with { type: 'json' }
import banks from '../../qingmingqiao/assets/bridge.json' with { type: 'json' }

export const street = alignment.points
export const bearing = 135.1683
export const bridgeZ = 0,
  gateZ = -895,
  dockZ = -155,
  laneZ = -615
export const startZ = street[0][1],
  endZ = street.at(-1)[1]
export const pedestrianStart = -935.01,
  pedestrianEnd = 378.93

function interpolate(line, z) {
  let lo = 0,
    hi = line.length - 1
  if (z <= line[lo][1]) return line[lo][0]
  if (z >= line[hi][1]) return line[hi][0]
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (line[mid][1] < z) lo = mid
    else hi = mid
  }
  const [x0, z0] = line[lo],
    [x1, z1] = line[hi]
  return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0)
}
export const streetX = (z) => interpolate(street, z)
// Join the canal outlines to the existing Qingming Bridge survey frame.
// Keep room for the buildings and towpath even at the narrowest sections.
const west = [
  ...alignment.west.filter(([, z]) => z < -375),
  ...banks.west,
  ...alignment.west.filter(([, z]) => z > 360)
]
const east = [
  ...alignment.east.filter(([, z]) => z < -375),
  ...banks.east,
  ...alignment.east.filter(([, z]) => z > 360)
]
export function banksAt(z) {
  const road = streetX(z)
  const blend = Math.min(1, Math.max(0, (-910 - z) / 145, (z - 3060) / 140))
  const inset = 16 - 6 * Math.min(1, Math.max(0, (z - pedestrianEnd) / 35))
  const w = Math.max(road + inset, interpolate(west, z) * (1 - blend) + (road + 17) * blend)
  const e = Math.max(w + 16, interpolate(east, z) * (1 - blend) + (road + 45) * blend)
  return [w, e]
}
// A single cross-section for models, cameras, tour and annotations.
// The lane centre is -25, the two stone banks are -9 and 9.
export function projectX(x, z) {
  const road = streetX(z)
  if (x <= -20) return road + x + 25
  const [w, e] = banksAt(z)
  if (z > pedestrianEnd && x <= -9) return road + 5 + ((x + 20) * (w - road - 5)) / 11
  if (x < -13) return road + 5 + ((x + 20) * (w - road - 9)) / 7
  if (x < -9) return w + x + 9
  if (x <= 9) return w + ((e - w) * (x + 9)) / 18
  return e + x - 9
}
export const point = (x, y, z) => [projectX(x, z), y, z]

export const walkSpeed = 1.4 // metres per second
function itinerary(line) {
  let length = 0
  const distances = line.map(([x, z], i) => {
    if (i) length += Math.hypot(x - line[i - 1][0], z - line[i - 1][1])
    return length
  })
  const byLength = line.map(([, z], i) => [z, distances[i]])
  const byZ = line.map(([, z], i) => [distances[i], z])
  const zAt = (metres) => interpolate(byLength, metres)
  return { line, length, zAt, metresAt: (z) => interpolate(byZ, z), duration: length / walkSpeed }
}
export const walk = itinerary(street.filter(([, z]) => z >= pedestrianStart && z <= pedestrianEnd))
export const full = itinerary(street)
