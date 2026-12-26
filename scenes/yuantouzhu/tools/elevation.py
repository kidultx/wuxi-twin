"""Sample Mapzen Terrarium at a grid of 15m for the Wuxi site. See README for attribution."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import requests
import numpy as np
from scipy.ndimage import map_coordinates
from PIL import Image
root=Path(__file__).resolve().parent.parent
x=np.arange(-10500,10501,15)
z=np.arange(-10500,10501,15)
tile=2**13
u=(1+(120.22+x/94975)/180)*tile*128-.5
v=(1-np.arcsinh(np.tan(np.deg2rad(31.52-z/110878)))/np.pi)*tile*128-.5
xmin,xmax=int(u.min()//256),int(u.max()//256)
zmin,zmax=int(v.min()//256),int(v.max()//256)
grid=np.empty(((zmax-zmin+1)*256,(xmax-xmin+1)*256))
def read(p):
    i,j=p
    url=f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/{i}/{j}.png'
    for t in range(4):
        try:
            res=requests.get(url,timeout=30)
            res.raise_for_status()
            a=np.array(Image.open(BytesIO(res.content)),dtype=float)
            break
        except Exception:
            if t==3: raise
    x0,z0=(i-xmin)*256,(j-zmin)*256
    grid[z0:z0+256,x0:x0+256]=a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
    return res.headers.get('x-amz-meta-x-imagery-sources')
with ThreadPoolExecutor(max_workers=6) as pool:
    print(set(pool.map(read,[(i,j) for i in range(xmin,xmax+1) for j in range(zmin,zmax+1)])))
field=map_coordinates(grid,np.meshgrid(v-zmin*256,u-xmin*256,indexing='ij'),order=1)
print(xmin,xmax,zmin,zmax,field.min(),field.max())
np.clip(np.round(field),0,255).astype('uint8').tofile(root/'assets/elevation.bin')
