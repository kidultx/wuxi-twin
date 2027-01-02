"""Generate a compressed regional terrain context from the existing Mapzen DEM.
It is for distant background only: the old street model keeps its existing
local heights, and the coordinate scaling is illustrative, not cadastral.
No network/downloads or third-party Python modules are required.
"""
import base64, json, math
from pathlib import Path
root=Path(__file__).resolve().parents[3]
data=(root/'scenes/yuantouzhu/assets/elevation.bin').read_bytes()
lon,lat=120.2648,31.5839
ox=700+(lon-120.22)*94975/15
oz=700+(31.52-lat)*110878/15
a=math.radians(15)
# Local old-town scale is compressed; north/east rotation follows scene.json.
# We keep the near scene untouched and use this field only outside its boundary.
xmin,zmin,w,h,step=-3600,-3600,301,301,24
def sample(x,z):
    e=x*3.5*math.cos(a)+z*2.45*math.sin(a)
    n=x*3.5*math.sin(a)-z*2.45*math.cos(a)
    u,v=ox+e/15,oz-n/15
    if not(0<=u<1400 and 0<=v<1400):return 8
    i,j=int(u),int(v);p,q=u-i,v-j
    raw=(data[j*1401+i]*(1-p)+data[j*1401+i+1]*p)*(1-q)+(data[(j+1)*1401+i]*(1-p)+data[(j+1)*1401+i+1]*p)*q
    edge=min(u,v,1400-u,1400-v)
    t=max(0,min(1,edge/10))
    return round(8+(raw-8)*t)
arr=bytearray(sample(xmin+i*step,zmin+j*step) for j in range(h) for i in range(w))
target=root/'scenes/huishan-ancient-town/src/regional-elevation.js'
target.write_text('// Generated from repository Mapzen/SRTM raster by tools/regional-terrain.py.\nexport const regionalElevation='+json.dumps([xmin,zmin,w,h,step,base64.b64encode(arr).decode()],separators=(',',':'))+'\n')
