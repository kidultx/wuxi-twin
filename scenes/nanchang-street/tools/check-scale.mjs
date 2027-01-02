import assert from 'node:assert/strict'
import scene from '../scene.json' with { type: 'json' }
import { full, walk, point, banksAt, streetX, bearing, walkSpeed } from '../src/alignment.js'
import { stops, views } from '../src/settings.js'

function near(actual, expected, tolerance = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} should be within ${tolerance} of ${expected}`
  )
}

// Fixed distances from the January 2027 extract. Updating the extract may
// require checking junctions and revising these control distances.
near(full.length, 5230.07, 0.01)
near(walk.length, 1319.36, 0.01)
near(walk.metresAt(0), 939.73, 0.01)
near(full.metresAt(walk.line.at(-1)[1]) - full.metresAt(walk.line[0][1]), walk.length)
near(scene.streetLength, full.length)
near(scene.routeLength, walk.length)
near(scene.routeDuration, walk.duration)
near(scene.zBearing, bearing)
assert.deepEqual(
  scene.points,
  views.map((v) => [v.name, v.eye])
)
assert.deepEqual(
  scene.route,
  stops.filter(([z]) => z >= walk.line[0][1] && z <= walk.line.at(-1)[1]).map(([, name]) => name)
)
for (const route of [full, walk]) {
  near(route.duration * walkSpeed, route.length)
  let distance = 0
  for (const [i, [x, z]] of route.line.entries()) {
    if (i) {
      const [previousX, previousZ] = route.line[i - 1]
      assert(z > previousZ)
      distance += Math.hypot(x - previousX, z - previousZ)
    }
    near(route.zAt(distance), z)
    near(streetX(z), x)
  }
  for (let metre = 0; metre <= route.length; metre++) {
    const z = route.zAt(metre)
    near(route.metresAt(z), metre)
    near(point(-25, 0, z)[0], streetX(z))
    const [west, east] = banksAt(z)
    near(point(-9, 0, z)[0], west)
    near(point(9, 0, z)[0], east)
    assert(streetX(z) + 9 < west && west < east)
  }
  console.log(route.line.length, 'nodes,', route.length.toFixed(2), 'm')
}
