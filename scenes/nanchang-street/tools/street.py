"""Extract a single Nanchang Street alignment in the Qingming Bridge frame.
Usage: python tools/street.py jiangsu.osm.pbf (requires osmium).
"""
import json
import math
import sys
from pathlib import Path
import osmium

# Select just one carriageway of the split northern road. Join short gaps
# across intersections once, without counting the opposing lane twice.
ids = [419888355, 47701570, 897165842, 222893564, 688427274, 688427272,
       688427271, 688427273, 423554083, 726095314, 1187974030, 802791532]
origin = (120.3130734, 31.5578587)
angle = math.radians(45.1683)
def local(node):
    east = (node.lon - origin[0]) * 94945
    south = (origin[1] - node.lat) * 110878
    return [round(east * math.sin(angle) - south * math.cos(angle), 2),
            round(east * math.cos(angle) + south * math.sin(angle), 2)]

# The two edges of the canal polygons, trimmed before side channels.
# Each slice runs from the upstream end to the downstream end.
banks = {
    315525320: (slice(71, 48, -1), slice(4, 38)),
    315525823: (slice(71, 59, -1), slice(12, 60)),
    315526310: (slice(13, 16), slice(10, 0, -1)),
    412372559: (slice(19, 13, -1), slice(0, 10)),
}
pbf = (osmium.FileProcessor(sys.argv[1]).with_locations()
       .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
       .with_filter(osmium.filter.IdFilter(ids + list(banks))))
ways = {}
for w in pbf:
    if w.id in banks or w.tags.get('name') == '南长街':
        ways[w.id] = [local(n) for n in w.nodes]
west, east = [], []
for i, (left, right) in banks.items():
    west.extend(ways[i][left])
    east.extend(ways[i][right])
for edge in (west, east):
    assert all(a[1] < b[1] for a, b in zip(edge, edge[1:])), 'Review water polygon slices'

points = []
for i in ids:
    for p in sorted(ways[i], key=lambda point: point[1]):
        if not points or p != points[-1]:
            assert not points or p[1] > points[-1][1]
            points.append(p)
length = sum(math.dist(a, b) for a, b in zip(points, points[1:]))
print(len(points), 'points, length (m)', length)
data = dict(source='© OpenStreetMap contributors · ODbL 1.0',
            timestamp=pbf.header.get('osmosis_replication_timestamp'),
            ways=ids, points=points, canalWays=list(banks), west=west, east=east)
Path(__file__).resolve().parents[1].joinpath('assets/street.json').write_text(
    json.dumps(data, ensure_ascii=False, separators=(',', ':'))+'\n')
