"""Generate the Wuxi relief raster from Mapzen Terrarium DEM tiles."""

import json
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from itertools import product
from pathlib import Path
from time import sleep
from urllib.request import urlopen

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent
WEST, SOUTH, EAST, NORTH = json.loads((ROOT / "map.json").read_text())["bounds"]
WIDTH = 2048
STEP = (EAST - WEST) * 94975 / WIDTH
HEIGHT = round((NORTH - SOUTH) * 110878 / STEP)
ZOOM = 13


def elevation():
    """Resample source pixel centers onto an equidistant latitude/longitude grid."""
    lon = WEST + (np.arange(WIDTH) + 0.5) * (EAST - WEST) / WIDTH
    lat = NORTH - (np.arange(HEIGHT) + 0.5) * (NORTH - SOUTH) / HEIGHT
    half = 128 * 2**ZOOM
    u = (1 + lon / 180) * half - 0.5
    v = (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) * half - 0.5
    x0, x1 = int(u[0] // 256), int(u[-1] // 256)
    y0, y1 = int(v[0] // 256), int(v[-1] // 256)
    grid = np.empty(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)

    def read(key):
        x, y = key
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{x}/{y}.png"
        for attempt in range(4):
            try:
                with urlopen(url, timeout=35) as response:
                    sources = response.headers.get("x-amz-meta-x-imagery-sources", "")
                    pixels = np.asarray(
                        Image.open(BytesIO(response.read())), dtype=np.float32
                    )
                break
            except OSError:
                if attempt == 3:
                    raise
                sleep(2**attempt)
        i, j = (x - x0) * 256, (y - y0) * 256
        grid[j : j + 256, i : i + 256] = (
            pixels[:, :, 0] * 256 + pixels[:, :, 1] + pixels[:, :, 2] / 256 - 32768
        )
        return sources

    with ThreadPoolExecutor(max_workers=6) as pool:
        keys = product(range(x0, x1 + 1), range(y0, y1 + 1))
        print(x0, x1, y0, y1, sorted(set(pool.map(read, keys))), flush=True)
    coords = np.meshgrid(v - y0 * 256, u - x0 * 256, indexing="ij")
    return nd.map_coordinates(grid, coords, order=1)


def smooth(a, b, value):
    t = np.clip((value - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def relief(elev):
    # At this scale individual buildings and trees can look like small peaks.
    # Keep connected hills, then fade their foothills into the base map.
    # Mask invalid DEM voids over the lake before applying Gaussian filters.
    elev = np.maximum(elev, 0)
    blur = nd.gaussian_filter
    h = blur(elev, 0.55)
    soft = blur(elev, 2.6)
    region, n = nd.label(soft > 16.5)
    area = np.bincount(region.ravel()) * STEP**2
    maxima = nd.maximum(soft, region, np.arange(n + 1))
    mask = ((area > 38_000) & (maxima > 26))[region]
    alpha = smooth(16, 46, blur(elev, 1.05)) * blur(mask.astype(np.float32), 2.25)

    # Blend local and broad NW-facing slopes with subtle relief on ridgelines.
    def light(heights):
        dy, dx = np.gradient(heights, STEP)
        toward = (dx + dy) / np.sqrt(2)
        return np.tanh(2.75 * toward)

    broad = blur(elev, 7)
    crest = np.tanh((h - soft) / 6)
    ridge = np.tanh((soft - broad) / 20)
    value = 0.51 + 0.34 * light(h) + 0.11 * light(soft) + 0.105 * crest + 0.055 * ridge
    # Soft ambient darkening at the base of each southeast-facing slope.
    horizon = np.zeros_like(h)
    for offset in (3, 6, 10, 16, 23):
        slope = (h[:-offset, :-offset] - h[offset:, offset:]) / (
            np.sqrt(2) * offset * STEP
        )
        here = horizon[offset:, offset:]
        np.maximum(here, slope, out=here)
    value -= 0.095 * smooth(0.09, 0.48, blur(horizon, 1.3))
    value += 0.05 * smooth(80, 230, h)
    value += np.random.default_rng(220).normal(0, 0.017, h.shape)
    palette = [
        [46, 88, 77],
        [66, 110, 91],
        [91, 139, 111],
        [120, 160, 125],
        [146, 182, 140],
        [172, 201, 157],
        [202, 218, 175],
        [228, 234, 204],
    ]
    rgba = np.zeros((HEIGHT, WIDTH, 4), dtype=np.uint8)
    stops = np.linspace(0, 1, len(palette))
    for k, ramp in enumerate(zip(*palette)):
        rgba[:, :, k] = np.interp(value, stops, ramp).round()
    rgba[:, :, 3] = np.rint(alpha * 239)
    return rgba


if __name__ == "__main__":
    grid = elevation()
    Image.fromarray(relief(grid)).save(ROOT / "relief.webp", quality=94, method=6)
