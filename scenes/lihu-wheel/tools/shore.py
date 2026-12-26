"""Extract shoreline, nearby roads and building envelopes for the Lihu Wheel scene.
Usage: python tools/shore.py [path/to/data.osm] (Shapely 2.1+).
"""
from pathlib import Path
import json, sys, urllib.request
import xml.etree.ElementTree as ET
from math import atan2, hypot
import shapely as s

url = 'https://api.openstreetmap.org/api/0.6/map?bbox=120.24,31.49,120.31,31.55'
root = Path(__file__).resolve().parents[1]
if len(sys.argv)>1:
    xml=ET.parse(sys.argv[1])
else:
    request=urllib.request.Request(url,headers={'User-Agent':'WuxiTwin offline scene builder (lihu-wheel)'})
    with urllib.request.urlopen(request,timeout=60) as f:
        xml=ET.parse(f)

def tags(e):
    return {t.get('k'):t.get('v') for t in e.findall('tag')}

nodes={n.get('id'):((float(n.get('lon'))-120.2609279)*94975,(31.5208018-float(n.get('lat')))*110878) for n in xml.iter('node')}
ways={int(w.get('id')):([nodes.get(t.get('ref')) for t in w.findall('nd')],tags(w)) for w in xml.iter('way')}
relation=next(r for r in xml.iter('relation') if r.get('id')=='10288096')
outside=ways[480006852][0]
islands=[ways[int(m.get('ref'))][0] for m in relation.findall('member') if m.get('role')=='inner' and int(m.get('ref')) in ways]
water=s.Polygon(outside,islands).buffer(0)
origin=s.Point(0,0)
ponds=[]
for pts,t in ways.values():
    if t.get('natural')=='water' and len(pts)>3 and pts[0]==pts[-1]:
        poly=s.Polygon(pts).buffer(0)
        if poly.area>500 and poly.distance(origin)<1300:
            ponds.append(poly)
land=s.box(-4600,-4000,4900,4700).difference(s.union_all([water]+ponds)).simplify(.62)
def ring(points):
    return [(round(x,2),round(z,2)) for x,z in points]
patches=[[ring(p.exterior.coords[:-1])]+[ring(i.coords[:-1]) for i in p.interiors] for p in s.get_parts(land) if p.area>60]
buildings=[]
roads=[]
for i,(pts,t) in ways.items():
    if 'building' in t and len(pts)>=4 and pts[0]==pts[-1]:
        p=s.Polygon(pts).buffer(0)
        if p.is_empty or p.area<100 or p.distance(origin)>2300:continue
        r=p.minimum_rotated_rectangle
        x,z=r.centroid.coords[0]
        a,b,c=r.exterior.coords[:3]
        length=hypot(a[0]-b[0],a[1]-b[1])
        width=hypot(c[0]-b[0],c[1]-b[1])
        yaw=atan2(a[1]-b[1],b[0]-a[0])
        levels=t.get('building:levels','')
        buildings.append([round(x,1),round(z,1),round(length,1),round(width,1),round(yaw,3),int(levels) if levels.isdigit() else 0])
    h=t.get('highway')
    if h in ['primary','secondary','tertiary','trunk','footway','residential','service']:
        cut=s.LineString(pts).intersection(land).intersection(s.box(-1800,-1700,1800,1700)).simplify(1.4)
        for path in s.get_parts(cut):
            if path.is_empty or path.length<15:continue
            if h=='footway' and path.distance(origin)>500:continue
            roads.append([{'primary':11,'secondary':9,'tertiary':9,'trunk':13,'footway':3,'residential':6,'service':5}[h],ring(path.coords)])
out=root/'assets'
out.mkdir(exist_ok=True)
with (out/'shore.json').open('w') as f:
    json.dump(dict(source='© OpenStreetMap contributors / ODbL 1.0',url=url, patches=patches,buildings=buildings,roads=roads),f,separators=(',',':'),ensure_ascii=False)
print(len(patches),'land polygons,',len(buildings),'buildings,',len(roads),'roads')
# The Mapzen raster of the Yuantouzhu scene uses the same approximate metres per degree.
dem=(root.parent/'yuantouzhu/assets/elevation.bin').read_bytes()
grid=[]
for z in range(-4800,7201,75):
    for x in range(-10500,5251,75):
        iz=round((z-88.92)/15)+700
        ix=round((x+3887.13)/15)+700
        grid.append(dem[iz*1401+ix])
(out/'ridge.bin').write_bytes(bytes(grid))
