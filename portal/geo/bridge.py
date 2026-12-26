"""Extract the Qingming Bridge canal banks from the Jiangsu OSM snapshot."""

import json
from itertools import pairwise
from math import atan2, cos, sin
from pathlib import Path
from sys import argv

import osmium
from shapely import LineString, box

# The two river polygons share a boundary at the tributary mouth.
ids = [222606787, 315526307, 315525823, 315526306, 315526308]
pbf = (
    osmium.FileProcessor(argv[1])
    .with_locations()
    .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
    .with_filter(osmium.filter.IdFilter(ids))
)
ways = {way.id: [(nd.lon, nd.lat) for nd in way.nodes] for way in pbf}
ne, sw = ways[222606787]
lon, lat = (ne[0] + sw[0]) / 2, (ne[1] + sw[1]) / 2
sx, sy = 94945, 110878
a = atan2((ne[0] - sw[0]) * sx, (ne[1] - sw[1]) * sy)


def local(point):
    east, south = (point[0] - lon) * sx, (lat - point[1]) * sy
    return (
        round(east * sin(a) - south * cos(a), 2),
        round(east * cos(a) + south * sin(a), 2),
    )


upstream, downstream, tributary, mouth = [list(map(local, ways[i])) for i in ids[1:]]
# Break each U-shaped outline at the opposite end of the canal.
west = upstream[19::-1] + downstream[-2:59:-1]
east_north = upstream[20:]
east_south = downstream[1:60]
branch_north = tributary[:19]
branch_south = mouth[2::-1] + tributary[-2:18:-1]


def clip(points):
    frame = box(-200, -375, 290, 360)
    return [
        [round(x, 2), round(z, 2)]
        for x, z in LineString(points).intersection(frame).coords
    ]


banks = {
    "west": clip(west),
    "branchNorth": clip(branch_north),
    "branchSouth": clip(branch_south),
    "east": clip(east_north) + clip(east_south),
}
for name, points in banks.items():
    axis = 0 if name.startswith("branch") else 1
    assert all(p[axis] < q[axis] for p, q in pairwise(points))
assert (banks["branchNorth"][0], banks["branchSouth"][0]) in pairwise(banks["east"])
assert abs(lon - 120.3130734) < 0.00001 and abs(lat - 31.5578587) < 0.00001
out = (
    Path(__file__).resolve().parents[2]
    / "scenes"
    / "qingmingqiao"
    / "assets"
    / "bridge.json"
)
out.write_text(json.dumps(banks, separators=(",", ":")) + "\n")
