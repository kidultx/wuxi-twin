"""Signed distance to the shore in nested local grids for terrain shaping."""
import json
from pathlib import Path
import numpy as np
from shapely import Polygon, contains_xy
from scipy.ndimage import distance_transform_edt, gaussian_filter
root=Path(__file__).resolve().parent.parent
data=json.loads((root/'geo/map.json').read_text())
a=-780.25
b=-950.6
# Extend the inlet under the stone arch on either side to meet its abutments.
def bridge(x,z):
    return (a+.212*x+.977*z,b-.977*x+.212*z)
data['water'][1][3:7]=[bridge(-6,3.2),bridge(-6,-6),bridge(6,-6),bridge(6,3.2)]
with (root/'assets/coast.bin').open('wb') as file:
    for x,z,size,d in [(-6500,-4275,1700,7.5),(-1100,-1520,1500,1.5),(-3450,-500,1000,1),(-975,-1030,1200,.25)]:
        land=np.zeros((size,size),bool)
        xx=x+np.arange(size)[None,:]*d
        zz=z+np.arange(size)[:,None]*d
        for layer in ['land','water','islands']:
            for p in data[layer]:
                shape=Polygon(p)
                x0,z0,x1,z1=shape.bounds
                if x0>xx.max() or z0>zz.max() or x1<x or z1<z: continue
                land[contains_xy(shape,xx,zz)]=layer!='water'
        distance=distance_transform_edt(land)-distance_transform_edt(~land)
        distance-=np.sign(distance)*.5
        distance=gaussian_filter(distance,.93)
        np.clip(np.round(127+distance*4),0,255).astype('uint8').tofile(file)
