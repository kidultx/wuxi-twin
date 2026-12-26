// Local tangent-plane approximation in metres. +Y is up, and zBearing is
// the clockwise bearing from geographic north to the positive Z axis.
const rad = Math.PI / 180
export function localFrame({ origin: [lon, lat], zBearing, metresPerDegree = [94975, 110878] }) {
  const [lonScale, latScale] = metresPerDegree
  const c = Math.cos(zBearing * rad),
    s = Math.sin(zBearing * rad)
  return {
    north: (180 - zBearing) * rad,
    toWGS84(x, z) {
      return [lon + (-c * x + s * z) / lonScale, lat + (s * x + c * z) / latScale]
    },
    fromWGS84(x, y) {
      const e = (x - lon) * lonScale,
        n = (y - lat) * latScale
      return [-c * e + s * n, s * e + c * n]
    },
    heading(x, z) {
      const deg = Math.atan2(x, -z) / rad + zBearing - 180
      return ((deg % 360) + 360) % 360
    }
  }
}
