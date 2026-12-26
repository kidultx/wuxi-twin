import { smooth, lerp } from '../../../shared/math.js'
import { mid } from './district.js'
export const views = [
  ['清名桥', [-5.7, 5.18, 32], [0.78, 3.75, 0]],
  ['桥上眺望', [0.6, 9.38, -1], [5.16, 4.3, -32]],
  ['西岸回望', [-9.04, 3.23, -14], [1.9, 4.1, 1]],
  ['南下塘', [11.85, 3.22, 10], [-3, 4.15, -4.75]],
  ['运河鸟瞰', [-40, 53, 61], [2, 2, 7]],
  ['南长街', [-29.2, 3.18, 4.8], [-27.7, 4.05, -19]]
]
export const journey = 36
export const progress = (t) => lerp(-57, 48, t / journey)
export function path(z) {
  const x = (d) => lerp(-0.089 * d, mid(d), smooth(60, 125, Math.abs(d)))
  return { x: x(z), z, yaw: Math.atan((x(z + 2) - x(z - 2)) / 4) }
}
