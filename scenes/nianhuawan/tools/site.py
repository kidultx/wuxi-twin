"""Extract selected water and street features from Geofabrik Jiangsu OSM."""

import json
import sys
from math import cos, radians, sin
from pathlib import Path

import osmium
from shapely import LineString, Polygon, box, union_all


def project(node):
    east = (node.lon - 120.06906) * 95085
    south = (31.41956 - node.lat) * 110875
    a = radians(20)
    return [east * cos(a) + south * sin(a), -east * sin(a) + south * cos(a)]


def coords(points):
    return [[round(x, 2), round(z, 2)] for x, z in points]


ways = {}
bounds = box(-300, -470, 270, 370)
source = (
    osmium.FileProcessor(sys.argv[1])
    .with_locations()
    .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
)
for way in source:
    if len(way.nodes) < 2:
        continue
    first = way.nodes[0]
    if not (120.05 < first.lon < 120.09 and 31.39 < first.lat < 31.45):
        continue
    line = LineString([project(n) for n in way.nodes])
    if line.intersects(bounds):
        ways[way.id] = (dict(way.tags), line)

# Keep the lake shoreline and the islands formed by the smaller channels.
# Half-width of the small waterways is an artistic estimate.
lakes = [
    Polygon(ways[i][1].coords) for i in (1027306738, 1027306739, 1188432541)
]
streams = [
    line.buffer(2.2, quad_segs=2)
    for tags, line in ways.values()
    if tags.get("waterway") == "stream"
]
water = union_all(lakes + streams).intersection(bounds)
assert water.is_valid
polygons = [water] if water.geom_type == "Polygon" else water.geoms
wet = [coords(p.exterior.coords[:-1]) for p in polygons]
islands = [coords(r.coords[:-1]) for p in polygons for r in p.interiors]

paths = []
for tags, way in ways.values():
    if tags.get("highway") != "residential":
        continue
    line = way.intersection(bounds)
    if line.geom_type == "LineString":
        paths.append(coords(line.coords))

data = dict(water=wet, islands=islands, paths=paths)
Path("assets/layout.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
print(len(wet), "water outlines,", len(islands), "islands,", len(paths), "paths")
