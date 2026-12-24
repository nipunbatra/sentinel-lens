# Which objects survive super-resolution?

[Run the Kochi comparison](https://nipunbatra.github.io/sentinel-lens/?lab=tanks) · [Browse the case slides](https://nipunbatra.github.io/sentinel-lens/talk/) · [Explore an annotated kiln location](https://nipunbatra.github.io/sentinel-lens/?grid=1#kiln0)

## What we observed in Kochi

We inspected 21 bright storage tank roofs on Willingdon Island. The independent [DigitalGlobe reference](README.md#data-and-credits) from 1 February 2018 shows five rows containing 4, 4, 4, 4 and 5 roofs. This gives 16 within-row gaps. These exploratory roof marks still need independent review. They exclude isolated tanks and other clusters.

We ran the published [Allen AI S2-NAIP networks](https://github.com/allenai/satlas-super-resolution) on real Sentinel-2 Level-1C true-colour imagery. The three ESRGAN checkpoints were trained separately for one, four and eight inputs. The eight-date HighResNet fuses features recursively. We changed neither the training data nor the learned weights apart from packing kernels for delivery. See [Wolters et al.](https://arxiv.org/abs/2311.18082).

| Layer | 5% contrast | 10% contrast | 15% contrast | 10% after a small shift |
|---|---:|---:|---:|---:|
| Independent image | 16 | 16 | 13 | 14–16 |
| Sentinel-2 on 3 February | 0 | 0 | 0 | 0–0 |
| Satlas 1 date | 8 | 3 | 2 | 2–4 |
| Satlas 4 dates | 7 | 2 | 1 | 0–6 |
| Satlas 8 dates | 5 | 3 | 1 | 0–3 |
| HighResNet 8 dates | 0 | 0 | 0 | 0–0 |

At 10%, the single-date model passed A2, A3 and B3. The eight-date model passed B2, D2 and D3. **No gap was common to these two sets.** In the same eight-input Satlas network, repeating 3 February eight times gave one pass (A3). Reversing the order of the eight real images gave one (D2). The order effect warrants testing more permutations. This one site gives no reliable advantage for counting individual tanks. The reference and native Sentinel baseline test the scoring procedure. The models also change colour and contrast.

### Measurement

- [Eight source images](public/kochistudy/sources.json) cover 28 December 2017 to 26 February 2018. The first four in the manifest are closest to the anchor pass. The item and cloud fields identify corresponding Level-2A classification checks on a wider patch. Image inputs come from the Level-1C JP2 URLs. They are reprojected to one 48 × 48 Web Mercator grid with bilinear sampling at 9.555 projected metres. Inputs retain RGB order and are divided by 255. The models return 192 × 192 pixels, roughly 2.35 m ground spacing. A model pixel size does not establish the smallest resolvable feature.
- The reference is used only for scoring and viewing. The 1 m UTM reference and hand marks are projected independently onto the same map. There is no per-model position fitting. We score 8-bit display luminance (0.2126 R + 0.7152 G + 0.0722 B). The reference is area-averaged and the native baseline is bilinearly interpolated for scoring. The viewer shows native pixels. All layers get the same Gaussian smoothing with sigma 0.65 output pixels.
- Sample the line joining each marked pair. Subtract the darkest of nine equally spaced samples in its middle half from the dimmer endpoint. A pass at 10% requires a drop of at least 25.5 on the 0–255 scale. Shift ranges come from translating the entire set by every combination of −1, 0 and +1 output pixels in x and y. A dip can also be a shadow or false texture. This test does not measure detection precision, reconstruction fidelity, or false roofs. The 16 pairs share endpoints and are correlated.
- The test and contrast settings were designed during exploration of this scene. The thresholds are illustrative. The browser can export every pair, order, date list, measured dip and sensitivity check. In our runs WebGPU and forced WASM agreed on all 576 threshold decisions including the two observed layers. Slight numerical differences may occur across devices.
- We also inspected an exploratory back-projection of aligned Level-2A bands. It kept merged rows and introduced dark halos near bright edges. It is excluded from the scored table and browser controls. The two large LNG tanks [elsewhere in Kochi](https://nipunbatra.github.io/sentinel-lens/?grid=1#sifc48) remain visually separate in the original image. The size, spacing, dates and inputs differ, so this observation motivates a matched experiment.

## A separate, testable study

**Primary question.** For a fixed patch and object class, how does recovery change relative to interpolation when the available labels, model and geographic domain change? Our hypothesis is that the gains vary with the object's width in native pixels, spacing and contrast. Test whether class and region still explain differences after accounting for these factors.

### Prior evidence and sampling support

[SentinelKilnDB, Table 5](https://proceedings.neurips.cc/paper_files/paper/2025/file/9ab8bb568825d49ce31aa87b7e2f4ad7-Paper-Datasets_and_Benchmarks_Track.pdf#page=10) already reports a ranking change. ESRGAN beats SwinIR by 10.42 AP50 points on circular kilns and trails by 5.22 points on FCBK. The paper's detectors and inputs are separate from these app screenshots. This supports a class-specific experiment. It does not isolate geography or validate invented details.

We examined the validation labels from [SentinelKilnDB revision 4824257](https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB/tree/48242579f58fbec5b40316f9eb03aac573676f2e/val). These are annotation rows in 23,952 image chips. Overlapping chips can include the same facility. The bands use chip-centre longitude across the dataset and can cross countries.

| Kiln type | West of 80°E | 80 to <88°E | 88°E and east | Median short × long edge in native pixels |
|---|---:|---:|---:|---:|
| Circular FCBK | 335 | 291 | 23 | 7.18 × 8.06 |
| FCBK | 6,186 | 4,119 | 1,034 | 4.82 × 10.33 |
| Zigzag | 3,120 | 3,273 | 2,661 | 4.80 × 9.60 |

Only 23 circular kiln boxes appear in the eastern band. A pooled east–west score would mix technology, geography and sampling. Calculate overlap after deduplication and collect more verified examples in thin cells before estimating an interaction. Reproduce these counts with Python, PyArrow and [kiln_support.py](pipeline/kiln_support.py).

### Proposed design

1. **Use two sampling frames.** For kilns, use the three types in [SentinelKilnDB](https://sustainability-lab.github.io/sentinelkilndb/), with cases from both sides of a within-country comparison and matched rural negatives. For tanks, basins and other industrial components, start with the [800-site APERTURE SiFC list](https://github.com/rishabh-mondal/aperture/blob/main/SiFC%20data/sifc_dataset.csv) in India, the US and China. [APERTURE](https://arxiv.org/abs/2609.38603) labels facilities and concepts. New independent point and polygon labels are needed for individual roofs, chimneys, kilns and basins. Keep the paper’s 100 conversion sites distinct from our example locations.
2. **Define geography before sampling.** For India, compare predeclared states or longitude bands within the same class and technology. For international comparisons, match an object type present in each region. An India–US difference also changes training exposure for US-trained models. A country-income hypothesis requires several countries per group, [historical income classifications](https://datahelpdesk.worldbank.org/knowledgebase/articles/906519-world-bank-country-and-lending-groups) for the acquisition year, and a separate design. If there is no common support, mark that contrast unidentifiable.
3. **Build the reference set first.** Use independently licensed, dated, high-resolution imagery. Target ±7 days where possible, record the actual gap, reject changed objects across the stack and stratify the remainder by temporal offset. Use stable landmarks outside the targets for registration and retain residual error. Have two blinded annotators mark centres, footprints, subtype, ambiguous cases, object spacing and adjacent confusing structures. Resolve disagreements before model inspection. Record surveyed empty areas. An undated basemap is for inspection only.
4. **Separate low-label from low-resolution effects.** Deduplicate neighbouring chips into facility groups. Split by facility and spatial block with a buffer larger than a full patch. Keep all dates and generated crops together. Choose thresholds on a development region, freeze them, and test whole held-out regions. Sample 1%, 5%, 10%, 25% and 100% of training facilities with the same five seeds and detector budget for each method. Keep an independent dense reference panel for evaluation. Power the final number of sites from a separate pilot using between-site variability.
5. **Control the input.** Compare native, same-size bilinear and bicubic, single-date SR, and multiple-date SR. Include a registered temporal median, repeated-frame controls, several input permutations, and a same-date model ensemble. Keep the pass, crop, colour processing and detector dimensions matched. Report additional near-infrared and Level-1C versus Level-2A experiments separately. Run both a fixed detector and a retrained detector. A human-reader arm should randomize methods and hide the reference until marking is complete.
6. **Measure object recovery.** The primary endpoint is the paired change in object recall at a prespecified false-positive density relative to size-matched bicubic. Freeze the validation threshold and report actual false positives per km² on test. Match centres one-to-one within half the shorter reference diameter, capped at 10 m, with a localization sensitivity analysis. Report precision, count error, merge/split rates and empty-patch false detections. For kilns also report oriented AP50, subtype confusion and recovery of individual components. For tanks report boundary overlap and adjacent-pair separation. Compare class-specific tasks separately.
7. **Estimate uncertainty at site level.** Calculate paired effects per site, report macro-averages, and bootstrap geographic blocks, keeping all methods paired. Report predeclared method × object and method × region contrasts after matching on reference size, spacing, density, season, scene quality, registration and urban context. Show sample sizes, missing/cloudy exclusions and unadjusted results too. Correct secondary comparisons for multiplicity. Count sites, not output pixels, as independent evidence.

## Reproduction and attribution

The [browser code](src/tanks.js) computes the diagnostics. Rebuild the input with `python pipeline/kochistack.py CACHE_DIR` and the four models with `python pipeline/satlas.py CACHE_DIR` after installing [the pipeline dependencies](pipeline/requirements.txt). The browser downloads no high-resolution reference as model input. The ONNX exporter checks the compressed graph against its PyTorch equivalent. Inference uses entire 48-pixel chips, which supply context beyond the 32-pixel training crop.

The [gallery manifest](src/cases.json) lists coordinates, exact Sentinel-2 item IDs, focus points and sources. Each gallery link loads an archived RGBN patch. The refresh control requests fresh scenes. The site metadata derives from [Rishabh Mondal's APERTURE repository](https://github.com/rishabh-mondal/aperture/tree/d4830d27399fb7ae6d06c3ee666240bc9338436c) under [MIT](public/scenes/APERTURE-LICENSE.txt) and four validation chip centres from [Mondal et al., SentinelKilnDB](https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Use the kiln examples and derived analysis for noncommercial research and teaching. The new Sentinel acquisitions come from Copernicus. No Esri pixels are packaged in the deck or model files.

The Satlas graphs are inference adaptations of [Allen AI's released networks](https://github.com/allenai/satlas-super-resolution/tree/4206ae4eeed515c939be53f3f2ee01c782948e18), including their adaptation of WorldStrat HighResNet. See [Apache 2.0](public/models/Satlas-LICENSE.txt). Changes include fixed dimensions, removal of training-only branches, ONNX export and half-precision kernel storage. The reference is an additional projected crop of © DigitalGlobe imagery via OIN, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
