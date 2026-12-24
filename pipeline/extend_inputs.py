"""Make additional matched inputs, including multi-date SR for each Kochi patch.

Run after point_inputs.py from the repository root. The argument is the JP2
cache created by kochistack.py. All eight source hashes must match.
"""

import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
import rasterio as rio
from rasterio.transform import from_origin
from rasterio.warp import reproject, transform, Resampling

from config import sites
from point_inputs import out, graph, run, save, js

source = next(s for s in sites if s["id"] == "kochi")
tank = json.loads((out / "kochi.json").read_text())
kilns = json.loads((out / "kilns.json").read_text())
rgb = ["quick", "srnet", "rgb"]


def expand():
    cube = (Path("public/scenes/kochi") / (tank[0]["source"] + ".bin")).read_bytes()
    for key in rgb:
        net = graph(key)
        if key != "rgb":
            data = np.frombuffer(js(cube, key, "prepare"), "<f4").reshape(3, 192, 288)
            result = js(cube + run(net, data).tobytes(), key, "render")
            img = Image.frombytes("RGBA", (1152, 768), result)
            for site in tank:
                x, y = site["origin"]
                save(
                    img.crop(tuple(z * 4 // 10 for z in [x, y, x + 200, y + 200])),
                    site["id"],
                    key,
                )
        for site in kilns:
            # 5x nearest-neighbour copies are lossless, with no new observations.
            name = site["id"]
            chip = np.array(Image.open(out / (name + "-native.png")))[2::5, 2::5]
            data = np.pad(chip, ((32, 32), (80, 80), (0, 0)), mode="reflect")
            sr = run(net, data.transpose(2, 0, 1).astype("float32") / 255)
            sr = sr[:, 128:640, 320:832].transpose(1, 2, 0)
            save(
                Image.fromarray(np.clip(np.rint(255 * sr), 0, 255).astype("uint8")),
                name,
                key,
            )
        print(key, flush=True)


def dated(cache):
    dates = json.loads(Path("public/kochistudy/sources.json").read_text())
    utm, wm = "EPSG:32643", "EPSG:3857"
    gsd = 2 * np.pi * 6378137 / 2**22
    boxes = {}
    for s in tank:
        x, y = s["origin"]
        west, north = source["west"] + x, source["north"] - y
        u, v = transform(utm, wm, [west + 100], [north - 100])
        cx, cy = (round(a[0] / gsd) * gsd for a in (u, v))
        # Same 48x48 Mercator grid and date order as the eight-date study.
        boxes[s["id"]] = (cx - 24 * gsd, cy + 24 * gsd, west, north)
        lon, lat = transform(utm, "EPSG:4326", [west + 100], [north - 100])
        s["center"] = [round(lat[0], 7), round(lon[0], 7)]
    stacks = {name: np.empty((8, 3, 48, 48), np.uint8) for name in boxes}
    for i, d in enumerate(dates):
        p = cache / (d["date"].replace("-", "") + ".jp2")
        assert hashlib.sha256(p.read_bytes()).hexdigest() == d["sha256"]
        with rio.open(p) as src:
            assert str(src.crs) == utm
            x, y = ~src.transform * (source["west"], source["north"])
            win = rio.windows.Window(round(x) - 4, round(y) - 4, 296, 200)
            data = src.read([1, 2, 3], window=win)
            for name, (u, v, _, _) in boxes.items():
                reproject(
                    data,
                    stacks[name][i],
                    src_crs=utm,
                    src_transform=src.window_transform(win),
                    dst_crs=wm,
                    dst_transform=from_origin(u, v, gsd, gsd),
                    resampling=Resampling.bilinear,
                )
                assert stacks[name][i].max(axis=0).min() > 0
    (out / "kochi.json").write_text(json.dumps(tank, indent=2) + "\n")
    for name, stack in stacks.items():
        u, v, west, north = boxes[name]

        def warp(data, method, factor, kernel):
            # Inverse map the entire output to the original UTM label footprint.
            crop = np.zeros((3, 640, 640), np.uint8)
            reproject(
                data,
                crop,
                src_crs=wm,
                src_transform=from_origin(u, v, gsd / factor, gsd / factor),
                dst_crs=utm,
                dst_transform=from_origin(west, north, 200 / 640, 200 / 640),
                resampling=kernel,
            )
            # Clipped SR outputs can contain genuine black pixels. Check footprint
            # containment geometrically and inspect the signal range separately.
            xs, ys = transform(
                utm,
                wm,
                [west, west + 200] * 2,
                [north, north, north - 200, north - 200],
            )
            assert u < min(xs) < max(xs) < u + 48 * gsd
            assert v - 48 * gsd < min(ys) < max(ys) < v
            print(name, method, round(crop.mean(), 2), round(crop.std(), 2), flush=True)
            assert crop.std() > 5 and crop.mean() > 15
            Image.fromarray(crop.transpose(1, 2, 0)).save(
                out / (name + "-" + method + ".png")
            )

        warp(stack[0], "l1c", 1, Resampling.nearest)
        warp(stack[0], "l1ccubic", 1, Resampling.cubic)
        for model, n in [
            ("satlas1", 1),
            ("satlas4", 4),
            ("satlas8", 8),
            ("highres8", 8),
        ]:
            net = graph(model)
            for repeat in ([False, True] if n == 8 else [False]):
                data = np.repeat(stack[:1], 8, axis=0) if repeat else stack[:n]
                sr = run(net, data.reshape(-1, 48, 48).astype("float32") / 255)
                key = model + "rep" if repeat else model
                warp(
                    np.clip(np.rint(255 * sr), 0, 255).astype("uint8"),
                    key,
                    4,
                    Resampling.cubic,
                )
        print(name, flush=True)


if __name__ == "__main__":
    expand()
    dated(Path(sys.argv[1]))
