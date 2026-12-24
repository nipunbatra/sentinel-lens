"""Rebuild the frozen 8-date L1C input stack and independent 1 m reference crop.
Run python pipeline/kochistack.py CACHE_DIR. Uses ~740 MB of public JP2 files.
"""

import sys
import hashlib
import json
from pathlib import Path
import numpy as np
from PIL import Image
import rasterio as rio
from rasterio.transform import from_origin
from rasterio.warp import reproject, transform, Resampling
from config import ROOT, sites
import requests

folder = ROOT / "public/kochistudy"
cache = Path(sys.argv[1])
cache.mkdir(parents=True, exist_ok=True)
s = next(x for x in sites if x["id"] == "kochi")
utm = "EPSG:32643"
wm = "EPSG:3857"
rows = json.loads((folder / "sources.json").read_text())
# Ground-independent registration to the published Satlas Web Mercator grid.
# Coordinate of crop chosen from the existing Willingdon Island example.
c = transform(utm, wm, [s["west"] + 1610], [s["north"] - 950])
gsd = 2 * np.pi * 6378137 / 2**22
x, y = [round(a[0] / gsd) * gsd for a in c]


def grid(factor):
    return from_origin(x - 24 * gsd, y + 24 * gsd, gsd / factor, gsd / factor)


def rgb(row):
    path = cache / (row["date"].replace("-", "") + ".jp2")
    if not path.exists():
        with requests.get(row["url"], stream=True, timeout=120) as r:
            r.raise_for_status()
            with path.open("wb") as out:
                for chunk in r.iter_content(2**20):
                    out.write(chunk)
    if hashlib.sha256(path.read_bytes()).hexdigest() != row["sha256"]:
        raise ValueError(path)
    with rio.open(path) as src:
        assert str(src.crs) == utm
        u, v = ~src.transform * (s["west"], s["north"])
        win = rio.windows.Window(round(u) - 4, round(v) - 4, 296, 200)
        data = src.read([1, 2, 3], window=win)
        out = np.empty((3, 48, 48), np.uint8)
        reproject(
            data,
            out,
            src_crs=utm,
            src_transform=src.window_transform(win),
            dst_crs=wm,
            dst_transform=grid(1),
            resampling=Resampling.bilinear,
        )
        assert out.mean() > 15 and not (out.max(axis=0) == 0).any()
        return out


np.stack([rgb(row) for row in rows]).tofile(folder / "l1c.rgb")
# This independent observation and its annotations are only used for evaluation.
ref = np.asarray(Image.open(ROOT / "public/reference/kochi.webp")).transpose(2, 0, 1)
target = np.zeros((3, 480, 480), np.uint8)
reproject(
    ref,
    target,
    src_crs=utm,
    src_transform=from_origin(s["west"], s["north"], 1, 1),
    dst_crs=wm,
    dst_transform=grid(10),
    resampling=Resampling.bilinear,
)
Image.fromarray(target.transpose(1, 2, 0)).save(folder / "reference.png")
# Hand-marked white roof centers in public/reference/kochi.webp, in five rows.
# Exclude two isolated tanks west of this array and tanks at other sites.
centers = [
    [(1592, 899), (1582.5, 912), (1573, 925), (1563.5, 938.5)],
    [(1605, 908.5), (1596, 921), (1586.5, 934.5), (1577.5, 948)],
    [(1619, 917.5), (1609, 931), (1600, 944.5), (1591, 957.5)],
    [(1649, 929), (1637.5, 945.5), (1625.5, 962.5), (1613, 979)],
    [(1661, 950.5), (1652, 963.5), (1642.5, 976), (1634, 988.5), (1624.5, 1002)],
]


def projected(u, v):
    a, b = transform(utm, wm, [s["west"] + u], [s["north"] - v])
    return [round(n, 3) for n in ~grid(4) * (a[0], b[0])]


lon, lat = transform(wm, "EPSG:4326", [x], [y])
meta = dict(
    metersPerPixel=gsd * np.cos(np.deg2rad(lat[0])) / 4,
    crs=wm,
    transform=list(grid(4))[:6],
    referenceCenters=[[projected(*p) for p in row] for row in centers],
)
(folder / "geometry.json").write_text(json.dumps(meta, indent=2) + "\n")
