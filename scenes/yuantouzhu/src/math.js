import { atan2 } from '../../../shared/math.js'
export * from '../../../shared/math.js'
export const bridgeXY = (x, z) => [-780.25 + 0.2125 * x + 0.9772 * z, -950.6 - 0.9772 * x + 0.2125 * z]
export const bridgeAngle = atan2(0.9772, 0.2125)
export { unpack } from '../../../shared/unpack.js'
