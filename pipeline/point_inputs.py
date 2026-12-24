"""Build the frozen object-localization study images. Run from the repository root."""

import io
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from PIL import Image
import onnxruntime as ort

pub = Path("public")
out = pub / "pilot"
out.mkdir(exist_ok=True)
# UTM coordinates in metres relative to the Kochi reference's top left corner.
# Estimates of roof diameter are used only to stratify the results.
roofs = [
    (1592, 899, 12),
    (1582.5, 912, 12),
    (1573, 925, 12),
    (1563.5, 938.5, 12),
    (1605, 908.5, 12),
    (1596, 921, 12),
    (1586.5, 934.5, 12),
    (1577.5, 948, 12),
    (1619, 917.5, 12),
    (1609, 931, 12),
    (1600, 944.5, 12),
    (1591, 957.5, 12),
    (1649, 929, 18),
    (1637.5, 945.5, 18),
    (1625.5, 962.5, 18),
    (1613, 979, 18),
    (1661, 950.5, 14),
    (1652, 963.5, 14),
    (1642.5, 976, 14),
    (1634, 988.5, 14),
    (1624.5, 1002, 14),
    (1544.5, 964, 11),
    (1537, 974, 11),
]
mixed = [
    (1851, 1128.5, 30),
    (1902, 1176, 18),
    (1917.5, 1193, 8),
    (1928, 1202, 7),
    (1940, 1180, 27),
    (1994, 1216.5, 16),
    (1979, 1228, 16),
]
sites = [
    ("dense", "Packed roofs", 1500, 850, roofs),
    ("mixed", "Mixed sizes", 1810, 1090, mixed),
    ("empty", "Warehouse control", 2020, 800, []),
]


# Stable IDs instead of filenames from a hosted basemap.
def save(im, name, method, nearest=False):
    im = im.convert("RGB")
    im.resize(
        (640, 640), Image.Resampling.NEAREST if nearest else Image.Resampling.BICUBIC
    ).save(out / f"{name}-{method}.png")


def run(net, data):
    return net.run(None, {net.get_inputs()[0].name: data[None]})[0][0]


def graph(name):
    o = ort.SessionOptions()
    o.intra_op_num_threads = 6
    return ort.InferenceSession(
        str(pub / "models" / f"{name}.onnx"), o, providers=["CPUExecutionProvider"]
    )


# Use the explorer's display, frequency and residual corrections.
def js(data, model, action):
    script = """import * as p from './src/pixels.js'
 import fs from 'node:fs'
 const b=fs.readFileSync(0)
 const cube=new Uint16Array(b.buffer,b.byteOffset,4*p.N)
 const id=process.argv[1]
 const input=p.inputFor(cube,id)
 const a=process.argv[2]==='prepare'?input:id==='native'?p.original(cube):p.render(input,id,id==='bicubic'?null:new Float32Array(b.buffer,b.byteOffset+8*p.N))
 process.stdout.write(Buffer.from(a.buffer))"""
    return subprocess.run(
        ["node", "--input-type=module", "-e", script, model, action],
        input=data,
        stdout=subprocess.PIPE,
        check=True,
    ).stdout


def kochi():
    source = json.loads((pub / "scenes/index.json").read_text())[0]["dates"][0]
    assert source["date"] == "2018-02-03"
    cube = (pub / "scenes/kochi" / (source["item"] + ".bin")).read_bytes()
    hr = Image.open(pub / "reference/kochi.webp")
    entries = []
    for slug, title, x, y, labels in sites:
        save(hr.crop((x, y, x + 200, y + 200)), slug, "reference")
        entries.append(
            dict(
                id=slug,
                title=title,
                target="tank",
                width=200,
                origin=[x, y],
                source=source["item"],
                marks=[
                    [round((u - x) * 5, 2), round((v - y) * 5, 2), "Tank", width]
                    for u, v, width in labels
                ],
            )
        )
    for model in ["native", "bicubic", "rgb", "sen2sr", "plus", "opensr"]:
        result = b""
        if model not in ["native", "bicubic"]:
            data = np.frombuffer(js(cube, model, "prepare"), "<f4").reshape(
                -1, 192, 288
            )
            net = graph(model)
            if model in ["plus", "opensr"]:
                # Both extracted patches and controls get exactly the same 16px halo as in the grid.
                pred = np.zeros((data.shape[0], 768, 1152), np.float32)
                for top in [0, 96]:
                    for left in [0, 96, 192]:
                        x = max(0, min(160, left - 16))
                        y = max(0, min(64, top - 16))
                        block = run(net, data[:, y : y + 128, x : x + 128])
                        a, b = (top - y) * 4, (left - x) * 4
                        pred[:, top * 4 : top * 4 + 384, left * 4 : left * 4 + 384] = (
                            block[:, a : a + 384, b : b + 384]
                        )
            else:
                pred = run(net, data)
            result = pred.tobytes()
        s = 1 if model == "native" else 4
        im = Image.frombytes(
            "RGBA", (288 * s, 192 * s), js(cube + result, model, "render")
        )
        for slug, _, x, y, _ in sites:
            save(
                im.crop(tuple(z * s // 10 for z in [x, y, x + 200, y + 200])),
                slug,
                model,
                s == 1,
            )
        print(model, flush=True)
    (out / "kochi.json").write_text(json.dumps(entries, indent=2) + "\n")


if __name__ == "__main__" and "kilns" not in sys.argv:
    kochi()

# Validation row ids are zero based for the published revision.
sample = [11047, 2646, 19658, 5210, 3214, 3513, 10469, 2759, 4705, 1955, 11229, 3195]


def kilns(rows):
    net = graph("plus")
    entries = []
    for i, idx in enumerate(sample):
        r = rows[idx]
        im = Image.open(io.BytesIO(r["image"])).convert("RGB")
        assert im.size == (128, 128)
        name = "yard" + str(i)
        save(im, name, "native", True)
        save(im.resize((512, 512), Image.Resampling.BICUBIC), name, "bicubic")
        data = np.array(im).transpose((2, 0, 1)).astype("float32") / 255
        sr = (
            np.clip(np.rint(255 * run(net, data)), 0, 255)
            .astype("uint8")
            .transpose(1, 2, 0)
        )
        save(Image.fromarray(sr), name, "plus")
        marks = []
        for row in r["dota_label"]:
            fields = row.split()
            poly = np.asarray(fields[:8], float).reshape(4, 2)
            x, y = poly.mean(axis=0) * 1000 / 128
            diameter = (
                np.linalg.norm(poly - np.roll(poly, 1, axis=0), axis=1).min() * 10
            )
            marks.append([round(x, 3), round(y, 3), fields[8], round(diameter, 2)])
        entries.append(
            dict(
                id=name,
                title=[
                    "Bihar",
                    "West Bengal",
                    "Uttar Pradesh",
                    "Bangladesh",
                    "Circular group A",
                    "Circular group B",
                    "Circular group C",
                    "FCBK group A",
                    "FCBK group B",
                    "Control A",
                    "Control B",
                    "Control C",
                ][i],
                source=r["image_name"],
                row=idx,
                width=1280,
                target="kiln",
                marks=marks,
            )
        )
        print(name, len(marks), flush=True)
    (out / "kilns.json").write_text(json.dumps(entries, indent=2) + "\n")


if __name__ == "__main__" and "kilns" in sys.argv:
    import pyarrow.parquet as pq

    p = pq.ParquetFile(sys.argv[2])
    batch = p.read(columns=["image_name", "dota_label", "image"]).take(sample)
    kilns(dict(zip(sample, batch.to_pylist())))
