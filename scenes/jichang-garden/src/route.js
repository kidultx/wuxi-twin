import { CatmullRomCurve3 } from 'three'
import { V } from '../../../shared/math.js'
import { oldPath, walkway } from './garden.js'

// Shared by the walking camera and the location map.
const pts = [
  ...oldPath.slice(2),
  ...walkway.slice(1, 4),
  [13.19, -8.21],
  [13.34, -7.073],
  [12.47, -6.93],
  [11.23, -6.67],
  [9.96, -6.394],
  [8.51, -6.093]
]
export const walkCurve = new CatmullRomCurve3(
  pts.map(([x, z]) => V(x, 2.461, z)),
  false,
  'centripetal'
)
