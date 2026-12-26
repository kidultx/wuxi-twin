// Rebuild the garden control geometry from the OSM public map endpoint.
import { writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
const origin = [120.26645, 31.58252]
function extract(bbox, ids) {
  const { elements } = JSON.parse(
    execFileSync(
      'curl',
      ['-fsSL', '--max-time', '30', 'https://api.openstreetmap.org/api/0.6/map.json?bbox=' + bbox],
      {
        maxBuffer: 8 * 1024 * 1024
      }
    )
  )
  const points = new Map(
    elements
      .filter((n) => n.type === 'node')
      .map((n) => [
        n.id,
        [+((n.lon - origin[0]) * 94965).toFixed(2), +((origin[1] - n.lat) * 110878).toFixed(2)]
      ])
  )
  return ids.map((id) => {
    const way = elements.find((n) => n.type === 'way' && n.id === id)
    if (!way) return points.get(id)
    const ring = way.nodes.map((n) => points.get(n))
    if (way.nodes[0] === way.nodes.at(-1)) ring.pop()
    return ring
  })
}
const [boundary, pond, path, jiashu] = extract(
  '120.2645,31.5813,120.268,31.5838',
  [227770264, 987268616, 1385329314, 3021855344]
)
const [pagoda] = extract('120.268,31.575,120.274,31.581', [689617064])
if (!boundary || !(pond?.length > 10) || !path || !jiashu || !pagoda) throw Error('Missing OSM features')
await writeFile(
  new URL('../assets/plan.json', import.meta.url),
  JSON.stringify({ origin, boundary, pond, path, jiashu, pagoda }) + '\n'
)
