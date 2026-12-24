"""Static imagery grid. Coordinates are grid-aligned UTM metres."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
W, H = 288, 192
sites = json.loads((ROOT / "public/scenes/index.json").read_text())
