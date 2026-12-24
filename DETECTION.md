# Does super-resolution help locate individual objects?

[One-minute tour](https://nipunbatra.github.io/sentinel-lens/lab/watch.html) · [Detection lab](https://nipunbatra.github.io/sentinel-lens/?lab=detect) · [Linked slides](https://nipunbatra.github.io/sentinel-lens/lab/) · [Object-level CSV](public/lab/objects.csv) · [All valid scores](public/lab/scores.csv)

A pilot for research and teaching. Can a model point to a specific tank roof or brick kiln in the same place after the input image changes? Recognition of an industrial site alone cannot answer that question.

## A lab exercise

1. Start with [kiln 1 in Bangladesh](https://nipunbatra.github.io/sentinel-lens/?lab=detect&site=yard3&label=1). The gold ring identifies the same label on every scored image. Find the object that Real-ESRGAN helps the model locate. Repeat with [kiln 2 in Bihar](https://nipunbatra.github.io/sentinel-lens/?lab=detect&site=yard0&label=2). Can size, spacing, land cover or a missing annotation explain the reversal?
2. Try [the warehouse](https://nipunbatra.github.io/sentinel-lens/?lab=detect&site=empty). Change the short prompt to the version with visual cues. Count each false alarm. Keep the model, patch and radius fixed.
3. Under **Try another model**, download one unmarked input, copy the exact prompt, and use a fresh chat for every image. Never show a labelled screenshot, adjacent view or target count. Paste the reply to score it locally. Use the same reader and prompt for all inputs before changing one factor. Save the raw answer separately. The page does not send, store or export your pasted trial.
4. Share one success and one failure. Include links with the label selected, model version, exact prompt, radius, matches, misses and extra points. Say what observation would change your interpretation.

## What the pilot found

All figures below use the short prompt and Qwen3.5-4B unless indicated. These are selected sites and one run per condition. The denominator is the number of marked objects.

| Kochi, 8 m radius | Sentinel-2 | Independent image | Bicubic | OpenSR GAN | SEN2SR Lite | Real-ESRGAN x4+ | Real-ESRGAN |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Roofs under ~15 m | 1/21 | 19/21 | 1/21 | 0/21 | 0/21 | 1/21 | 1/21 |
| Roofs at least ~15 m | 2/9 | 9/9 | 1/9 | 5/9 | 1/9 | 1/9 | 1/9 |
| Extra points on these two crops | 0 | 1 | 3 | 6 | 4 | 0 | 0 |

The diameter split came after inspection. Diameter, crowding, contrast and patch vary together. On the [packed patch](https://nipunbatra.github.io/sentinel-lens/?lab=detect&site=dense), OpenSR matched four roofs and produced six extra points. In the [mixed crop](https://nipunbatra.github.io/sentinel-lens/?lab=detect&site=mixed), native matched two and OpenSR matched one. The warehouse control yielded one extra point per input with the short prompt. Adding cues produced 32 points on the independent image of that warehouse.

[Gemini on the packed crop](https://nipunbatra.github.io/sentinel-lens/?lab=detect&site=dense&reader=flash) returned exactly 23 points for 23 roofs in the independent image. Only 4, 9 and 13 matched at 5, 8 and 10 m respectively. Qwen matched 23 at all three tolerances and returned one extra point. A correct count can hide poor locations.

| Kiln type, 30 m radius | Labels | Sentinel-2 | Bicubic | Real-ESRGAN x4+ |
| --- | ---: | ---: | ---: | ---: |
| Zigzag | 32 | 12 | 14 | 16 |
| Fixed chimney Bull's trench kiln (FCBK) | 16 | 0 | 7 | 4 |
| Circular FCBK | 10 | 2 | 7 | 6 |
| All matches | 58 | 14 | 28 | 26 |
| Extra points on these eight chips | | 44 | 17 | 5 |

Of the 32 zigzag kilns, five matched with both enlargements, eleven only with x4+, nine only with bicubic and seven with neither. The identity of the recovered targets changes substantially. The learned method also returned fewer extra points overall, so specify the acceptable cost of misses and false alarms before choosing a method. Subtypes come from the labels. The model was asked to find any kiln.

## Inputs and labels

- Three **Kochi** crops, each 200 m across. The Sentinel-2B Level-2A acquisition is [3 February 2018](https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a/items/S2B_T43PFM_20180203T052538_L2A). Native shows 20 × 20 displayed RGB pixels. The independent [1 February image](https://oin-hotosm-temp.s3.amazonaws.com/5b77874a617525f2885dac82/0/5b77874a617525196c5dac83_meta.json) is © DigitalGlobe via the Open Imagery Network, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), reprojected, compressed and cropped on a 1 m grid. It supplies provisional manual marks for 23 and 7 white circular roofs and a warehouse negative. One reader should independently recheck the marks before inference about size. The separate eight-date gap study follows 21 roofs in rows. Here two more isolated roofs are also included. The SR networks receive only Sentinel data. OpenSR and SEN2SR use near infrared along with RGB. Other learned inputs here use RGB.
- Twelve **brick kiln** chips from [Mondal et al., SentinelKilnDB validation data](https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB/tree/48242579f58fbec5b40316f9eb03aac573676f2e/val), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Use the chips and derivatives for noncommercial research and teaching. We selected nine positive chips with 71 annotations across three technologies and three unlabelled controls. The original 128 × 128 RGB chips, displayed with nearest-neighbour enlargement, are paired with bicubic and Real-ESRGAN x4+ at 512 × 512 before final display resizing. Label centres are means of the four oriented box vertices. Chip width is nominally 1,280 m. A control without labels could contain unannotated objects. The explorer's newer passes at these sites are separate acquisitions.
- Contains modified Copernicus Sentinel data. Every model sees one **640 × 640 RGB** rendering. Native retains the original visible pixel blocks. There is no paired high-resolution kiln photo in this evaluation. The live Esri map in the viewer is approximate context, centred on rounded chip coordinates with an unknown acquisition date. It is never sampled, exported, sent to a model or used in scoring.

## Model runs and scoring

[Qwen3.5-4B](https://huggingface.co/Qwen/Qwen3.5-4B/tree/851bf6e806efd8d0a36b00ddf55e13ccb7b8cd0a) ran locally on Apple Silicon with MLX-VLM, temperature zero, no thinking, 1,500 output tokens, one independent request per image and a fixed shuffle. The first prompt asks only for centre points. A second, exploratory prompt adds appearance and search cues designed after seeing the first run. [Kochi](public/pilot/kochi-qwen.json) and [kiln](public/pilot/kilns-qwen.json) files contain the exact prompts, raw answers, coordinates and input hashes. [Kochi cues](public/pilot/kochi-cues.json) and [kiln cues](public/pilot/kilns-cues.json) use the same image files. [Gemini 3.8 Flash](public/pilot/kochi-flash.json) used the short prompt via the free CLI on seven Kochi images. Two control requests timed out. Other untested conditions remain empty. The live page loads recorded answers and scores them locally. The VLM itself runs separately from the explorer's live SR models.

[Matching](src/pointScore.js) finds a maximum-cardinality one-to-one assignment within the radius, visiting candidate labels nearest first. A duplicate prediction is extra. Coordinates run from 0 to 1000 with the origin at top left. Distances use the ground width and Euclidean separation. The assignment maximises match count. Ambiguous ties can change per-label identity. Recheck at 5/8/10 m for tanks and 20/30/40 m for kilns. Unmatched predictions include duplicate, misplaced and spurious points. Missing annotations and registration error can also contribute.

There are 57 images, 114 Qwen replies and seven Flash replies. Five malformed replies remain unscored. The short-prompt West Bengal bicubic output was truncated, so the three-way comparison uses eight complete positive chips (58 labels). One short-prompt control returned prose. Three more replies were invalid on the cues prompt. Missing answers are excluded, never counted as empty lists. The scores CSV covers 116 valid replies at three radii, including controls. The per-object CSV covers all 101 positive labels, with blank cells for unavailable conditions. Filter complete_site to 1 for the tables. Label IDs are one-based within each chip. Width estimates for kilns use the shorter annotated box edge. Entries in the manifests are [x, y, type, approximate width in metres].

## Reproduce

From the repository root, use Node 22+ and the committed assets.

```sh
npm ci
npm test
npm run dev
node pipeline/point_report.mjs > objects.csv
node pipeline/point_report.mjs --all > objects-all-settings.csv
```

Use **Export all scores** in the detection lab to regenerate the run-level CSV. The last two columns pair points in model order with matched label IDs. A dash means unmatched. For full regeneration, work in a separate clone because these commands overwrite study assets. Use the pinned validation parquet linked above. Python 3.12 was used.

```sh
python3 -m venv .inputs
.inputs/bin/python -m pip install numpy==2.5.5 onnxruntime==1.32.0 pillow==13.0.0 pyarrow==27.0.0
.inputs/bin/python pipeline/point_inputs.py
.inputs/bin/python pipeline/point_inputs.py kilns /path/to/val.parquet
python3 -m venv .vlm
.vlm/bin/python -m pip install mlx-vlm==0.8.6 mlx==0.33.0 transformers==5.27.1
for split in kochi kilns
do
  .vlm/bin/python pipeline/point_pilot.py "$split" /path/to/pinned/Qwen3.5-4B
  .vlm/bin/python pipeline/point_pilot.py "$split" /path/to/pinned/Qwen3.5-4B --cues
done
```

The Flash subset can be checked one unmarked image at a time using the saved prompt and the same model. Model service revisions and hardware differences can affect replies. The stored files preserve the exact run used in the slides.

## Testing geography and scarce labels

[Study plan](STUDY.md) · [APERTURE](https://arxiv.org/abs/2609.38603) · [Facility list](https://github.com/rishabh-mondal/aperture/blob/main/SiFC%20data/sifc_dataset.csv)

Use the facility list for sampling. Mark individual components independently. Match sites within technology, native diameter, spacing, season, land cover and contrast. Deduplicate overlapping chips. Hold out entire sites and geographic blocks. Compare equal label budgets with frozen test annotations, keeping zero-shot prompt experiments separate from supervised training. Predefine the matching radius and a false-positive budget, then report paired gains and losses with uncertainty resampled by site. Estimate geography only where comparable object types overlap. This pilot cannot separate region from site, object mix or training exposure.
