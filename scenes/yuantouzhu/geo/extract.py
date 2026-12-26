"""Rebuild map.json from a local OpenStreetMap map extract of the Taihu area.

Usage: python3 extract.py data.osm  (requires shapely >= 2.0)
"""

import json
import xml.etree.ElementTree as ET
from pathlib import Path
from sys import argv

from shapely import LineString, Point, Polygon, box, union_all

source = ET.parse(argv[1]).getroot()


def xy(node):
    return (
        round((float(node.get("lon")) - 120.22) * 94975, 2),
        round((31.52 - float(node.get("lat"))) * 110878, 2),
    )


def tags(elem):
    return {t.get("k"): t.get("v") for t in elem.findall("tag")}


nodes = {int(n.get("id")): xy(n) for n in source.findall("node")}
ways = {
    int(w.get("id")): ([nodes[int(n.get("ref"))] for n in w.findall("nd")], tags(w))
    for w in source.findall("way")
}


def points(coords):
    return [[round(x, 2), round(z, 2)] for x, z in coords]


def ring(id):
    pts = ways[id][0]
    assert pts[0] == pts[-1]
    return points(pts[:-1])


def polygon(p):
    return points(p.exterior.coords[:-1])


def center(geom):
    c = geom.centroid
    return [round(c.x, 2), round(c.y, 2)]


# The Taihu shore runs from west to east. Close its landward side outside the crop.
bounds = [-7000, -4300, 6500, 4300]
frame = box(*bounds)
coast = Polygon(ways[4557604][0] + [(13000, -20000), (-12000, -20000)])
mainland = max(coast.intersection(frame).geoms, key=lambda g: g.area)
assert mainland.contains(Point(-750, -930)) and not mainland.contains(
    Point(-1500, -950)
)
land = [polygon(mainland)] + [
    ring(i) for i in (4546755, 4546760, 4546752, 4546751, 222088748, 246615981)
]

# Lihu, individual ponds, then their interior islands.
water = [polygon(Polygon(ring(480006852)).intersection(frame))]
water_ids = [
    265208320,
    265208326,
    265208327,
    932314554,
    932314555,
    932318110,
    742414446,
    742414448,
    221154718,
    683840380,
    246087465,
]
water += [ring(i) for i in water_ids]
islands = []
for id in water_ids + [480006852]:
    for r in source.findall("relation"):
        if not any(
            m.get("role") == "outer" and m.get("ref") == str(id)
            for m in r.findall("member")
        ):
            continue
        for m in r.findall("member"):
            i = int(m.get("ref"))
            if m.get("role") == "inner" and i in ways:
                shape = Polygon(ring(i)).intersection(frame)
                if not shape.is_empty:
                    islands.append(polygon(shape))

park = ring(1047447526)
paths, buildings, piers = [], [], []
pois = {}
study = box(-1000, -1450, 1150, 480).union(box(-3390, -425, -2650, 425))
widths = {
    "footway": 2.5,
    "steps": 3,
    "path": 2,
    "service": 5,
    "unclassified": 8,
    "cycleway": 2,
    "pedestrian": 4,
}
for id, (p, t) in ways.items():
    if not study.contains(LineString(p).centroid):
        continue
    name = t.get("name", "")
    if t.get("building"):
        buildings.append({"id": id, "pts": ring(id), "name": name})
    if t.get("man_made") == "pier":
        piers.append(
            {"id": id, "pts": points(p), "width": 4 if t.get("floating") else 3.5}
        )
    kind = t.get("highway")
    if kind in widths and not t.get("area"):
        paths.append(
            {
                "id": id,
                "pts": points(p),
                "width": widths[kind],
                "bridge": t.get("bridge") == "yes",
            }
        )
    if (
        name
        and name not in ["太湖鼋头渚风景区", "十里芳径", "鼋渚路", "太湖仙岛<-->鼋头渚"]
        and p[0] == p[-1]
    ):
        pois[name] = center(Polygon(p))
for n in source.findall("node"):
    id = int(n.get("id"))
    t = tags(n)
    if (
        study.contains(Point(nodes[id]))
        and t.get("name")
        and t["name"] not in ["公交上车点", "洗手间", "公共厕所"]
        and t["name"] not in pois
    ):
        pois[t["name"]] = nodes[id]
pois.update(
    {
        "长春桥": center(LineString(ways[742414434][0])),
        "灯塔": nodes[2708713017],
        "鼋渚春涛": nodes[1709374994],
    }
)
data = {
    "credit": "© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright",
    "bounds": bounds,
    "land": land,
    "water": water,
    "islands": islands,
    "park": park,
    "paths": paths,
    "buildings": buildings,
    "piers": piers,
    "pois": pois,
    "ferry": points(ways[245979268][0]),
    "cherry": ring(1179751497),
    "temple": ring(742414445),
    "summit": ring(1228656793),
}
for key in ["land", "water", "islands"]:
    assert all(Polygon(r).is_valid for r in data[key])
print({key: len(v) for key, v in data.items()})
assert all(Polygon(b["pts"]).is_valid for b in buildings)
assert all(LineString(f["pts"]).length > 0 for f in paths + piers)
ground = union_all([Polygon(p) for p in land])
lakes = union_all([Polygon(p) for p in water])
islets = union_all([Polygon(p) for p in islands])
assert ground.covers(lakes) and lakes.covers(islets)
ground = ground.difference(lakes).union(islets)
route = LineString(data["ferry"])
assert route.disjoint(ground)
assert ground.contains(Point(pois["灯塔"])) and not ground.contains(
    Point(pois["长春桥"])
)
print(f"Ferry route {route.length:.1f} m")
Path("map.json").write_text(
    json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
)
