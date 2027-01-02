"""Extract Huishan & old town local metre coordinates. Usage: python paths.py jiangsu.osm.pbf"""
import sys,json,osmium
from pathlib import Path
ids=[704458336,221016256,704458339,704458338,244794583,221016257,244925570,
     232607145,272338125,221355137,298343278,814825581,758050196,689617064,298276912]
peaks=[2521981832,2521981833,2521981834,2522840565]
def local(n):
    return [round((n.lon-120.26)*94975,2),round((31.58-n.lat)*110878,2)]
pbf=osmium.FileProcessor(sys.argv[1]).with_locations().with_filter(osmium.filter.IdFilter(ids+peaks))
points={}
for e in pbf:
    if e.is_node() and e.id in peaks:points[e.id]=local(e)
    if e.is_way() and e.id in ids:points[e.id]=[local(n) for n in e.nodes]
out=dict(source='© OpenStreetMap contributors · ODbL 1.0',timestamp=pbf.header.get('osmosis_replication_timestamp'),
         peaks=[points[i] for i in peaks],ways={i:points[i] for i in ids})
Path(__file__).resolve().parents[1].joinpath('assets/paths.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
