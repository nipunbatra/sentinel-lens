"""Audit validation annotations without loading images or evaluating any detector.
Usage: python pipeline/kiln_support.py PATH/TO/val.parquet
Optional dependency: pyarrow. Source and version in STUDY.md.
"""

import collections
import math
import statistics
import sys
from pathlib import Path


def analyze(records):
    counts = collections.defaultdict(list)
    chips = 0
    for rec in records:
        chips += 1
        lon = float(Path(rec["image_name"]).stem.split("_")[1])
        band = (
            "west of 80 E" if lon < 80 else "80–88 E" if lon < 88 else "88 E and east"
        )
        for row in rec["dota_label"]:
            r = row.split()
            pts = [(float(r[i]), float(r[i + 1])) for i in range(0, 8, 2)]
            sides = sorted(math.dist(a, b) for a, b in zip(pts, pts[1:] + pts[:1]))
            counts[r[8]].append((sides[0], sides[-1], band))
    print(chips, "validation chips")
    for typ, boxes in sorted(counts.items()):
        print(
            typ,
            len(boxes),
            [round(statistics.median(a[i] for a in boxes), 2) for i in (0, 1)],
            dict(collections.Counter(a[2] for a in boxes)),
        )


if __name__ == "__main__":
    import pyarrow.parquet as pq

    path = Path(sys.argv[1])
    analyze(pq.ParquetFile(path).read(columns=["image_name", "dota_label"]).to_pylist())
