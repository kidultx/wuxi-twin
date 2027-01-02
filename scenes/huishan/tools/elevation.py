"""Rebuild the Huishan grid with Pillow. Mapzen Terrarium, metres, retained above 255 m."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from io import BytesIO
from PIL import Image
from math import pi, asinh, tan, radians
import subprocess,base64,json
def uv(x,z):
    return ((1+(120.26+x/94975)/180)*8192*128-.5,
            (1-asinh(tan(radians(31.58-z/110878)))/pi)*8192*128-.5)
def load(tile):
    x,z=tile
    url=f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/{x}/{z}.png'
    b=subprocess.check_output(['curl','--retry','3','-fsSL',url])
    return tile,Image.open(BytesIO(b)).convert('RGB')
def height(u,v):
    r,g,b=tiles[u//256,v//256].getpixel((u%256,v%256))
    return r*256+g+b/256-32768
def sample(x,z):
    u,v=uv(x,z)
    i,j=int(u),int(v)
    a,b=u-i,v-j
    h=(height(i,j)*(1-a)+height(i+1,j)*a)*(1-b)+(height(i,j+1)*(1-a)+height(i+1,j+1)*a)*b
    return max(0,round(h*10))
u0,v0=uv(-6600,-6000)
u1,v1=uv(6000,6000)
with ThreadPoolExecutor(6) as pool:
    tiles=dict(pool.map(load,[(i,j) for i in range(int(u0)//256,int(u1)//256+1) for j in range(int(v0)//256,int(v1)//256+1)]))
fields=[]
for x0,z0,n,m,step in [(-3600,-2100,341,221,15),(-6600,-6000,211,201,60)]:
    data=bytearray()
    for j in range(m):
        for i in range(n):
            data+=sample(x0+i*step,z0+j*step).to_bytes(2,'little')
    fields.append([x0,z0,n,m,step,base64.b64encode(data).decode()])
Path(__file__).resolve().parents[1].joinpath('assets/elevation.json').write_text(json.dumps(fields)+'\n')
for x,z in [(-109,-32),(-747,-260),(-1740,-875),(317,194),(1047,-57),(529,40)]: print(x,z,sample(x,z)/10)
