"""Sample the Mapzen DEM acquired for the portal at the scene's local coordinates."""

import sys
from math import cos, radians, sin
from pathlib import Path

import numpy as np
from scipy.ndimage import map_coordinates

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "portal" / "geo"))
import relief

field = relief.elevation() if len(sys.argv) == 1 else np.load(sys.argv[1])
assert field.shape == (relief.HEIGHT, relief.WIDTH)
distances = np.arange(-3072, 3073, 24)
x, z = np.meshgrid(distances, distances)
a = radians(20)
lon = 120.06906 + (x * cos(a) - z * sin(a)) / 95085
lat = 31.41956 - (x * sin(a) + z * cos(a)) / 110875

# The scene grid is rotated 20 degrees clockwise relative to the portal.
u = (lon - relief.WEST) / (relief.EAST - relief.WEST) * field.shape[1] - 0.5
v = (relief.NORTH - lat) / (relief.NORTH - relief.SOUTH) * field.shape[0] - 0.5
h = map_coordinates(field, [v, u], order=1)
assert np.isfinite(h).all()
np.clip(np.rint(h), 0, 255).astype("uint8").tofile("assets/elevation.bin")
