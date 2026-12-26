"""Assemble the Wuxi overview from a Geofabrik Jiangsu OpenStreetMap extract."""

import json
from collections import defaultdict
from pathlib import Path
from sys import argv

import numpy as np
import osmium
import shapely as sg
from shapely import LineString, Point, Polygon, box
from shapely.ops import linemerge

# Add margins for portrait and wide screens.
bounds = [119.91, 31.33, 120.49, 31.69]
frame = box(*bounds)
origin = np.array([120.2, 31.51])
scales = np.array([94975, 110878])


def local(g):
    return sg.transform(g, lambda a: (a - origin) * scales)


def coordinates(p):
    return (np.array(p.coords) / scales + origin).round(5).tolist()


def polygons(g):
    if g.is_empty:
        return
    if g.geom_type == "Polygon":
        yield g
    elif hasattr(g, "geoms"):
        for p in g.geoms:
            yield from polygons(p)


def lines(g):
    if g.is_empty:
        return
    if g.geom_type == "LineString":
        yield g
    elif hasattr(g, "geoms"):
        for p in g.geoms:
            yield from lines(p)


def poly_layer(tags):
    if (
        tags.get("natural") == "water"
        or tags.get("waterway") == "riverbank"
        or tags.get("landuse") == "reservoir"
    ):
        return "water"
    if tags.get("natural") in ["wood", "scrub"] or tags.get("landuse") == "forest":
        return "forest"
    if (
        tags.get("leisure") in ["park", "garden", "golf_course", "recreation_ground"]
        or tags.get("landuse") in ["grass", "meadow", "recreation_ground"]
        or tags.get("natural") in ["grassland", "wetland"]
    ):
        return "parks"
    if tags.get("landuse") in ["residential", "commercial", "industrial", "retail"]:
        return "urban"


def line_layer(tags):
    if tags.get("area") == "yes":
        return None
    rd = tags.get("highway", "").removesuffix("_link")
    if rd and tags.get("tunnel") == "yes":
        return "tunnels"
    if rd in ("motorway", "trunk", "primary"):
        return "major"
    if rd in ("secondary", "tertiary"):
        return "minor"
    if rd in ("residential", "unclassified", "living_street"):
        return "local"
    if tags.get("railway") == "rail" and not tags.get("service"):
        return "rail"
    if tags.get("waterway") in ("canal", "river"):
        return "canals"
    if tags.get("waterway") in ("stream", "drain"):
        return "waterways"


def read_extract(path):
    pbf = (
        osmium.FileProcessor(path)
        .with_locations()
        .with_areas()
        .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY | osmium.osm.AREA))
        .with_filter(
            osmium.filter.KeyFilter(
                "highway", "waterway", "railway", "natural", "landuse", "leisure"
            )
        )
    )
    out = defaultdict(list)
    fac = osmium.geom.WKBFactory()
    for o in pbf:
        if o.is_way():
            layer = line_layer(o.tags)
            if not layer or len(o.nodes) < 2:
                continue
            loc = o.nodes[0].location
            if not loc.valid() or not (
                119.5 <= loc.lon <= 121 and 30.9 <= loc.lat <= 32.1
            ):
                continue
            try:
                g = sg.from_wkb(fac.create_linestring(o))
            except RuntimeError:
                continue
            if not frame.intersects(g):
                continue
            geo = local(g.intersection(frame))
            out[layer].extend(lines(geo))
            if o.id == 281808079:
                out["ancient"].append(geo)
        elif o.is_area():
            layer = poly_layer(o.tags)
            if not layer:
                continue
            outer = next(iter(o.outer_rings()), None)
            if not outer:
                continue
            loc = outer[0].location
            if not (119.5 <= loc.lon <= 121 and 30.8 <= loc.lat <= 32.1):
                continue
            try:
                g = sg.from_wkb(fac.create_multipolygon(o))
            except RuntimeError:
                continue
            if not frame.intersects(g):
                continue
            if not g.is_valid:
                g = sg.make_valid(g)
            shapes = list(polygons(local(g.intersection(frame))))
            out[layer].extend(shapes)
            if layer == "water" and o.tags.get("name") in ("太湖", "蠡湖"):
                out["lakes"].extend(shapes)
    return out, pbf.header.get("osmosis_replication_timestamp")


def reduce_polygons(features, layer):
    if layer == "urban":
        # Generalize built-up area. Join groups separated only by a street.
        merged = sg.union_all(
            [g.buffer(45, quad_segs=1) for g in features if g.area > 12000]
        ).buffer(-40, quad_segs=1)
        tol, minarea = 45, 60000
    else:
        tol, minarea = {
            "water": (10, 5200),
            "parks": (18, 16000),
            "forest": (20, 15000),
        }[layer]
        merged = sg.union_all([p for p in features if p.area > minarea * 0.35])
    rings = []
    for p in sorted(polygons(merged), key=lambda p: p.area, reverse=True):
        if p.area < minarea:
            continue
        holes = [
            ring for ring in p.interiors if abs(Polygon(ring).area) > minarea * 0.5
        ]
        poly = Polygon(p.exterior, holes)
        reduced = poly.simplify(tol, preserve_topology=True)
        # Snap shared points on a metre-scale grid, preserving valid rings and holes.
        snapped = sg.set_precision(
            sg.transform(reduced, lambda a: a / scales + origin), 0.00001
        )
        for piece in polygons(snapped):
            if piece.area < 1e-8:
                continue
            pts = [
                np.array(r.coords[:-1]).round(5).tolist()
                for r in [piece.exterior, *piece.interiors]
            ]
            assert Polygon(pts[0], pts[1:]).is_valid
            rings.append(pts)
    return rings


def reduce_lines(features, layer):
    tol, minlength = {
        "tunnels": (10, 100),
        "major": (10, 18),
        "minor": (12, 35),
        "local": (15, 140),
        "rail": (9, 160),
        "canals": (10, 50),
        "waterways": (14, 140),
    }[layer]
    return [
        coordinates(p.simplify(tol, preserve_topology=False))
        for p in lines(linemerge(features))
        if p.length >= minlength
    ]


def generate(source):
    features, date = read_extract(source)
    print(date, {k: len(v) for k, v in features.items()}, flush=True)
    out = {
        "credit": "© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright | Geofabrik",
        "timestamp": date,
        "bounds": bounds,
    }
    for layer in ["water", "forest", "parks", "urban"]:
        out[layer] = reduce_polygons(features[layer], layer)
        print(
            layer,
            len(out[layer]),
            sum(sum(len(r) for r in p) for p in out[layer]),
            flush=True,
        )
    # Exclude open-lake shipping routes from the river overlay.
    open_water = sg.union_all(features["lakes"])
    for key in ["canals", "waterways"]:
        diff = sg.difference(features[key], open_water)
        features[key] = [p for g in diff for p in lines(g)]
    for layer in ["major", "minor", "local", "rail", "canals", "waterways", "tunnels"]:
        out[layer] = reduce_lines(features[layer], layer)
        print(layer, len(out[layer]), sum(len(p) for p in out[layer]), flush=True)
    out["ancient"] = coordinates(features["ancient"][0])
    assert LineString(out["ancient"]).distance(Point(120.3130734, 31.5578587)) < 0.0001
    Path("map.json").write_text(
        json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    generate(argv[1])
