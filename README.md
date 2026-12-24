# Sentinel Lens

[Open the explorer](https://nipunbatra.github.io/sentinel-lens/) · [Kochi storage tanks](https://nipunbatra.github.io/sentinel-lens/?example=tanks) · [Kuttanad field boundaries](https://nipunbatra.github.io/sentinel-lens/?example=fields)

Compare 10 m Sentinel-2 pixels with a 4× model prediction over eight sites in India. The browser reads the imagery and runs inference locally. GitHub Pages serves static files from the root of the `gh-pages` branch. There is no custom Actions workflow, server, API key, scheduled job or remote inference service.

## Try a comparison

1. Pick a location. The viewer opens a saved snapshot while it checks Earth Search. **Live S3** means the browser has read a Sentinel acquisition from the public collection. Look at **Acquired** for its date. Clouds and catalog delays can leave a location without a recent usable pass.
2. Drag the divider. Select Blend for an opacity slider or Difference for absolute display RGB differences at 6× gain. Zoom, then drag to pan. Double-click to zoom and use the target icon to reset. Both layers use the same projected extent.
3. Choose Real-ESRGAN, SEN2SR Lite or bicubic. The PNG download contains the entire 1152 × 768 displayed prediction without labels, map controls or a geotransform.
4. Use the date picker, arrow buttons or time slider. The stops are acquisitions with equal spacing, so the time between adjacent stops varies. A saved date can be years away from the next stop.
5. In Kochi or Kuttanad, select **Compare 2018 reference**. Sentinel-2B passed on 3 February and the independent imagery was acquired on 1 February. Moving the timeline changes the model input and keeps the reference fixed. The guided links open these saved pairs directly.

## What to look for

In Kochi, drag across the bright circular tanks. In the RGB prediction, multiple tanks appear as joined rectangular areas. In Kuttanad, compare the large canal with the thin dividers between rice plots. The layout of individual plots is much harder to recover. These examples suggest objects to annotate. They cannot establish performance by category across India.

The output has **2.5 m grid spacing**. A model can generate plausible details that the sensor could not resolve. Differences also reflect acquisition time, registration, viewing geometry, water level and color processing. Use the independently acquired views as visual references. Do not interpret the difference display as a measured error rate.

**Flag a feature** records a point, object category, observation and optional note. Notes stay in this browser's local storage. Use **Notes → Export JSON** to keep them. Each record includes the Sentinel item, acquisition date, site, model, reference date if used, UTM EPSG code and approximate easting and northing in metres. These entries are review hypotheses. Quantitative evaluation would require independent labels, registration checks, a sampling plan and held-out sites.

## How it works

- The browser requests up to 60 recent [Earth Search](https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a) items. It selects the site's UTM zone, rejects partial tiles, filters to at most 40% tile cloud and selects one candidate per day. It checks local cloud and shadow using the 20 m scene classification layer. Automatic loading tries up to six dates at least as recent as the startup snapshot with at most 2% flagged pixels. Manual selection allows clouds. The catalog can omit newer locally clear views in cloudy tiles.
- [GeoTIFF.js](https://geotiffjs.github.io/) reads small byte ranges from S3. A crop covers 2.88 × 1.92 km on a 288 × 192 grid. Red, green and blue use the STAC reflectance scale and offset, clipped to [0, 1]. B08 is requested for live SEN2SR Lite inference only. The fixed display curve is `clip((reflectance − 0.018) / 0.263, 0, 1)^0.76`. The viewer displays input pixels with nearest-neighbor scaling.
- [ONNX Runtime Web](https://onnxruntime.ai/docs/get-started/with-javascript/web.html) runs in a worker. The app prefers the WebGPU execution provider and can fall back to single-threaded WebAssembly. Individual operators may run on CPU. Use [WASM mode](https://nipunbatra.github.io/sentinel-lens/?engine=wasm) to force the CPU path. Runtime files and the chosen model are cached with the browser Cache API when available. Clearing site data or storage eviction requires a fresh download.
- Real-ESRGAN general-x4v3 takes three channels of display RGB. SEN2SR Lite takes four bands of reflectance. Its fused CNN runs in ONNX, followed by a separable 25-tap spatial approximation of the released frequency constraint on the three displayed bands. Edge samples are clamped, so results can differ near the border. Bicubic uses Catmull–Rom interpolation of display RGB.
- [The scene manifest](public/scenes/index.json) pins projected coordinates, dates, item IDs and local cloud percentages. Each binary snapshot stores four planar little-endian uint16 bands in RGBN order, scaled by 10,000. Snapshots allow a comparison while a live acquisition is loading or if the catalog is unavailable. There are no saved model outputs.

## Run locally

Use Node.js 24 or 26 with npm. No Python installation is needed to run the app.

```sh
git clone https://github.com/nipunbatra/sentinel-lens.git
cd sentinel-lens
npm ci
npm test
npm run dev
```

For the production build, run `npm run build` and then `npm run preview`. Use localhost or HTTPS for WebGPU. Serve the contents of `dist/` including `.nojekyll` at the root of the Pages branch. The relative asset URLs also work under a project subpath.

### Optional reproduction

Run `node pipeline/restore.mjs` from the repository root to restore missing pinned Sentinel binaries from the exact STAC items. For re-exporting the models or restoring missing reference views, use Python 3.12 and an isolated environment.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r pipeline/requirements.txt
.venv/bin/python pipeline/export.py .venv/checkpoints
.venv/bin/python pipeline/reference.py
```

The exporter checks source hashes, exports the fixed-size graphs and compares predictions to PyTorch. The reference script only creates missing views. It reads open GeoTIFFs, reprojects them to each site's grid and saves WebP crops.

## Data and credits

- Contains modified Copernicus Sentinel data (2018, 2026 and the acquisition years shown for live reads). [Sentinel-2 Cloud-Optimized GeoTIFFs on AWS](https://registry.opendata.aws/sentinel-2-l2a-cogs/) were accessed on 24 December 2026 through Element 84 Earth Search for the packaged samples.
- © DigitalGlobe Open Data / Open Imagery Network contributors, via [OpenAerialMap](https://openaerialmap.org/). [Kochi source](https://oin-hotosm-temp.s3.amazonaws.com/5b77874a617525f2885dac82/0/5b77874a617525196c5dac83_meta.json) and [Kuttanad source](https://oin-hotosm-temp.s3.amazonaws.com/5b777b2f61752568525dac7e/0/5b777b2f617525e29a5dac7f_meta.json) are listed as [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The 1 February 2018 imagery was cropped, reprojected from its approximately 0.5 m source to 1 m pixels and compressed.
- [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN/releases/tag/v0.2.5.0) by Xintao Wang and collaborators, general-x4v3 weights converted to ONNX. [BSD-3-Clause notice](public/models/Real-ESRGAN-LICENSE.txt).
- [ESA OpenSR SEN2SR](https://github.com/ESAOpenSR/SEN2SR) and [tacofoundation/SEN2SR](https://huggingface.co/tacofoundation/SEN2SR/tree/469e9b3a049f9320ba66b3a39b9655dbd31480b3/SEN2SRLite/NonReference_RGBN_x4) RGBN ×4 Lite model, [CC0](public/models/SEN2SR-CC0.txt). Converted to ONNX with the filtering adaptation described above.
- [ONNX Runtime notice](public/models/ONNX-Runtime-LICENSE.txt) and [front-end dependency licenses](https://nipunbatra.github.io/sentinel-lens/third-party.md).
