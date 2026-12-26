import * as T from 'three'
import { V } from '../../../shared/math.js'

const frames = [
  [0, [-0.6, 3.2, 63], [0.55, 5.05, 38]],
  [0.12, [0.4, 3.28, 45], [0.3, 7.3, 0]],
  [0.25, [-1, 3.3, 25], [0, 10.6, 0]],
  [0.316, [-3.2, 3.73, 16.8], [0, 10.95, 0]],
  [0.36, [-7.28, 5.39, 11.4], [0, 10.4, 0]],
  [0.42, [-11.6, 11.6, 4.85], [0, 13.31, 0]],
  [0.48, [-16.5, 19, -1.7], [0, 17.8, 0]],
  [0.56, [-7, 25.3, -16], [0, 18.52, 0]],
  [0.6, [2, 30, -22], [-2, 15.8, 0]],
  [0.645, [17, 40, -24], [-13, 9, -2]],
  [0.692, [24, 47, -33], [-53, 8, -87]],
  [0.78, [1, 26, -86], [-78, 5, -150]],
  [0.84, [-23, 15, -121], [-83, 5, -148]],
  [0.94, [-47, 4.2, -142], [-82, 6.9, -150]],
  [1, [-55, 3.5, -168], [-86, 7.5, -148]]
]
// Keep one control point outside each end. Position and viewing direction
// share the same time knots while following independent curves.
const extended = [frames[0], ...frames, frames[frames.length - 1]]
const curve = (key) => new T.CatmullRomCurve3(extended.map((point) => V().fromArray(point[key])))
const eyePath = curve(1),
  aimPath = curve(2)
export function sampleRoute(p, eye, aim) {
  let i = 0
  while (i < frames.length - 2 && p > frames[i + 1][0]) i++
  const k = (p - frames[i][0]) / (frames[i + 1][0] - frames[i][0])
  const t = (i + k + 1) / (extended.length - 1)
  eyePath.getPoint(t, eye)
  if (aim) aimPath.getPoint(t, aim)
  return eye
}
