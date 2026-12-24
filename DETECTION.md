# Does super-resolution help locate individual objects?

[One-minute tour](https://nipunbatra.github.io/sentinel-lens/lab/watch.html) · [Detection lab](https://nipunbatra.github.io/sentinel-lens/?lab=detect) · [Linked slides](https://nipunbatra.github.io/sentinel-lens/lab/) · [Precision and recall](public/lab/precision-recall.csv) · [Recall by type](public/lab/recall-by-type.csv) · [Run status](public/lab/coverage.csv) · [Object-level CSV](public/lab/objects.csv) · [All valid scores](public/lab/scores.csv)

A pilot for research and teaching. Can a model point to a specific tank roof or brick kiln in the same place after the input image changes? Recognition of an industrial site alone cannot answer that question.

## A lab exercise

1. Start with [kiln 1 in Bangladesh](https://nipunbatra.github.io/sentinel-lens/?lab=detect&site=yard3&label=1). The gold ring identifies the same label on every scored image. Find the object that Real-ESRGAN helps the model locate. Repeat with [kiln 2 in Bihar](https://nipunbatra.github.io/sentinel-lens/?lab=detect&site=yard0&label=2). Can size, spacing, land cover or a missing annotation explain the reversal?
2. Try [the warehouse](https://nipunbatra.github.io/sentinel-lens/?lab=detect&site=empty). Change the short prompt to the version with visual cues. Count each false alarm. Keep the model, patch and radius fixed.
3. Under **Try another model**, download one unmarked input, copy the exact prompt, and use a fresh chat for every image. Never show a labelled screenshot, adjacent view or target count. Paste the reply to score it locally. Use the same reader and prompt for all inputs before changing one factor. Save the raw answer separately. The page does not send, store or export your pasted trial.
4. Share one success and one failure. Include links with the label selected, model version, exact prompt, radius, matches, misses and extra points. Say what observation would change your interpretation.

## Expanded precision and recall comparison

[Roof results](https://nipunbatra.github.io/sentinel-lens/?lab=detect&method=satlas8#scores) · [Kiln results](https://nipunbatra.github.io/sentinel-lens/?lab=detect&site=yard3&method=srnet#scores)

These tables use the short prompt, Qwen3.5-4B, and the same eligible patches for every row of a task. Pool the matches (TP), extra predictions (FP) and missed labels (FN) before computing precision TP/(TP+FP), recall TP/(TP+FN) and F1 2TP/(2TP+FP+FN). The interface displays a dash and the CSV a blank if a denominator is zero. Empty controls add false positives. The predictions have no confidence scores. Each combination yields one operating point, so average precision and a confidence-threshold curve cannot be estimated from these replies.

- **Same patches** intersects valid replies across methods attempted for the chosen task and reader. The Flash subset has only three attempted methods. Compare different reader settings cautiously because their eligible patches can change.
- **All valid runs** uses each method's available patches. The [summary CSV](public/lab/precision-recall.csv) identifies every included patch, number of invalid and missing replies, and false positives on controls. Filtering by response validity can change the case mix and bias both comparisons.
- **This patch** shows just the selected site, including misses and empty controls. Results are also in the [per-patch CSV](public/lab/scores.csv).
- **Recall by type** counts hits after matching across all labels. The prompt asks for one broad class per task. Extra predictions have no reference subtype. Assigning them to a kiln technology or roof size would make subtype precision arbitrary.

### Kochi roofs · 8 m

Three crops, including a warehouse control. The two positive sites contain 30 marked roofs in total.

| Input | TP | FP | FN | Precision | Recall | F1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sentinel-2 | 3 | 1 | 27 | 75.0% | 10.0% | 17.6% |
| DigitalGlobe | 28 | 2 | 2 | 93.3% | 93.3% | 93.3% |
| Bicubic | 2 | 4 | 28 | 33.3% | 6.7% | 11.1% |
| OpenSR GAN | 5 | 7 | 25 | 41.7% | 16.7% | 23.8% |
| SEN2SR Lite | 1 | 5 | 29 | 16.7% | 3.3% | 5.6% |
| Real-ESRGAN x4+ | 2 | 1 | 28 | 66.7% | 6.7% | 12.1% |
| Real-ESRGAN | 2 | 1 | 28 | 66.7% | 6.7% | 12.1% |
| QuickSRNet Small | 3 | 3 | 27 | 50.0% | 10.0% | 16.7% |
| SRNet | 1 | 5 | 29 | 16.7% | 3.3% | 5.6% |
| Sentinel-2 L1C | 2 | 2 | 28 | 50.0% | 6.7% | 11.8% |
| Bicubic L1C | 4 | 2 | 26 | 66.7% | 13.3% | 22.2% |
| Satlas · 1 date | 5 | 3 | 25 | 62.5% | 16.7% | 26.3% |
| Satlas · 4 dates | 1 | 2 | 29 | 33.3% | 3.3% | 6.1% |
| Satlas · 8 dates | 4 | 6 | 26 | 40.0% | 13.3% | 20.0% |
| HighResNet · 8 dates | 1 | 4 | 29 | 20.0% | 3.3% | 5.7% |
| Satlas · 1 date × 8 | 0 | 3 | 30 | 0.0% | 0.0% | 0.0% |
| HighResNet · 1 date × 8 | 2 | 3 | 28 | 40.0% | 6.7% | 11.4% |

On these three patches, one-date Satlas matched five roofs and added three extra points. Eight distinct dates improved Satlas over its repeated-date control, but one-date Satlas still had higher F1. The four and eight-date networks have separate weights. Differences between them cannot isolate the effect of more dates.

[Esri World Imagery](https://www.esri.com/arcgis-blog/products/arcgis-living-atlas/imagery/learn-to-use-ai-to-extract-information-from-world-imagery) is embedded for visual context on all 15 patches. Esri's automated extraction terms restrict use to an ArcGIS workflow and prohibit direct service input. No Esri pixels or prediction derivatives are exported. The licensed DigitalGlobe crop is a separate high-resolution measurement.

### Kilns · 30 m

Nine common chips include seven positives with 48 labels and two controls. Across all six methods the union of invalid short-prompt replies removes West Bengal (bicubic, SRNet), Uttar Pradesh (Real-ESRGAN) and control B (Real-ESRGAN x4+). On this small sample SRNet gave the highest F1. Real-ESRGAN x4+ gave the highest precision but missed 31 of 48 labels.

| Input | TP | FP | FN | Precision | Recall | F1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sentinel-2 | 14 | 45 | 34 | 23.7% | 29.2% | 26.2% |
| Bicubic | 23 | 13 | 25 | 63.9% | 47.9% | 54.8% |
| Real-ESRGAN x4+ | 17 | 6 | 31 | 73.9% | 35.4% | 47.9% |
| Real-ESRGAN | 32 | 14 | 16 | 69.6% | 66.7% | 68.1% |
| QuickSRNet Small | 24 | 39 | 24 | 38.1% | 50.0% | 43.2% |
| SRNet | 34 | 14 | 14 | 70.8% | 70.8% | 70.8% |

## Earlier comparisons with fewer methods

The following analyses keep their original denominators. The tank size analysis uses only the two positive sites. The kiln subtype analysis intersects three methods on positive chips, so it includes Uttar Pradesh. These tables omit controls. Use the expanded tables above for matched precision, recall and F1.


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
- Twelve **brick kiln** chips from [Mondal et al., SentinelKilnDB validation data](https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB/tree/48242579f58fbec5b40316f9eb03aac573676f2e/val), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Use the chips and derivatives for noncommercial research and teaching. We selected nine positive chips with 71 annotations across three technologies and three unlabelled controls. The original 128 × 128 RGB chips, displayed with nearest-neighbour enlargement, are paired with bicubic and Real-ESRGAN x4+ at 512 × 512 before final display resizing. Label centres are means of the four oriented box vertices. Chip width is nominally 1,280 m. QuickSRNet, SRNet and Real-ESRGAN also process the original RGB pixels. Reflect padding fits the 192 × 288 model window. We crop the central 512 × 512 output before display. A control without labels could contain unannotated objects. The explorer's newer passes at these sites are separate acquisitions.
- **Temporal study.** [Source list and hashes](public/kochistudy/sources.json) cover eight Sentinel-2 L1C true-colour dates from 28 December 2017 to 26 February 2018. Satlas uses the first 1, 4 or 8 dates in that order. HighResNet uses all eight. Controls repeat 3 February 2018 eight times. The two L1C baselines use that anchor. The [extended input script](pipeline/extend_inputs.py) uses 48 × 48 Web Mercator windows following the existing tank study. It maps the results back to the identical 200 m UTM footprint before evaluation. L1C and L2A have different colour processing, sampling and atmospheric corrections. Isolate multi-date comparisons within L1C.
- Contains modified Copernicus Sentinel data. Every model sees one **640 × 640 RGB** rendering. Native retains the original visible pixel blocks. There is no paired high-resolution kiln photo in this evaluation. The live Esri map in the viewer is approximate context, centred on rounded chip coordinates with an unknown acquisition date. It is never sampled, exported, sent to a model or used in scoring.

## Model runs and scoring

[Qwen3.5-4B](https://huggingface.co/Qwen/Qwen3.5-4B/tree/851bf6e806efd8d0a36b00ddf55e13ccb7b8cd0a) ran locally on Apple Silicon with MLX-VLM, temperature zero, no thinking, 1,500 output tokens, one independent request per image and a fixed shuffle. The first prompt asks only for centre points. A second, exploratory prompt adds appearance and search cues designed after seeing the first run. [Kochi](public/pilot/kochi-qwen.json) and [kiln](public/pilot/kilns-qwen.json) files contain the exact prompts, raw answers, coordinates and input hashes. [Kochi cues](public/pilot/kochi-cues.json) and [kiln cues](public/pilot/kilns-cues.json) use the same image files. [Gemini 3.8 Flash](public/pilot/kochi-flash.json) used the short prompt via the free CLI on seven Kochi images. Two control requests timed out. Other untested conditions remain empty. The live page loads recorded answers and scores them locally. The VLM itself runs separately from the explorer's live SR models.

[Matching](src/pointScore.js) finds a maximum-cardinality one-to-one assignment within the radius, visiting candidate labels nearest first. A duplicate prediction is extra. Coordinates run from 0 to 1000 with the origin at top left. Distances use the ground width and Euclidean separation. The assignment maximises match count. Ambiguous ties can change per-label identity. Recheck at 5/8/10 m for tanks and 20/30/40 m for kilns. Unmatched predictions include duplicate, misplaced and spurious points. Missing annotations and registration error can also contribute.

There are 123 distinct input files, 246 Qwen replies across two prompts, and seven Flash replies. 9 malformed replies remain unscored. The scores CSV covers 244 valid replies at three radii, including controls. The object CSV covers 101 positive labels. A blank method cell means unavailable, and complete_site marks the sites with every applicable input scored. Label IDs are one-based within each chip. Width estimates for kilns use the shorter annotated box edge. Manifest marks are [x, y, type, approximate width in metres].

## Reproduce

From the repository root, use Node 22+ and the committed assets.

```sh
npm ci
npm test
npm run dev
node pipeline/precision.mjs
node pipeline/point_report.mjs > public/lab/objects.csv
node pipeline/point_report.mjs --all > objects-all-settings.csv
```

The precision script writes four CSVs under public/lab. Use **Export all scores** in the lab to download the generated run-level CSV. The coordinate and ID columns pair points in model order with matched label IDs. A dash means unmatched. For full regeneration, work in a separate clone because these commands overwrite study assets. Use the pinned validation parquet linked above. Python 3.12 was used.

```sh
python3 -m venv .inputs
.inputs/bin/python -m pip install numpy==2.5.5 onnxruntime==1.32.0 pillow==13.0.0 pyarrow==27.0.0 rasterio==1.5.2 requests
.inputs/bin/python pipeline/point_inputs.py
.inputs/bin/python pipeline/point_inputs.py kilns /path/to/val.parquet
# Skip kochistack if its eight hash-verified JP2 files are already cached.
.inputs/bin/python pipeline/kochistack.py /path/to/jp2-cache
.inputs/bin/python pipeline/extend_inputs.py /path/to/jp2-cache
python3 -m venv .vlm
.vlm/bin/python -m pip install mlx-vlm==0.8.6 mlx==0.33.0 transformers==5.27.1
for split in kochi kilns
do
  .vlm/bin/python pipeline/point_pilot.py "$split" /path/to/pinned/Qwen3.5-4B
  .vlm/bin/python pipeline/point_pilot.py "$split" /path/to/pinned/Qwen3.5-4B --cues
done
```

Use --resume on the Qwen script to skip answers whose prompt and input hash are unchanged. Regenerate the CSVs after the inference run. The Flash subset can be checked one unmarked image at a time using the saved prompt and the same model. Model service revisions and hardware differences can affect replies. The stored files preserve the exact run used in the slides.

## Testing geography and scarce labels

[Study plan](STUDY.md) · [APERTURE](https://arxiv.org/abs/2609.38603) · [Facility list](https://github.com/rishabh-mondal/aperture/blob/main/SiFC%20data/sifc_dataset.csv)

Use the facility list for sampling. Mark individual components independently. Match sites within technology, native diameter, spacing, season, land cover and contrast. Deduplicate overlapping chips. Hold out entire sites and geographic blocks. Compare equal label budgets with frozen test annotations, keeping zero-shot prompt experiments separate from supervised training. Predefine the matching radius and a false-positive budget, then report paired gains and losses with uncertainty resampled by site. Estimate geography only where comparable object types overlap. This pilot cannot separate region from site, object mix or training exposure.
