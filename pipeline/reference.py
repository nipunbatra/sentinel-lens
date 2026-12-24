"""Reproject licensed archive imagery to the same UTM extent as Sentinel."""

from concurrent.futures import ThreadPoolExecutor

import numpy as np
import rasterio as rio
from config import ROOT, H, W, sites
from PIL import Image
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.vrt import WarpedVRT

sources = {
    "kochi": ("2018-02-01", "5b77874a617525f2885dac82/0/5b77874a617525196c5dac83.tif"),
    "kuttanad": (
        "2018-02-01",
        "5b777b2f61752568525dac7e/0/5b777b2f617525e29a5dac7f.tif",
    ),
}


def produce(s):
    date, filename = sources[s["id"]]
    url = "https://oin-hotosm-temp.s3.amazonaws.com/" + filename
    path = ROOT / "public/reference" / f"{s['id']}.webp"
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        return
    with (
        rio.Env(
            GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",
            GDAL_HTTP_TIMEOUT=180,
            GDAL_HTTP_MAX_RETRY=2,
        ),
        rio.open(url) as raw,
        WarpedVRT(
            raw,
            crs=f"EPSG:{s['epsg']}",
            transform=from_origin(s["west"], s["north"], 1, 1),
            width=W * 10,
            height=H * 10,
            resampling=Resampling.bilinear,
        ) as ref,
    ):
        rgb = ref.read([1, 2, 3]).transpose(1, 2, 0)
        print(
            s["id"],
            date,
            (rgb.max(axis=-1) == 0).mean(),
            np.percentile(rgb, [1, 50, 99]),
        )
        Image.fromarray(rgb).save(path, quality=92)


if __name__ == "__main__":
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(produce, [s for s in sites if s["id"] in sources]))
