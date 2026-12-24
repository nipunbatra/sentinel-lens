"""Run a frozen, one-image-at-a-time Qwen localization experiment on Apple Silicon."""

from pathlib import Path
import json, re, sys, random, hashlib
from PIL import Image
from mlx_vlm import load, generate
from mlx_vlm.prompt_utils import apply_chat_template

MODEL = "Qwen/Qwen3.5-4B"
REVISION = "851bf6e806efd8d0a36b00ddf55e13ccb7b8cd0a"
prompt = 'Locate every {} in this satellite image. Output only a JSON array of {{"point_2d": [x,y]}} giving each center in 0 to 1000 coordinates relative to image width and height. Origin is top left. If none, output [].'
targets = {"tank": "white circular storage tank roof", "kiln": "brick kiln"}
base = Path("public/pilot")
split = sys.argv[1]
cues = "--cues" in sys.argv
tag = "cues" if cues else "qwen"
hints = {
    "tank": "Look for separate round white lids with a short dark shadow on one side. Treat rectangular warehouse roofs as background. Scan the entire image row by row, including closely spaced groups.",
    "kiln": "Look for repeated elongated or circular firing trenches, often surrounded by rectangular brick drying yards on bare ground. Scan the entire image row by row. Exclude ordinary fields and buildings.",
}
result = base / (split + "-" + tag + ".json")
records = json.loads((base / (split + ".json")).read_text())
model, proc = load(sys.argv[2])
files = [
    (p, e["target"]) for e in records for p in sorted(base.glob(e["id"] + "-*.png"))
]
random.Random(42).shuffle(files)
runs = {}
if result.exists() and "--resume" in sys.argv:
    previous = json.loads(result.read_text())
    assert previous["model"] == MODEL and previous["revision"] == REVISION
    runs = previous["runs"]
for file, target in files:
    text = prompt.format(targets[target])
    if cues:
        text = text.replace("Output only", hints[target] + " Output only")
    if file.stem in runs:
        assert previous["prompt"] == text
        assert (
            runs[file.stem]["sha256"] == hashlib.sha256(file.read_bytes()).hexdigest()
        )
        continue
    txt = apply_chat_template(
        proc, model.config, text, num_images=1, enable_thinking=False
    )
    response = generate(
        model,
        proc,
        txt,
        image=[Image.open(file).convert("RGB")],
        max_tokens=1500,
        temperature=0,
        verbose=False,
    )
    reply = response.text
    pts = None
    try:
        a = json.loads(re.sub(r"^```(?:json)?\s*|\s*```$", "", reply.strip()))
        assert isinstance(a, list)
        points = [r["point_2d"] for r in a]
        assert all(
            len(p) == 2 and all(type(x) in (int, float) and 0 <= x <= 1000 for x in p)
            for p in points
        )
        pts = points
    except Exception:
        print("invalid", file.stem, repr(reply[:110]))
    runs[file.stem] = dict(
        points=pts, answer=reply, sha256=hashlib.sha256(file.read_bytes()).hexdigest()
    )
    print(file.stem, len(pts) if pts is not None else "N/A", flush=True)
    result.write_text(
        json.dumps(
            dict(model=MODEL, revision=REVISION, prompt=text, runs=runs), indent=2
        )
        + "\n"
    )
